import { supabase } from "@/api/base44Client";

/**
 * NotificationService - Crea notificaciones in-app Y envía emails transaccionales
 * 
 * Cada notificación importante dispara un email en paralelo via Edge Function send-email.
 * Si el email falla, la notificación in-app se crea de todas formas (fire-and-forget).
 * 
 * La Edge Function send-email tiene verify_jwt = false (config.toml),
 * por lo que no necesita headers de auth.
 */

// ─── EMAIL CONFIG ─────────────────────────────────────────────────────────────

const SEND_EMAIL_URL = 'https://wiqlkblxwzugetycuwyb.supabase.co/functions/v1/send-email';

const EMAIL_ENABLED_TYPES = [
  'task_application',
  'application_accepted',
  'application_rejected',
  'task_completed',
  'task_approved',
  'payment_received',
  'new_message',
  'dispute_opened',
  'team_invitation',
];

async function sendEmail(to, type, data) {
  try {
    if (!EMAIL_ENABLED_TYPES.includes(type)) return;

    const response = await fetch(SEND_EMAIL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, type, data }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.warn(`Email no enviado (${response.status}):`, text);
    }
  } catch (err) {
    console.warn("Email no enviado:", err.message);
  }
}

// ─── HELPER: insertar notificación directamente (sin .select() que causa RLS conflict) ──

async function createNotification(data) {
  const { error } = await supabase
    .from('notifications')
    .insert(data);
  if (error) {
    console.error("Error creando notificación:", error.message);
    throw error;
  }
  return true;
}

// ─── HELPER: crear notificación + email en paralelo ───────────────────────────

async function createNotificationWithEmail(notifData, emailType, emailData) {
  const [result] = await Promise.allSettled([
    createNotification(notifData),
    sendEmail(notifData.user_email, emailType, emailData),
  ]);
  if (result.status === 'fulfilled') return result.value;
  throw result.reason;
}

// ══════════════════════════════════════════════════════════════════════════════
// NOTIFICATION SERVICE
// ══════════════════════════════════════════════════════════════════════════════

