import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { StripeService } from "@/services/StripeService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Banknote,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowUpRight,
  Clock,
  DollarSign,
  Building,
  CreditCard,
  Calendar,
  Wallet
} from "lucide-react";

// ============================================
// COMPONENTE: Diálogo de Retiro
// ============================================
export default function WithdrawalDialog({
  open,
  onOpenChange,
  userEmail,
  availableBalance = 0
}) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [withdrawalMethod, setWithdrawalMethod] = useState('bank_transfer');
  const [isProcessing, setIsProcessing] = useState(false);
  const [withdrawalComplete, setWithdrawalComplete] = useState(false);
  const [error, setError] = useState(null);

  const minWithdrawal = 50; // Mínimo $50 MXN
  const numericAmount = parseFloat(amount) || 0;
  const isValidAmount = numericAmount >= minWithdrawal && numericAmount <= availableBalance;

  const withdrawalMutation = useMutation({
    mutationFn: async () => {
      setIsProcessing(true);
      setError(null);

      // La Edge Function create-withdrawal crea la transacción y el payout en Stripe.
      // El frontend solo llama al servicio — no crea registros en BD directamente.
      const result = await StripeService.createWithdrawal(userEmail, numericAmount);
      return result;
    },
    onSuccess: () => {
      setWithdrawalComplete(true);
      queryClient.invalidateQueries(['myTransactions']);
      queryClient.invalidateQueries(['myWallet']);
      setIsProcessing(false);
    },
    onError: (error) => {
      setError(error.message || 'Error procesando el retiro');
      setIsProcessing(false);
    },
  });

  const getEstimatedArrival = () => {
    const now = new Date();
    // Agregar 2-3 días hábiles
    now.setDate(now.getDate() + 3);
    return now.toISOString();
  };

  const handleWithdraw = () => {
    if (!isValidAmount) return;
    withdrawalMutation.mutate();
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setAmount('');
      setWithdrawalMethod('bank_transfer');
      setWithdrawalComplete(false);
      setError(null);
    }, 200);
  };

  const handleMaxAmount = () => {
    setAmount(availableBalance.toString());
  };

  // Pantalla de éxito
  if (withdrawalComplete) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              ¡Retiro Solicitado!
            </h3>
            <p className="text-slate-600 mb-4">
              Tu retiro de <strong>{StripeService.formatAmount(numericAmount)}</strong> está siendo procesado.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-center gap-3 text-blue-800">
                <Calendar className="w-5 h-5" />
                <div className="text-left">
                  <p className="font-medium">Tiempo estimado</p>
                  <p className="text-sm">2-3 días hábiles</p>
                </div>
              </div>
            </div>
            <Button onClick={handleClose} className="w-full">
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-green-600" />
            Retirar Fondos
          </DialogTitle>
          <DialogDescription>
            Transfiere tu dinero a tu cuenta bancaria
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Balance disponible */}
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-700">Balance Disponible</p>
                  <p className="text-2xl font-bold text-green-800">
                    {StripeService.formatAmount(availableBalance)}
                  </p>
                </div>
                <Wallet className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          {/* Monto a retirar */}
          <div className="space-y-2">
            <Label>Monto a retirar</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="pl-8 pr-20"
                min={minWithdrawal}
                max={availableBalance}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleMaxAmount}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-600 hover:text-blue-700"
              >
                Máximo
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              Mínimo: {StripeService.formatAmount(minWithdrawal)} MXN
            </p>
          </div>

          {/* Método de retiro */}
          <div className="space-y-2">
            <Label>Método de retiro</Label>
            <Select value={withdrawalMethod} onValueChange={setWithdrawalMethod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bank_transfer">
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4" />
                    <span>Transferencia Bancaria</span>
                  </div>
                </SelectItem>
                <SelectItem value="debit_card">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4" />
                    <span>Tarjeta de Débito</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Resumen */}
          {numericAmount > 0 && (
            <Card className="border-slate-200">
              <CardContent className="p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Monto solicitado</span>
                  <span className="font-medium">{StripeService.formatAmount(numericAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Comisión de transferencia</span>
                  <span className="text-slate-500">$0.00</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-900">Recibirás</span>
                    <span className="font-bold text-green-600">{StripeService.formatAmount(numericAmount)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tiempo estimado */}
          <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <Clock className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-slate-600">
              <p className="font-medium">Tiempo de llegada</p>
              <p>El dinero llegará a tu cuenta en 2-3 días hábiles.</p>
            </div>
          </div>

          {/* Validación de monto */}
          {numericAmount > 0 && numericAmount < minWithdrawal && (
            <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-800">
                El monto mínimo de retiro es {StripeService.formatAmount(minWithdrawal)}
              </div>
            </div>
          )}

          {numericAmount > availableBalance && (
            <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-800">
                No tienes suficiente balance disponible
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-800">{error}</div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isProcessing}>
            Cancelar
          </Button>
          <Button
            onClick={handleWithdraw}
            disabled={!isValidAmount || isProcessing}
            className="bg-green-600 hover:bg-green-700"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Procesando...
              </>
            ) : (
              <>
                <ArrowUpRight className="w-4 h-4 mr-2" />
                Retirar {numericAmount > 0 ? StripeService.formatAmount(numericAmount) : ''}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================
// COMPONENTE: Botón de Retiro
// ============================================
export function WithdrawButton({
  userEmail,
  availableBalance,
  variant = "default",
  className = ""
}) {
  const [showDialog, setShowDialog] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        onClick={() => setShowDialog(true)}
        disabled={availableBalance < 50}
        className={`bg-green-600 hover:bg-green-700 ${className}`}
      >
        <ArrowUpRight className="w-4 h-4 mr-2" />
        Retirar Fondos
      </Button>

      <WithdrawalDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        userEmail={userEmail}
        availableBalance={availableBalance}
      />
    </>
  );
}

// ============================================
// COMPONENTE: Historial de Retiros
// ============================================
export function WithdrawalHistory({ userEmail }) {
  const { data: withdrawals = [], isLoading } = useQuery({
    queryKey: ['myWithdrawals', userEmail],
    queryFn: async () => {
      const transactions = await base44.entities.Transaction.filter({ 
        payee_email: userEmail,
        type: 'withdrawal'
      });
      return transactions;
    },
    enabled: !!userEmail,
  });

  if (isLoading) {
    return <div className="text-center py-8 text-slate-500">Cargando...</div>;
  }

  if (withdrawals.length === 0) {
    return (
      <div className="text-center py-8">
        <Banknote className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500">No has realizado retiros aún</p>
      </div>
    );
  }

  const statusColors = {
    pending: 'bg-amber-100 text-amber-700',
    processing: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    failed: 'bg-red-100 text-red-700',
  };

  const statusLabels = {
    pending: 'Pendiente',
    processing: 'Procesando',
    completed: 'Completado',
    failed: 'Fallido',
  };

  return (
    <div className="space-y-3">
      {withdrawals.map(withdrawal => (
        <div 
          key={withdrawal.id} 
          className="flex items-center justify-between p-4 bg-slate-50 rounded-lg"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">
                {StripeService.formatAmount(withdrawal.amount)}
              </p>
              <p className="text-sm text-slate-500">
                {new Date(withdrawal.created_at).toLocaleDateString('es-MX')}
              </p>
            </div>
          </div>
          <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[withdrawal.status]}`}>
            {statusLabels[withdrawal.status]}
          </span>
        </div>
      ))}
    </div>
  );
}