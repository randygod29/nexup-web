import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { es } from "date-fns/locale";
// ===== NUEVOS IMPORTS PARA STRIPE =====
import { StripeConnectStatus, SetupStripeConnectButton } from "@/components/StripeConnect";
import { WithdrawButton, WithdrawalHistory } from "@/components/WithdrawalDialog";
import { StripeService } from "@/services/StripeService";
// ======================================
import {
  Wallet as WalletIcon,
  DollarSign,
  ArrowUpRight,
  ArrowDownLeft,
  TrendingUp,
  CreditCard,
  Building2,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Download,
  Plus,
  Shield,
  Banknote,
  AlertCircle
} from "lucide-react";

const transactionStatusColors = {
  pending: "bg-amber-100 text-amber-700",
  processing: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
  cancelled: "bg-slate-100 text-slate-700",
};

const transactionStatusLabels = {
  pending: "Pendiente",
  processing: "Procesando",
  completed: "Completado",
  failed: "Fallido",
  cancelled: "Cancelado",
};

const transactionTypeIcons = {
  earning: { icon: ArrowDownLeft, color: "text-green-600", bg: "bg-green-100", label: "Ingreso" },
  payment: { icon: ArrowDownLeft, color: "text-green-600", bg: "bg-green-100", label: "Pago Recibido" },
  withdrawal: { icon: ArrowUpRight, color: "text-blue-600", bg: "bg-blue-100", label: "Retiro" },
  refund: { icon: ArrowDownLeft, color: "text-purple-600", bg: "bg-purple-100", label: "Reembolso" },
  fee: { icon: ArrowUpRight, color: "text-slate-600", bg: "bg-slate-100", label: "Comisión" },
  bonus: { icon: ArrowDownLeft, color: "text-violet-600", bg: "bg-violet-100", label: "Bono" },
};

