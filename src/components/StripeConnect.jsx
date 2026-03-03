import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { StripeService } from "@/services/StripeService";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Banknote,
  CheckCircle,
  AlertCircle,
  Loader2,
  CreditCard,
  Building,
  Shield,
  Clock,
  DollarSign,
  ChevronRight,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";

// ============================================
// COMPONENTE: Estado de Cuenta Stripe Connect
// ============================================
export function StripeConnectStatus({ userEmail }) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['myProfile', userEmail],
    queryFn: async () => {
      const profiles = await base44.entities.PerformerProfile.filter({ user_email: userEmail });
      return profiles[0];
    },
    enabled: !!userEmail,
  });

  // Cuando Stripe redirige de vuelta con ?setup=complete, refrescar el perfil
  useEffect(() => {
    if (searchParams.get('setup') === 'complete' || searchParams.get('refresh') === 'true') {
      queryClient.invalidateQueries({ queryKey: ['myProfile', userEmail] });
      // Limpiar params de la URL
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        next.delete('setup');
        next.delete('refresh');
        return next;
      }, { replace: true });
    }
  }, [searchParams, userEmail]);

  if (isLoading) return null;

  const hasStripeAccount = profile?.stripe_account_id &&
    !profile.stripe_account_id.startsWith('acct_simulated');
  const isStripeVerified = profile?.stripe_verified;

  if (!hasStripeAccount) {
    return (
      <Card className="border-amber-200 bg-amber-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-amber-900">Configura tu cuenta de pagos</p>
              <p className="text-sm text-amber-700 mt-1">
                Para recibir pagos por tus tareas, necesitas configurar tu cuenta de Stripe.
                Serás redirigido a Stripe para completar el proceso.
              </p>
              <SetupStripeConnectButton userEmail={userEmail} className="mt-3" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!isStripeVerified) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-blue-900">Verificación pendiente</p>
              <p className="text-sm text-blue-700 mt-1">
                Tu cuenta de Stripe está siendo verificada. Puede tomar 1-2 días hábiles.
                Si no completaste todos los pasos, puedes continuar el proceso.
              </p>
              <SetupStripeConnectButton
                userEmail={userEmail}
                label="Continuar verificación"
                className="mt-3"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-green-200 bg-green-50">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium text-green-900">Cuenta de pagos activa</p>
            <p className="text-sm text-green-700 mt-1">
              Puedes recibir pagos directamente en tu cuenta bancaria.
            </p>
          </div>
          <Badge className="bg-green-100 text-green-700">Verificado</Badge>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// COMPONENTE: Botón para Configurar Stripe Connect
// ============================================
export function SetupStripeConnectButton({ userEmail, label, className = "" }) {
  const [showDialog, setShowDialog] = useState(false);

  return (
    <>
      <Button
        onClick={() => setShowDialog(true)}
        className={`bg-blue-600 hover:bg-blue-700 ${className}`}
      >
        <Banknote className="w-4 h-4 mr-2" />
        {label || "Configurar Cuenta de Pagos"}
      </Button>

      <StripeConnectSetupDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        userEmail={userEmail}
      />
    </>
  );
}

// ============================================
// COMPONENTE: Diálogo de Configuración de Stripe Connect
// ============================================
function StripeConnectSetupDialog({ open, onOpenChange, userEmail }) {
  const [step, setStep] = useState(1);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [accountType, setAccountType] = useState(null);
  const [error, setError] = useState(null);

  const handleContinue = () => {
    if (step === 1 && accountType) setStep(2);
  };

  const handleSetup = async () => {
    if (!accountType) return;
    setIsRedirecting(true);
    setError(null);

    try {
      // Llama a la Edge Function create-connect-account y redirige a Stripe
      await StripeService.createConnectAccount(userEmail, accountType);
      // Si createConnectAccount redirige, no llega aquí en flujo normal
    } catch (err) {
      console.error('Error configurando cuenta Connect:', err);
      setError(err.message || 'No se pudo conectar con Stripe. Intenta de nuevo.');
      setIsRedirecting(false);
    }
  };

  const handleClose = () => {
    if (isRedirecting) return;
    onOpenChange(false);
    setTimeout(() => {
      setStep(1);
      setAccountType(null);
      setError(null);
    }, 200);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="w-5 h-5 text-blue-600" />
            Configurar Cuenta de Pagos
          </DialogTitle>
          <DialogDescription>
            {step === 1 && "Selecciona cómo quieres recibir tus pagos"}
            {step === 2 && "Serás redirigido a Stripe para completar la verificación"}
          </DialogDescription>
        </DialogHeader>

        {/* Barra de progreso */}
        <div className="flex items-center gap-2 py-2">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`flex-1 h-1 rounded-full ${s <= step ? 'bg-blue-600' : 'bg-slate-200'}`}
            />
          ))}
        </div>

        <div className="py-4">
          {/* Step 1: Tipo de cuenta */}
          {step === 1 && (
            <div className="space-y-3">
              <button
                onClick={() => setAccountType('individual')}
                className={`w-full p-4 border-2 rounded-lg text-left transition-all ${
                  accountType === 'individual'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    accountType === 'individual' ? 'bg-blue-100' : 'bg-slate-100'
                  }`}>
                    <CreditCard className={`w-5 h-5 ${
                      accountType === 'individual' ? 'text-blue-600' : 'text-slate-500'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">Persona Física</p>
                    <p className="text-sm text-slate-500 mt-1">
                      Freelancer individual. Recibirás pagos a tu cuenta personal.
                    </p>
                  </div>
                  {accountType === 'individual' && (
                    <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  )}
                </div>
              </button>

              <button
                onClick={() => setAccountType('business')}
                className={`w-full p-4 border-2 rounded-lg text-left transition-all ${
                  accountType === 'business'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    accountType === 'business' ? 'bg-blue-100' : 'bg-slate-100'
                  }`}>
                    <Building className={`w-5 h-5 ${
                      accountType === 'business' ? 'text-blue-600' : 'text-slate-500'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">Empresa</p>
                    <p className="text-sm text-slate-500 mt-1">
                      Tienes una empresa registrada. Recibirás pagos a tu cuenta empresarial.
                    </p>
                  </div>
                  {accountType === 'business' && (
                    <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  )}
                </div>
              </button>
            </div>
          )}

          {/* Step 2: Confirmación antes de redirigir */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  {accountType === 'individual'
                    ? <CreditCard className="w-5 h-5 text-blue-600" />
                    : <Building className="w-5 h-5 text-blue-600" />}
                </div>
                <div>
                  <p className="font-medium text-slate-900">
                    {accountType === 'individual' ? 'Persona Física' : 'Empresa'}
                  </p>
                  <p className="text-sm text-slate-500">{userEmail}</p>
                </div>
              </div>

              <div className="space-y-2 text-sm text-slate-600">
                <p className="font-medium text-slate-700">Stripe te pedirá:</p>
                {[
                  'Verificar tu identidad (INE / pasaporte)',
                  'Agregar tu cuenta bancaria o CLABE',
                  'Aceptar los términos de Stripe Connect',
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <ExternalLink className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-blue-800">
                  Al hacer clic en "Ir a Stripe" serás redirigido al sitio oficial de Stripe para completar el proceso de forma segura.
                </p>
              </div>

              <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <Shield className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-slate-600">
                  Tus datos bancarios son manejados directamente por Stripe. NECSUP nunca almacena tu información financiera.
                </p>
              </div>

              {error && (
                <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-red-800">
                    <p className="font-medium">Error</p>
                    <p>{error}</p>
                  </div>
                </div>
              )}

              {isRedirecting && (
                <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <Loader2 className="w-4 h-4 text-blue-600 animate-spin flex-shrink-0" />
                  <p className="text-sm text-blue-800 font-medium">
                    Redirigiendo a Stripe... no cierres esta ventana.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {step === 1 && (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancelar
              </Button>
              <Button
                onClick={handleContinue}
                disabled={!accountType}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Continuar
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </>
          )}
          {step === 2 && (
            <>
              <Button variant="outline" onClick={() => setStep(1)} disabled={isRedirecting}>
                Atrás
              </Button>
              <Button
                onClick={handleSetup}
                disabled={isRedirecting}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isRedirecting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Redirigiendo...
                  </>
                ) : (
                  <>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Ir a Stripe
                  </>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================
// COMPONENTE: Widget de Balance (para Wallet)
// ============================================
export function StripeBalanceWidget({ userEmail }) {
  const { data: transactions = [] } = useQuery({
    queryKey: ['myTransactions', userEmail],
    queryFn: () => base44.entities.Transaction.filter({ payee_email: userEmail }),
    enabled: !!userEmail,
  });

  const pendingBalance = transactions
    .filter(t => t.status === 'completed' && t.escrow_status === 'held')
    .reduce((sum, t) => sum + (t.performer_amount || t.amount || 0), 0);

  const availableBalance = transactions
    .filter(t => t.status === 'completed' && t.escrow_status === 'released')
    .reduce((sum, t) => sum + (t.performer_amount || t.amount || 0), 0);

  return (
    <div className="grid grid-cols-2 gap-4">
      <Card className="border-slate-200">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-sm">En Escrow</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            ${pendingBalance.toLocaleString('es-MX')}
          </p>
          <p className="text-xs text-slate-500 mt-1">Liberado al completar tareas</p>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-green-600 mb-2">
            <DollarSign className="w-4 h-4" />
            <span className="text-sm">Disponible</span>
          </div>
          <p className="text-2xl font-bold text-green-600">
            ${availableBalance.toLocaleString('es-MX')}
          </p>
          <p className="text-xs text-slate-500 mt-1">Listo para retirar</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default StripeConnectStatus;