// supabase/functions/send-email/index.ts
// Edge Function para envío de emails transaccionales via Resend
//
// Deploy: supabase functions deploy send-email --no-verify-jwt
//
// Secrets requeridos:
//   RESEND_API_KEY  → re_xxxx (de resend.com)
//   FROM_EMAIL      → onboarding@resend.dev (prueba) o tu dominio verificado
//   APP_URL         → https://nexsup.vercel.app

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const APP_URL = Deno.env.get("APP_URL") || "https://nexsup.vercel.app";
const FROM_EMAIL = Deno.env.get("FROM_EMAIL") || "onboarding@resend.dev";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ============================================================
// HTML BASE TEMPLATE
// ============================================================
function baseTemplate(content: string, previewText: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${previewText}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:32px 40px;text-align:center;">
            <span style="font-size:28px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">NEC<span style="color:#93c5fd;">SUP</span></span>
            <p style="color:#bfdbfe;margin:6px 0 0;font-size:13px;">La plataforma de micro-tareas</p>
          </td>
        </tr>
        <!-- Content -->
        <tr>
          <td style="padding:40px;">
            ${content}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;padding:24px 40px;border-top:1px solid #e2e8f0;text-align:center;">
            <p style="color:#94a3b8;font-size:12px;margin:0;">
              &copy; 2026 NECSUP &middot; <a href="${APP_URL}" style="color:#3b82f6;text-decoration:none;">nexsup.vercel.app</a>
            </p>
            <p style="color:#cbd5e1;font-size:11px;margin:8px 0 0;">
              Recibiste este email porque tienes una cuenta en NECSUP.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function ctaButton(text: string, url: string): string {
  return `<div style="text-align:center;margin:28px 0;">
    <a href="${url}" style="display:inline-block;background:#2563eb;color:#ffffff;font-weight:600;font-size:15px;padding:14px 32px;border-radius:10px;text-decoration:none;">
      ${text}
    </a>
  </div>`;
}

function infoBox(content: string, color = "#eff6ff", border = "#3b82f6"): string {
  return `<div style="background:${color};border-left:4px solid ${border};border-radius:8px;padding:16px 20px;margin:20px 0;">
    ${content}
  </div>`;
}

// ============================================================
// EMAIL TEMPLATES
// Keys son snake_case para coincidir con NotificationService
// ============================================================

const templates: Record<string, (d: Record<string, string>) => { subject: string; html: string }> = {

  // 1. Nueva aplicación recibida (→ empresa)
  task_application: (d) => ({
    subject: `Nueva aplicación: ${d.task_title || "tu tarea"}`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">Nueva aplicación recibida 📩</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Alguien está interesado en tu tarea.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#1e40af;font-size:15px;">${d.task_title || ""}</p>
        <p style="margin:6px 0 0;color:#3b82f6;font-size:14px;">Aplicante: <strong>${d.applicant_name || ""}</strong></p>
      `)}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        <strong>${d.applicant_name || "Un performer"}</strong> acaba de aplicar a tu tarea. Revisa su perfil y carta de presentación para decidir si es el candidato ideal.
      </p>
      ${ctaButton("Ver aplicación", `${APP_URL}/task/${d.task_id || ""}`)}
    `, `Nueva aplicación de ${d.applicant_name || "un performer"}`),
  }),

  // 2. Aplicación aceptada (→ performer)
  application_accepted: (d) => ({
    subject: `¡Tu aplicación fue aceptada! 🎉`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">¡Felicidades, fuiste seleccionado! 🎉</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Tu aplicación ha sido aceptada.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#166534;font-size:15px;">${d.task_title || ""}</p>
        <p style="margin:6px 0 0;color:#16a34a;font-size:14px;">Empresa: <strong>${d.company_name || ""}</strong></p>
      `, "#f0fdf4", "#22c55e")}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        <strong>${d.company_name || "La empresa"}</strong> ha seleccionado tu aplicación. Ya puedes acceder a los detalles completos de la tarea y comenzar a trabajar.
      </p>
      ${ctaButton("Ver tarea asignada", `${APP_URL}/task/${d.task_id || ""}`)}
    `, "Tu aplicación fue aceptada"),
  }),

  // 3. Aplicación rechazada (→ performer)
  application_rejected: (d) => ({
    subject: `Actualización sobre tu aplicación`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">Gracias por tu interés</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Hay más oportunidades esperándote.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#92400e;font-size:15px;">${d.task_title || ""}</p>
        <p style="margin:6px 0 0;color:#b45309;font-size:14px;">Empresa: <strong>${d.company_name || ""}</strong></p>
      `, "#fffbeb", "#f59e0b")}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        Esta vez <strong>${d.company_name || "la empresa"}</strong> optó por otro candidato. No te desanimes — hay muchas otras tareas disponibles que pueden ser perfectas para ti.
      </p>
      ${ctaButton("Explorar más tareas", `${APP_URL}/browse`)}
    `, "Actualización sobre tu aplicación"),
  }),

  // 4. Tarea asignada (→ performer)
  task_assigned: (d) => ({
    subject: `Te asignaron una tarea: ${d.task_title || ""}`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">¡Tarea asignada! 🎯</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Una empresa te ha asignado una nueva tarea.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#1e40af;font-size:15px;">${d.task_title || ""}</p>
        <p style="margin:6px 0 0;color:#3b82f6;font-size:14px;">Empresa: <strong>${d.company_name || ""}</strong></p>
      `)}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        <strong>${d.company_name || "La empresa"}</strong> te ha asignado esta tarea. Revisa los detalles y empieza a trabajar.
      </p>
      ${ctaButton("Ver tarea", `${APP_URL}/task/${d.task_id || ""}`)}
    `, `Tarea asignada: ${d.task_title || ""}`),
  }),

  // 5. Trabajo aprobado (→ performer)
  task_approved: (d) => ({
    subject: `¡Tu trabajo fue aprobado! 💰`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">¡Trabajo aprobado y pago en camino! 💰</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Excelente trabajo completado.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#166534;font-size:15px;">${d.task_title || ""}</p>
        <p style="margin:6px 0 0;color:#16a34a;font-size:14px;">Empresa: <strong>${d.company_name || ""}</strong></p>
      `, "#f0fdf4", "#22c55e")}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        <strong>${d.company_name || "La empresa"}</strong> ha aprobado tu entrega. El pago ha sido procesado y estará disponible en tu billetera.
      </p>
      ${ctaButton("Ver mi billetera", `${APP_URL}/wallet`)}
    `, "Tu trabajo fue aprobado"),
  }),

  // 6. Tarea completada / entrega lista (→ empresa)
  task_completed: (d) => ({
    subject: `Entrega lista para revisar: ${d.task_title || ""}`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">Entrega lista para revisión 📋</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Tu performer ha subido el trabajo.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#1e40af;font-size:15px;">${d.task_title || ""}</p>
        <p style="margin:6px 0 0;color:#3b82f6;font-size:14px;">Performer: <strong>${d.performer_name || ""}</strong></p>
      `)}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        <strong>${d.performer_name || "El performer"}</strong> ha marcado la tarea como completada y subió la entrega. Revísala y apruébala para liberar el pago.
      </p>
      ${ctaButton("Revisar entrega", `${APP_URL}/task/${d.task_id || ""}`)}
    `, `Entrega lista: ${d.task_title || ""}`),
  }),

  // 7. Pago recibido (→ performer)
  payment_received: (d) => ({
    subject: `Pago recibido: $${d.amount || ""}`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">¡Pago recibido! 💵</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Se ha acreditado un pago en tu billetera.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#166534;font-size:15px;">${d.task_title || "Tarea completada"}</p>
        ${d.amount ? `<p style="margin:6px 0 0;color:#15803d;font-size:18px;font-weight:700;">$${d.amount}</p>` : ""}
      `, "#f0fdf4", "#22c55e")}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        Los fondos están disponibles en tu billetera. Puedes retirarlos a tu cuenta bancaria cuando quieras.
      </p>
      ${ctaButton("Ver mi billetera", `${APP_URL}/wallet`)}
    `, `Pago recibido: $${d.amount || ""}`),
  }),

  // 8. Nuevo mensaje (→ destinatario)
  new_message: (d) => ({
    subject: `Nuevo mensaje de ${d.sender_name || "alguien"}`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">Tienes un nuevo mensaje 💬</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Alguien te escribió en NECSUP.</p>
      ${infoBox(`
        <p style="margin:0;color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;">De</p>
        <p style="margin:4px 0 0;font-weight:600;color:#1e40af;font-size:15px;">${d.sender_name || ""}</p>
        ${d.message_preview ? `<p style="margin:10px 0 0;color:#374151;font-size:14px;font-style:italic;">"${d.message_preview.substring(0, 100)}"</p>` : ""}
      `)}
      ${ctaButton("Responder mensaje", `${APP_URL}/messages`)}
    `, `Mensaje de ${d.sender_name || "alguien"}`),
  }),

  // 9. Disputa abierta (→ usuario afectado)
  dispute_opened: (d) => ({
    subject: `Se abrió una disputa sobre tu tarea`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">Disputa abierta ⚠️</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Se ha iniciado una disputa sobre una de tus tareas.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#92400e;font-size:15px;">${d.task_title || ""}</p>
        <p style="margin:6px 0 0;color:#b45309;font-size:14px;">Abierta por: <strong>${d.opener_name || ""}</strong></p>
      `, "#fffbeb", "#f59e0b")}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        Revisa los detalles de la disputa y responde lo antes posible para resolverla.
      </p>
      ${ctaButton("Ver disputa", `${APP_URL}/support`)}
    `, "Disputa abierta en tu tarea"),
  }),

  // 10. Invitación a equipo (→ invitado)
  team_invitation: (d) => ({
    subject: `Te invitaron al equipo de ${d.company_name || "una empresa"}`,
    html: baseTemplate(`
      <h2 style="color:#1e293b;font-size:22px;margin:0 0 8px;">Invitación al equipo 🤝</h2>
      <p style="color:#64748b;font-size:15px;margin:0 0 24px;">Te han invitado a colaborar.</p>
      ${infoBox(`
        <p style="margin:0;font-weight:600;color:#1e40af;font-size:15px;">${d.company_name || ""}</p>
        <p style="margin:6px 0 0;color:#3b82f6;font-size:14px;">Invitado por: <strong>${d.inviter_name || ""}</strong></p>
        <p style="margin:6px 0 0;color:#3b82f6;font-size:14px;">Rol: <strong>${d.role || ""}</strong></p>
      `)}
      <p style="color:#475569;font-size:14px;line-height:1.7;">
        <strong>${d.inviter_name || "Alguien"}</strong> te invitó a unirte al equipo de <strong>${d.company_name || "una empresa"}</strong>. Acepta la invitación para empezar a colaborar.
      </p>
      ${ctaButton("Ver invitación", `${APP_URL}/invitations`)}
    `, `Invitación de ${d.company_name || "una empresa"}`),
  }),
};

// ============================================================
// MAIN HANDLER
// ============================================================
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { type, to, data } = await req.json();

    if (!type || !to) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: type, to" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!RESEND_API_KEY) {
      return new Response(
        JSON.stringify({ error: "RESEND_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const templateFn = templates[type];
    if (!templateFn) {
      // Tipo desconocido — no es error fatal, simplemente no enviamos email
      return new Response(
        JSON.stringify({ success: true, skipped: true, reason: `No template for type: ${type}` }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { subject, html } = templateFn(data || {});

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: `NECSUP <${FROM_EMAIL}>`,
        to,
        subject,
        html,
      }),
    });

    const result = await res.json();

    if (!res.ok) {
      console.error("Resend error:", result);
      return new Response(
        JSON.stringify({ error: result }),
        { status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, id: result.id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err) {
    console.error("send-email error:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});