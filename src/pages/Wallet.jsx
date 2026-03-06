import React, { useState } from "react";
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
  const [activeTab, setActiveTab] = useState('overview');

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

  // Transacciones de retiro
  const { data: withdrawalTransactions = [] } = useQuery({
    queryKey: ['withdrawalTransactions', user?.email],
    queryFn: async () => {
      const txs = await base44.entities.Transaction.filter({ payee_email: user?.email });
      return txs.filter(t => t.type === 'withdrawal');
    },
    enabled: !!user?.email,
  });

  // Empresa: transacciones donde el usuario pagó
  const { data: myCompany = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });
  const isCompanyOwner = myCompany.length > 0;

  const { data: sentTransactions = [] } = useQuery({
    queryKey: ['sentTransactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ payer_email: user?.email }, '-created_at'),
    enabled: !!user?.email && isCompanyOwner,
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
  const hasStripeAccount = performerProfile?.stripe_account_id;
  const isStripeVerified = performerProfile?.stripe_verified;

  // Gastos de empresa
  const totalSpent = sentTransactions
    .filter(t => t.status === 'completed')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const thisMonthSpent = sentTransactions
    .filter(t => {
      if (t.status !== 'completed') return false;
      const d = new Date(t.created_at);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, t) => sum + (t.amount || 0), 0);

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
              <CardTitle>Historial de Transacciones</CardTitle>
              <CardDescription>Todos tus ingresos y retiros</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="bg-slate-100 mb-6">
              <TabsTrigger value="all">Todas</TabsTrigger>
              <TabsTrigger value="earnings">Ingresos</TabsTrigger>
              <TabsTrigger value="withdrawals">Retiros</TabsTrigger>
            </TabsList>

            <TabsContent value="all">
              <TransactionList transactions={receivedTransactions} />
            </TabsContent>

            <TabsContent value="earnings">
              <TransactionList 
                transactions={receivedTransactions.filter(t => t.type === 'payment' || t.type === 'earning')} 
              />
            </TabsContent>

            <TabsContent value="withdrawals">
              <TransactionList 
                transactions={receivedTransactions.filter(t => t.type === 'withdrawal')} 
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

      {/* ===== SECCIÓN EMPRESA: GASTOS ===== */}
      {isCompanyOwner && (
        <>
          <div className="mt-10 mb-6">
            <h2 className="text-xl font-bold text-slate-900">Gastos de Empresa</h2>
            <p className="text-slate-500 text-sm mt-1">Pagos realizados a performers por tareas completadas</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <Card className="border-slate-200/60">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <ArrowUpRight className="w-8 h-8 text-red-500" />
                  <Badge className="bg-red-100 text-red-700">Total Gastado</Badge>
                </div>
                <p className="text-3xl font-bold text-slate-900">{StripeService.formatAmount(totalSpent)}</p>
                <p className="text-sm text-slate-500 mt-1">Histórico acumulado</p>
              </CardContent>
            </Card>

            <Card className="border-slate-200/60">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <TrendingUp className="w-8 h-8 text-orange-500" />
                  <Badge className="bg-orange-100 text-orange-700">Este Mes</Badge>
                </div>
                <p className="text-3xl font-bold text-slate-900">{StripeService.formatAmount(thisMonthSpent)}</p>
                <p className="text-sm text-slate-500 mt-1">Pagos del mes actual</p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200/60">
            <CardHeader>
              <CardTitle>Historial de Pagos a Performers</CardTitle>
              <CardDescription>Todos los pagos realizados desde tu empresa</CardDescription>
            </CardHeader>
            <CardContent>
              {sentTransactions.length === 0 ? (
                <div className="text-center py-12">
                  <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">No has realizado pagos aún</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sentTransactions.map(tx => (
                    <div key={tx.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                          <ArrowUpRight className="w-5 h-5 text-red-600" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">
                            {tx.task_title || 'Pago por tarea'}
                          </p>
                          <div className="flex items-center gap-2 text-sm text-slate-500">
                            <span>A: {tx.payee_email || tx.performer_name || '—'}</span>
                            {tx.created_at && (
                              <span>· {format(new Date(tx.created_at), 'dd MMM yyyy', { locale: es })}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-red-600">
                          -{StripeService.formatAmount(tx.amount || 0)}
                        </p>
                        <Badge className={transactionStatusColors[tx.status]}>
                          {transactionStatusLabels[tx.status] || tx.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
      {/* ==================================== */}
    </div>
  );
}

function TransactionList({ transactions }) {
  if (!transactions || transactions.length === 0) {
    return (
      <div className="text-center py-12">
        <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <p className="text-slate-600">No hay transacciones aún</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {transactions.map(transaction => {
        const typeInfo = transactionTypeIcons[transaction.type] || transactionTypeIcons.earning;
        const Icon = typeInfo.icon;
        const amount = transaction.performer_amount || transaction.amount || 0;
        const isPositive = transaction.type === 'earning' || transaction.type === 'payment' || 
                          transaction.type === 'refund' || transaction.type === 'bonus';
        
        return (
          <div key={transaction.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl ${typeInfo.bg} flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${typeInfo.color}`} />
              </div>
              <div>
                <p className="font-medium text-slate-900">
                  {transaction.task_title || transaction.description || typeInfo.label}
                </p>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span>
                    {transaction.created_at 
                      ? format(new Date(transaction.created_at), 'dd MMM yyyy, HH:mm', { locale: es })
                      : 'Fecha no disponible'
                    }
                  </span>
                  {transaction.escrow_status === 'held' && (
                    <Badge className="bg-amber-100 text-amber-700 text-xs">En Escrow</Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className={`font-semibold ${isPositive ? 'text-green-600' : 'text-slate-900'}`}>
                {isPositive ? '+' : '-'}{StripeService.formatAmount(amount)}
              </p>
              <Badge className={transactionStatusColors[transaction.status]}>
                {transactionStatusLabels[transaction.status] || transaction.status}
              </Badge>
            </div>
          </div>
        );
      })}
    </div>
  );
}