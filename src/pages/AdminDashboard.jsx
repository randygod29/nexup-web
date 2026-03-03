import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  AlertTriangle,
  Shield,
  Settings,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  Eye,
  Ban,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Filter,
  RefreshCw,
  Download,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  FileText,
  MessageSquare,
  Star,
  Loader2,
  UserX,
  UserCheck,
  Flag,
  Gavel,
  Mail,
  Calendar,
  Hash,
  ArrowUpRight,
  ArrowDownLeft,
  Zap,
  Award
} from "lucide-react";

// ============================================
// CONFIGURACIÃ“N DE ADMINISTRADORES
// ============================================
// Agrega aquí los emails de los administradores
const ADMIN_EMAILS = [
  "admin@necsup.com",
  "george.bbko25@gmail.com",
  // Agrega más emails de admin aquí
];

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
export default function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");
  
  // Verificar si el usuario es admin
  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const isAdmin = user?.email && ADMIN_EMAILS.includes(user.email);

  // Si está cargando, mostrar skeleton
  if (userLoading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-12 w-64 mb-8" />
          <div className="grid grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Si no es admin, mostrar acceso denegado
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Acceso Denegado</h2>
            <p className="text-slate-600 mb-6">
              No tienes permisos para acceder al panel de administración.
            </p>
            <Button onClick={() => navigate('/dashboard')}>
              Volver al Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Panel de Administración</h1>
                <p className="text-slate-400">NECSUP - Gestión de la plataforma</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse" />
                Sistema Activo
              </Badge>
              <Button 
                variant="outline" 
                className="border-white/20 text-white hover:bg-white/10"
                onClick={() => navigate('/dashboard')}
              >
                Volver al Dashboard
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="h-14 bg-transparent border-0 p-0 gap-0">
              <TabsTrigger 
                value="overview" 
                className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 rounded-none px-6 h-14"
              >
                <LayoutDashboard className="w-4 h-4 mr-2" />
                Resumen
              </TabsTrigger>
              <TabsTrigger 
                value="users" 
                className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 rounded-none px-6 h-14"
              >
                <Users className="w-4 h-4 mr-2" />
                Usuarios
              </TabsTrigger>
              <TabsTrigger 
                value="companies" 
                className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 rounded-none px-6 h-14"
              >
                <Building2 className="w-4 h-4 mr-2" />
                Empresas
              </TabsTrigger>
              <TabsTrigger 
                value="tasks" 
                className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 rounded-none px-6 h-14"
              >
                <Briefcase className="w-4 h-4 mr-2" />
                Tareas
              </TabsTrigger>
              <TabsTrigger 
                value="disputes" 
                className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 rounded-none px-6 h-14"
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                Disputas
              </TabsTrigger>
              <TabsTrigger 
                value="transactions" 
                className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 rounded-none px-6 h-14"
              >
                <DollarSign className="w-4 h-4 mr-2" />
                Transacciones
              </TabsTrigger>
              <TabsTrigger 
                value="settings" 
                className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 rounded-none px-6 h-14"
              >
                <Settings className="w-4 h-4 mr-2" />
                Configuración
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsContent value="overview" className="mt-0">
            <OverviewTab />
          </TabsContent>
          <TabsContent value="users" className="mt-0">
            <UsersTab />
          </TabsContent>
          <TabsContent value="companies" className="mt-0">
            <CompaniesTab />
          </TabsContent>
          <TabsContent value="tasks" className="mt-0">
            <TasksTab />
          </TabsContent>
          <TabsContent value="disputes" className="mt-0">
            <DisputesTab />
          </TabsContent>
          <TabsContent value="transactions" className="mt-0">
            <TransactionsTab />
          </TabsContent>
          <TabsContent value="settings" className="mt-0">
            <SettingsTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// ============================================
// TAB: RESUMEN (OVERVIEW)
// ============================================
function OverviewTab() {
  // Cargar datos globales
  const { data: performers = [] } = useQuery({
    queryKey: ['admin-performers'],
    queryFn: () => base44.entities.PerformerProfile.filter(),
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['admin-companies'],
    queryFn: () => base44.entities.Company.filter(),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['admin-tasks'],
    queryFn: () => base44.entities.Task.filter(),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['admin-transactions'],
    queryFn: () => base44.entities.Transaction.filter(),
  });

  const { data: disputes = [] } = useQuery({
    queryKey: ['admin-disputes'],
    queryFn: () => base44.entities.Dispute.filter(),
  });

  // Calcular métricas
  const metrics = useMemo(() => {
    const now = new Date();
    const thisMonth = startOfMonth(now);
    const lastMonth = startOfMonth(subDays(thisMonth, 1));
    const lastMonthEnd = endOfMonth(subDays(thisMonth, 1));

    // Usuarios este mes vs mes pasado
    const usersThisMonth = performers.filter(p => 
      p.created_at && isWithinInterval(parseISO(p.created_at), { start: thisMonth, end: now })
    ).length;
    const usersLastMonth = performers.filter(p => 
      p.created_at && isWithinInterval(parseISO(p.created_at), { start: lastMonth, end: lastMonthEnd })
    ).length;
    const usersChange = usersLastMonth > 0 ? ((usersThisMonth - usersLastMonth) / usersLastMonth) * 100 : 100;

    // Tareas completadas
    const tasksCompleted = tasks.filter(t => t.status === 'completed').length;
    const tasksOpen = tasks.filter(t => t.status === 'open').length;
    const tasksInProgress = tasks.filter(t => t.status === 'in_progress').length;

    // Volumen de transacciones
    const totalVolume = transactions
      .filter(t => t.type === 'payment' && t.status === 'completed')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    // Disputas activas
    const activeDisputes = disputes.filter(d => d.status === 'open' || d.status === 'in_review').length;

    return {
      totalUsers: performers.length,
      totalCompanies: companies.length,
      totalTasks: tasks.length,
      tasksCompleted,
      tasksOpen,
      tasksInProgress,
      totalVolume,
      activeDisputes,
      usersThisMonth,
      usersChange,
    };
  }, [performers, companies, tasks, transactions, disputes]);

  // Actividad reciente
  const recentActivity = useMemo(() => {
    const activities = [];
    
    // Últimas tareas creadas
    tasks.slice(0, 5).forEach(task => {
      activities.push({
        type: 'task',
        title: `Nueva tarea: ${task.title}`,
        time: task.created_at,
        icon: Briefcase,
        color: 'bg-blue-100 text-blue-600',
      });
    });

    // Últimos usuarios
    performers.slice(0, 5).forEach(p => {
      activities.push({
        type: 'user',
        title: `Nuevo performer: ${p.display_name || p.user_email}`,
        time: p.created_at,
        icon: Users,
        color: 'bg-green-100 text-green-600',
      });
    });

    // Últimas disputas
    disputes.slice(0, 3).forEach(d => {
      activities.push({
        type: 'dispute',
        title: `Disputa: ${d.reason?.substring(0, 30)}...`,
        time: d.created_at,
        icon: AlertTriangle,
        color: 'bg-red-100 text-red-600',
      });
    });

    return activities
      .filter(a => a.time)
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 10);
  }, [tasks, performers, disputes]);

  return (
    <div className="space-y-6">
      {/* Métricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Usuarios"
          value={metrics.totalUsers}
          subtitle={`+${metrics.usersThisMonth} este mes`}
          icon={Users}
          color="blue"
          change={metrics.usersChange}
        />
        <MetricCard
          title="Empresas"
          value={metrics.totalCompanies}
          subtitle="Registradas"
          icon={Building2}
          color="violet"
        />
        <MetricCard
          title="Tareas"
          value={metrics.totalTasks}
          subtitle={`${metrics.tasksCompleted} completadas`}
          icon={Briefcase}
          color="emerald"
        />
        <MetricCard
          title="Volumen Total"
          value={`$${metrics.totalVolume.toLocaleString()}`}
          subtitle="En transacciones"
          icon={DollarSign}
          color="amber"
        />
      </div>

      {/* Segunda fila de métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Estado de Tareas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Abiertas</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${(metrics.tasksOpen / metrics.totalTasks) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold">{metrics.tasksOpen}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">En Progreso</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: `${(metrics.tasksInProgress / metrics.totalTasks) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold">{metrics.tasksInProgress}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Completadas</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500 rounded-full"
                      style={{ width: `${(metrics.tasksCompleted / metrics.totalTasks) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold">{metrics.tasksCompleted}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border-slate-200 ${metrics.activeDisputes > 0 ? 'border-red-200 bg-red-50/50' : ''}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
              <AlertTriangle className={`w-4 h-4 ${metrics.activeDisputes > 0 ? 'text-red-500' : 'text-slate-400'}`} />
              Disputas Activas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-slate-900">{metrics.activeDisputes}</div>
            {metrics.activeDisputes > 0 ? (
              <p className="text-sm text-red-600 mt-1">Requieren atención</p>
            ) : (
              <p className="text-sm text-green-600 mt-1">Sin disputas pendientes</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Tasa de Ã‰xito</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-slate-900">
              {metrics.totalTasks > 0 
                ? `${((metrics.tasksCompleted / metrics.totalTasks) * 100).toFixed(0)}%`
                : '0%'
              }
            </div>
            <p className="text-sm text-slate-500 mt-1">Tareas completadas exitosamente</p>
          </CardContent>
        </Card>
      </div>

      {/* Actividad reciente */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-slate-500" />
            Actividad Reciente
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentActivity.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No hay actividad reciente</p>
          ) : (
            <div className="space-y-4">
              {recentActivity.map((activity, index) => {
                const Icon = activity.icon;
                return (
                  <div key={index} className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-lg ${activity.color} flex items-center justify-center`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900">{activity.title}</p>
                      <p className="text-xs text-slate-500">
                        {activity.time && format(parseISO(activity.time), "d MMM, HH:mm", { locale: es })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================
// COMPONENTE: METRIC CARD
// ============================================
function MetricCard({ title, value, subtitle, icon: Icon, color, change }) {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    violet: 'bg-violet-100 text-violet-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    amber: 'bg-amber-100 text-amber-600',
    red: 'bg-red-100 text-red-600',
  };

  return (
    <Card className="border-slate-200">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className={`w-12 h-12 rounded-xl ${colors[color]} flex items-center justify-center`}>
            <Icon className="w-6 h-6" />
          </div>
          {change !== undefined && (
            <div className={`flex items-center gap-1 text-sm ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {change >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {Math.abs(change).toFixed(0)}%
            </div>
          )}
        </div>
        <div className="mt-4">
          <h3 className="text-sm font-medium text-slate-600">{title}</h3>
          <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// TAB: USUARIOS
// ============================================
function UsersTab() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [actionType, setActionType] = useState(null);

  const { data: performers = [], isLoading } = useQuery({
    queryKey: ['admin-performers'],
    queryFn: () => base44.entities.PerformerProfile.filter(),
  });

  // Filtrar usuarios
  const filteredUsers = useMemo(() => {
    return performers.filter(user => {
      const matchesSearch = !searchQuery || 
        user.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.user_email?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'active' && user.status !== 'suspended') ||
        (statusFilter === 'suspended' && user.status === 'suspended');

      return matchesSearch && matchesStatus;
    });
  }, [performers, searchQuery, statusFilter]);

  // Mutación para actualizar usuario
  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PerformerProfile.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-performers']);
      setShowUserDialog(false);
      setSelectedUser(null);
    },
  });

  const handleUserAction = (user, action) => {
    setSelectedUser(user);
    setActionType(action);
    setShowUserDialog(true);
  };

  const confirmAction = () => {
    if (!selectedUser) return;

    if (actionType === 'suspend') {
      updateUserMutation.mutate({
        id: selectedUser.id,
        data: { status: 'suspended', suspended_at: new Date().toISOString() }
      });
    } else if (actionType === 'activate') {
      updateUserMutation.mutate({
        id: selectedUser.id,
        data: { status: 'active', suspended_at: null }
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map(i => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar por nombre o email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="active">Activos</SelectItem>
            <SelectItem value="suspended">Suspendidos</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => queryClient.invalidateQueries(['admin-performers'])}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Actualizar
        </Button>
      </div>

      {/* Tabla de usuarios */}
      <Card className="border-slate-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Nivel</TableHead>
              <TableHead>Tareas</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Registro</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                  No se encontraron usuarios
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map(user => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={user.avatar_url} />
                        <AvatarFallback className="bg-slate-200">
                          {user.display_name?.charAt(0) || user.user_email?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{user.display_name || 'Sin nombre'}</p>
                        <p className="text-xs text-slate-500">ID: {user.id?.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600">{user.user_email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-violet-50 text-violet-700 border-violet-200">
                      <Zap className="w-3 h-3 mr-1" />
                      Nivel {user.level || 1}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.tasks_completed || 0}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      {(user.rating || 0).toFixed(1)}
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.status === 'suspended' ? (
                      <Badge className="bg-red-100 text-red-700">Suspendido</Badge>
                    ) : (
                      <Badge className="bg-green-100 text-green-700">Activo</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-slate-500 text-sm">
                    {user.created_at && format(parseISO(user.created_at), "d MMM yyyy", { locale: es })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(`/performer/${user.id}`, '_blank')}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {user.status === 'suspended' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => handleUserAction(user, 'activate')}
                        >
                          <UserCheck className="w-4 h-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleUserAction(user, 'suspend')}
                        >
                          <UserX className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Diálogo de confirmación */}
      <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'suspend' ? 'Suspender Usuario' : 'Activar Usuario'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'suspend' 
                ? `¿Estás seguro de que deseas suspender a ${selectedUser?.display_name || selectedUser?.user_email}? El usuario no podrá acceder a la plataforma.`
                : `¿Estás seguro de que deseas reactivar a ${selectedUser?.display_name || selectedUser?.user_email}?`
              }
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUserDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={confirmAction}
              className={actionType === 'suspend' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}
              disabled={updateUserMutation.isPending}
            >
              {updateUserMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {actionType === 'suspend' ? 'Suspender' : 'Activar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// TAB: EMPRESAS
// ============================================
function CompaniesTab() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [showCompanyDialog, setShowCompanyDialog] = useState(false);

  const { data: companies = [], isLoading } = useQuery({
    queryKey: ['admin-companies'],
    queryFn: () => base44.entities.Company.filter(),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['admin-tasks'],
    queryFn: () => base44.entities.Task.filter(),
  });

  // Filtrar empresas
  const filteredCompanies = useMemo(() => {
    return companies.filter(company => {
      return !searchQuery || 
        company.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        company.owner_email?.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [companies, searchQuery]);

  // Contar tareas por empresa
  const getTaskCount = (companyId) => {
    return tasks.filter(t => t.company_id === companyId).length;
  };

  // Mutación para verificar empresa
  const updateCompanyMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Company.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-companies']);
      setShowCompanyDialog(false);
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map(i => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar empresa..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" onClick={() => queryClient.invalidateQueries(['admin-companies'])}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Actualizar
        </Button>
      </div>

      {/* Tabla de empresas */}
      <Card className="border-slate-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Empresa</TableHead>
              <TableHead>Propietario</TableHead>
              <TableHead>Industria</TableHead>
              <TableHead>Tareas</TableHead>
              <TableHead>Verificada</TableHead>
              <TableHead>Registro</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCompanies.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                  No se encontraron empresas
                </TableCell>
              </TableRow>
            ) : (
              filteredCompanies.map(company => (
                <TableRow key={company.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={company.logo_url} />
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          {company.name?.charAt(0) || 'E'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{company.name}</p>
                        <p className="text-xs text-slate-500">{company.website}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600">{company.owner_email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{company.industry || 'Sin especificar'}</Badge>
                  </TableCell>
                  <TableCell>{getTaskCount(company.id)}</TableCell>
                  <TableCell>
                    {company.is_verified ? (
                      <Badge className="bg-green-100 text-green-700">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Verificada
                      </Badge>
                    ) : (
                      <Badge className="bg-slate-100 text-slate-600">No verificada</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-slate-500 text-sm">
                    {company.created_at && format(parseISO(company.created_at), "d MMM yyyy", { locale: es })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                      {!company.is_verified && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => {
                            setSelectedCompany(company);
                            setShowCompanyDialog(true);
                          }}
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Diálogo de verificación */}
      <Dialog open={showCompanyDialog} onOpenChange={setShowCompanyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verificar Empresa</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas verificar a {selectedCompany?.name}? 
              La empresa mostrará una insignia de verificación.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompanyDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                updateCompanyMutation.mutate({
                  id: selectedCompany.id,
                  data: { is_verified: true, verified_at: new Date().toISOString() }
                });
              }}
              className="bg-green-600 hover:bg-green-700"
              disabled={updateCompanyMutation.isPending}
            >
              {updateCompanyMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Verificar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Continúa en la parte 2...

// ============================================
// TAB: TAREAS
// ============================================
function TasksTab() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [actionType, setActionType] = useState(null);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['admin-tasks'],
    queryFn: () => base44.entities.Task.filter(),
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['admin-companies'],
    queryFn: () => base44.entities.Company.filter(),
  });

  // Mapear empresas por ID
  const companyMap = useMemo(() => {
    const map = {};
    companies.forEach(c => { map[c.id] = c; });
    return map;
  }, [companies]);

  // Filtrar tareas
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = !searchQuery || 
        task.title?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tasks, searchQuery, statusFilter]);

  // Mutación para actualizar tarea
  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Task.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-tasks']);
      setShowTaskDialog(false);
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id) => base44.entities.Task.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-tasks']);
      setShowTaskDialog(false);
    },
  });

  const handleTaskAction = (task, action) => {
    setSelectedTask(task);
    setActionType(action);
    setShowTaskDialog(true);
  };

  const confirmAction = () => {
    if (!selectedTask) return;

    if (actionType === 'cancel') {
      updateTaskMutation.mutate({
        id: selectedTask.id,
        data: { status: 'cancelled' }
      });
    } else if (actionType === 'delete') {
      deleteTaskMutation.mutate(selectedTask.id);
    }
  };

  const statusColors = {
    open: 'bg-blue-100 text-blue-700',
    in_progress: 'bg-amber-100 text-amber-700',
    under_review: 'bg-purple-100 text-purple-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-slate-100 text-slate-700',
    disputed: 'bg-red-100 text-red-700',
  };

  const statusLabels = {
    open: 'Abierta',
    in_progress: 'En Progreso',
    under_review: 'En Revisión',
    completed: 'Completada',
    cancelled: 'Cancelada',
    disputed: 'Disputada',
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map(i => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar tarea..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="open">Abiertas</SelectItem>
            <SelectItem value="in_progress">En Progreso</SelectItem>
            <SelectItem value="under_review">En Revisión</SelectItem>
            <SelectItem value="completed">Completadas</SelectItem>
            <SelectItem value="cancelled">Canceladas</SelectItem>
            <SelectItem value="disputed">Disputadas</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => queryClient.invalidateQueries(['admin-tasks'])}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Actualizar
        </Button>
      </div>

      {/* Tabla de tareas */}
      <Card className="border-slate-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tarea</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Presupuesto</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Aplicaciones</TableHead>
              <TableHead>Creada</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTasks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                  No se encontraron tareas
                </TableCell>
              </TableRow>
            ) : (
              filteredTasks.map(task => {
                const company = companyMap[task.company_id];
                return (
                  <TableRow key={task.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium truncate max-w-xs">{task.title}</p>
                        <p className="text-xs text-slate-500">ID: {task.id?.slice(0, 8)}...</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={company?.logo_url} />
                          <AvatarFallback className="text-xs">{company?.name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{company?.name || 'Desconocida'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">${task.budget}</span>
                    </TableCell>
                    <TableCell>
                      <Badge className={statusColors[task.status]}>
                        {statusLabels[task.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>{task.applications_count || 0}</TableCell>
                    <TableCell className="text-slate-500 text-sm">
                      {task.created_at && format(parseISO(task.created_at), "d MMM yyyy", { locale: es })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(`/task?id=${task.id}`, '_blank')}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {task.status !== 'cancelled' && task.status !== 'completed' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                            onClick={() => handleTaskAction(task, 'cancel')}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleTaskAction(task, 'delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Diálogo de confirmación */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'cancel' ? 'Cancelar Tarea' : 'Eliminar Tarea'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'cancel' 
                ? `¿Estás seguro de que deseas cancelar la tarea "${selectedTask?.title}"?`
                : `¿Estás seguro de que deseas eliminar la tarea "${selectedTask?.title}"? Esta acción no se puede deshacer.`
              }
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTaskDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={confirmAction}
              className="bg-red-600 hover:bg-red-700"
              disabled={updateTaskMutation.isPending || deleteTaskMutation.isPending}
            >
              {(updateTaskMutation.isPending || deleteTaskMutation.isPending) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {actionType === 'cancel' ? 'Cancelar Tarea' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// TAB: DISPUTAS
// ============================================
function DisputesTab() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [showResolveDialog, setShowResolveDialog] = useState(false);
  const [resolution, setResolution] = useState('');
  const [resolutionType, setResolutionType] = useState('refund_full');

  const { data: disputes = [], isLoading } = useQuery({
    queryKey: ['admin-disputes'],
    queryFn: () => base44.entities.Dispute.filter(),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['admin-tasks'],
    queryFn: () => base44.entities.Task.filter(),
  });

  // Mapear tareas por ID
  const taskMap = useMemo(() => {
    const map = {};
    tasks.forEach(t => { map[t.id] = t; });
    return map;
  }, [tasks]);

  // Filtrar disputas
  const filteredDisputes = useMemo(() => {
    return disputes.filter(dispute => {
      return statusFilter === 'all' || dispute.status === statusFilter;
    });
  }, [disputes, statusFilter]);

  // Mutación para resolver disputa
  const resolveDisputeMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Dispute.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-disputes']);
      setShowResolveDialog(false);
      setSelectedDispute(null);
      setResolution('');
    },
  });

  const handleResolve = () => {
    if (!selectedDispute || !resolution) return;

    resolveDisputeMutation.mutate({
      id: selectedDispute.id,
      data: {
        status: 'resolved',
        resolution: resolution,
        resolution_type: resolutionType,
        resolved_at: new Date().toISOString(),
        resolved_by: 'admin'
      }
    });
  };

  const statusColors = {
    open: 'bg-red-100 text-red-700',
    in_review: 'bg-amber-100 text-amber-700',
    resolved: 'bg-green-100 text-green-700',
    cancelled: 'bg-slate-100 text-slate-700',
  };

  const statusLabels = {
    open: 'Abierta',
    in_review: 'En Revisión',
    resolved: 'Resuelta',
    cancelled: 'Cancelada',
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Alerta de disputas pendientes */}
      {filteredDisputes.filter(d => d.status === 'open' || d.status === 'in_review').length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="font-medium text-red-900">
                  {filteredDisputes.filter(d => d.status === 'open' || d.status === 'in_review').length} disputas requieren atención
                </p>
                <p className="text-sm text-red-700">
                  Por favor revisa y resuelve las disputas pendientes
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filtros */}
      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="open">Abiertas</SelectItem>
            <SelectItem value="in_review">En Revisión</SelectItem>
            <SelectItem value="resolved">Resueltas</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => queryClient.invalidateQueries(['admin-disputes'])}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Actualizar
        </Button>
      </div>

      {/* Lista de disputas */}
      {filteredDisputes.length === 0 ? (
        <Card className="border-slate-200">
          <CardContent className="p-8 text-center">
            <CheckCircle className="w-12 h-12 text-green-300 mx-auto mb-4" />
            <p className="text-slate-600">No hay disputas {statusFilter !== 'all' ? statusLabels[statusFilter]?.toLowerCase() + 's' : ''}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredDisputes.map(dispute => {
            const task = taskMap[dispute.task_id];
            return (
              <Card key={dispute.id} className={`border-slate-200 ${dispute.status === 'open' ? 'border-red-200' : ''}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={statusColors[dispute.status]}>
                          {statusLabels[dispute.status]}
                        </Badge>
                        <span className="text-sm text-slate-500">
                          {dispute.created_at && format(parseISO(dispute.created_at), "d MMM yyyy, HH:mm", { locale: es })}
                        </span>
                      </div>
                      
                      <h3 className="font-semibold text-lg text-slate-900 mb-2">
                        {dispute.reason || 'Disputa'}
                      </h3>
                      
                      {task && (
                        <p className="text-sm text-slate-600 mb-2">
                          <span className="font-medium">Tarea:</span> {task.title}
                        </p>
                      )}
                      
                      <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                        <div>
                          <p className="text-slate-500">Abierta por:</p>
                          <p className="font-medium">{dispute.opened_by_email}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Contra:</p>
                          <p className="font-medium">{dispute.against_email}</p>
                        </div>
                      </div>

                      {dispute.description && (
                        <div className="mt-4 p-4 bg-slate-50 rounded-lg">
                          <p className="text-sm text-slate-700">{dispute.description}</p>
                        </div>
                      )}

                      {dispute.resolution && (
                        <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
                          <p className="text-sm font-medium text-green-800 mb-1">Resolución:</p>
                          <p className="text-sm text-green-700">{dispute.resolution}</p>
                        </div>
                      )}
                    </div>

                    {(dispute.status === 'open' || dispute.status === 'in_review') && (
                      <Button
                        onClick={() => {
                          setSelectedDispute(dispute);
                          setShowResolveDialog(true);
                        }}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <Gavel className="w-4 h-4 mr-2" />
                        Resolver
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Diálogo de resolución */}
      <Dialog open={showResolveDialog} onOpenChange={setShowResolveDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Resolver Disputa</DialogTitle>
            <DialogDescription>
              Proporciona una resolución para esta disputa.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Tipo de Resolución</Label>
              <Select value={resolutionType} onValueChange={setResolutionType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="refund_full">Reembolso completo al cliente</SelectItem>
                  <SelectItem value="refund_partial">Reembolso parcial (50%)</SelectItem>
                  <SelectItem value="pay_performer">Pagar al performer</SelectItem>
                  <SelectItem value="no_action">Sin acción financiera</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Descripción de la Resolución</Label>
              <Textarea
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                placeholder="Explica cómo se resolvió la disputa..."
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResolveDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleResolve}
              className="bg-green-600 hover:bg-green-700"
              disabled={!resolution || resolveDisputeMutation.isPending}
            >
              {resolveDisputeMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirmar Resolución
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// TAB: TRANSACCIONES
// ============================================
function TransactionsTab() {
  const queryClient = useQueryClient();
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['admin-transactions'],
    queryFn: () => base44.entities.Transaction.filter(),
  });

  // Filtrar transacciones
  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      const matchesType = typeFilter === 'all' || tx.type === typeFilter;
      const matchesStatus = statusFilter === 'all' || tx.status === statusFilter;
      return matchesType && matchesStatus;
    });
  }, [transactions, typeFilter, statusFilter]);

  // Calcular totales
  const totals = useMemo(() => {
    const completed = transactions.filter(t => t.status === 'completed');
    const payments = completed.filter(t => t.type === 'payment').reduce((sum, t) => sum + (t.amount || 0), 0);
    const withdrawals = completed.filter(t => t.type === 'withdrawal').reduce((sum, t) => sum + (t.amount || 0), 0);
    const pending = transactions.filter(t => t.status === 'pending').reduce((sum, t) => sum + (t.amount || 0), 0);
    
    return { payments, withdrawals, pending };
  }, [transactions]);

  const typeColors = {
    payment: 'bg-green-100 text-green-700',
    withdrawal: 'bg-blue-100 text-blue-700',
    refund: 'bg-amber-100 text-amber-700',
    fee: 'bg-slate-100 text-slate-700',
  };

  const statusColors = {
    pending: 'bg-amber-100 text-amber-700',
    completed: 'bg-green-100 text-green-700',
    failed: 'bg-red-100 text-red-700',
    cancelled: 'bg-slate-100 text-slate-700',
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map(i => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Resumen */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <ArrowDownLeft className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Pagos</p>
                <p className="text-2xl font-bold text-slate-900">${totals.payments.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <ArrowUpRight className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Retiros</p>
                <p className="text-2xl font-bold text-slate-900">${totals.withdrawals.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Pendiente</p>
                <p className="text-2xl font-bold text-slate-900">${totals.pending.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-4">
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            <SelectItem value="payment">Pagos</SelectItem>
            <SelectItem value="withdrawal">Retiros</SelectItem>
            <SelectItem value="refund">Reembolsos</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="pending">Pendiente</SelectItem>
            <SelectItem value="completed">Completado</SelectItem>
            <SelectItem value="failed">Fallido</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => queryClient.invalidateQueries(['admin-transactions'])}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Actualizar
        </Button>
        <Button variant="outline">
          <Download className="w-4 h-4 mr-2" />
          Exportar
        </Button>
      </div>

      {/* Tabla de transacciones */}
      <Card className="border-slate-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Monto</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Fecha</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTransactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                  No se encontraron transacciones
                </TableCell>
              </TableRow>
            ) : (
              filteredTransactions.map(tx => (
                <TableRow key={tx.id}>
                  <TableCell className="font-mono text-xs">
                    {tx.id?.slice(0, 8)}...
                  </TableCell>
                  <TableCell className="text-slate-600 text-sm">
                    {tx.user_email}
                  </TableCell>
                  <TableCell>
                    <Badge className={typeColors[tx.type]}>
                      {tx.type === 'payment' ? 'Pago' : 
                       tx.type === 'withdrawal' ? 'Retiro' :
                       tx.type === 'refund' ? 'Reembolso' : tx.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className={`font-semibold ${tx.type === 'payment' ? 'text-green-600' : 'text-slate-900'}`}>
                      {tx.type === 'payment' ? '+' : '-'}${tx.amount}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[tx.status]}>
                      {tx.status === 'pending' ? 'Pendiente' :
                       tx.status === 'completed' ? 'Completado' :
                       tx.status === 'failed' ? 'Fallido' : tx.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-slate-600 text-sm max-w-xs truncate">
                    {tx.description || '-'}
                  </TableCell>
                  <TableCell className="text-slate-500 text-sm">
                    {tx.created_at && format(parseISO(tx.created_at), "d MMM, HH:mm", { locale: es })}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

// ============================================
// TAB: CONFIGURACIÃ“N
// ============================================
function SettingsTab() {
  const [platformFee, setPlatformFee] = useState('10');
  const [minWithdrawal, setMinWithdrawal] = useState('50');
  const [maxApplications, setMaxApplications] = useState('10');

  return (
    <div className="space-y-6">
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle>Configuración de la Plataforma</CardTitle>
          <CardDescription>
            Ajusta los parámetros globales del sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Comisiones */}
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-slate-500" />
              Comisiones y Pagos
            </h3>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Comisión de la plataforma (%)</Label>
                <Input
                  type="number"
                  value={platformFee}
                  onChange={(e) => setPlatformFee(e.target.value)}
                  min="0"
                  max="50"
                />
                <p className="text-xs text-slate-500">
                  Porcentaje que se cobra por cada transacción
                </p>
              </div>
              <div className="space-y-2">
                <Label>Retiro mínimo ($)</Label>
                <Input
                  type="number"
                  value={minWithdrawal}
                  onChange={(e) => setMinWithdrawal(e.target.value)}
                  min="0"
                />
                <p className="text-xs text-slate-500">
                  Monto mínimo para solicitar retiro
                </p>
              </div>
            </div>
          </div>

          {/* Límites */}
          <div className="space-y-4 pt-6 border-t">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Shield className="w-5 h-5 text-slate-500" />
              Límites y Restricciones
            </h3>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Máx. aplicaciones por tarea</Label>
                <Input
                  type="number"
                  value={maxApplications}
                  onChange={(e) => setMaxApplications(e.target.value)}
                  min="1"
                />
                <p className="text-xs text-slate-500">
                  Límite de aplicaciones que puede recibir una tarea
                </p>
              </div>
              <div className="space-y-2">
                <Label>Días para completar disputa</Label>
                <Input
                  type="number"
                  defaultValue="7"
                  min="1"
                />
                <p className="text-xs text-slate-500">
                  Días máximos para resolver una disputa
                </p>
              </div>
            </div>
          </div>

          {/* Administradores */}
          <div className="space-y-4 pt-6 border-t">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-slate-500" />
              Administradores
            </h3>
            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-sm text-slate-600 mb-3">
                Emails con acceso al panel de administración:
              </p>
              <div className="space-y-2">
                {ADMIN_EMAILS.map((email, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span className="font-mono">{email}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-4">
                Para agregar más administradores, edita la constante ADMIN_EMAILS en AdminDashboard.jsx
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t">
            <Button className="bg-blue-600 hover:bg-blue-700">
              Guardar Cambios
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Info del sistema */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle>Información del Sistema</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500">Versión</p>
              <p className="font-medium">1.0.0</p>
            </div>
            <div>
              <p className="text-slate-500">Ambiente</p>
              <p className="font-medium">Producción</p>
            </div>
            <div>
              <p className="text-slate-500">Base de datos</p>
              <p className="font-medium">Supabase (PostgreSQL)</p>
            </div>
            <div>
              <p className="text-slate-500">Última actualización</p>
              <p className="font-medium">{format(new Date(), "d MMM yyyy, HH:mm", { locale: es })}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}