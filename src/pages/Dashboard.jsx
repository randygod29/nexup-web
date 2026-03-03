import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { NotificationService } from "@/services/NotificationService";
import ApplicantReviewModal from "@/components/ApplicantReviewModal";
import { ProfileProgressBanner } from "@/components/ProfileProgress";
import { TipsCarousel } from "@/components/OnboardingTips";
import DeliveryModal from "@/components/DeliveryModal";
import { 
  EarningsChart, 
  TasksChart, 
  ActivityTimeline, 
  UpcomingDeadlines,
  PerformanceStats,
  QuickActions
} from "@/components/DashboardStats";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Briefcase,
  Clock,
  DollarSign,
  CheckCircle,
  Plus,
  ArrowRight,
  MoreVertical,
  Eye,
  Users,
  TrendingUp,
  Wallet,
  Star,
  Building2,
  FileText,
  MessageSquare,
  Loader2,
  Crown,
  ShieldCheck,
  Lock,
  Zap,
  ArrowUpRight,
  CircleDot,
  Package,
  BarChart3,
  Search,
  ChevronRight,
  Sparkles,
  Pencil,
  Trash2,
  AlertTriangle,
} from "lucide-react";

/* --------------------------------------------------
   DESIGN TOKENS & CONSTANTS
   -------------------------------------------------- */
