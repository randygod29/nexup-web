// supabase/functions/send-email/index.ts
// Edge Function para envío de emails transaccionales via Resend
//
// Variables de entorno requeridas (Supabase Dashboard → Settings → Edge Functions → Secrets):
//   RESEND_API_KEY   → re_xxxxxxxxxxxx  (obtenido en resend.com → API Keys)
//   FROM_EMAIL       → notificaciones@tudominio.com  (dominio verificado en Resend)
//   APP_URL          → https://tu-app.vercel.app  (URL base de la app)
//
// Tipos de email soportados (campo `type` en el body):
//   task_application      → empresa recibe aviso de nueva aplicación
//   application_accepted  → performer sabe que fue aceptado
//   application_rejected  → performer sabe que no fue seleccionado
//   payment_received      → performer recibe pago liberado
//   new_message           → usuario recibe aviso de mensaje nuevo
//   task_completed        → empresa recibe aviso de entrega del performer
//   task_approved         → performer sabe que su trabajo fue aprobado

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ─── HELPERS ───────────────────────────────────────────────────────────────────

function baseTemplate(content: string, preheader = ""): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NECSUP</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
  ${preheader ? `<span style="display:none;max-height:0;overflow:hidden;">${preheader}</span>` : ''}
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <!-- Logo / Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e40af,#7c3aed);border-radius:16px 16px 0 0;padding:28px 32px;text-align:center;">
              <span style="font-size:24px;font-weight:800;color:#fff;letter-spacing:-0.5px;">⚡ NECSUP</span>
              <p style="color:#bfdbfe;font-size:13px;margin:4px 0 0;">Tu plataforma de micro-tareas</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="background:#ffffff;border-radius:0 0 16px 16px;padding:32px;color:#1e293b;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 0;text-align:center;">
              <p style="color:#94a3b8;font-size:12px;margin:0;">
                © ${new Date().getFullYear()} NECSUP · Plataforma de micro-tareas<br/>
                <a href="${Deno.env.get("APP_URL") || ""}/notifications" style="color:#6366f1;text-decoration:none;">Gestionar notificaciones</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function btn(text: string, url: string, color = "#2563eb"): string {
  return `<a href="${url}" style="display:inline-block;background:${color};color:#fff;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;text-decoration:none;margin-top:20px;">${text}</a>`;
}

