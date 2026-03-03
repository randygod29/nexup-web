import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  Bell,
  Briefcase,
  CheckCircle,
  DollarSign,
  MessageSquare,
  Star,
  AlertTriangle,
  Award,
  TrendingUp,
  Settings,
  Check,
  CheckCheck,
  Trash2,
  MoreVertical,
  Filter,
  Loader2
} from "lucide-react";

const notificationIcons = {
  task_application: { icon: Briefcase, color: "text-blue-600", bg: "bg-blue-100", label: "Aplicación" },
  application_accepted: { icon: CheckCircle, color: "text-green-600", bg: "bg-green-100", label: "Aceptada" },
  application_rejected: { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100", label: "Rechazada" },
  task_assigned: { icon: Briefcase, color: "text-violet-600", bg: "bg-violet-100", label: "Asignada" },
  task_completed: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-100", label: "Completada" },
  task_approved: { icon: CheckCircle, color: "text-green-600", bg: "bg-green-100", label: "Aprobada" },
  task_invitation: { icon: MessageSquare, color: "text-violet-600", bg: "bg-violet-100", label: "Invitación" },
  revision_requested: { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-100", label: "Revisión" },
  payment_received: { icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-100", label: "Pago recibido" },
  payment_sent: { icon: DollarSign, color: "text-amber-600", bg: "bg-amber-100", label: "Pago enviado" },
  new_message: { icon: MessageSquare, color: "text-blue-600", bg: "bg-blue-100", label: "Mensaje" },
  new_review: { icon: Star, color: "text-amber-600", bg: "bg-amber-100", label: "Reseña" },
  dispute_opened: { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100", label: "Disputa" },
  dispute_resolved: { icon: CheckCircle, color: "text-green-600", bg: "bg-green-100", label: "Resuelta" },
  badge_earned: { icon: Award, color: "text-violet-600", bg: "bg-violet-100", label: "Badge" },
  level_up: { icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-100", label: "Nivel" },
  system: { icon: Settings, color: "text-slate-600", bg: "bg-slate-100", label: "Sistema" },
};

const notificationCategories = {
  all: "Todas",
  tasks: "Tareas",
  payments: "Pagos",
  messages: "Mensajes",
  achievements: "Logros",
};

const categoryFilters = {
  all: () => true,
  tasks: (n) => ['task_application', 'application_accepted', 'application_rejected', 'task_assigned', 'task_completed', 'task_approved', 'task_invitation', 'revision_requested'].includes(n.type),
  payments: (n) => ['payment_received', 'payment_sent'].includes(n.type),
  messages: (n) => ['new_message', 'new_review', 'dispute_opened', 'dispute_resolved'].includes(n.type),
  achievements: (n) => ['badge_earned', 'level_up'].includes(n.type),
};

export default function Notifications() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("all");
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) return base44.auth.me();
      return null;
    },
  });

  const { data: notifications = [], isLoading: notificationsLoading } = useQuery({
    queryKey: ['notifications', user?.email],
    queryFn: () => base44.entities.Notification.filter({ user_email: user?.email }, '-created_at'),
    enabled: !!user?.email,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId) => {
      return base44.entities.Notification.update(notificationId, { read: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const unread = notifications.filter(n => !n.read);
      await Promise.all(unread.map(n => base44.entities.Notification.update(n.id, { read: true })));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (notificationId) => {
      return base44.entities.Notification.delete(notificationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      const readNotifications = notifications.filter(n => n.read);
      await Promise.all(readNotifications.map(n => base44.entities.Notification.delete(n.id)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsReadMutation.mutate(notification.id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  // Filter notifications
  let filteredNotifications = notifications.filter(categoryFilters[activeTab]);
  if (showUnreadOnly) {
    filteredNotifications = filteredNotifications.filter(n => !n.read);
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  if (userLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión para ver tus notificaciones</h2>
        <Button onClick={() => base44.auth.redirectToLogin()}>Iniciar Sesión</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Notificaciones</h1>
          <p className="mt-2 text-slate-600">
            {unreadCount > 0 
              ? `Tienes ${unreadCount} notificación${unreadCount > 1 ? 'es' : ''} sin leer`
              : 'Estás al día con todas tus notificaciones'
            }
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              onClick={() => markAllAsReadMutation.mutate()}
              disabled={markAllAsReadMutation.isPending}
            >
              {markAllAsReadMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <CheckCheck className="w-4 h-4 mr-2" />
              )}
              Marcar todas como leídas
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem 
                onClick={() => setShowUnreadOnly(!showUnreadOnly)}
              >
                <Filter className="w-4 h-4 mr-2" />
                {showUnreadOnly ? 'Mostrar todas' : 'Solo no leídas'}
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => clearAllMutation.mutate()}
                className="text-red-600"
                disabled={clearAllMutation.isPending}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Borrar leídas
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-slate-900">{notifications.length}</div>
            <div className="text-sm text-slate-500">Total</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{unreadCount}</div>
            <div className="text-sm text-slate-500">Sin leer</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-emerald-600">
              {notifications.filter(n => categoryFilters.tasks(n)).length}
            </div>
            <div className="text-sm text-slate-500">Tareas</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-violet-600">
              {notifications.filter(n => categoryFilters.achievements(n)).length}
            </div>
            <div className="text-sm text-slate-500">Logros</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-100 mb-6">
          {Object.entries(notificationCategories).map(([key, label]) => (
            <TabsTrigger key={key} value={key}>
              {label}
              {key === 'all' && unreadCount > 0 && (
                <Badge className="ml-2 bg-blue-600 text-white h-5 min-w-[20px] px-1.5">
                  {unreadCount}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab} className="mt-0">
          <Card className="border-slate-200/60">
            <CardContent className="p-0">
              {notificationsLoading ? (
                <div className="p-8 space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex gap-4">
                      <Skeleton className="w-12 h-12 rounded-xl" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-3/4 mb-2" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="p-12 text-center">
                  <Bell className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">
                    {showUnreadOnly 
                      ? 'No tienes notificaciones sin leer en esta categoría'
                      : 'No tienes notificaciones en esta categoría'
                    }
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredNotifications.map((notification) => {
                    const iconInfo = notificationIcons[notification.type] || notificationIcons.system;
                    const Icon = iconInfo.icon;

                    return (
                      <div
                        key={notification.id}
                        className={`p-4 flex gap-4 hover:bg-slate-50 transition-colors ${
                          !notification.read ? 'bg-blue-50/50' : ''
                        }`}
                      >
                        <div 
                          className={`w-12 h-12 rounded-xl ${iconInfo.bg} flex items-center justify-center flex-shrink-0 cursor-pointer`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <Icon className={`w-6 h-6 ${iconInfo.color}`} />
                        </div>
                        
                        <div 
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className={`font-medium ${!notification.read ? 'text-slate-900' : 'text-slate-700'}`}>
                                  {notification.title}
                                </p>
                                {!notification.read && (
                                  <span className="w-2 h-2 bg-blue-500 rounded-full" />
                                )}
                              </div>
                              <p className="text-sm text-slate-600 mt-1">
                                {notification.message}
                              </p>
                              <div className="flex items-center gap-3 mt-2">
                                <Badge variant="outline" className="text-xs">
                                  {iconInfo.label}
                                </Badge>
                                <span className="text-xs text-slate-400">
                                  {notification.created_at && formatDistanceToNow(new Date(notification.created_at), { 
                                    addSuffix: true,
                                    locale: es 
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-start gap-1">
                          {!notification.read && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => markAsReadMutation.mutate(notification.id)}
                            >
                              <Check className="w-4 h-4 text-slate-400 hover:text-slate-600" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => deleteNotificationMutation.mutate(notification.id)}
                          >
                            <Trash2 className="w-4 h-4 text-slate-400 hover:text-red-500" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}