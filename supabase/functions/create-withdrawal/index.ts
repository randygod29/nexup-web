// supabase/functions/create-withdrawal/index.ts
// Edge Function para procesar retiros de performers — versión final fusionada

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

const MIN_WITHDRAWAL = 50; // $50 MXN

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { performerEmail, amount } = await req.json();

    if (!performerEmail || !amount) {
      return new Response(
        JSON.stringify({ error: "Email y monto requeridos" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const numericAmount = parseFloat(amount);

    if (isNaN(numericAmount) || numericAmount < MIN_WITHDRAWAL) {
      return new Response(
        JSON.stringify({ error: `Mínimo de retiro: $${MIN_WITHDRAWAL} MXN` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 1. Obtener perfil del performer
    const { data: profile, error: profileError } = await supabase
      .from("performer_profiles")
      .select("id, stripe_account_id, stripe_payouts_enabled, stripe_verified, balance_available, balance_pending")
      .eq("user_email", performerEmail)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "Perfil no encontrado" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Verificar cuenta Stripe configurada y habilitada
    const isSimulated = profile.stripe_account_id?.startsWith("acct_simulated");
    if (!profile.stripe_account_id || isSimulated || (!profile.stripe_payouts_enabled && !profile.stripe_verified)) {
      return new Response(
        JSON.stringify({
          error: "Debes configurar y verificar tu cuenta de Stripe antes de retirar fondos.",
          needsSetup: true,
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Verificar balance disponible
    const currentBalance = profile.balance_available || 0;
    if (numericAmount > currentBalance) {
      return new Response(
        JSON.stringify({
          error: `Saldo insuficiente. Disponible: $${currentBalance.toFixed(2)} MXN`,
          availableBalance: currentBalance,
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Crear registro de retiro en BD (estado: processing)
    const { data: transaction, error: txError } = await supabase
      .from("transactions")
      .insert({
        type: "withdrawal",
        status: "processing",
        amount: numericAmount,
        currency: "MXN",
        payee_email: performerEmail,
        payer_email: "platform@necsup.com",
        withdrawal_method: "bank_transfer",
        description: "Retiro de fondos",
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (txError) {
      throw new Error("Error creando transacción: " + txError.message);
    }

    // 5. Crear Payout en Stripe desde la cuenta Connect del performer
    try {
      const payout = await stripe.payouts.create(
        {
          amount: Math.round(numericAmount * 100), // Stripe usa centavos
          currency: "mxn",
          metadata: {
            transaction_id: transaction.id,
            performer_email: performerEmail,
            platform: "necsup",
          },
        },
        {
          stripeAccount: profile.stripe_account_id,
        }
      );

      // 6. Actualizar transacción con ID de payout y fecha estimada
      await supabase
        .from("transactions")
        .update({
          stripe_payout_id: payout.id,
          estimated_arrival: new Date(payout.arrival_date * 1000).toISOString(),
          status: "processing",
        })
        .eq("id", transaction.id);

      // 7. Reducir balance disponible del performer
      await supabase
        .from("performer_profiles")
        .update({
          balance_available: Math.max(0, currentBalance - numericAmount),
        })
        .eq("user_email", performerEmail);

      // 8. Notificar al performer
      await supabase.from("notifications").insert({
        user_email: performerEmail,
        type: "withdrawal_processed",
        title: "Retiro procesado",
        message: `Tu retiro de $${numericAmount.toFixed(2)} MXN ha sido enviado. Llegará en 1-3 días hábiles.`,
        read: false,
        created_at: new Date().toISOString(),
      });

      return new Response(
        JSON.stringify({
          success: true,
          transactionId: transaction.id,
          payoutId: payout.id,
          amount: numericAmount,
          estimatedArrival: new Date(payout.arrival_date * 1000).toISOString(),
          status: payout.status,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );

    } catch (stripeError: any) {
      // Si Stripe falla, marcar la transacción como fallida con detalle del error
      await supabase
        .from("transactions")
        .update({
          status: "failed",
          failure_reason: stripeError.message,
          failed_at: new Date().toISOString(),
        })
        .eq("id", transaction.id);

      throw stripeError;
    }

  } catch (error) {
    console.error("Error en create-withdrawal:", error.message);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});