export const NotificationService = {
  
  // ==================== TASK NOTIFICATIONS ====================
  
  async taskApplication(userEmail, taskTitle, applicantName, taskId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'task_application',
        title: 'Nueva aplicación recibida',
        message: `${applicantName} ha aplicado a tu tarea "${taskTitle}"`,
        link: `/task/${taskId}`,
        task_id: taskId,
        task_title: taskTitle,
        from_user_name: applicantName,
        read: false,
      },
      'task_application',
      { task_title: taskTitle, applicant_name: applicantName, task_id: taskId }
    );
  },

  async applicationAccepted(userEmail, taskTitle, companyName, taskId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'application_accepted',
        title: '¡Aplicación aceptada!',
        message: `Tu aplicación a "${taskTitle}" ha sido aceptada por ${companyName}`,
        link: `/task/${taskId}`,
        task_id: taskId,
        task_title: taskTitle,
        from_user_name: companyName,
        read: false,
      },
      'application_accepted',
      { task_title: taskTitle, company_name: companyName, task_id: taskId }
    );
  },

  async applicationRejected(userEmail, taskTitle, companyName, taskId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'application_rejected',
        title: 'Aplicación no seleccionada',
        message: `Tu aplicación a "${taskTitle}" no fue seleccionada esta vez`,
        link: `/browse`,
        task_id: taskId,
        task_title: taskTitle,
        from_user_name: companyName,
        read: false,
      },
      'application_rejected',
      { task_title: taskTitle, company_name: companyName }
    );
  },

  async taskAssigned(userEmail, taskTitle, companyName, taskId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'task_assigned',
        title: 'Tarea asignada',
        message: `Has sido asignado a la tarea "${taskTitle}" por ${companyName}`,
        link: `/task/${taskId}`,
        task_id: taskId,
        task_title: taskTitle,
        from_user_name: companyName,
        read: false,
      },
      'task_assigned',
      { task_title: taskTitle, company_name: companyName, task_id: taskId }
    );
  },

  async taskCompleted(userEmail, taskTitle, performerName, taskId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'task_completed',
        title: 'Tarea completada',
        message: `${performerName} ha marcado la tarea "${taskTitle}" como completada`,
        link: `/task/${taskId}`,
        task_id: taskId,
        task_title: taskTitle,
        from_user_name: performerName,
        read: false,
      },
      'task_completed',
      { task_title: taskTitle, performer_name: performerName, task_id: taskId }
    );
  },

  async taskApproved(userEmail, taskTitle, companyName, taskId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'task_approved',
        title: '¡Trabajo aprobado!',
        message: `Tu trabajo en "${taskTitle}" ha sido aprobado por ${companyName}`,
        link: `/task/${taskId}`,
        task_id: taskId,
        task_title: taskTitle,
        from_user_name: companyName,
        read: false,
      },
      'task_approved',
      { task_title: taskTitle, company_name: companyName, task_id: taskId }
    );
  },

  // ==================== PAYMENT NOTIFICATIONS ====================

  async paymentReceived(userEmail, amount, taskTitle, transactionId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'payment_received',
        title: 'Pago recibido',
        message: `Has recibido $${amount} por completar "${taskTitle}"`,
        link: '/wallet',
        read: false,
      },
      'payment_received',
      { amount, task_title: taskTitle }
    );
  },

  async paymentSent(userEmail, amount, taskTitle, performerName, transactionId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'payment_sent',
        title: 'Pago enviado',
        message: `Has pagado $${amount} a ${performerName} por "${taskTitle}"`,
        link: '/wallet',
        read: false,
      },
      'payment_sent',
      { amount, task_title: taskTitle, performer_name: performerName }
    );
  },

  // ==================== MESSAGE NOTIFICATIONS ====================

  async newMessage(userEmail, senderName, messagePreview, conversationId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'new_message',
        title: `Nuevo mensaje de ${senderName}`,
        message: messagePreview.length > 100 ? messagePreview.substring(0, 100) + '...' : messagePreview,
        link: '/messages',
        from_user_name: senderName,
        read: false,
      },
      'new_message',
      { sender_name: senderName, message_preview: messagePreview.substring(0, 200) }
    );
  },

  // ==================== REVIEW NOTIFICATIONS ====================

  async newReview(userEmail, reviewerName, rating, taskTitle, reviewId) {
    return createNotification({
      user_email: userEmail,
      type: 'new_review',
      title: 'Nueva reseña recibida',
      message: `${reviewerName} te ha dado ${rating} estrellas por "${taskTitle}"`,
      link: '/profile',
      from_user_name: reviewerName,
      read: false,
    });
  },

  // ==================== DISPUTE NOTIFICATIONS ====================

  async disputeOpened(userEmail, openerName, taskTitle, disputeId) {
    return createNotificationWithEmail(
      {
        user_email: userEmail,
        type: 'dispute_opened',
        title: 'Disputa abierta',
        message: `${openerName} ha abierto una disputa sobre "${taskTitle}"`,
        link: '/support',
        from_user_name: openerName,
        read: false,
      },
      'dispute_opened',
      { opener_name: openerName, task_title: taskTitle }
    );
  },

  async disputeResolved(userEmail, taskTitle, resolution, disputeId) {
    return createNotification({
      user_email: userEmail,
      type: 'dispute_resolved',
      title: 'Disputa resuelta',
      message: `La disputa sobre "${taskTitle}" ha sido resuelta: ${resolution}`,
      link: '/support',
      read: false,
    });
  },

  // ==================== ACHIEVEMENT NOTIFICATIONS ====================

  async badgeEarned(userEmail, badgeName, badgeDescription) {
    return createNotification({
      user_email: userEmail,
      type: 'badge_earned',
      title: '¡Nueva insignia!',
      message: `Has ganado la insignia "${badgeName}": ${badgeDescription}`,
      link: '/profile',
      read: false,
    });
  },

  async levelUp(userEmail, newLevel, xpRequired) {
    return createNotification({
      user_email: userEmail,
      type: 'level_up',
      title: '¡Subiste de nivel!',
      message: `¡Felicidades! Has alcanzado el nivel ${newLevel}`,
      link: '/profile',
      read: false,
    });
  },

  // ==================== SYSTEM NOTIFICATIONS ====================

  async teamInvitation(inviteeEmail, companyName, inviterName, role, inviteLink = null) {
    return createNotificationWithEmail(
      {
        user_email: inviteeEmail,
        type: 'team_invitation',
        title: `Invitación al equipo de ${companyName}`,
        message: `${inviterName} te invitó a unirte al equipo de ${companyName} como ${role === 'admin' ? 'Administrador' : role === 'manager' ? 'Manager' : 'Colaborador'}. Revisa tus invitaciones para aceptar.`,
        link: inviteLink || '/invitations',
        read: false,
        created_at: new Date().toISOString(),
      },
      'team_invitation',
      { company_name: companyName, inviter_name: inviterName, role }
    );
  },

  async system(userEmail, title, message, link = null) {
    return createNotification({
      user_email: userEmail,
      type: 'system',
      title,
      message,
      link,
      read: false,
    });
  },

  // ==================== BULK OPERATIONS ====================

  async notifyMany(userEmails, notificationData) {
    const promises = userEmails.map(email => 
      createNotification({
        ...notificationData,
        user_email: email,
        read: false,
      })
    );
    return Promise.all(promises);
  },
};

export default NotificationService;