const statusConfig = {
  open:         { label: "Abierta",      color: "bg-sky-50 text-sky-700 ring-sky-200",        dot: "bg-sky-500" },
  in_progress:  { label: "En Progreso",  color: "bg-amber-50 text-amber-700 ring-amber-200",  dot: "bg-amber-500" },
  under_review: { label: "En Revisión",  color: "bg-violet-50 text-violet-700 ring-violet-200", dot: "bg-violet-500" },
  completed:    { label: "Completada",   color: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  cancelled:    { label: "Cancelada",    color: "bg-slate-50 text-slate-500 ring-slate-200",   dot: "bg-slate-400" },
  disputed:     { label: "En Disputa",   color: "bg-rose-50 text-rose-700 ring-rose-200",     dot: "bg-rose-500" },
};

const appStatusConfig = {
  pending:   { label: "Pendiente",  color: "bg-amber-50 text-amber-700" },
  accepted:  { label: "Aceptada",   color: "bg-emerald-50 text-emerald-700" },
  rejected:  { label: "Rechazada",  color: "bg-rose-50 text-rose-700" },
  withdrawn: { label: "Retirada",   color: "bg-slate-50 text-slate-500" },
};

const roleConfig = {
  admin:    { label: 'Administrador', color: 'bg-rose-50 text-rose-700',  icon: Crown },
  manager:  { label: 'Manager',       color: 'bg-blue-50 text-blue-700',  icon: ShieldCheck },
  employee: { label: 'Empleado',      color: 'bg-slate-100 text-slate-600', icon: Briefcase },
};

/* --------------------------------------------------
   MICRO COMPONENTS
   -------------------------------------------------- */
const StatCard = ({ icon: Icon, label, value, accent = "blue", trend, subtitle }) => {
  const accents = {
    blue:    "from-blue-500 to-blue-600",
    emerald: "from-emerald-500 to-emerald-600",
    amber:   "from-amber-500 to-amber-600",
    violet:  "from-violet-500 to-violet-600",
    rose:    "from-rose-500 to-rose-600",
    slate:   "from-slate-400 to-slate-500",
  };

  return (
    <div className="group relative bg-white rounded-2xl border border-slate-200/60 p-5 hover:shadow-lg hover:shadow-slate-200/50 transition-all duration-300 hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${accents[accent]} flex items-center justify-center shadow-sm`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        {trend && (
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            trend > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
          }`}>
            {trend > 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
        <p className="text-sm text-slate-500 mt-0.5">{label}</p>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
};

const StatusBadge = ({ status }) => {
  const config = statusConfig[status] || statusConfig.open;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ring-1 ring-inset ${config.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
};

const TaskRow = ({ task, showAmount = true, actions }) => {
  const navigate = useNavigate();
  return (
    <div 
      className="group flex items-center gap-4 p-4 rounded-xl hover:bg-slate-50/80 transition-all duration-200 border border-transparent hover:border-slate-200/60 cursor-pointer select-none"
      onClick={(e) => {
        // Don't navigate if clicking on dropdown/buttons
        if (e.target.closest('button') || e.target.closest('[role="menuitem"]') || e.target.closest('[data-radix-collection-item]')) return;
        navigate(`/task?id=${task.id}`);
      }}
    >
      <div className="flex-1 min-w-0">
        <span className="font-medium text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1 block">
          {task.title}
        </span>
        <div className="flex items-center gap-3 mt-1.5">
          {showAmount && <span className="text-sm font-medium text-slate-600">${task.payment_amount || 0}</span>}
          {task.applications_count > 0 && (
            <span className="text-xs text-slate-400">{task.applications_count} aplicaciones</span>
          )}
          {task.deadline && (
            <span className="text-xs text-slate-400">
              {format(new Date(task.deadline), "d MMM", { locale: es })}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <StatusBadge status={task.status} />
        {actions}
      </div>

    </div>
  );
};

const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4">
    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
      <Icon className="w-8 h-8 text-slate-400" />
    </div>
    <h3 className="text-base font-semibold text-slate-900 mb-1">{title}</h3>
    <p className="text-sm text-slate-500 text-center max-w-sm mb-4">{description}</p>
    {action}
  </div>
);

const SectionHeader = ({ title, description, action, icon: Icon }) => (
  <div className="flex items-center justify-between mb-5">
    <div className="flex items-center gap-3">
      {Icon && (
        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
          <Icon className="w-4 h-4 text-slate-600" />
        </div>
      )}
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {description && <p className="text-sm text-slate-500">{description}</p>}
      </div>
    </div>
    {action}
  </div>
);

/* --------------------------------------------------
   MAIN COMPONENT
   -------------------------------------------------- */
export default function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [deliveryTask, setDeliveryTask] = useState(null); // tarea para el modal de entrega
  const [taskToApprove, setTaskToApprove] = useState(null);
  const [taskToRevise, setTaskToRevise] = useState(null);
  const [revisionNote, setRevisionNote] = useState('');

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: ownedCompanies = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  const { data: memberships = [] } = useQuery({
    queryKey: ['myMemberships', user?.email],
    queryFn: () => base44.entities.CompanyMember.filter({ user_email: user?.email, status: 'active' }),
    enabled: !!user?.email,
  });

  const { data: profile } = useQuery({
    queryKey: ['myProfile', user?.email],
    queryFn: () => base44.entities.PerformerProfile.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  const ownedCompany = ownedCompanies[0];
  const membership = memberships[0];
  const performerProfile = profile?.[0];
  const hasOwnCompany = !!ownedCompany;
  const hasMembership = !!membership;
  const hasCompanyAccess = hasOwnCompany || hasMembership;
  const companyId = hasOwnCompany ? ownedCompany.id : membership?.company_id;
  const userRole = hasOwnCompany ? 'admin' : membership?.role;
  const canPostTasks = userRole === 'admin' || userRole === 'manager' || membership?.permissions?.can_post_tasks;
  const canApproveWork = userRole === 'admin' || userRole === 'manager' || membership?.permissions?.can_approve_work;
  const canViewReports = userRole === 'admin' || userRole === 'manager' || membership?.permissions?.can_view_reports;
  const isCompany = hasCompanyAccess;
  const isPerformer = !!performerProfile;

  const { data: companyTasks = [] } = useQuery({
    queryKey: ['companyTasks', companyId],
    queryFn: () => base44.entities.Task.filter({ company_id: companyId }, '-created_date'),
    enabled: !!companyId,
  });

  const { data: taskApplications = [] } = useQuery({
    queryKey: ['taskApplications', companyId],
    queryFn: () => base44.entities.TaskApplication.filter({ company_id: companyId }, '-created_date'),
    enabled: !!companyId && canApproveWork,
  });

  const { data: myApplications = [] } = useQuery({
    queryKey: ['myApplications', user?.email],
    queryFn: () => base44.entities.TaskApplication.filter({ performer_email: user?.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const { data: assignedTasks = [] } = useQuery({
    queryKey: ['assignedTasks', user?.email],
    queryFn: () => base44.entities.Task.filter({ assigned_to: user?.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['myTransactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_email: user?.email }, '-created_at'),
    enabled: !!user?.email && isPerformer,
  });

  const { data: myReviews = [] } = useQuery({
    queryKey: ['myReviews', user?.email],
    queryFn: () => base44.entities.Review.filter({ reviewee_email: user?.email }, '-created_at'),
    enabled: !!user?.email && isPerformer,
  });

  const { data: recentNotifications = [] } = useQuery({
    queryKey: ['recentNotifications', user?.email],
    queryFn: () => base44.entities.Notification.filter({ user_email: user?.email }, '-created_at'),
    enabled: !!user?.email,
  });

  const recentActivities = useMemo(() => {
    return recentNotifications.slice(0, 10).map(n => ({
      id: n.id, type: n.type, title: n.title,
      description: n.message, created_at: n.created_at, link: n.link,
    }));
  }, [recentNotifications]);

  const { data: companyInfo } = useQuery({
    queryKey: ['companyInfo', companyId],
    queryFn: async () => {
      const companies = await base44.entities.Company.filter({ id: companyId });
      return companies[0];
    },
    enabled: !!companyId && !hasOwnCompany,
  });

  const companyName = hasOwnCompany ? ownedCompany?.name : companyInfo?.name;

  const acceptApplicationMutation = useMutation({
    mutationFn: async ({ applicationId, taskId, performerEmail, performerName }) => {
      const tasks = await base44.entities.Task.filter({ id: taskId });
      const task = tasks[0];
      await base44.entities.TaskApplication.update(applicationId, { status: 'accepted' });
      await base44.entities.Task.update(taskId, { 
        status: 'in_progress', assigned_to: performerEmail, assigned_performer_name: performerName
      });
      try {
        await NotificationService.applicationAccepted(performerEmail, task?.title, companyName || 'La empresa', taskId);
      } catch (error) { console.warn('Error notificación:', error.message); }
      
      const conversationId = `conv_${taskId}_${Date.now()}`;
      try {
        await base44.entities.Conversation.create({
          conversation_id: conversationId, task_id: taskId, task_title: task?.title,
          participant_1_email: user.email, participant_1_name: companyName || user.full_name || 'Empresa', participant_1_type: 'company',
          participant_2_email: performerEmail, participant_2_name: performerName, participant_2_type: 'performer',
          last_message_content: `¡Hola ${performerName}! Has sido seleccionado para la tarea "${task?.title}". ¡Empecemos a trabajar!`,
          last_message_at: new Date().toISOString(), unread_count_1: 0, unread_count_2: 1,
        });
        await base44.entities.Message.create({
          conversation_id: conversationId, task_id: taskId,
          sender_email: user.email, sender_name: companyName || user.full_name || 'Empresa', sender_type: 'company',
          recipient_email: performerEmail, recipient_name: performerName,
          content: `¡Hola ${performerName}! Has sido seleccionado para la tarea "${task?.title}". ¡Empecemos a trabajar!`,
          message_type: 'text', read: false,
        });
      } catch (error) { console.warn('Error creando conversación:', error.message); }
      
      const otherApps = taskApplications.filter(a => a.task_id === taskId && a.id !== applicationId);
      for (const app of otherApps) {
        await base44.entities.TaskApplication.update(app.id, { status: 'rejected' });
        try { await NotificationService.applicationRejected(app.performer_email, task?.title, companyName || 'La empresa', taskId); }
        catch (error) { console.warn('Error notificación:', error.message); }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taskApplications'] });
      queryClient.invalidateQueries({ queryKey: ['companyTasks'] });
      queryClient.invalidateQueries({ queryKey: ['allMessages'] });
    },
  });

  const rejectApplicationMutation = useMutation({
    mutationFn: async ({ applicationId, performerEmail, taskTitle, taskId }) => {
      await base44.entities.TaskApplication.update(applicationId, { status: 'rejected' });
      try {
        await NotificationService.applicationRejected(performerEmail, taskTitle, companyName || 'La empresa', taskId);
      } catch (error) { console.warn('Error notificación:', error.message); }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['taskApplications'] }); },
  });

  const approveWorkMutation = useMutation({
    mutationFn: async ({ taskId, taskTitle, performerEmail, paymentAmount }) => {
      await base44.entities.Task.update(taskId, { status: 'completed', completed_at: new Date().toISOString() });
      try {
        const performerProfiles = await base44.entities.PerformerProfile.filter({ user_email: performerEmail });
        const performerData = performerProfiles[0];
        if (performerData) {
          await base44.entities.PerformerProfile.update(performerData.id, {
            available_balance: (performerData.available_balance || 0) + paymentAmount,
            total_earned: (performerData.total_earned || 0) + paymentAmount,
            tasks_completed: (performerData.tasks_completed || 0) + 1,
            xp: (performerData.xp || 0) + 50,
          });
        }
      } catch (error) { console.warn('No se pudo actualizar perfil del performer:', error.message); }
      try {
        await base44.entities.Transaction.create({
          user_email: performerEmail, type: 'earning', amount: paymentAmount, status: 'completed',
          task_id: taskId, task_title: taskTitle, description: `Pago por completar "${taskTitle}"`,
        });
      } catch (error) { console.warn('No se pudo crear transaccion:', error.message); }
      try {
        const { BadgeService } = await import('@/services/BadgeService');
        await BadgeService.onTaskCompleted(performerEmail);
        await BadgeService.onPaymentReceived(performerEmail);
      } catch (error) { console.warn('Error verificando badges:', error.message); }
      try {
        await NotificationService.taskApproved(performerEmail, taskTitle, companyName || 'La empresa', taskId);
        await NotificationService.paymentReceived(performerEmail, paymentAmount, taskTitle, taskId);
      } catch (error) { console.warn('Error notificación:', error.message); }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companyTasks'] });
      queryClient.invalidateQueries({ queryKey: ['assignedTasks'] });
    },
  });

  const requestRevisionMutation = useMutation({
    mutationFn: async ({ taskId, taskTitle, performerEmail }) => {
      await base44.entities.Task.update(taskId, { status: 'in_progress', revision_requested_at: new Date().toISOString() });
      try {
        await base44.entities.Notification.create({
          user_email: performerEmail, type: 'revision_requested', title: 'Revisión solicitada',
          message: `Se ha solicitado una revisión para "${taskTitle}"`,
          link: `/task/${taskId}`, task_id: taskId, task_title: taskTitle,
          from_user_name: companyName || 'La empresa', read: false,
        });
      } catch (error) { console.warn('Error notificación:', error.message); }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companyTasks'] });
      queryClient.invalidateQueries({ queryKey: ['assignedTasks'] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId) => {
      await base44.entities.Task.delete(taskId);
    },
    onSuccess: () => {
      setTaskToDelete(null);
      queryClient.invalidateQueries({ queryKey: ['companyTasks'] });
    },
  });

  if (userLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="animate-pulse space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-slate-200 rounded-2xl" />
            <div className="space-y-2">
              <div className="h-6 w-48 bg-slate-200 rounded-lg" />
              <div className="h-4 w-32 bg-slate-100 rounded" />
            </div>
          </div>
          <div className="grid md:grid-cols-4 gap-5">
            {[1,2,3,4].map(i => <div key={i} className="h-32 bg-slate-100 rounded-2xl" />)}
          </div>
          <div className="h-96 bg-slate-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-200">
          <Briefcase className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Accede a tu Dashboard</h2>
        <p className="text-slate-500 mb-6">Inicia sesión para gestionar tus tareas y proyectos</p>
        <Button size="lg" onClick={() => navigate('/login')} className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200">
          Iniciar Sesión
        </Button>
      </div>
    );
  }

  const activeTasks = companyTasks.filter(t => t.status === 'open' || t.status === 'in_progress');
  const completedTasks = companyTasks.filter(t => t.status === 'completed');
  const tasksUnderReview = companyTasks.filter(t => t.status === 'under_review');
  const pendingApplications = taskApplications.filter(a => a.status === 'pending');
  const performerActiveTasks = assignedTasks.filter(t => t.status === 'in_progress');
  const performerCompletedTasks = assignedTasks.filter(t => t.status === 'completed');
  const performerUnderReview = assignedTasks.filter(t => t.status === 'under_review');
  const totalEarned = performerProfile?.total_earned || 0;
  const availableBalance = performerProfile?.available_balance || 0;

  /* RENDER */
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* HEADER  */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="flex items-center gap-4">
          <Avatar className="w-14 h-14 ring-2 ring-white shadow-lg">
            <AvatarImage src={performerProfile?.avatar_url} />
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-600 text-white text-lg font-bold">
              {(user.full_name || user.email)?.[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              ¡Hola, {user.full_name?.split(' ')[0] || 'Usuario'}!
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              {hasCompanyAccess && (
                <>
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-sm text-slate-500">{companyName}</span>
                  {userRole && (
                    <Badge className={`text-[10px] px-1.5 py-0 ${roleConfig[userRole]?.color}`}>
                      {roleConfig[userRole]?.label}
                    </Badge>
                  )}
                </>
              )}
              {!hasCompanyAccess && isPerformer && (
                <span className="text-sm text-slate-500">Performer</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          {canPostTasks && (
            <Button onClick={() => navigate('/post-task')} className="bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-200 gap-2">
              <Plus className="w-4 h-4" />
              Publicar Tarea
            </Button>
          )}
          <Button variant="outline" onClick={() => navigate('/browse')} className="gap-2 border-slate-200 hover:border-slate-300">
            <Search className="w-4 h-4" />
            Buscar Tareas
          </Button>
        </div>
      </div>

      {/* Tips y Progreso */}
      <TipsCarousel context="dashboard" />
      {isPerformer && <ProfileProgressBanner profile={performerProfile} />}

      {/* TAB NAVIGATION  */}
      {isCompany && isPerformer && (
        <div className="border-b border-slate-200">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-transparent h-auto p-0 gap-1">
              {[
                { value: 'overview', label: 'Resumen', icon: BarChart3 },
                { value: 'company', label: 'Empresa', icon: Building2 },
                { value: 'performer', label: 'Performer', icon: Zap },
              ].map(tab => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="px-4 py-2.5 rounded-lg data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:shadow-none text-slate-500 hover:text-slate-700 gap-2 transition-colors"
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      )}

      {/* COMPANY SECTION
          */}
      {isCompany && (activeTab === 'overview' || activeTab === 'company') && (
        <div className="space-y-8">
          
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Briefcase} label="Tareas Activas" value={activeTasks.length} accent="blue" />
            <StatCard icon={Users} label="Apps Pendientes" value={pendingApplications.length} accent="amber" 
              subtitle={pendingApplications.length > 0 ? "Requieren atención" : undefined} />
            <StatCard icon={CheckCircle} label="Completadas" value={completedTasks.length} accent="emerald" />
            {canViewReports ? (
              <StatCard icon={DollarSign} label="Total Gastado" value={`$${hasOwnCompany ? ownedCompany?.total_spent || 0 : '---'}`} accent="violet" />
            ) : (
              <StatCard icon={Lock} label="Restringido" value="---" accent="slate" subtitle="Sin permisos" />
            )}
          </div>

          {/* Tasks Under Review Alert */}
          {canApproveWork && tasksUnderReview.length > 0 && (
            <div className="bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-200/60 rounded-2xl p-6">
              <SectionHeader 
                icon={Clock} 
                title={`Trabajos Pendientes de Aprobación (${tasksUnderReview.length})`}
                description="Revisa y aprueba los trabajos entregados"
              />
              <div className="space-y-3 mt-2">
                {tasksUnderReview.map(task => (
                  <div key={task.id} className="flex items-center justify-between bg-white rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-violet-100 text-violet-700 text-sm">
                          {task.assigned_performer_name?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <Link to={`/task?id=${task.id}`} className="font-medium text-sm text-slate-900 hover:text-blue-600">
                          {task.title}
                        </Link>
                        <p className="text-xs text-slate-500">
                          por {task.assigned_performer_name}  ${task.payment_amount}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm" variant="outline"
                        className="text-amber-600 border-amber-200 hover:bg-amber-50 h-8 text-xs"
                        onClick={() => { setTaskToRevise(task); setRevisionNote(''); }}
                      >
                        Solicitar Revisión
                      </Button>
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 h-8 text-xs shadow-sm"
                        onClick={() => setTaskToApprove(task)}
                      >
                        Revisar y Aprobar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Company Tasks */}
          <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
            <div className="p-6 pb-0">
              <SectionHeader 
                icon={Briefcase} 
                title="Tareas de la Empresa" 
                description={`${companyTasks.length} tareas en total`}
                action={canPostTasks && (
                  <Button size="sm" variant="ghost" onClick={() => navigate('/post-task')} className="text-blue-600 hover:text-blue-700 gap-1">
                    <Plus className="w-4 h-4" /> Nueva
                  </Button>
                )}
              />
            </div>
            <div className="px-4 pb-4">
              {companyTasks.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="Sin tareas todavía"
                  description="Publica tu primera tarea y comienza a recibir aplicaciones de performers"
                  action={canPostTasks && (
                    <Button onClick={() => navigate('/post-task')} className="bg-blue-600 hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" /> Publicar Tarea
                    </Button>
                  )}
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {companyTasks.slice(0, 8).map(task => (
                    <TaskRow key={task.id} task={task} actions={
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => navigate(`/task?id=${task.id}`)}>
                            <Eye className="w-4 h-4 mr-2" /> Ver Detalle
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('/messages')}>
                            <MessageSquare className="w-4 h-4 mr-2" /> Mensajes
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(`/task?id=${task.id}`)}>
                            <Pencil className="w-4 h-4 mr-2" /> Modificar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                            onClick={(e) => { e.stopPropagation(); setTaskToDelete(task); }}
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    } />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Pending Applications */}
          {canApproveWork && pendingApplications.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
              <div className="p-6 pb-0">
                <SectionHeader 
                  icon={Users} 
                  title={`Aplicaciones Pendientes (${pendingApplications.length})`}
                  description="Revisa y acepta aplicantes para tus tareas"
                />
              </div>
              <div className="px-4 pb-4 space-y-2">
                {pendingApplications.slice(0, 5).map(app => (
                  <div 
                    key={app.id} 
                    className="flex items-center justify-between p-4 rounded-xl hover:bg-amber-50/60 hover:border-amber-200 border border-transparent transition-all cursor-pointer"
                    onClick={() => setSelectedApplicant(app)}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-amber-100 text-amber-700 text-sm">
                          {app.performer_name?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm text-slate-900">{app.performer_name}</p>
                        <p className="text-xs text-slate-500">Para: {app.task_title}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-blue-500 hidden sm:inline">Revisar perfil</span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* No permissions message */}
          {!canPostTasks && !canApproveWork && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200/60 p-8 text-center">
              <Lock className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-semibold text-slate-900 mb-1">Acceso Limitado</h3>
              <p className="text-sm text-slate-500">Contacta a un administrador si necesitas más permisos.</p>
            </div>
          )}
        </div>
      )}

      {/* PERFORMER SECTION
          */}
      {isPerformer && (activeTab === 'overview' || activeTab === 'performer') && (
        <div className="space-y-8">
          
          {/* Performer Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Clock} label="En Progreso" value={performerActiveTasks.length} accent="amber" />
            <StatCard icon={CheckCircle} label="Completadas" value={performerCompletedTasks.length} accent="emerald" />
            <StatCard icon={Wallet} label="Disponible" value={`$${availableBalance}`} accent="blue" />
            <StatCard icon={TrendingUp} label="Total Ganado" value={`$${totalEarned}`} accent="violet" />
          </div>

          {/* Active Tasks - Performer */}
          {performerActiveTasks.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
              <div className="p-6 pb-0">
                <SectionHeader icon={Zap} title="Tareas Activas" description="Tareas en las que estás trabajando" />
              </div>
              <div className="p-4 space-y-2">
                {performerActiveTasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-4 rounded-xl bg-blue-50/50 border border-blue-100/60 hover:border-blue-200 transition-colors">
                    <div className="flex-1 min-w-0">
                      <Link to={`/task?id=${task.id}`} className="font-medium text-slate-900 hover:text-blue-600 line-clamp-1">
                        {task.title}
                      </Link>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-sm font-medium text-slate-600">${task.payment_amount}</span>
                        {task.deadline && (
                          <span className="text-xs text-slate-400">
                            Entrega: {format(new Date(task.deadline), "d 'de' MMM", { locale: es })}
                          </span>
                        )}
                      </div>
                    </div>
                    <Button 
                      size="sm" className="bg-blue-600 hover:bg-blue-700 h-8 text-xs shadow-sm"
                      onClick={() => setDeliveryTask(task)}
                    >
                      Entregar
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Under Review - Performer */}
          {performerUnderReview.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
              <div className="p-6 pb-0">
                <SectionHeader icon={Clock} title="En Revisión" description="Esperando aprobación de la empresa" />
              </div>
              <div className="p-4 space-y-2">
                {performerUnderReview.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-4 rounded-xl bg-violet-50/50 border border-violet-100/60">
                    <div className="flex-1 min-w-0">
                      <Link to={`/task?id=${task.id}`} className="font-medium text-slate-900 hover:text-blue-600 line-clamp-1">
                        {task.title}
                      </Link>
                      <p className="text-sm text-slate-500 mt-0.5">${task.payment_amount}</p>
                    </div>
                    <Badge className="bg-violet-100 text-violet-700 ring-1 ring-violet-200">En Revisión</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My Applications */}
          <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
            <div className="p-6 pb-0">
              <SectionHeader icon={FileText} title="Mis Aplicaciones" description={`${myApplications.length} aplicaciones enviadas`} />
            </div>
            {myApplications.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="Sin aplicaciones"
                description="No has aplicado a ninguna tarea aún. Explora las tareas disponibles."
                action={
                  <Button onClick={() => navigate('/browse')} className="bg-blue-600 hover:bg-blue-700">
                    <Search className="w-4 h-4 mr-2" /> Buscar Tareas Disponibles
                  </Button>
                }
              />
            ) : (
              <div className="p-4 divide-y divide-slate-100">
                {myApplications.slice(0, 5).map(app => (
                  <div key={app.id} className="flex items-center justify-between py-3 px-2">
                    <div className="flex-1 min-w-0">
                      <Link to={`/task?id=${app.task_id}`} className="text-sm font-medium text-slate-900 hover:text-blue-600 truncate block">
                        {app.task_title}
                      </Link>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {format(new Date(app.created_date), "d 'de' MMM, yyyy", { locale: es })}
                      </p>
                    </div>
                    <Badge className={`text-xs ${appStatusConfig[app.status]?.color || 'bg-slate-100'}`}>
                      {appStatusConfig[app.status]?.label || app.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Empty state for no assigned tasks */}
          {performerActiveTasks.length === 0 && performerUnderReview.length === 0 && myApplications.length === 0 && (
            <EmptyState
              icon={Search}
              title="Sin tareas asignadas"
              description="Explora las tareas disponibles y aplica para comenzar a trabajar"
              action={
                <Button onClick={() => navigate('/browse')} className="bg-blue-600 hover:bg-blue-700">
                  <Search className="w-4 h-4 mr-2" /> Buscar Tareas
                </Button>
              }
            />
          )}

          {/* Progress & Level */}
          <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
            <div className="p-6">
              <SectionHeader icon={Sparkles} title="Tu Progreso" description="Sube de nivel completando más tareas" />
              <div className="mt-4">
                {(() => {
                  const xp = performerProfile?.xp || 0;
                  const level = performerProfile?.level || Math.floor(xp / 100) + 1;
                  const progress = (xp % 100);
                  return (
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-200/50">
                          <span className="text-2xl font-bold text-white">{level}</span>
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-slate-900">Nivel {level}</p>
                          <p className="text-sm text-slate-500">{xp} XP total  {100 - progress} XP para siguiente nivel</p>
                          <div className="w-full h-2 bg-slate-100 rounded-full mt-2 overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-500"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3 pt-2">
                        <div className="text-center p-3 bg-slate-50 rounded-xl">
                          <p className="text-lg font-bold text-slate-900">{performerProfile?.tasks_completed || 0}</p>
                          <p className="text-xs text-slate-500">Tareas</p>
                        </div>
                        <div className="text-center p-3 bg-slate-50 rounded-xl">
                          <p className="text-lg font-bold text-slate-900">{performerProfile?.rating?.toFixed(1) || ''}</p>
                          <p className="text-xs text-slate-500">Rating</p>
                        </div>
                        <div className="text-center p-3 bg-slate-50 rounded-xl">
                          <p className="text-lg font-bold text-slate-900">{myReviews.length}</p>
                          <p className="text-xs text-slate-500">Reseñas</p>
                        </div>
                      </div>

                      {/* Badges */}
                      {performerProfile?.badges?.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100 mt-3">
                          {performerProfile.badges.map((badge, i) => (
                            <Badge key={i} className="bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                              <Star className="w-3 h-3 mr-1" />
                              {badge}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 
         NO PROFILE / SETUP
          */}
      {!isCompany && !isPerformer && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="group bg-white rounded-2xl border border-slate-200/60 p-8 hover:shadow-lg hover:shadow-blue-100/50 transition-all duration-300 hover:-translate-y-1 cursor-pointer"
            onClick={() => navigate('/company-settings')}
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mb-5 shadow-lg shadow-blue-200/50">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Quiero Publicar Tareas</h3>
            <p className="text-sm text-slate-500 mb-4">Crea un perfil de empresa para empezar a publicar micro-tareas y encontrar talento</p>
            <span className="inline-flex items-center text-sm font-medium text-blue-600 group-hover:text-blue-700 gap-1">
              Configurar Empresa <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>

          <div className="group bg-white rounded-2xl border border-slate-200/60 p-8 hover:shadow-lg hover:shadow-emerald-100/50 transition-all duration-300 hover:-translate-y-1 cursor-pointer"
            onClick={() => navigate('/profile')}
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center mb-5 shadow-lg shadow-emerald-200/50">
              <Zap className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Quiero Trabajar en Tareas</h3>
            <p className="text-sm text-slate-500 mb-4">Configura tu perfil de performer para empezar a ganar dinero con micro-tareas</p>
            <span className="inline-flex items-center text-sm font-medium text-emerald-600 group-hover:text-emerald-700 gap-1">
              Crear Perfil <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </div>
      )}

      {/*  Gráficas y Stats (performer)  */}
      {isPerformer && (activeTab === 'overview' || activeTab === 'performer') && (
        <>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <EarningsChart transactions={transactions} />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <TasksChart tasks={assignedTasks} applications={myApplications} />
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <ActivityTimeline activities={recentActivities} />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <UpcomingDeadlines tasks={assignedTasks} />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <PerformanceStats 
                profile={performerProfile} 
                tasks={assignedTasks} 
                reviews={myReviews} 
              />
            </div>
          </div>
        </>
      )}

      {/*  Gráficas (company)  */}
      {isCompany && (activeTab === 'overview' || activeTab === 'company') && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
            <UpcomingDeadlines tasks={companyTasks} />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
            <PerformanceStats tasks={companyTasks} />
          </div>
        </div>
      )}

      {/* Delete Task Confirmation Dialog */}
      <Dialog open={!!taskToDelete} onOpenChange={(open) => !open && setTaskToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600">
              <Trash2 className="w-5 h-5" />
              Eliminar Tarea
            </DialogTitle>
            <DialogDescription>
              {taskToDelete?.assigned_to ? (
                <span className="text-amber-600 font-medium">
                  Esta tarea tiene un performer asignado. Eliminarla requiere notificar al performer y puede afectar acuerdos en curso.
                </span>
              ) : (
                `¿Estás seguro que deseas eliminar "${taskToDelete?.title}"? Esta acción no se puede deshacer.`
              )}
            </DialogDescription>
          </DialogHeader>
          {taskToDelete?.assigned_to && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium mb-1">Performer asignado</p>
                  <p>El performer será notificado de la cancelación. Si hay pagos en curso, deberás resolver la disputa antes de eliminar.</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setTaskToDelete(null)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive"
              onClick={() => deleteTaskMutation.mutate(taskToDelete?.id)}
              disabled={deleteTaskMutation.isPending || (taskToDelete?.status === 'in_progress' && taskToDelete?.assigned_to)}
            >
              {deleteTaskMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              {taskToDelete?.assigned_to ? 'Cancelar y Eliminar' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      {/* ===== MODAL: CONFIRMAR APROBACIÓN ===== */}
      <Dialog open={!!taskToApprove} onOpenChange={(open) => { if (!open) setTaskToApprove(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              Revisar y Aprobar Trabajo
            </DialogTitle>
            <DialogDescription>
              Confirma que revisaste el trabajo entregado antes de liberar el pago.
            </DialogDescription>
          </DialogHeader>

          {taskToApprove && (
            <div className="space-y-4 py-2">
              <div className="p-4 bg-slate-50 rounded-xl space-y-1">
                <p className="font-semibold text-slate-900">{taskToApprove.title}</p>
                <p className="text-sm text-slate-500">
                  Entregado por <span className="font-medium text-slate-700">{taskToApprove.assigned_performer_name}</span>
                </p>
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-200">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  <span className="font-bold text-emerald-700 text-lg">${taskToApprove.payment_amount}</span>
                  <span className="text-xs text-slate-500">se liberará al performer</span>
                </div>
              </div>

              {taskToApprove.delivery_notes && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Notas del performer</p>
                  <div className="p-3 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {taskToApprove.delivery_notes}
                  </div>
                </div>
              )}

              {taskToApprove.delivery_link && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Enlace de entrega</p>
                  <a href={taskToApprove.delivery_link} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 bg-white border border-slate-200 rounded-lg text-sm text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <FileText className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{taskToApprove.delivery_link}</span>
                    <ArrowUpRight className="w-3 h-3 flex-shrink-0 ml-auto" />
                  </a>
                </div>
              )}

              {taskToApprove.delivery_files && (() => {
                try {
                  const files = JSON.parse(taskToApprove.delivery_files);
                  if (!files.length) return null;
                  return (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Archivos adjuntos ({files.length})</p>
                      <div className="space-y-1.5">
                        {files.map((file, idx) => (
                          <a key={idx} href={file.url} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-2 p-2.5 bg-white border border-slate-200 rounded-lg hover:border-violet-300 hover:bg-violet-50 transition-colors"
                          >
                            <FileText className="w-4 h-4 text-slate-400 flex-shrink-0" />
                            <span className="text-sm text-slate-700 truncate">{file.name}</span>
                            <ArrowUpRight className="w-3 h-3 text-slate-400 ml-auto flex-shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  );
                } catch { return null; }
              })()}

              <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">
                  Al aprobar, se liberará <strong>${taskToApprove.payment_amount}</strong> al performer. Esta acción no se puede deshacer.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button variant="outline" onClick={() => setTaskToApprove(null)}>
              Cancelar, revisar más
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 gap-2"
              onClick={() => {
                approveWorkMutation.mutate({
                  taskId: taskToApprove.id, taskTitle: taskToApprove.title,
                  performerEmail: taskToApprove.assigned_to, paymentAmount: taskToApprove.payment_amount,
                });
                setTaskToApprove(null);
              }}
              disabled={approveWorkMutation.isPending}
            >
              {approveWorkMutation.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <CheckCircle className="w-4 h-4" />
              }
              Confirmar y Liberar Pago
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== MODAL: SOLICITAR REVISIÓN ===== */}
      <Dialog open={!!taskToRevise} onOpenChange={(open) => { if (!open) { setTaskToRevise(null); setRevisionNote(''); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Solicitar Revisión
            </DialogTitle>
            <DialogDescription>
              Explica al performer qué necesita corregir o mejorar.
            </DialogDescription>
          </DialogHeader>

          {taskToRevise && (
            <div className="space-y-4 py-2">
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="font-semibold text-slate-900">{taskToRevise.title}</p>
                <p className="text-sm text-slate-500">Entregado por <span className="font-medium">{taskToRevise.assigned_performer_name}</span></p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  ¿Qué necesita cambiar? <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="Describe con claridad qué debe corregir o mejorar el performer..."
                  value={revisionNote}
                  onChange={(e) => setRevisionNote(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
                {revisionNote.length > 0 && revisionNote.length < 10 && (
                  <p className="text-xs text-red-500">Por favor describe el cambio con más detalle.</p>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button variant="outline" onClick={() => { setTaskToRevise(null); setRevisionNote(''); }}>
              Cancelar
            </Button>
            <Button
              variant="outline"
              className="border-amber-300 text-amber-700 hover:bg-amber-50 gap-2"
              disabled={!revisionNote || revisionNote.length < 10 || requestRevisionMutation.isPending}
              onClick={() => {
                requestRevisionMutation.mutate({
                  taskId: taskToRevise.id, taskTitle: taskToRevise.title,
                  performerEmail: taskToRevise.assigned_to, revisionNote,
                });
                setTaskToRevise(null);
                setRevisionNote('');
              }}
            >
              {requestRevisionMutation.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <AlertTriangle className="w-4 h-4" />
              }
              Enviar Solicitud de Revisión
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Applicant Review Modal */}
      <ApplicantReviewModal
        applicant={selectedApplicant}
        isOpen={!!selectedApplicant}
        onClose={() => setSelectedApplicant(null)}
        showTaskInfo={true}
        onAccept={(app) => {
          acceptApplicationMutation.mutate({
            applicationId: app.id, taskId: app.task_id,
            performerEmail: app.performer_email, performerName: app.performer_name
          });
          setSelectedApplicant(null);
        }}
        onReject={(app) => {
          rejectApplicationMutation.mutate({
            applicationId: app.id, performerEmail: app.performer_email,
            taskTitle: app.task_title, taskId: app.task_id
          });
          setSelectedApplicant(null);
        }}
        isAccepting={acceptApplicationMutation.isPending}
        isRejecting={rejectApplicationMutation.isPending}
      />

      {/* Modal de entrega de trabajo */}
      <DeliveryModal
        isOpen={!!deliveryTask}
        onClose={() => setDeliveryTask(null)}
        task={deliveryTask}
        userEmail={user?.email}
        userName={performerProfile?.display_name || user?.full_name}
        companyEmail={deliveryTask?.created_by}
        onSuccess={() => setDeliveryTask(null)}
      />

    </div>
  );
}