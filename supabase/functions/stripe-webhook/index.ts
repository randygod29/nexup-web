// supabase/functions/stripe-webhook/index.ts
// Edge Function que recibe eventos de Stripe y actualiza la base de datos
//
// Eventos manejados:
//   checkout.session.completed   → pago exitoso → task: payment_status=in_escrow
//   checkout.session.expired     → sesión expirada (sin acción necesaria)
//   charge.refunded              → reembolso → task: payment_status=refunded
//
// Variables de entorno requeridas (en Supabase Dashboard → Edge Functions → Secrets):
//   STRIPE_SECRET_KEY           → sk_live_... o sk_test_...
//   STRIPE_WEBHOOK_SECRET       → whsec_... (obtenido al registrar el webhook en Stripe)
//   SUPABASE_URL                → https://xxxx.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY   → eyJh... (service_role, no anon)

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@13.10.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") as string, {
  apiVersion: "2023-10-16",
});

// Usar service_role para bypassear RLS en updates del webhook
const supabase = createClient(
  Deno.env.get("SUPABASE_URL") as string,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string,
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const signature = req.headers.get("stripe-signature");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

  if (!signature || !webhookSecret) {
    console.error("Missing stripe-signature or STRIPE_WEBHOOK_SECRET");
    return new Response(
      JSON.stringify({ error: "Webhook secret no configurado" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  let event: Stripe.Event;

  try {
    const body = await req.text();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("Error verificando webhook:", err.message);
    return new Response(
      JSON.stringify({ error: `Webhook verification failed: ${err.message}` }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  console.log(`Evento recibido: ${event.type}`);

  try {
    switch (event.type) {

      // ================================================================
      // PAGO COMPLETADO → poner fondos en escrow
      // ================================================================
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const metadata = session.metadata || {};
        const taskId = metadata.task_id;
        const companyEmail = metadata.company_email;
        const performerEmail = metadata.performer_email;
        const amount = session.amount_total ? session.amount_total / 100 : 0;
        const platformFee = metadata.platform_fee ? parseInt(metadata.platform_fee) / 100 : 0;
        const performerAmount = amount - platformFee;

        if (!taskId) {
          console.error("checkout.session.completed: sin task_id en metadata");
          break;
        }

        // 1. Actualizar tarea
        const { error: taskError } = await supabase
          .from("tasks")
          .update({
            payment_status: "in_escrow",
            paid_at: new Date().toISOString(),
            stripe_session_id: session.id,
            stripe_payment_intent_id: typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent?.id || null,
          })
          .eq("id", taskId);

        if (taskError) {
          console.error("Error actualizando tarea:", taskError.message);
        } else {
          console.log(`Tarea ${taskId} actualizada: payment_status=in_escrow`);
        }

        // 2. Crear transacción — upsert por stripe_session_id para evitar duplicados
        // (el frontend puede haberla creado primero como fallback)
        const { error: txError } = await supabase
          .from("transactions")
          .upsert({
            payer_email: companyEmail,
            payee_email: performerEmail || null,
            user_email: companyEmail,
            type: "payment",
            amount: amount,
            platform_fee: platformFee,
            performer_amount: performerAmount,
            status: "completed",
            escrow_status: "held",
            task_id: taskId,
            task_title: metadata.task_title || null,
            description: `Pago por tarea "${metadata.task_title || taskId}"`,
            stripe_session_id: session.id,
            stripe_payment_intent_id: typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent?.id || null,
            created_at: new Date().toISOString(),
          }, {
            onConflict: "stripe_session_id",
            ignoreDuplicates: true,
          });

        if (txError) {
          console.warn("Error creando transacción (puede ser duplicado):", txError.message);
        } else {
          console.log(`Transacción creada para tarea ${taskId}`);
        }

        // 3. Incrementar balance_pending del performer (fondos en escrow)
        if (performerEmail) {
          const { data: perfProfiles } = await supabase
            .from("performer_profiles")
            .select("id, balance_pending")
            .eq("user_email", performerEmail)
            .limit(1);

          if (perfProfiles?.[0]) {
            await supabase
              .from("performer_profiles")
              .update({
                balance_pending: (perfProfiles[0].balance_pending || 0) + performerAmount,
              })
              .eq("id", perfProfiles[0].id)
              .then(({ error }) => {
                if (error) console.warn("Error actualizando balance_pending:", error.message);
                else console.log(`balance_pending de ${performerEmail} incrementado en ${performerAmount}`);
              });
          }
        }

        // 4. Notificación al performer (si tiene email)
        if (performerEmail) {
          await supabase.from("notifications").insert({
            user_email: performerEmail,
            type: "payment_received",
            title: "Pago en escrow",
            message: `La empresa realizó el pago por "${metadata.task_title}". Los fondos (${performerAmount} MXN) están retenidos hasta que apruebes la entrega.`,
            task_id: taskId,
            read: false,
            created_at: new Date().toISOString(),
          }).then(({ error }) => {
            if (error) console.warn("Error creando notificación performer:", error.message);
          });
        }

        // 5. Notificación a la empresa
        if (companyEmail) {
          await supabase.from("notifications").insert({
            user_email: companyEmail,
            type: "payment_confirmed",
            title: "Pago confirmado",
            message: `Tu pago de ${amount} MXN por "${metadata.task_title}" fue procesado. Los fondos están en escrow.`,
            task_id: taskId,
            read: false,
            created_at: new Date().toISOString(),
          }).then(({ error }) => {
            if (error) console.warn("Error creando notificación empresa:", error.message);
          });
        }

        break;
      }

      // ================================================================
      // REEMBOLSO → marcar tarea como refunded
      // ================================================================
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId = typeof charge.payment_intent === "string"
          ? charge.payment_intent
          : charge.payment_intent?.id;

        if (!paymentIntentId) break;

        // Buscar la tarea por payment_intent_id
        const { data: tasks, error: findError } = await supabase
          .from("tasks")
          .select("id, title, created_by, assigned_to, payment_amount")
          .eq("stripe_payment_intent_id", paymentIntentId)
          .limit(1);

        if (findError || !tasks?.length) {
          console.warn("No se encontró tarea para el reembolso:", paymentIntentId);
          break;
        }

        const task = tasks[0];

        await supabase
          .from("tasks")
          .update({ payment_status: "refunded" })
          .eq("id", task.id);

        // Notificar a la empresa
        if (task.created_by) {
          await supabase.from("notifications").insert({
            user_email: task.created_by,
            type: "payment_refunded",
            title: "Pago reembolsado",
            message: `El pago por "${task.title}" fue reembolsado a tu tarjeta.`,
            task_id: task.id,
            read: false,
            created_at: new Date().toISOString(),
          });
        }

        console.log(`Tarea ${task.id} marcada como reembolsada`);
        break;
      }

      // ================================================================
      // SESIÓN EXPIRADA → no requiere acción
      // ================================================================
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.log(`Sesión expirada: ${session.id} — tarea: ${session.metadata?.task_id || "sin id"}`);
        break;
      }

      default:
        console.log(`Evento no manejado: ${event.type}`);
    }

  } catch (err) {
    console.error("Error procesando evento:", err.message);
    // Devolvemos 200 de todas formas para que Stripe no reintente indefinidamente
    // Los errores están en los logs de Supabase
  }

  return new Response(
    JSON.stringify({ received: true, type: event.type }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});