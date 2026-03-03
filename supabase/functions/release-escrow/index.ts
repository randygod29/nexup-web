// supabase/functions/release-escrow/index.ts
// Edge Function para liberar fondos del escrow al performer — versión final fusionada

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@13.10.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") as string, {
  apiVersion: "2023-10-16",
});

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") as string,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string,
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { taskId, approverEmail } = await req.json();

    if (!taskId) {
      return new Response(
        JSON.stringify({ error: "taskId es requerido" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 1. Obtener la transacción en escrow para esta tarea
    const { data: transaction, error: txError } = await supabase
      .from("transactions")
      .select("*")
      .eq("task_id", taskId)
      .eq("type", "payment")
      .eq("escrow_status", "held")
      .single();

    if (txError || !transaction) {
      // Puede que ya fue liberado (doble clic, retry) — devolver éxito silencioso
      console.log(`No se encontró transacción en escrow para tarea ${taskId} — puede ya estar liberada`);
      return new Response(
        JSON.stringify({ success: true, alreadyReleased: true }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const performerEmail = transaction.payee_email;
    const performerAmount = transaction.performer_amount || transaction.amount;

    // 2. Obtener perfil del performer para balances y cuenta Stripe
    const { data: performerProfile } = await supabase
      .from("performer_profiles")
      .select("id, stripe_account_id, stripe_verified, stripe_payouts_enabled, balance_pending, balance_available, total_earned")
      .eq("user_email", performerEmail)
      .single();

    let stripeTransferId: string | null = null;

    // 3. Si el performer tiene cuenta Connect verificada → Transfer real en Stripe
    const stripeAccountId = performerProfile?.stripe_account_id;
    const isSimulated = stripeAccountId?.startsWith("acct_simulated");
    const isVerified = performerProfile?.stripe_verified || performerProfile?.stripe_payouts_enabled;

    if (stripeAccountId && !isSimulated && isVerified) {
      try {
        const amountInCents = Math.round(performerAmount * 100);

        const transfer = await stripe.transfers.create({
          amount: amountInCents,
          currency: "mxn",
          destination: stripeAccountId,
          transfer_group: taskId,
          metadata: {
            task_id: taskId,
            task_title: transaction.task_title || "",
            approver_email: approverEmail || "",
            performer_email: performerEmail,
          },
        });

        stripeTransferId = transfer.id;
        console.log(`Transfer creado: ${transfer.id} → ${stripeAccountId} (${performerAmount} MXN)`);
      } catch (transferErr: any) {
        // Transfer falló — registrar en log pero continuar liberando en BD
        // El admin puede procesar manualmente
        console.error(`Transfer Stripe falló para tarea ${taskId}:`, transferErr.message);
      }
    }

    const now = new Date().toISOString();

    // 4. Actualizar transacción: escrow liberado
    await supabase
      .from("transactions")
      .update({
        escrow_status: "released",
        escrow_released_at: now,
        released_at: now,
        paid_out: !!stripeTransferId, // true solo si el transfer se completó
        stripe_transfer_id: stripeTransferId,
      })
      .eq("id", transaction.id);

    // 5. Actualizar tarea
    await supabase
      .from("tasks")
      .update({
        payment_status: "released",
        escrow_released_at: now,
        released_at: now,
        stripe_transfer_id: stripeTransferId,
      })
      .eq("id", taskId);

    // 6. Actualizar balances del performer
    if (performerProfile) {
      await supabase
        .from("performer_profiles")
        .update({
          balance_pending: Math.max(0, (performerProfile.balance_pending || 0) - performerAmount),
          balance_available: (performerProfile.balance_available || 0) + performerAmount,
          total_earned: (performerProfile.total_earned || 0) + performerAmount,
        })
        .eq("user_email", performerEmail);
    }

    // 7. Notificar al performer
    await supabase.from("notifications").insert({
      user_email: performerEmail,
      type: "payment_released",
      title: "¡Pago liberado!",
      message: `Se han liberado $${performerAmount} MXN por la tarea "${transaction.task_title}".${
        stripeTransferId
          ? " Los fondos fueron transferidos a tu cuenta de Stripe."
          : " Contacta a soporte para coordinar el pago."
      }`,
      task_id: taskId,
      read: false,
      created_at: now,
    });

    return new Response(
      JSON.stringify({
        success: true,
        amountReleased: performerAmount,
        performerEmail,
        stripeTransferId,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error en release-escrow:", error.message);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});