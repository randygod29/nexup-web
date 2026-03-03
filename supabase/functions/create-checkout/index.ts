// supabase/functions/create-checkout/index.ts
// Edge Function para crear sesión de pago con Stripe

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@13.10.0?target=deno";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") as string, {
  apiVersion: "2023-10-16",
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { 
      taskId, 
      taskTitle, 
      amount, 
      companyEmail, 
      performerEmail,
      performerStripeAccountId,
      successUrl,
      cancelUrl 
    } = await req.json();

    // Validar datos requeridos
    if (!taskId || !amount || !companyEmail || !performerEmail) {
      return new Response(
        JSON.stringify({ error: "Faltan datos requeridos" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calcular comisión de la plataforma (10%)
    const amountInCents = Math.round(amount * 100); // Stripe usa centavos
    const platformFee = Math.round(amountInCents * 0.10);

    // Crear sesión de Checkout
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: companyEmail,
      line_items: [
        {
          price_data: {
            currency: "mxn",
            product_data: {
              name: taskTitle || `Tarea #${taskId}`,
              description: `Pago por tarea en NECSUP`,
            },
            unit_amount: amountInCents,
          },
          quantity: 1,
        },
      ],
      metadata: {
        task_id: taskId,
        task_title: taskTitle,
        company_email: companyEmail,
        performer_email: performerEmail,
        platform_fee: platformFee.toString(),
      },
      success_url: successUrl || `${req.headers.get("origin")}/task?id=${taskId}&payment=success`,
      cancel_url: cancelUrl || `${req.headers.get("origin")}/task?id=${taskId}&payment=cancelled`,
    };

    // Si el performer tiene cuenta Connect, configurar transferencia automática
    if (performerStripeAccountId) {
      sessionParams.payment_intent_data = {
        application_fee_amount: platformFee,
        transfer_data: {
          destination: performerStripeAccountId,
        },
        // Capturar el pago pero retener la transferencia (escrow)
        capture_method: "automatic",
        metadata: {
          task_id: taskId,
          escrow: "true",
        },
      };
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    return new Response(
      JSON.stringify({ 
        sessionId: session.id, 
        url: session.url,
        amountTotal: amount,
        platformFee: platformFee / 100,
        performerAmount: (amountInCents - platformFee) / 100,
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );

  } catch (error) {
    console.error("Error creating checkout session:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});