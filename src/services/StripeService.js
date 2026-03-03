// ============================================
// NECSUP - Stripe Service (PRODUCCIÓN)
// Servicio para manejar pagos con Stripe
// Usa Edge Functions de Supabase
// ============================================

import { supabase } from '../api/supabase';

// Clave pública de Stripe
const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_51SuukHRqqfb8UAxjli14zHvmLN6NrGiVYvo8ay0MVSLf8CksWXfOuLWtaJKPLDIF2CSb2vbxOLK4EJKlaIRFbQkx00ApPzmlf6';

// Cargar Stripe.js dinámicamente
let stripePromise = null;

export const getStripe = async () => {
  if (!stripePromise) {
    if (!window.Stripe) {
      await loadStripeScript();
    }
    stripePromise = window.Stripe(STRIPE_PUBLISHABLE_KEY);
  }
  return stripePromise;
};

const loadStripeScript = () => {
  return new Promise((resolve, reject) => {
    if (document.querySelector('script[src="https://js.stripe.com/v3/"]')) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3/';
    script.async = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Helper para llamar Edge Functions — usa el cliente de Supabase
// que incluye automáticamente el JWT del usuario autenticado
const callEdgeFunction = async (functionName, data) => {
  const { data: result, error } = await supabase.functions.invoke(functionName, {
    body: data,
  });
  if (error) throw new Error(error.message || 'Error en la operación');
  return result;
};

// ============================================
// SERVICIO DE PAGOS
// ============================================

export const StripeService = {
  
  // ----------------------------------------
  // CHECKOUT: Crear sesión de pago
  // ----------------------------------------
  createCheckoutSession: async (taskData) => {
    const { taskId, taskTitle, amount, companyEmail, performerEmail, performerStripeAccountId } = taskData;
    
    const result = await callEdgeFunction('create-checkout', {
      taskId,
      taskTitle,
      amount,
      companyEmail,
      performerEmail,
      performerStripeAccountId,
      successUrl: `${window.location.origin}/task?id=${taskId}&payment=success`,
      cancelUrl: `${window.location.origin}/task?id=${taskId}&payment=cancelled`,
    });

    return result;
  },

  // ----------------------------------------
  // Redirigir a Checkout de Stripe
  // ----------------------------------------
  redirectToCheckout: async (sessionId) => {
    const stripe = await getStripe();
    const { error } = await stripe.redirectToCheckout({ sessionId });
    
    if (error) {
      console.error('Error en checkout:', error);
      throw error;
    }
  },

  // ----------------------------------------
  // Crear sesión y redirigir (todo en uno)
  // ----------------------------------------
  processPayment: async (taskData) => {
    const session = await StripeService.createCheckoutSession(taskData);
    
    if (session.url) {
      // Redirigir a la página de Stripe
      window.location.href = session.url;
    } else if (session.sessionId) {
      await StripeService.redirectToCheckout(session.sessionId);
    }
    
    return session;
  },

  // ----------------------------------------
  // CONNECT: Crear cuenta de performer
  // ----------------------------------------
  createConnectAccount: async (performerEmail, accountType = 'individual') => {
    const result = await callEdgeFunction('create-connect-account', {
      performerEmail,
      accountType,
      returnUrl: `${window.location.origin}/wallet?setup=complete`,
      refreshUrl: `${window.location.origin}/wallet?refresh=true`,
    });

    // Redirigir al onboarding de Stripe
    if (result.onboardingUrl) {
      window.location.href = result.onboardingUrl;
    }

    return result;
  },

  // ----------------------------------------
  // Verificar estado de cuenta Connect
  // ----------------------------------------
  checkConnectAccountStatus: async (performerEmail) => {
    // Esto se obtiene de la BD, no de Stripe directamente
    return {
      hasAccount: false,
      isComplete: false,
      canReceivePayments: false,
    };
  },

  // ----------------------------------------
  // ESCROW: Liberar fondos al performer
  // ----------------------------------------
  releaseEscrow: async (taskId, approverEmail) => {
    return await callEdgeFunction('release-escrow', {
      taskId,
      approverEmail,
    });
  },

  // ----------------------------------------
  // WITHDRAWAL: Solicitar retiro
  // ----------------------------------------
  createWithdrawal: async (performerEmail, amount) => {
    return await callEdgeFunction('create-withdrawal', {
      performerEmail,
      amount,
    });
  },

  // ----------------------------------------
  // REFUND: Reembolsar (se hace desde admin)
  // ----------------------------------------
  processRefund: async (taskId, refundPercent = 100, reason = null) => {
    // Esto se maneja desde el panel admin o Edge Function
    return await callEdgeFunction('process-refund', {
      taskId,
      refundPercent,
      reason,
    });
  },

  // ----------------------------------------
  // Formatear cantidad para mostrar
  // ----------------------------------------
  formatAmount: (amount, currency = 'MXN') => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: currency,
    }).format(amount || 0);
  },

  // ----------------------------------------
  // Calcular comisiones
  // ----------------------------------------
  calculateFees: (amount) => {
    const platformFeePercent = 0.10; // 10%
    const stripeFeePercent = 0.036; // 3.6% + $3 MXN aprox
    const stripeFeeFixed = 3;
    
    const platformFee = Math.round(amount * platformFeePercent);
    const stripeFee = Math.round(amount * stripeFeePercent) + stripeFeeFixed;
    const performerReceives = amount - platformFee;
    
    return {
      totalAmount: amount,
      platformFee,
      stripeFee,
      performerReceives,
      breakdown: {
        platformFeePercent: '10%',
        stripeFeePercent: '3.6% + $3 MXN',
      }
    };
  },
};

export default StripeService;