function highlight(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 0;font-size:14px;color:#64748b;">${label}</td>
    <td style="padding:8px 0;font-size:14px;font-weight:600;color:#1e293b;">${value}</td>
  </tr>`;
}

// ─── TEMPLATES ─────────────────────────────────────────────────────────────────

function templates(appUrl: string): Record<string, (d: Record<string, string>) => { subject: string; html: string }> {
  return {

    task_application: (d) => ({
      subject: `Nueva aplicación: ${d.task_title}`,
      html: baseTemplate(`
        <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;">📥 Nueva aplicación recibida</h2>
        <p style="color:#64748b;margin:0 0 24px;font-size:15px;">Alguien quiere trabajar en tu tarea.</p>
        <table cellpadding="0" cellspacing="0" style="width:100%;background:#f8fafc;border-radius:12px;padding:16px 20px;margin-bottom:8px;">
          <tbody>
            ${highlight("Tarea", d.task_title)}
            ${highlight("Performer", d.applicant_name)}
            ${highlight("Email", d.applicant_email)}
            ${d.proposed_amount ? highlight("Tarifa propuesta", `$${d.proposed_amount} MXN`) : ''}
          </tbody>
        </table>
        ${d.cover_letter ? `<div style="margin-top:16px;padding:16px;background:#f0f9ff;border-left:3px solid #3b82f6;border-radius:0 8px 8px 0;">
          <p style="font-size:13px;color:#64748b;margin:0 0 6px;font-weight:600;">CARTA DE PRESENTACIÓN</p>
          <p style="font-size:14px;color:#334155;margin:0;line-height:1.6;">${d.cover_letter}</p>
        </div>` : ''}
        ${btn("Ver aplicación →", `${appUrl}/task/${d.task_id}`)}
      `, `${d.applicant_name} quiere trabajar en "${d.task_title}"`),
    }),

    application_accepted: (d) => ({
      subject: `¡Tu aplicación fue aceptada! — ${d.task_title}`,
      html: baseTemplate(`
        <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#16a34a;">🎉 ¡Aplicación aceptada!</h2>
        <p style="color:#64748b;margin:0 0 24px;font-size:15px;">Fuiste seleccionado para esta tarea. ¡Es hora de ponerse a trabajar!</p>
        <table cellpadding="0" cellspacing="0" style="width:100%;background:#f0fdf4;border-radius:12px;padding:16px 20px;margin-bottom:8px;">
          <tbody>
            ${highlight("Tarea", d.task_title)}
            ${highlight("Empresa", d.company_name)}
            ${d.payment_amount ? highlight("Monto", `$${d.payment_amount} MXN`) : ''}
          </tbody>
        </table>
        <p style="font-size:14px;color:#334155;margin:16px 0 0;line-height:1.6;">
          Revisa los detalles de la tarea y coordina con la empresa para comenzar. Recuerda entregar tu trabajo antes de la fecha límite.
        </p>
        ${btn("Ver tarea →", `${appUrl}/task/${d.task_id}`, "#16a34a")}
      `, `¡Fuiste aceptado en "${d.task_title}"!`),
    }),

    application_rejected: (d) => ({
      subject: `Actualización de tu aplicación — ${d.task_title}`,
      html: baseTemplate(`
        <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;">Tu aplicación no fue seleccionada</h2>
        <p style="color:#64748b;margin:0 0 24px;font-size:15px;">La empresa eligió a otro performer para esta ocasión. ¡No te desanimes!</p>
        <table cellpadding="0" cellspacing="0" style="width:100%;background:#f8fafc;border-radius:12px;padding:16px 20px;">
          <tbody>
            ${highlight("Tarea", d.task_title)}
            ${highlight("Empresa", d.company_name)}
          </tbody>
        </table>
        <p style="font-size:14px;color:#334155;margin:20px 0 0;line-height:1.6;">
          Hay muchas otras oportunidades esperándote. Explora las tareas disponibles y sigue construyendo tu perfil.
        </p>
        ${btn("Explorar más tareas →", `${appUrl}/browse`)}
      `, `Tu aplicación a "${d.task_title}" no fue seleccionada`),
    }),

    payment_received: (d) => ({
      subject: `💰 Pago recibido: $${d.amount} MXN`,
      html: baseTemplate(`
        <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#16a34a;">💰 Pago recibido</h2>
        <p style="color:#64748b;margin:0 0 24px;font-size:15px;">Tu trabajo fue aprobado y el pago está disponible.</p>
        <table cellpadding="0" cellspacing="0" style="width:100%;background:#f0fdf4;border-radius:12px;padding:16px 20px;">
          <tbody>
            ${highlight("Monto", `$${d.amount} MXN`)}
            ${highlight("Por tarea", d.task_title)}
            ${highlight("Empresa", d.company_name)}
          </tbody>
        </table>
        <p style="font-size:14px;color:#334155;margin:20px 0 0;line-height:1.6;">
          El monto ya está disponible en tu balance. Puedes retirarlo en cualquier momento desde tu billetera.
        </p>
        ${btn("Ver mi billetera →", `${appUrl}/wallet`, "#16a34a")}
      `, `Recibiste $${d.amount} MXN por "${d.task_title}"`),
    }),

    new_message: (d) => ({
      subject: `Nuevo mensaje de ${d.sender_name}`,
      html: baseTemplate(`
        <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;">💬 Tienes un mensaje nuevo</h2>
        <p style="color:#64748b;margin:0 0 24px;font-size:15px;"><strong>${d.sender_name}</strong> te envió un mensaje.</p>
        <div style="padding:16px 20px;background:#f8fafc;border-radius:12px;border-left:3px solid #6366f1;">
          <p style="font-size:14px;color:#334155;margin:0;line-height:1.6;font-style:italic;">"${d.message_preview}"</p>
        </div>
        ${btn("Responder →", `${appUrl}/messages`, "#6366f1")}
      `, `${d.sender_name}: ${d.message_preview}`),
    }),

    task_completed: (d) => ({
      subject: `Entrega lista para revisar — ${d.task_title}`,
      html: baseTemplate(`
        <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;">📦 Trabajo entregado</h2>
        <p style="color:#64748b;margin:0 0 24px;font-size:15px;"><strong>${d.performer_name}</strong> ha marcado la tarea como completada.</p>
        <table cellpadding="0" cellspacing="0" style="width:100%;background:#f8fafc;border-radius:12px;padding:16px 20px;">
          <tbody>
            ${highlight("Tarea", d.task_title)}
            ${highlight("Performer", d.performer_name)}
          </tbody>
        </table>
        <p style="font-size:14px;color:#334155;margin:20px 0 0;line-height:1.6;">
          Revisa el trabajo entregado y apruébalo o solicita revisiones desde el detalle de la tarea.
        </p>
        ${btn("Revisar entrega →", `${appUrl}/task/${d.task_id}`)}
      `, `${d.performer_name} entregó "${d.task_title}"`),
    }),

    task_approved: (d) => ({
      subject: `¡Trabajo aprobado! — ${d.task_title}`,
      html: baseTemplate(`
        <h2 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#16a34a;">✅ ¡Trabajo aprobado!</h2>
        <p style="color:#64748b;margin:0 0 24px;font-size:15px;"><strong>${d.company_name}</strong> aprobó tu entrega.</p>
        <table cellpadding="0" cellspacing="0" style="width:100%;background:#f0fdf4;border-radius:12px;padding:16px 20px;">
          <tbody>
            ${highlight("Tarea", d.task_title)}
            ${highlight("Empresa", d.company_name)}
          </tbody>
        </table>
        <p style="font-size:14px;color:#334155;margin:20px 0 0;line-height:1.6;">
          El pago ha sido liberado a tu balance. ¡Excelente trabajo!
        </p>
        ${btn("Ver mi billetera →", `${appUrl}/wallet`, "#16a34a")}
      `, `¡Tu trabajo en "${d.task_title}" fue aprobado!`),
    }),

  };
}

// ─── HANDLER ───────────────────────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { to, type, data } = await req.json() as {
      to: string;
      type: string;
      data: Record<string, string>;
    };

    if (!to || !type) {
      return new Response(
        JSON.stringify({ error: "Faltan campos: to, type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resendKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("FROM_EMAIL") || "notificaciones@necsup.com";
    const appUrl = Deno.env.get("APP_URL") || "https://necsup.com";

    if (!resendKey) {
      console.error("RESEND_API_KEY no configurado");
      return new Response(
        JSON.stringify({ error: "Email no configurado en el servidor" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const templateFn = templates(appUrl)[type];
    if (!templateFn) {
      return new Response(
        JSON.stringify({ error: `Tipo de email desconocido: ${type}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { subject, html } = templateFn(data);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `NECSUP <${fromEmail}>`,
        to: [to],
        subject,
        html,
      }),
    });

    const resBody = await res.json();

    if (!res.ok) {
      console.error("Error de Resend:", resBody);
      return new Response(
        JSON.stringify({ error: "Error enviando email", detail: resBody }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, id: resBody.id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err) {
    console.error("Error en send-email:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});