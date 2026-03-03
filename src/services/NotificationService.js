import { base44 } from "@/api/base44Client";
import { supabase } from "@/api/base44Client";

/**
 * NotificationService - Utility to create notifications throughout the app
 * Creates both in-app notifications (DB) and email notifications (Edge Function).
 * If email fails, in-app notification still succeeds.
 */

// ─── EMAIL HELPER ─────────────────────────────────────────────────────────────

async function sendEmail(to, type, data) {
  try {
    const { error } = await supabase.functions.invoke("send-email", {
      body: { to, type, data },
    });
    if (error) console.warn("Email no enviado:", error.message);
  } catch (err) {
    console.warn("Error llamando send-email:", err.message);
  }
}

export const NotificationService = {
  
  // ==================== TASK NOTIFICATIONS ====================
  
  /**
   * Notify company owner when someone applies to their task
   */
  async taskApplication(userEmail, taskTitle, applicantName, taskId, extraData = {}) {
    // Email
    sendEmail(userEmail, "task_application", {
      task_title: taskTitle,
      applicant_name: applicantName,
      applicant_email: extraData.applicantEmail || '',
      task_id: taskId,
      cover_letter: extraData.coverLetter || '',
      proposed_amount: extraData.proposedAmount ? String(extraData.proposedAmount) : '',
    });
    // In-app
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'task_application',
      title: 'Nueva aplicación recibida',
      message: `${applicantName} ha aplicado a tu tarea "${taskTitle}"`,
      link: `/task/${taskId}`,
      task_id: taskId,
      task_title: taskTitle,
      from_user_name: applicantName,
      read: false,
    });
  },

  /**
   * Notify performer when their application is accepted
   */
  async applicationAccepted(userEmail, taskTitle, companyName, taskId, extraData = {}) {
    // Email
    sendEmail(userEmail, "application_accepted", {
      task_title: taskTitle,
      company_name: companyName,
      task_id: taskId,
      payment_amount: extraData.paymentAmount ? String(extraData.paymentAmount) : '',
    });
    // In-app
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'application_accepted',
      title: '¡Aplicación aceptada!',
      message: `Tu aplicación a "${taskTitle}" ha sido aceptada por ${companyName}`,
      link: `/task/${taskId}`,
      task_id: taskId,
      task_title: taskTitle,
      from_user_name: companyName,
      read: false,
    });
  },

  /**
   * Notify performer when their application is rejected
   */
  async applicationRejected(userEmail, taskTitle, companyName, taskId) {
    // Email
    sendEmail(userEmail, "application_rejected", {
      task_title: taskTitle,
      company_name: companyName,
      task_id: taskId,
    });
    // In-app
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'application_rejected',
      title: 'Aplicación no seleccionada',
      message: `Tu aplicación a "${taskTitle}" no fue seleccionada esta vez`,
      link: `/browse`,
      task_id: taskId,
      task_title: taskTitle,
      from_user_name: companyName,
      read: false,
    });
  },

  /**
   * Notify performer when they are assigned to a task
   */
  async taskAssigned(userEmail, taskTitle, companyName, taskId) {
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'task_assigned',
      title: 'Tarea asignada',
      message: `Has sido asignado a la tarea "${taskTitle}" por ${companyName}`,
      link: `/task/${taskId}`,
      task_id: taskId,
      task_title: taskTitle,
      from_user_name: companyName,
      read: false,
    });
  },

  /**
   * Notify company when a task is marked as completed
   */
  async taskCompleted(userEmail, taskTitle, performerName, taskId) {
    // Email
    sendEmail(userEmail, "task_completed", {
      task_title: taskTitle,
      performer_name: performerName,
      task_id: taskId,
    });
    // In-app
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'task_completed',
      title: 'Tarea completada',
      message: `${performerName} ha marcado la tarea "${taskTitle}" como completada`,
      link: `/task/${taskId}`,
      task_id: taskId,
      task_title: taskTitle,
      from_user_name: performerName,
      read: false,
    });
  },

  /**
   * Notify performer when their work is approved
   */
  async taskApproved(userEmail, taskTitle, companyName, taskId) {
    // Email
    sendEmail(userEmail, "task_approved", {
      task_title: taskTitle,
      company_name: companyName,
      task_id: taskId,
    });
    // In-app
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'task_approved',
      title: '¡Trabajo aprobado!',
      message: `Tu trabajo en "${taskTitle}" ha sido aprobado por ${companyName}`,
      link: `/task/${taskId}`,
      task_id: taskId,
      task_title: taskTitle,
      from_user_name: companyName,
      read: false,
    });
  },

  // ==================== PAYMENT NOTIFICATIONS ====================

  /**
   * Notify performer when payment is received
   */
  async paymentReceived(userEmail, amount, taskTitle, transactionId, extraData = {}) {
    // Email
    sendEmail(userEmail, "payment_received", {
      amount: String(amount),
      task_title: taskTitle,
      company_name: extraData.companyName || '',
    });
    // In-app
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'payment_received',
      title: 'Pago recibido',
      message: `Has recibido $${amount} por completar "${taskTitle}"`,
      link: '/wallet',
      read: false,
    });
  },

  /**
   * Notify company when payment is sent
   */
  async paymentSent(userEmail, amount, taskTitle, performerName, transactionId) {
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'payment_sent',
      title: 'Pago enviado',
      message: `Has pagado $${amount} a ${performerName} por "${taskTitle}"`,
      link: '/wallet',
      read: false,
    });
  },

  // ==================== MESSAGE NOTIFICATIONS ====================

  /**
   * Notify user of new message
   */
  async newMessage(userEmail, senderName, messagePreview, conversationId) {
    // Email
    sendEmail(userEmail, "new_message", {
      sender_name: senderName,
      message_preview: messagePreview.length > 120 ? messagePreview.substring(0, 120) + '...' : messagePreview,
    });
    // In-app
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'new_message',
      title: `Nuevo mensaje de ${senderName}`,
      message: messagePreview.length > 100 ? messagePreview.substring(0, 100) + '...' : messagePreview,
      link: '/messages',
      from_user_name: senderName,
      read: false,
    });
  },

  // ==================== REVIEW NOTIFICATIONS ====================

  /**
   * Notify user of new review
   */
  async newReview(userEmail, reviewerName, rating, taskTitle, reviewId) {
    return base44.entities.Notification.create({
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

  /**
   * Notify user when a dispute is opened against them
   */
  async disputeOpened(userEmail, openerName, taskTitle, disputeId) {
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'dispute_opened',
      title: 'Disputa abierta',
      message: `${openerName} ha abierto una disputa sobre "${taskTitle}"`,
      link: '/support',
      from_user_name: openerName,
      read: false,
    });
  },

  /**
   * Notify user when dispute is resolved
   */
  async disputeResolved(userEmail, taskTitle, resolution, disputeId) {
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'dispute_resolved',
      title: 'Disputa resuelta',
      message: `La disputa sobre "${taskTitle}" ha sido resuelta: ${resolution}`,
      link: '/support',
      read: false,
    });
  },

  // ==================== ACHIEVEMENT NOTIFICATIONS ====================

  /**
   * Notify user when they earn a badge
   */
  async badgeEarned(userEmail, badgeName, badgeDescription) {
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'badge_earned',
      title: '¡Nueva insignia!',
      message: `Has ganado la insignia "${badgeName}": ${badgeDescription}`,
      link: '/profile',
      read: false,
    });
  },

  /**
   * Notify user when they level up
   */
  async levelUp(userEmail, newLevel, xpRequired) {
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'level_up',
      title: '¡Subiste de nivel!',
      message: `¡Felicidades! Has alcanzado el nivel ${newLevel}`,
      link: '/profile',
      read: false,
    });
  },

  // ==================== SYSTEM NOTIFICATIONS ====================

  /**
   * Invitación a equipo de empresa
   */
  async teamInvitation(inviteeEmail, companyName, inviterName, role, inviteLink = null) {
    return base44.entities.Notification.create({
      user_email: inviteeEmail,
      type: 'team_invitation',
      title: `Invitación al equipo de ${companyName}`,
      message: `${inviterName} te invitó a unirte al equipo de ${companyName} como ${role === 'admin' ? 'Administrador' : role === 'manager' ? 'Manager' : 'Colaborador'}. Revisa tus invitaciones para aceptar.`,
      link: inviteLink || '/invitations',
      read: false,
      created_at: new Date().toISOString(),
    });
  },

  /**
   * Send a system notification
   */
  async system(userEmail, title, message, link = null) {
    return base44.entities.Notification.create({
      user_email: userEmail,
      type: 'system',
      title,
      message,
      link,
      read: false,
    });
  },

  // ==================== BULK OPERATIONS ====================

  /**
   * Send notification to multiple users
   */
  async notifyMany(userEmails, notificationData) {
    const promises = userEmails.map(email => 
      base44.entities.Notification.create({
        ...notificationData,
        user_email: email,
        read: false,
      })
    );
    return Promise.all(promises);
  },
};

export default NotificationService;