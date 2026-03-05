import React, { useState, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { base44, supabase } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { NotificationService } from "@/services/NotificationService";
import { StripeService } from "@/services/StripeService";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import ReviewForm from "@/components/reviews/ReviewForm";
import ReviewList from "@/components/reviews/ReviewList";
import DeliveryModal from "@/components/DeliveryModal";
import EditTaskModal from "@/components/EditTaskModal";
// ===== NUEVOS IMPORTS PARA PAGOS Y DISPUTAS =====
import { PayTaskButton } from "@/components/PaymentDialog";
import { OpenDisputeButton } from "@/components/DisputeDialog";
import { ReportButton } from "@/components/ReportDialog";
// ================================================
import MilestoneManager from "@/components/MilestoneManager";
import {
  ArrowLeft,
  Clock,
  DollarSign,
  Calendar,
  ShieldCheck,
  Lock,
  Star,
  Zap,
  FileText,
  CheckCircle,
  Loader2,
  AlertTriangle,
  Users,
  CreditCard,
  Shield,
  Building2,
  MessageSquare,
  User,
  Upload,
  Send,
  RotateCcw,
  ThumbsUp,
  Paperclip,
  X,
  File,
  Image as ImageIcon,
  Download,
  CheckCheck,
  Pencil,
} from "lucide-react";

const categoryColors = {
  engineering: "bg-orange-100 text-orange-700",
  programming: "bg-blue-100 text-blue-700",
  design: "bg-pink-100 text-pink-700",
  data_entry: "bg-slate-100 text-slate-700",
  translation: "bg-green-100 text-green-700",
  writing: "bg-purple-100 text-purple-700",
  research: "bg-cyan-100 text-cyan-700",
  marketing: "bg-rose-100 text-rose-700",
  video: "bg-red-100 text-red-700",
  audio: "bg-amber-100 text-amber-700",
  legal: "bg-indigo-100 text-indigo-700",
  finance: "bg-emerald-100 text-emerald-700",
  other: "bg-gray-100 text-gray-700",
};

const categoryLabels = {
  engineering: "Ingeniería",
  programming: "Programación",
  design: "Diseño",
  data_entry: "Entrada de Datos",
  translation: "Traducción",
  writing: "Escritura",
  research: "Investigación",
  marketing: "Marketing",
  video: "Video",
  audio: "Audio",
  legal: "Legal",
  finance: "Finanzas",
  other: "Otro",
};

const statusLabels = {
  open: "Abierta",
  in_progress: "En Progreso",
  under_review: "En Revisión",
  completed: "Completada",
  cancelled: "Cancelada",
  disputed: "Disputada",
};

const statusColors = {
  open: "bg-blue-100 text-blue-700",
  in_progress: "bg-amber-100 text-amber-700",
  under_review: "bg-purple-100 text-purple-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-slate-100 text-slate-700",
  disputed: "bg-red-100 text-red-700",
};

// ===== LABELS PARA ESTADO DE PAGO =====
const paymentStatusLabels = {
  unpaid: "Sin Pagar",
  paid: "Pagado",
  in_escrow: "En Escrow",
  released: "Liberado",
  refunded: "Reembolsado",
  disputed: "En Disputa",
};

const paymentStatusColors = {
  unpaid: "bg-slate-100 text-slate-700",
  paid: "bg-blue-100 text-blue-700",
  in_escrow: "bg-amber-100 text-amber-700",
  released: "bg-green-100 text-green-700",
  refunded: "bg-purple-100 text-purple-700",
  disputed: "bg-red-100 text-red-700",
};
// ======================================

export default function TaskDetail() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id: routeId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlParams = new URLSearchParams(window.location.search);
  const queryId = urlParams.get('id');
  const taskId = routeId || queryId;
  const paymentResult = searchParams.get('payment'); // 'success' | 'cancelled'

  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [showNdaDialog, setShowNdaDialog] = useState(false);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [showDeliverDialog, setShowDeliverDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showHoursDialog, setShowHoursDialog] = useState(false);
  const [hoursWorkedInput, setHoursWorkedInput] = useState('');
  const [showPaymentBanner, setShowPaymentBanner] = useState(paymentResult === 'success');
  const [coverLetter, setCoverLetter] = useState('');
  const [proposedAmount, setProposedAmount] = useState('');
  const [ndaRead, setNdaRead] = useState(false);
  const [ndaAccepted, setNdaAccepted] = useState(false);
  const fileInputRef = useRef(null);

  // Current user
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) return base44.auth.me();
      return null;
    },
  });

  // Task data
  const { data: task, isLoading } = useQuery({
    queryKey: ['task', taskId],
    queryFn: async () => {
      const tasks = await base44.entities.Task.filter({ id: taskId });
      return tasks[0];
    },
    enabled: !!taskId,
  });

  // User's performer profile
  const { data: profile } = useQuery({
    queryKey: ['myProfile', user?.email],
    queryFn: () => base44.entities.PerformerProfile.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  // User's company (to check if they're the owner)
  const { data: companies = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  // Existing application
  const { data: existingApplication } = useQuery({
    queryKey: ['myApplication', taskId, user?.email],
    queryFn: () => base44.entities.TaskApplication.filter({ 
      task_id: taskId, 
      performer_email: user?.email 
    }),
    enabled: !!user?.email && !!taskId,
  });

  // Check if user already reviewed this task
  const { data: existingReview } = useQuery({
    queryKey: ['myReview', taskId, user?.email],
    queryFn: () => base44.entities.Review.filter({ 
      task_id: taskId, 
      reviewer_email: user?.email 
    }),
    enabled: !!user?.email && !!taskId,
  });

  // Get reviews for this task
  const { data: taskReviews = [] } = useQuery({
    queryKey: ['taskReviews', taskId],
    queryFn: () => base44.entities.Review.filter({ task_id: taskId }, '-created_at'),
    enabled: !!taskId,
  });

  // Cargar aplicaciones de esta tarea (para mostrar al owner)
  const { data: taskApplications = [] } = useQuery({
    queryKey: ['taskApplications', taskId],
    queryFn: () => base44.entities.TaskApplication.filter({ task_id: taskId }, '-created_date'),
    enabled: !!taskId,
  });

  const applyMutation = useMutation({
    mutationFn: async (applicationData) => {
      const result = await base44.entities.TaskApplication.create(applicationData);
      
      // Notificar a la empresa que alguien aplicó
      try {
        await NotificationService.taskApplication(
          task?.created_by, // El creador de la tarea
          task?.title,
          profile?.[0]?.display_name || user?.full_name,
          taskId
        );
      } catch (error) {
        console.error('Error enviando notificación:', error);
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myApplication'] });
      setShowApplyDialog(false);
      setCoverLetter('');
    },
  });

  const handleApply = () => {
    if (task?.requires_nda && !ndaAccepted) {
      setShowNdaDialog(true);
      return;
    }

    applyMutation.mutate({
      task_id: taskId,
      task_title: task?.title,
      performer_email: user?.email,
      performer_name: profile?.[0]?.display_name || user?.full_name,
      cover_letter: coverLetter,
      proposed_amount: proposedAmount ? parseFloat(proposedAmount) : null,
      status: 'pending',
      nda_signed: task?.requires_nda ? ndaAccepted : false,
      nda_signed_at: task?.requires_nda && ndaAccepted ? new Date().toISOString() : null,
      company_id: task?.company_id,
    });
  };

  // ===== MUTACIÓN: ACEPTAR APLICACIÓN =====
  const acceptApplicationMutation = useMutation({
    mutationFn: async ({ applicationId, performerEmail, performerName }) => {
      // 1. Aceptar la aplicación
      await base44.entities.TaskApplication.update(applicationId, { status: 'accepted' });
      
      // 2. Asignar performer a la tarea
      await base44.entities.Task.update(taskId, { 
        status: 'in_progress',
        assigned_to: performerEmail,
        assigned_performer_name: performerName
      });

      // 3. Notificar al performer aceptado
      const companyName = task?.company_name || companies[0]?.name || 'La empresa';
      try {
        await NotificationService.applicationAccepted(
          performerEmail,
          task?.title,
          companyName,
          taskId
        );
      } catch (error) {
        console.error('Error enviando notificación de aceptación:', error);
      }

      // 4. Crear conversación automática
      const conversationId = `conv_${taskId}_${Date.now()}`;
      try {
        await base44.entities.Conversation.create({
          conversation_id: conversationId,
          task_id: taskId,
          task_title: task?.title,
          participant_1_email: user.email,
          participant_1_name: companyName,
          participant_1_type: 'company',
          participant_2_email: performerEmail,
          participant_2_name: performerName,
          participant_2_type: 'performer',
          last_message_content: `¡Hola ${performerName}! Has sido seleccionado para la tarea "${task?.title}". ¡Empecemos a trabajar!`,
          last_message_at: new Date().toISOString(),
          unread_count_1: 0,
          unread_count_2: 1,
        });

        await base44.entities.Message.create({
          conversation_id: conversationId,
          task_id: taskId,
          sender_email: user.email,
          sender_name: companyName,
          sender_type: 'company',
          recipient_email: performerEmail,
          recipient_name: performerName,
          content: `¡Hola ${performerName}! Has sido seleccionado para la tarea "${task?.title}". ¡Empecemos a trabajar!`,
          message_type: 'text',
          read: false,
        });

        console.log('Conversación creada exitosamente:', conversationId);
      } catch (error) {
        console.error('Error creando conversación:', error);
      }

      // 5. Rechazar otras aplicaciones pendientes
      const otherApps = taskApplications.filter(a => a.id !== applicationId && a.status === 'pending');
      for (const app of otherApps) {
        await base44.entities.TaskApplication.update(app.id, { status: 'rejected' });
        try {
          await NotificationService.applicationRejected(
            app.performer_email,
            task?.title,
            companyName,
            taskId
          );
        } catch (error) {
          console.error('Error notificando rechazo:', error);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task'] });
      queryClient.invalidateQueries({ queryKey: ['taskApplications'] });
    },
  });

  // ===== MUTACIÓN: RECHAZAR APLICACIÓN =====
  const rejectApplicationMutation = useMutation({
    mutationFn: async ({ applicationId, performerEmail }) => {
      await base44.entities.TaskApplication.update(applicationId, { status: 'rejected' });
      const companyName = task?.company_name || companies[0]?.name || 'La empresa';
      try {
        await NotificationService.applicationRejected(
          performerEmail,
          task?.title,
          companyName,
          taskId
        );
      } catch (error) {
        console.error('Error notificando rechazo:', error);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taskApplications'] });
    },
  });

  // ===== FUNCIÓN: ENVIAR MENSAJE DESDE TASKDETAIL =====
  const handleSendMessage = async (recipientEmail, recipientName) => {
    const companyName = task?.company_name || companies[0]?.name || user?.full_name || 'Empresa';
    
    try {
      // Buscar conversación existente para esta tarea
      const existingConvs = await base44.entities.Conversation.filter({ task_id: taskId });
      
      if (existingConvs.length > 0) {
        // Ya existe, navegar directamente abriendo esa conversación
        const conv = existingConvs[0];
        navigate(`/messages?conv=${conv.conversation_id || conv.id}`);
        return;
      }

      // Crear nueva conversación
      const conversationId = `conv_${taskId}_${Date.now()}`;
      await base44.entities.Conversation.create({
        conversation_id: conversationId,
        task_id: taskId,
        task_title: task?.title,
        participant_1_email: user.email,
        participant_1_name: isCompanyOwner ? companyName : (profile?.[0]?.display_name || user?.full_name),
        participant_1_type: isCompanyOwner ? 'company' : 'performer',
        participant_2_email: recipientEmail,
        participant_2_name: recipientName,
        participant_2_type: isCompanyOwner ? 'performer' : 'company',
        last_message_at: new Date().toISOString(),
        unread_count_1: 0,
        unread_count_2: 0,
      });

      navigate(`/messages?with=${recipientEmail}`);
    } catch (error) {
      console.error('Error creando conversación:', error);
      navigate(`/messages?with=${recipientEmail}`);
    }
  };

  // ===== MUTACIÓN: ENTREGAR TRABAJO (Performer) =====
  // ===== MUTACIÓN: APROBAR TRABAJO (Empresa) =====
  const approveWorkMutation = useMutation({
    mutationFn: async () => {
      // 1. Marcar tarea como completada
      await base44.entities.Task.update(taskId, { 
        status: 'completed',
        completed_at: new Date().toISOString()
      });
      
      const paymentAmount = task?.payment_amount || 0;

      // 2. Liberar escrow en Stripe (Edge Function real)
      // Si falla, la tarea igual queda completada — se puede reintentar desde admin
      try {
        await StripeService.releaseEscrow(taskId, user?.email);
      } catch (stripeErr) {
        console.warn('Stripe releaseEscrow falló (se puede reintentar desde admin):', stripeErr.message);
      }

      // 3. Actualizar perfil del performer (XP, estadísticas)
      try {
        const performerProfiles = await base44.entities.PerformerProfile.filter({ user_email: task.assigned_to });
        const performerData = performerProfiles[0];
        
        if (performerData) {
          await base44.entities.PerformerProfile.update(performerData.id, {
            total_earned: (performerData.total_earned || 0) + paymentAmount,
            tasks_completed: (performerData.tasks_completed || 0) + 1,
            xp: (performerData.xp || 0) + 50,
          });
        }
      } catch (error) {
        console.warn('No se pudo actualizar perfil del performer:', error.message);
      }

      // 4. Verificar badges
      try {
        const { BadgeService } = await import('@/services/BadgeService');
        await BadgeService.onTaskCompleted(task.assigned_to);
        await BadgeService.onPaymentReceived(task.assigned_to);
      } catch (error) {
        console.warn('Error verificando badges:', error.message);
      }
      
      // 5. Notificaciones
      const companyName = task?.company_name || companies[0]?.name || 'La empresa';
      try {
        await NotificationService.taskApproved(task.assigned_to, task?.title, companyName, taskId);
        await NotificationService.paymentReceived(task.assigned_to, paymentAmount, task?.title, taskId);
      } catch (error) {
        console.warn('Error enviando notificacion:', error.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task'] });
    },
  });

  // ===== MUTACIÓN: PEDIR REVISIÓN (Empresa) =====
  const requestRevisionMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Task.update(taskId, { 
        status: 'in_progress',
        submitted_at: null,
      });
      
      try {
        await base44.entities.Notification.create({
          user_email: task.assigned_to,
          type: 'revision_requested',
          title: 'Revision solicitada',
          message: `La empresa ha solicitado cambios en "${task?.title}"`,
          link: `/task/${taskId}`,
          task_id: taskId,
          task_title: task?.title,
          read: false,
        });
      } catch (error) {
        console.error('Error enviando notificacion:', error);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task'] });
    },
  });

  const hasApplied = existingApplication && existingApplication.length > 0;
  const hasReviewed = existingReview && existingReview.length > 0;
  const isCompanyOwner = task?.company_id && companies.some(c => c.id === task.company_id);
  const isAssignedPerformer = task?.assigned_to === user?.email;
  const isTaskCompleted = task?.status === 'completed';

  // Can review: task completed + participated + hasn't reviewed yet
  const canReview = isTaskCompleted && !hasReviewed && (isCompanyOwner || isAssignedPerformer);
  
  // ===== NUEVAS VARIABLES PARA PAGOS =====
  const needsPayment = isCompanyOwner && task?.status === 'in_progress' && (!task?.payment_status || task?.payment_status === 'unpaid');
  const isInEscrow = task?.payment_status === 'in_escrow';
  const canOpenDispute = (isCompanyOwner || isAssignedPerformer) && (task?.status === 'in_progress' || task?.status === 'under_review');
  // Puede editar: dueño de empresa + tarea abierta o en progreso sin pago realizado
  const canEdit = isCompanyOwner && (
    task?.status === 'open' ||
    (task?.status === 'in_progress' && !isInEscrow)
  );
  // =======================================

  // ===== EFECTO: RETORNO DESDE STRIPE =====
  // Cuando Stripe redirige de vuelta con ?payment=success, actualizamos la tarea
  // como respaldo al webhook (que puede tardar unos segundos)
  React.useEffect(() => {
    if (paymentResult === 'success' && task && task.payment_status !== 'in_escrow') {
      // Actualizar tarea optimistamente
      base44.entities.Task.update(task.id, {
        payment_status: 'in_escrow',
        paid_at: new Date().toISOString(),
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      }).catch(err => console.warn('Error actualizando payment_status:', err));

      // El webhook de Stripe crea la transacción oficial con stripe_session_id.
      // El frontend NO crea transacción para evitar duplicados.

      // Limpiar el param de la URL sin recargar la página
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        next.delete('payment');
        return next;
      }, { replace: true });
    }

    if (paymentResult === 'cancelled') {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        next.delete('payment');
        return next;
      }, { replace: true });
    }
  }, [paymentResult, task?.id, task?.payment_status]);
  // =========================================
  
  // ===== VARIABLES PARA ENTREGA Y APROBACIÓN =====
  const canSubmitWork = isAssignedPerformer && task?.status === 'in_progress';
  const isUnderReview = task?.status === 'under_review';
  const canApproveWork = isCompanyOwner && isUnderReview;
  // ================================================

  // Review target info
  const getReviewTarget = () => {
    if (isCompanyOwner) {
      // Company owner reviews the performer
      return {
        revieweeEmail: task?.assigned_to,
        revieweeName: task?.assigned_performer_name,
        revieweeType: 'performer',
        reviewerType: 'company'
      };
    } else if (isAssignedPerformer) {
      // Performer reviews the company
      return {
        revieweeEmail: task?.company_name,
        revieweeName: task?.company_name,
        revieweeType: 'company',
        reviewerType: 'performer'
      };
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
          <div>
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Tarea No Encontrada</h2>
        <p className="text-slate-600 mb-6">Esta tarea puede haber sido eliminada o no existe.</p>
        <Button onClick={() => navigate('/browse')}>
          Explorar Tareas
        </Button>
      </div>
    );
  }

  const reviewTarget = getReviewTarget();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* Banner de pago exitoso */}
      {showPaymentBanner && (
        <div className="mb-6 flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
          <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
            <CheckCheck className="w-5 h-5 text-green-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-green-900">¡Pago realizado exitosamente!</p>
            <p className="text-sm text-green-700">Los fondos están retenidos en escrow y se liberarán al performer cuando apruebes el trabajo.</p>
          </div>
          <button
            onClick={() => setShowPaymentBanner(false)}
            className="text-green-500 hover:text-green-700 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Banner de pago cancelado */}
      {paymentResult === 'cancelled' && (
        <div className="mb-6 flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-800">El pago fue cancelado. Puedes intentarlo de nuevo cuando estés listo.</p>
        </div>
      )}

      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => navigate(-1)}
        className="mb-6 text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Volver
      </Button>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header Card */}
          <Card className="border-slate-200/60 overflow-hidden">
            {task.boost_level && task.boost_level !== 'none' && (
              <div className={`px-4 py-2 text-sm font-medium ${
                task.boost_level === 'urgent' 
                  ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white' 
                  : 'bg-gradient-to-r from-blue-500 to-violet-500 text-white'
              }`}>
                <Zap className="w-4 h-4 inline mr-2" />
                {task.boost_level === 'urgent' ? 'Tarea Urgente' : 'Tarea Destacada'}
              </div>
            )}
            <CardContent className="p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <Badge className={categoryColors[task.category]}>
                    {categoryLabels[task.category]}
                  </Badge>
                  <h1 className="text-2xl font-bold text-slate-900 mt-2">{task.title}</h1>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Botón editar — solo visible para la empresa dueña */}
                  {canEdit && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowEditDialog(true)}
                      className="gap-1.5 text-slate-600 hover:text-blue-600 hover:border-blue-300"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar
                    </Button>
                  )}
                  {/* ===== BOTÓN DE REPORTAR TAREA ===== */}
                  <ReportButton
                    type="task"
                    targetId={task?.id}
                    targetName={task?.title}
                    reporterEmail={user?.email}
                  />
                  {/* =================================== */}
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm text-slate-600 mb-6">
                <span className="flex items-center gap-1">
                  <Building2 className="w-4 h-4" />
                  {task.company_name}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(task.created_at), 'dd MMM yyyy', { locale: es })}
                </span>
                {task.deadline && (
                  <span className="flex items-center gap-1 text-amber-600">
                    <Clock className="w-4 h-4" />
                    Fecha límite: {format(new Date(task.deadline), 'dd MMM', { locale: es })}
                  </span>
                )}
              </div>

              <Separator className="my-6" />

              <div className="prose prose-slate max-w-none">
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Descripción</h3>
                <p className="text-slate-600 whitespace-pre-wrap">{task.description}</p>
              </div>

              {task.requirements && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Requisitos</h3>
                  <p className="text-slate-600 whitespace-pre-wrap">{task.requirements}</p>
                </div>
              )}

              {task.skills_required && task.skills_required.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Habilidades Requeridas</h3>
                  <div className="flex flex-wrap gap-2">
                    {task.skills_required.map((skill, idx) => (
                      <Badge key={idx} variant="secondary">{skill}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Entregables / Milestones ── */}
          {task.has_milestones && (
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                  Entregables del Proyecto
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <MilestoneManager
                  taskId={task.id}
                  isCompanyOwner={isCompanyOwner}
                  isAssignedPerformer={isAssignedPerformer}
                  userEmail={user?.email}
                />
              </CardContent>
            </Card>
          )}

          {/* Performer Asignado */}
          {task.assigned_to && (
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600" />
                  Performer Asignado
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-blue-100 text-blue-700 text-lg">
                        {task.assigned_performer_name?.charAt(0) || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-slate-900">{task.assigned_performer_name || 'Performer'}</p>
                      <p className="text-sm text-slate-500">{task.assigned_to}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSendMessage(task.assigned_to, task.assigned_performer_name)}
                    >
                      <MessageSquare className="w-4 h-4 mr-1" />
                      Mensaje
                    </Button>
                  </div>
                </div>
                
                {/* Estado del trabajo */}
                <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Estado:</span>
                    <Badge className={statusColors[task.status]}>
                      {statusLabels[task.status]}
                    </Badge>
                  </div>
                  {task.submitted_at && (
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-slate-600">Entregado:</span>
                      <span className="text-slate-900">
                        {format(new Date(task.submitted_at), "d 'de' MMM, yyyy", { locale: es })}
                      </span>
                    </div>
                  )}
                  {task.completed_at && (
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-slate-600">Completado:</span>
                      <span className="text-green-600 font-medium">
                        {format(new Date(task.completed_at), "d 'de' MMM, yyyy", { locale: es })}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Aplicantes - Solo visible para el owner cuando la tarea está abierta */}
          {isCompanyOwner && taskApplications.length > 0 && (
            <Card id="seccion-aplicantes" className="border-slate-200/60">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-600" />
                  Aplicantes ({taskApplications.filter(a => a.status === 'pending').length} pendientes)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {taskApplications.map(app => (
                    <div 
                      key={app.id} 
                      className={`p-4 rounded-lg border ${
                        app.status === 'pending' 
                          ? 'bg-amber-50 border-amber-200' 
                          : app.status === 'accepted'
                          ? 'bg-green-50 border-green-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-slate-200">
                              {app.performer_name?.charAt(0) || '?'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-slate-900">{app.performer_name}</p>
                            <p className="text-xs text-slate-500">
                              Aplicó el {format(new Date(app.created_date), "d 'de' MMM", { locale: es })}
                            </p>
                          </div>
                        </div>
                        <Badge className={
                          app.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                          app.status === 'accepted' ? 'bg-green-100 text-green-700' :
                          'bg-slate-100 text-slate-700'
                        }>
                          {app.status === 'pending' ? 'Pendiente' : 
                           app.status === 'accepted' ? 'Aceptado' : 'Rechazado'}
                        </Badge>
                      </div>
                      
                      {/* Carta de presentación */}
                      {app.cover_letter && (
                        <div className="mt-3 p-3 bg-white rounded border border-slate-200">
                          <p className="text-xs font-medium text-slate-500 mb-1">Carta de presentación:</p>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">{app.cover_letter}</p>
                        </div>
                      )}

                      {/* Botones de acción - solo para aplicaciones pendientes y tarea abierta */}
                      {app.status === 'pending' && task.status === 'open' && (
                        <div className="mt-3 flex gap-2">
                          <Button
                            size="sm"
                            className="flex-1 bg-green-600 hover:bg-green-700"
                            onClick={() => acceptApplicationMutation.mutate({
                              applicationId: app.id,
                              performerEmail: app.performer_email,
                              performerName: app.performer_name,
                            })}
                            disabled={acceptApplicationMutation.isPending || rejectApplicationMutation.isPending}
                          >
                            {acceptApplicationMutation.isPending ? (
                              <>
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                Aceptando...
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Aceptar
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => rejectApplicationMutation.mutate({
                              applicationId: app.id,
                              performerEmail: app.performer_email,
                            })}
                            disabled={acceptApplicationMutation.isPending || rejectApplicationMutation.isPending}
                          >
                            Rechazar
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Mensaje si la tarea está abierta y no hay aplicantes */}
          {isCompanyOwner && task.status === 'open' && taskApplications.length === 0 && (
            <Card className="border-slate-200/60 border-dashed">
              <CardContent className="p-6 text-center">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600">Aún no hay aplicantes</p>
                <p className="text-sm text-slate-500 mt-1">
                  Los performers interesados aparecerán aquí
                </p>
              </CardContent>
            </Card>
          )}

          {/* Reviews Section */}
          {taskReviews.length > 0 && (
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500" />
                  Reseñas ({taskReviews.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ReviewList reviews={taskReviews} />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="border-slate-200/60 sticky top-6">
            <CardContent className="p-6">
              <div className="space-y-4 mb-6">
                {/* Precio según tipo */}
                {task.pricing_type === 'hourly' ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Tarifa por hora</span>
                      <span className="text-2xl font-bold text-slate-900">${task.hourly_rate || 0}/hr</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Horas estimadas</span>
                      <span className="font-medium">{task.estimated_hours}h</span>
                    </div>
                    {task.hours_worked > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Horas trabajadas</span>
                        <span className="font-semibold text-blue-700">{task.hours_worked}h</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-slate-600">Total estimado</span>
                      <span className="font-bold text-emerald-700">
                        ${((task.hours_worked || task.estimated_hours || 0) * (task.hourly_rate || 0)).toFixed(0)}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Presupuesto</span>
                      <span className="text-2xl font-bold text-slate-900">${task.payment_amount || 0}</span>
                    </div>
                    {task.estimated_hours && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Horas Estimadas</span>
                        <span className="font-medium">{task.estimated_hours}h</span>
                      </div>
                    )}
                  </>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Estado</span>
                  <Badge className={statusColors[task.status]}>
                    {statusLabels[task.status]}
                  </Badge>
                </div>
                
                {/* ===== ESTADO DE PAGO ===== */}
                {task.payment_status && task.payment_status !== 'unpaid' && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Pago</span>
                    <Badge className={paymentStatusColors[task.payment_status]}>
                      {paymentStatusLabels[task.payment_status]}
                    </Badge>
                  </div>
                )}
                {/* ========================== */}
              </div>

              {/* ===== ALERTA DE ESCROW ===== */}
              {isInEscrow && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start gap-2">
                    <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-blue-800">Fondos en Escrow</p>
                      <p className="text-blue-600">El pago está retenido de forma segura hasta completar la tarea.</p>
                    </div>
                  </div>
                </div>
              )}
              {/* ============================ */}

              {/* Action Buttons */}
              {isCompanyOwner ? (
                <div className="space-y-2">
                  {/* ===== SECCIÓN: APROBAR TRABAJO ===== */}
                  {canApproveWork && (
                    <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-3">
                      <div className="text-center">
                        <FileText className="w-8 h-8 text-purple-600 mx-auto mb-1" />
                        <p className="font-medium text-purple-800">Trabajo entregado</p>
                        <p className="text-xs text-purple-600">
                          {task.submitted_at && `Entregado el ${format(new Date(task.submitted_at), "d 'de' MMM, HH:mm", { locale: es })}`}
                        </p>
                      </div>
                      
                      {/* Mostrar notas de entrega si existen */}
                      {task.delivery_notes && (
                        <div className="p-2 bg-white rounded border border-purple-100 text-sm">
                          <p className="text-xs font-medium text-slate-500 mb-1">Notas del performer:</p>
                          <p className="text-slate-700 whitespace-pre-wrap">{task.delivery_notes}</p>
                        </div>
                      )}
                      {task.delivery_link && (
                        <div className="p-2 bg-white rounded border border-purple-100 text-sm">
                          <p className="text-xs font-medium text-slate-500 mb-1">Enlace de entrega:</p>
                          <a href={task.delivery_link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all">
                            {task.delivery_link}
                          </a>
                        </div>
                      )}

                      {/* Archivos adjuntos */}
                      {task.delivery_files && (() => {
                        try {
                          const files = JSON.parse(task.delivery_files);
                          if (files.length === 0) return null;
                          return (
                            <div className="p-2 bg-white rounded border border-purple-100 text-sm">
                              <p className="text-xs font-medium text-slate-500 mb-2">Archivos adjuntos ({files.length}):</p>
                              <div className="space-y-1">
                                {files.map((file, idx) => {
                                  const isImage = file.type?.startsWith('image/');
                                  return (
                                    <a 
                                      key={idx}
                                      href={file.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 p-1.5 rounded hover:bg-purple-50 transition-colors"
                                    >
                                      {isImage ? (
                                        <ImageIcon className="w-4 h-4 text-blue-500 flex-shrink-0" />
                                      ) : (
                                        <File className="w-4 h-4 text-slate-500 flex-shrink-0" />
                                      )}
                                      <span className="text-blue-600 hover:underline truncate">{file.name}</span>
                                      <Download className="w-3 h-3 text-slate-400 flex-shrink-0 ml-auto" />
                                    </a>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        } catch { return null; }
                      })()}

                      <Button 
                        className="w-full bg-green-600 hover:bg-green-700"
                        onClick={() => approveWorkMutation.mutate()}
                        disabled={approveWorkMutation.isPending}
                      >
                        {approveWorkMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Aprobando...
                          </>
                        ) : (
                          <>
                            <ThumbsUp className="w-4 h-4 mr-2" />
                            Aprobar Trabajo
                          </>
                        )}
                      </Button>
                      <Button 
                        className="w-full"
                        variant="outline"
                        onClick={() => requestRevisionMutation.mutate()}
                        disabled={requestRevisionMutation.isPending}
                      >
                        {requestRevisionMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <RotateCcw className="w-4 h-4 mr-2" />
                        )}
                        Pedir Revision
                      </Button>
                    </div>
                  )}
                  {/* ==================================== */}

                  {/* ===== BOTÓN DE PAGO ===== */}
                  {needsPayment && (
                    <PayTaskButton
                      task={task}
                      performerName={task.assigned_performer_name}
                      performerEmail={task.assigned_to}
                      companyEmail={user?.email}
                      onPaymentSuccess={() => {
                        queryClient.invalidateQueries(['task']);
                      }}
                      className="w-full"
                    />
                  )}
                  {/* ========================= */}
                  
                  <Button 
                    className="w-full"
                    variant="outline"
                    onClick={() => {
                      const el = document.getElementById('seccion-aplicantes');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                  >
                    Ver Aplicaciones
                  </Button>
                  
                  {/* ===== BOTÓN DE DISPUTA ===== */}
                  {canOpenDispute && (
                    <OpenDisputeButton
                      task={task}
                      userEmail={user?.email}
                      userRole="company"
                      className="w-full"
                    />
                  )}
                  {/* ============================ */}
                  
                  {canReview && (
                    <Button 
                      className="w-full bg-amber-500 hover:bg-amber-600"
                      onClick={() => setShowReviewDialog(true)}
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Calificar Performer
                    </Button>
                  )}
                  {hasReviewed && (
                    <p className="text-xs text-center text-green-600 flex items-center justify-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Ya dejaste tu reseña
                    </p>
                  )}
                </div>
              ) : isAssignedPerformer ? (
                <div className="space-y-2">
                  <div className={`p-4 rounded-xl text-center ${
                    isUnderReview ? 'bg-purple-50' : 'bg-blue-50'
                  }`}>
                    <CheckCircle className={`w-8 h-8 mx-auto mb-2 ${
                      isUnderReview ? 'text-purple-600' : 'text-blue-600'
                    }`} />
                    <p className={`font-medium ${
                      isUnderReview ? 'text-purple-800' : 'text-blue-800'
                    }`}>
                      {isUnderReview ? 'Trabajo entregado' : 'Estas asignado!'}
                    </p>
                    <p className={`text-sm mt-1 ${
                      isUnderReview ? 'text-purple-600' : 'text-blue-600'
                    }`}>
                      {isUnderReview ? 'Esperando aprobacion de la empresa' : statusLabels[task.status]}
                    </p>
                  </div>

                  {/* BOTÓN ENTREGAR TRABAJO */}
                  {canSubmitWork && (
                    <Button
                      className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                      onClick={() => {
                        if (task.pricing_type === 'hourly') {
                          setHoursWorkedInput(String(task.estimated_hours || ''));
                          setShowHoursDialog(true);
                        } else {
                          setShowDeliverDialog(true);
                        }
                      }}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Entregar Trabajo
                    </Button>
                  )}
                  
                  {/* ===== ESTADO DE PAGO PARA PERFORMER ===== */}
                  {isInEscrow && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-center">
                      <CreditCard className="w-5 h-5 text-green-600 mx-auto mb-1" />
                      <p className="text-sm text-green-700 font-medium">Pago asegurado</p>
                      <p className="text-xs text-green-600">Se liberará al completar</p>
                    </div>
                  )}
                  {/* ========================================== */}
                  
                  {/* ===== BOTÓN DE DISPUTA PARA PERFORMER ===== */}
                  {canOpenDispute && (
                    <OpenDisputeButton
                      task={task}
                      userEmail={user?.email}
                      userRole="performer"
                      className="w-full"
                    />
                  )}
                  {/* ============================================ */}
                  
                  {canReview && (
                    <Button 
                      className="w-full bg-amber-500 hover:bg-amber-600"
                      onClick={() => setShowReviewDialog(true)}
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Calificar Empresa
                    </Button>
                  )}
                  {hasReviewed && (
                    <p className="text-xs text-center text-green-600 flex items-center justify-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Ya dejaste tu reseña
                    </p>
                  )}
                </div>
              ) : hasApplied ? (
                <div className="p-4 bg-green-50 rounded-xl text-center">
                  <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="font-medium text-green-800">¡Has aplicado!</p>
                  <p className="text-sm text-green-600 mt-1">
                    Estado: {existingApplication[0]?.status === 'pending' ? 'Pendiente' : existingApplication[0]?.status}
                  </p>
                </div>
              ) : task.status === 'open' ? (
                user ? (
                  (() => {
                    const p = profile?.[0];
                    const missingFields = [];
                    if (!p) missingFields.push('perfil de performer');
                    else {
                      if (!p.display_name?.trim()) missingFields.push('nombre');
                      if (!p.bio?.trim()) missingFields.push('descripción');
                      if (!p.skills?.length) missingFields.push('habilidades');
                    }
                    if (missingFields.length > 0) {
                      return (
                        <div className="space-y-3">
                          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                            <p className="text-sm font-medium text-amber-800 mb-1">Completa tu perfil para aplicar</p>
                            <p className="text-xs text-amber-700">Falta: {missingFields.join(', ')}</p>
                          </div>
                          <Button
                            className="w-full"
                            variant="outline"
                            onClick={() => navigate('/profile')}
                          >
                            Completar Perfil
                          </Button>
                        </div>
                      );
                    }
                    return (
                      <Button
                        className="w-full bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700"
                        onClick={() => setShowApplyDialog(true)}
                      >
                        Aplicar Ahora
                      </Button>
                    );
                  })()
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => navigate('/login')}
                  >
                    Iniciar Sesión para Aplicar
                  </Button>
                )
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl text-center">
                  <p className="text-slate-600 text-sm">Esta tarea ya no acepta aplicaciones</p>
                </div>
              )}

              {task.requires_nda && !hasApplied && !isCompanyOwner && !isAssignedPerformer && task.status === 'open' && (
                <p className="text-xs text-slate-500 text-center mt-2">
                  <Lock className="w-3 h-3 inline mr-1" />
                  Requiere firmar NDA
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Apply Dialog */}
      <Dialog open={showApplyDialog} onOpenChange={setShowApplyDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Aplicar a esta Tarea</DialogTitle>
            <DialogDescription>
              Cuéntale a la empresa por qué eres el candidato ideal
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="font-medium text-slate-900">{task?.title}</p>
              <p className="text-sm text-slate-600 mt-1">
                ${task?.payment_amount || 0} • {task?.estimated_hours}h estimadas
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Carta de Presentación</label>
              <Textarea
                placeholder="Explica tu experiencia relevante..."
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                rows={5}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Tu Tarifa Propuesta (opcional)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-medium">$</span>
                <input
                  type="number"
                  placeholder={`Precio publicado: $${task?.payment_amount || 0}`}
                  value={proposedAmount}
                  onChange={(e) => setProposedAmount(e.target.value)}
                  className="w-full pl-7 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                  step="0.01"
                />
              </div>
              <p className="text-xs text-slate-500">Deja vacío para aceptar el precio publicado</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApplyDialog(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleApply}
              disabled={applyMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {applyMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                'Enviar Aplicación'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* NDA Dialog */}
      <Dialog open={showNdaDialog} onOpenChange={setShowNdaDialog}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Acuerdo de Confidencialidad (NDA)
            </DialogTitle>
            <DialogDescription>
              Lee el acuerdo completo antes de continuar con tu aplicación
            </DialogDescription>
          </DialogHeader>

          <div className="bg-slate-50 rounded-xl p-6 text-sm text-slate-700 space-y-4 my-4 max-h-64 overflow-y-auto">
            {task?.custom_nda_text ? (
              <p className="whitespace-pre-wrap">{task.custom_nda_text}</p>
            ) : (
              <>
                <h4 className="font-semibold text-slate-900">ACUERDO DE CONFIDENCIALIDAD</h4>
                <p>
                  Este Acuerdo se celebra entre {task?.company_name} ("Parte Divulgadora") y
                  el firmante ("Parte Receptora").
                </p>
                <p>
                  <strong>1. Información Confidencial.</strong> Incluye estrategias de negocio,
                  datos técnicos, diseños, información de clientes y datos financieros.
                </p>
                <p>
                  <strong>2. No Divulgación.</strong> La Parte Receptora mantendrá toda la información
                  en estricta confidencialidad.
                </p>
                <p>
                  <strong>3. Plazo.</strong> Este Acuerdo tendrá vigencia de dos (2) años.
                </p>
              </>
            )}
          </div>

          <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <input
              type="checkbox"
              id="ndaRead"
              checked={ndaRead}
              onChange={(e) => setNdaRead(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-blue-600 cursor-pointer"
            />
            <label htmlFor="ndaRead" className="text-sm text-amber-900 cursor-pointer">
              He leído y entiendo el Acuerdo de Confidencialidad. Acepto sus términos y condiciones.
            </label>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-3">
            <Button variant="outline" onClick={() => { setShowNdaDialog(false); setNdaRead(false); }} className="sm:flex-1">
              Cancelar
            </Button>
            <Button
              disabled={!ndaRead}
              onClick={async () => {
                setNdaAccepted(true);
                setShowNdaDialog(false);
                setShowApplyDialog(true);
                // Registrar firma en agreements
                try {
                  const ndaText = task?.custom_nda_text || `ACUERDO DE CONFIDENCIALIDAD\n\nEntre ${task?.company_name} ("Parte Divulgadora") y el firmante ("Parte Receptora").\n\n1. Información Confidencial: Incluye estrategias de negocio, datos técnicos, diseños, información de clientes y datos financieros.\n2. No Divulgación: La Parte Receptora mantendrá toda la información en estricta confidencialidad.\n3. Plazo: Este Acuerdo tendrá vigencia de dos (2) años.`;
                  await base44.entities.Agreement.create({
                    task_id: taskId,
                    task_title: task?.title,
                    performer_email: user?.email,
                    performer_name: profile?.[0]?.display_name || user?.full_name,
                    company_email: task?.created_by,
                    company_name: task?.company_name,
                    nda_text: ndaText,
                    signed_at: new Date().toISOString(),
                    status: 'signed',
                  });
                } catch (err) {
                  console.error('Error registrando NDA:', err);
                }
              }}
              className="sm:flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Firmar y Continuar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      {reviewTarget && (
        <ReviewForm
          isOpen={showReviewDialog}
          onClose={() => setShowReviewDialog(false)}
          task={task}
          revieweeEmail={reviewTarget.revieweeEmail}
          revieweeName={reviewTarget.revieweeName}
          revieweeType={reviewTarget.revieweeType}
          reviewerEmail={user?.email}
          reviewerName={user?.full_name || profile?.[0]?.display_name}
          reviewerType={reviewTarget.reviewerType}
          companyId={task?.company_id}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['myReview'] });
            queryClient.invalidateQueries({ queryKey: ['taskReviews'] });
          }}
        />
      )}

      {/* Modal de horas trabajadas — solo para tareas por hora */}
      <Dialog open={showHoursDialog} onOpenChange={setShowHoursDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Registrar Horas Trabajadas
            </DialogTitle>
            <DialogDescription>
              Esta tarea se paga a ${task?.hourly_rate}/hr. Ingresa las horas reales que trabajaste.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Horas trabajadas *</label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  placeholder={String(task?.estimated_hours || '0')}
                  value={hoursWorkedInput}
                  onChange={e => setHoursWorkedInput(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <p className="text-xs text-slate-500">Horas estimadas: {task?.estimated_hours}h</p>
            </div>
            {hoursWorkedInput && (
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                <p className="text-sm text-blue-800">
                  Total a cobrar:{' '}
                  <strong className="text-blue-900">
                    ${(Number(hoursWorkedInput) * (task?.hourly_rate || 0)).toFixed(2)}
                  </strong>
                  {' '}({hoursWorkedInput}h × ${task?.hourly_rate}/hr)
                </p>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowHoursDialog(false)}>
              Cancelar
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              disabled={!hoursWorkedInput || Number(hoursWorkedInput) <= 0}
              onClick={async () => {
                try {
                  await base44.entities.Task.update(task.id, {
                    hours_worked: Number(hoursWorkedInput),
                    final_amount: Number(hoursWorkedInput) * (task?.hourly_rate || 0),
                    payment_amount: Number(hoursWorkedInput) * (task?.hourly_rate || 0),
                  });
                  queryClient.invalidateQueries({ queryKey: ['task', taskId] });
                  setShowHoursDialog(false);
                  setShowDeliverDialog(true);
                } catch (err) {
                  console.error('Error guardando horas:', err);
                }
              }}
            >
              Confirmar y continuar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de entrega — componente compartido */}
      <DeliveryModal
        isOpen={showDeliverDialog}
        onClose={() => setShowDeliverDialog(false)}
        task={task}
        userEmail={user?.email}
        userName={profile?.[0]?.display_name || user?.full_name}
        companyEmail={task?.created_by}
        onSuccess={() => setShowDeliverDialog(false)}
      />

      {/* Modal de edición de tarea */}
      <EditTaskModal
        isOpen={showEditDialog}
        onClose={() => setShowEditDialog(false)}
        task={task}
        onSuccess={() => setShowEditDialog(false)}
      />
    </div>
  );
}