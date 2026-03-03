// supabase/functions/create-connect-account/index.ts
// Edge Function para onboarding de performers en Stripe Connect — versión final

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
    const {
      performerEmail,
      accountType = "individual", // 'individual' o 'business'
      returnUrl,
      refreshUrl,
    } = await req.json();

    if (!performerEmail) {
      return new Response(
        JSON.stringify({ error: "Email del performer requerido" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Usar origin del request como base URL — no requiere variable de entorno adicional
    const origin = req.headers.get("origin") || "https://necsup.com";

    // Obtener perfil del performer
    const { data: profile } = await supabase
      .from("performer_profiles")
      .select("id, stripe_account_id, stripe_verified")
      .eq("user_email", performerEmail)
      .single();

    let accountId = profile?.stripe_account_id;

    // Detectar IDs simulados de desarrollo y tratarlos como inexistentes
    const isSimulated = accountId?.startsWith("acct_simulated");

    if (!accountId || isSimulated) {
      // Crear cuenta Connect nueva en Stripe
      const account = await stripe.accounts.create({
        type: "express",
        country: "MX",
        email: performerEmail,
        business_type: accountType === "business" ? "company" : "individual",
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: {
          platform: "necsup",
          performer_email: performerEmail,
        },
      });

      accountId = account.id;

      // Guardar en BD — stripe_verified: false hasta completar onboarding
      await supabase
        .from("performer_profiles")
        .update({
          stripe_account_id: accountId,
          stripe_account_type: accountType,
          stripe_verified: false,
          stripe_setup_started: new Date().toISOString(),
        })
        .eq("user_email", performerEmail);

      console.log(`Cuenta Connect creada: ${accountId} para ${performerEmail}`);
    } else {
      // Cuenta existente — verificar estado real en Stripe antes de generar link
      try {
        const account = await stripe.accounts.retrieve(accountId);
        const isVerified =
          account.details_submitted &&
          account.charges_enabled &&
          account.payouts_enabled;

        if (isVerified) {
          // Sincronizar estado en BD si no estaba marcada como verificada
          if (!profile?.stripe_verified) {
            await supabase
              .from("performer_profiles")
              .update({ stripe_verified: true })
              .eq("user_email", performerEmail);
          }

          return new Response(
            JSON.stringify({
              success: true,
              accountId,
              alreadyVerified: true,
              message: "La cuenta ya está verificada y activa",
            }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      } catch (retrieveErr) {
        // Continuar y generar AccountLink de todas formas
        console.warn("No se pudo verificar cuenta existente:", retrieveErr.message);
      }
    }

    // Crear AccountLink para onboarding o continuar verificación
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl || `${origin}/wallet?refresh=true`,
      return_url: returnUrl || `${origin}/wallet?setup=complete`,
      type: "account_onboarding",
    });

    return new Response(
      JSON.stringify({
        accountId,
        onboardingUrl: accountLink.url,
        expiresAt: accountLink.expires_at,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error en create-connect-account:", error.message);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});