export default function Wallet() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('overview');
  const [stripeReturnMessage, setStripeReturnMessage] = useState(null);

  // Manejar retorno desde Stripe (onboarding Connect o pago exitoso)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('setup') === 'complete') {
      setStripeReturnMessage({
        type: 'success',
        text: 'Tu cuenta de pagos fue configurada exitosamente. Puede tomar unos minutos en activarse.',
      });
      // Limpiar params de la URL sin recargar
      window.history.replaceState({}, '', '/wallet');
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    } else if (params.get('refresh') === 'true') {
      setStripeReturnMessage({
        type: 'warning',
        text: 'Tu sesión de configuración expiró. Vuelve a intentarlo desde el botón "Configurar cuenta de pagos".',
      });
      window.history.replaceState({}, '', '/wallet');
    }
  }, [location.search]);

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: profile } = useQuery({
    queryKey: ['myProfile', user?.email],
    queryFn: () => base44.entities.PerformerProfile.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  const performerProfile = profile?.[0];

  // Transacciones donde el usuario es el receptor (performer)
  const { data: receivedTransactions = [], isLoading: transactionsLoading } = useQuery({
    queryKey: ['receivedTransactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ payee_email: user?.email }, '-created_at'),
    enabled: !!user?.email,
  });

  // Transacciones donde el usuario es quien pagó (empresa)
  const { data: sentTransactions = [] } = useQuery({
    queryKey: ['sentTransactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ payer_email: user?.email }, '-created_at'),
    enabled: !!user?.email,
  });

  // Todas las transacciones combinadas (sin duplicados)
  const allTransactions = React.useMemo(() => {
    const combined = [...receivedTransactions, ...sentTransactions];
    const seen = new Set();
    return combined
      .filter(t => { if (seen.has(t.id)) return false; seen.add(t.id); return true; })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [receivedTransactions, sentTransactions]);

  // Transacciones de retiro
  const { data: withdrawalTransactions = [] } = useQuery({
    queryKey: ['withdrawalTransactions', user?.email],
    queryFn: async () => {
      const txs = await base44.entities.Transaction.filter({ payee_email: user?.email });
      return txs.filter(t => t.type === 'withdrawal');
    },
    enabled: !!user?.email,
  });

  // ===== CALCULAR BALANCES =====
  // Balance disponible (de perfil o calculado)
  const availableBalance = performerProfile?.balance_available || 0;
  
  // Balance en escrow (pagos completados pero no liberados)
  const pendingBalance = performerProfile?.balance_pending || 
    receivedTransactions
      .filter(t => t.type === 'payment' && t.escrow_status === 'held')
      .reduce((sum, t) => sum + (t.performer_amount || t.amount || 0), 0);
  
  // Total ganado histórico
  const totalEarned = performerProfile?.total_earned || 
    receivedTransactions
      .filter(t => (t.type === 'payment' || t.type === 'earning') && t.status === 'completed')
      .reduce((sum, t) => sum + (t.performer_amount || t.amount || 0), 0);

  // Ganancias este mes
  const thisMonthEarnings = receivedTransactions
    .filter(t => {
      if (t.type !== 'payment' && t.type !== 'earning') return false;
      if (t.status !== 'completed') return false;
      const d = new Date(t.created_at);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, t) => sum + (t.performer_amount || t.amount || 0), 0);
  // ==============================

  // Verificar si tiene cuenta Stripe configurada
  const hasStripeAccount = performerProfile?.stripe_account_id && 
    !performerProfile.stripe_account_id.startsWith('acct_simulated');
  const isStripeVerified = performerProfile?.stripe_verified;

  if (userLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <WalletIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión para ver tu billetera</h2>
        <Button onClick={() => base44.auth.redirectToLogin()}>Iniciar Sesión</Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Mi Billetera</h1>
          <p className="mt-2 text-slate-600">Administra tus ganancias y retiros</p>
        </div>
        {/* ===== BOTÓN DE RETIRO CON STRIPE ===== */}
        <WithdrawButton
          userEmail={user?.email}
          availableBalance={availableBalance}
        />
        {/* ====================================== */}
      </div>

      {/* Mensaje de retorno desde Stripe */}
      {stripeReturnMessage && (
        <div className={`flex items-start gap-3 p-4 rounded-xl border mb-6 ${
          stripeReturnMessage.type === 'success'
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-amber-50 border-amber-200'
        }`}>
          <CheckCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
            stripeReturnMessage.type === 'success' ? 'text-emerald-600' : 'text-amber-600'
          }`} />
          <div className="flex-1">
            <p className={`text-sm font-medium ${
              stripeReturnMessage.type === 'success' ? 'text-emerald-800' : 'text-amber-800'
            }`}>
              {stripeReturnMessage.text}
            </p>
          </div>
          <button
            onClick={() => setStripeReturnMessage(null)}
            className="text-slate-400 hover:text-slate-600 text-lg leading-none"
          >
            ×
          </button>
        </div>
      )}

      {/* ===== ALERTA SI NO TIENE STRIPE CONFIGURADO ===== */}
      {!hasStripeAccount && (
        <Card className="border-amber-200 bg-amber-50 mb-6">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-amber-900">Configura tu cuenta de pagos</p>
                <p className="text-sm text-amber-700 mt-1">
                  Para recibir pagos por tus tareas completadas, necesitas configurar tu cuenta de Stripe.
                </p>
                <SetupStripeConnectButton userEmail={user?.email} className="mt-3" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      {/* ================================================= */}

      {/* Balance Cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {/* Balance Disponible */}
        <Card className="border-slate-200/60 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <WalletIcon className="w-8 h-8 opacity-80" />
              <Badge className="bg-white/20 text-white border-0">Disponible</Badge>
            </div>
            <p className="text-3xl font-bold">{StripeService.formatAmount(availableBalance)}</p>
            <p className="text-sm opacity-80 mt-1">Listo para retirar</p>
          </CardContent>
        </Card>

        {/* Balance en Escrow */}
        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <Shield className="w-8 h-8 text-amber-500" />
              <Badge className="bg-amber-100 text-amber-700">En Escrow</Badge>
            </div>
            <p className="text-3xl font-bold text-slate-900">{StripeService.formatAmount(pendingBalance)}</p>
            <p className="text-sm text-slate-500 mt-1">Se libera al completar tareas</p>
          </CardContent>
        </Card>

        {/* Ganancias del Mes */}
        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <TrendingUp className="w-8 h-8 text-blue-500" />
              <Badge className="bg-blue-100 text-blue-700">Este Mes</Badge>
            </div>
            <p className="text-3xl font-bold text-slate-900">{StripeService.formatAmount(thisMonthEarnings)}</p>
            <p className="text-sm text-slate-500 mt-1">Total: {StripeService.formatAmount(totalEarned)}</p>
          </CardContent>
        </Card>
      </div>

      {/* ===== ESTADO DE CUENTA STRIPE ===== */}
      {hasStripeAccount && (
        <div className="mb-6">
          <StripeConnectStatus userEmail={user?.email} />
        </div>
      )}
      {/* ==================================== */}

      {/* Transactions */}
      <Card className="border-slate-200/60">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Mis Transacciones</CardTitle>
              <CardDescription>Ingresos, pagos realizados y retiros</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="bg-slate-100 mb-6">
              <TabsTrigger value="all">Todas</TabsTrigger>
              <TabsTrigger value="earnings">Ingresos</TabsTrigger>
              <TabsTrigger value="sent">Pagos Realizados</TabsTrigger>
              <TabsTrigger value="withdrawals">Retiros</TabsTrigger>
            </TabsList>

            <TabsContent value="all">
              <TransactionList 
                transactions={allTransactions}
                currentUserEmail={user?.email}
              />
            </TabsContent>

            <TabsContent value="earnings">
              <TransactionList 
                transactions={receivedTransactions.filter(t => t.type === 'payment' || t.type === 'earning')}
                currentUserEmail={user?.email}
              />
            </TabsContent>

            <TabsContent value="sent">
              <TransactionList 
                transactions={sentTransactions}
                currentUserEmail={user?.email}
              />
            </TabsContent>

            <TabsContent value="withdrawals">
              <TransactionList 
                transactions={receivedTransactions.filter(t => t.type === 'withdrawal')}
                currentUserEmail={user?.email}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* ===== HISTORIAL DE RETIROS ===== */}
      {withdrawalTransactions.length > 0 && (
        <Card className="border-slate-200/60 mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Banknote className="w-5 h-5" />
              Retiros Recientes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <WithdrawalHistory userEmail={user?.email} />
          </CardContent>
        </Card>
      )}
      {/* ================================ */}
    </div>
  );
}

function TransactionList({ transactions, currentUserEmail }) {
  if (!transactions || transactions.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        <p className="text-sm">No hay transacciones en esta categoría</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {transactions.map(transaction => {
        const isSent = transaction.payer_email === currentUserEmail;
        const isReceived = transaction.payee_email === currentUserEmail;
        const amount = isSent 
          ? transaction.amount 
          : (transaction.performer_amount || transaction.amount || 0);
        const typeInfo = transactionTypeIcons[transaction.type] || transactionTypeIcons.earning;
        const Icon = typeInfo.icon;

        return (
          <div key={transaction.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex-shrink-0 ${isSent ? 'bg-red-50' : typeInfo.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${isSent ? 'text-red-500' : typeInfo.color}`} />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 text-sm truncate">
                    {transaction.task_title || transaction.description || typeInfo.label}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {transaction.created_at
                      ? format(new Date(transaction.created_at), "dd MMM yyyy, HH:mm", { locale: es })
                      : 'Fecha no disponible'}
                  </p>
                  {/* Contraparte */}
                  {isSent && transaction.payee_email && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pagado a: {transaction.payee_email}
                    </p>
                  )}
                  {isReceived && transaction.payer_email && transaction.type === 'payment' && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pagado por: {transaction.payer_email}
                    </p>
                  )}
                  {/* Referencia */}
                  {transaction.stripe_payment_intent_id && !transaction.stripe_payment_intent_id.includes('simulated') && (
                    <p className="text-xs text-slate-300 mt-0.5 font-mono truncate max-w-[200px]">
                      Ref: {transaction.stripe_payment_intent_id.slice(-12)}
                    </p>
                  )}
                  {/* Estados especiales */}
                  <div className="flex gap-1.5 mt-1.5 flex-wrap">
                    <Badge className={transactionStatusColors[transaction.status] || 'bg-slate-100 text-slate-600'}>
                      {transactionStatusLabels[transaction.status] || transaction.status}
                    </Badge>
                    {transaction.escrow_status === 'held' && (
                      <Badge className="bg-amber-100 text-amber-700 text-xs">En Escrow</Badge>
                    )}
                    {transaction.escrow_status === 'released' && (
                      <Badge className="bg-green-100 text-green-700 text-xs">Liberado</Badge>
                    )}
                  </div>
                </div>
              </div>
              {/* Monto */}
              <div className="text-right flex-shrink-0">
                <p className={`font-bold text-base ${isSent ? 'text-red-500' : 'text-green-600'}`}>
                  {isSent ? '-' : '+'}{StripeService.formatAmount(amount)}
                </p>
                {isSent && transaction.platform_fee > 0 && (
                  <p className="text-xs text-slate-400">
                    Comisión: {StripeService.formatAmount(transaction.platform_fee)}
                  </p>
                )}
                {isReceived && transaction.amount && transaction.performer_amount && 
                  transaction.amount !== transaction.performer_amount && (
                  <p className="text-xs text-slate-400">
                    de {StripeService.formatAmount(transaction.amount)}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}