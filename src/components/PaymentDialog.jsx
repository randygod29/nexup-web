import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { StripeService } from "@/services/StripeService";
import { NotificationService } from "@/services/NotificationService";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  CreditCard,
  Lock,
  Loader2,
  Shield,
  AlertCircle,
  Banknote,
  ArrowRight,
  Building2,
  User,
  ExternalLink,
} from "lucide-react";

// ============================================
// COMPONENTE: Diálogo de Pago
// Redirige a Stripe Checkout real
// ============================================
export default function PaymentDialog({
  open,
  onOpenChange,
  task,
  performerName,
  performerEmail,
  companyEmail,
  onPaymentSuccess
}) {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [error, setError] = useState(null);

  const fees = StripeService.calculateFees(task?.payment_amount || 0);

  // Buscar stripe_account_id del performer para Transfer automático
  const { data: performerProfile } = useQuery({
    queryKey: ['performerStripeAccount', performerEmail],
    queryFn: async () => {
      const profiles = await base44.entities.PerformerProfile.filter({ user_email: performerEmail });
      return profiles[0] || null;
    },
    enabled: !!performerEmail && open,
  });

  const handlePayment = async () => {
    if (!task?.id || !task?.payment_amount) return;
    setIsRedirecting(true);
    setError(null);

    try {
      // Notificar antes de redirigir (la redirección impide hacerlo después)
      try {
        const fees = StripeService.calculateFees(task.payment_amount);
        await Promise.all([
          NotificationService.paymentSent(companyEmail, task.payment_amount, task.title, performerName, task.id),
          NotificationService.paymentReceived(performerEmail, fees.performerReceives, task.title, task.id),
        ]);
      } catch (notifErr) {
        console.error('Error enviando notificaciones de pago:', notifErr);
      }

      await StripeService.processPayment({
        taskId: task.id,
        taskTitle: task.title,
        amount: task.payment_amount,
        companyEmail: companyEmail,
        performerEmail: performerEmail,
        // Solo pasar el account ID si está verificado en Stripe Connect
        performerStripeAccountId: performerProfile?.stripe_verified
          ? performerProfile?.stripe_account_id
          : null,
      });
      // StripeService.processPayment() redirige a Stripe — no llega aquí en flujo normal
    } catch (err) {
      console.error('Error iniciando pago:', err);
      setError(err.message || 'No se pudo conectar con Stripe. Intenta de nuevo.');
      setIsRedirecting(false);
    }
  };

  const handleClose = () => {
    if (isRedirecting) return; // No cerrar si está redirigiendo
    onOpenChange(false);
    setTimeout(() => {
      setError(null);
      setIsRedirecting(false);
    }, 200);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600" />
            Realizar Pago
          </DialogTitle>
          <DialogDescription>
            Serás redirigido a Stripe para completar el pago de forma segura
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Info de la tarea */}
          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="text-sm text-slate-500 mb-1">Tarea</p>
            <p className="font-medium text-slate-900">{task?.title}</p>
          </div>

          {/* Flujo del dinero */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Empresa</p>
                <p className="text-sm font-medium">Tú</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400" />
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                <Shield className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Escrow</p>
                <p className="text-sm font-medium">NECSUP</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400" />
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Performer</p>
                <p className="text-sm font-medium truncate max-w-[80px]">{performerName}</p>
              </div>
            </div>
          </div>

          {/* Desglose de pago */}
          <Card className="border-slate-200">
            <CardContent className="p-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Presupuesto de la tarea</span>
                <span className="font-medium">{StripeService.formatAmount(task?.payment_amount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Comisión de la plataforma (10%)</span>
                <span className="text-slate-500">-{StripeService.formatAmount(fees.platformFee)}</span>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">El performer recibirá</span>
                  <span className="font-medium text-green-600">{StripeService.formatAmount(fees.performerReceives)}</span>
                </div>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-900">Total a pagar</span>
                  <span className="font-bold text-lg text-slate-900">{StripeService.formatAmount(task?.payment_amount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Seguridad */}
          <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
            <Lock className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-green-800">
              <p className="font-medium">Pago seguro con Stripe</p>
              <p>Tus datos de pago están protegidos con encriptación de nivel bancario. No almacenamos tu tarjeta.</p>
            </div>
          </div>

          {/* Escrow */}
          <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium">Protección Escrow</p>
              <p>Los fondos se retienen hasta que apruebes el trabajo. Si hay problemas, puedes abrir una disputa.</p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-800">
                <p className="font-medium">Error al procesar</p>
                <p>{error}</p>
              </div>
            </div>
          )}

          {/* Estado de redirección */}
          {isRedirecting && (
            <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin flex-shrink-0" />
              <p className="text-sm text-blue-800 font-medium">
                Redirigiendo a Stripe... no cierres esta ventana.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isRedirecting}
          >
            Cancelar
          </Button>
          <Button
            onClick={handlePayment}
            disabled={isRedirecting || !task?.payment_amount}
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
                Pagar {StripeService.formatAmount(task?.payment_amount)} con Stripe
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================
// COMPONENTE: Botón de Pago (sin cambios en interfaz)
// ============================================
export function PayTaskButton({
  task,
  performerName,
  performerEmail,
  companyEmail,
  onPaymentSuccess,
  variant = "default",
  className = ""
}) {
  const [showDialog, setShowDialog] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        onClick={() => setShowDialog(true)}
        className={`bg-green-600 hover:bg-green-700 ${className}`}
      >
        <Banknote className="w-4 h-4 mr-2" />
        Pagar Tarea
      </Button>

      <PaymentDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        task={task}
        performerName={performerName}
        performerEmail={performerEmail}
        companyEmail={companyEmail}
        onPaymentSuccess={onPaymentSuccess}
      />
    </>
  );
}