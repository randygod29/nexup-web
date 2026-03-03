import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  ExternalLink,
  Mail
} from "lucide-react";

const notificationIcons = {
  task_application: { icon: Briefcase, color: "text-blue-600", bg: "bg-blue-100" },
  application_accepted: { icon: CheckCircle, color: "text-green-600", bg: "bg-green-100" },
  application_rejected: { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100" },
  task_assigned: { icon: Briefcase, color: "text-violet-600", bg: "bg-violet-100" },
  task_completed: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-100" },
  task_approved: { icon: CheckCircle, color: "text-green-600", bg: "bg-green-100" },
  task_invitation: { icon: Mail, color: "text-violet-600", bg: "bg-violet-100" },
  revision_requested: { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-100" },
  payment_received: { icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-100" },
  payment_sent: { icon: DollarSign, color: "text-amber-600", bg: "bg-amber-100" },
  new_message: { icon: MessageSquare, color: "text-blue-600", bg: "bg-blue-100" },
  new_review: { icon: Star, color: "text-amber-600", bg: "bg-amber-100" },
  dispute_opened: { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100" },
  dispute_resolved: { icon: CheckCircle, color: "text-green-600", bg: "bg-green-100" },
  badge_earned: { icon: Award, color: "text-violet-600", bg: "bg-violet-100" },
  level_up: { icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-100" },
  system: { icon: Settings, color: "text-slate-600", bg: "bg-slate-100" },
};

export default function NotificationDropdown() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  // Obtener usuario internamente
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) return base44.auth.me();
      return null;
    },
  });

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.email],
    queryFn: () => base44.entities.Notification.filter({ user_email: user?.email }, '-created_at'),
    enabled: !!user?.email,
    refetchInterval: 30000,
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

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsReadMutation.mutate(notification.id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
    setIsOpen(false);
  };

  const unreadCount = notifications.filter(n => !n.read).length;
  const recentNotifications = notifications.slice(0, 10);

  // No mostrar si no hay usuario
  if (!user) {
    return null;
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5 text-slate-600" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-xs font-medium rounded-full flex items-center justify-center px-1">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        {/* Header - Fijo arriba */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-white">
          <h3 className="font-semibold text-slate-900">Notificaciones</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-blue-600 hover:text-blue-700 h-auto p-1"
              onClick={() => markAllAsReadMutation.mutate()}
              disabled={markAllAsReadMutation.isPending}
            >
              <Check className="w-3 h-3 mr-1" />
              Marcar todas como leídas
            </Button>
          )}
        </div>

        {/* Notifications List - Ãrea con scroll limitado */}
        <div className="max-h-[320px] overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-slate-500">
              Cargando...
            </div>
          ) : recentNotifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-500">No tienes notificaciones</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentNotifications.map((notification) => {
                const iconInfo = notificationIcons[notification.type] || notificationIcons.system;
                const Icon = iconInfo.icon;

                return (
                  <button
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full p-4 text-left hover:bg-slate-50 transition-colors flex gap-3 ${
                      !notification.read ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl ${iconInfo.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-5 h-5 ${iconInfo.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm line-clamp-1 ${!notification.read ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                          {notification.title}
                        </p>
                        {!notification.read && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                        {notification.message}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {notification.created_at && formatDistanceToNow(new Date(notification.created_at), { 
                          addSuffix: true,
                          locale: es 
                        })}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer - Fijo abajo, siempre visible */}
        {notifications.length > 0 && (
          <div className="border-t border-slate-100 p-2 bg-white">
            <Button
              variant="ghost"
              className="w-full text-sm text-slate-600 hover:text-slate-900"
              onClick={() => {
                navigate('/notifications');
                setIsOpen(false);
              }}
            >
              Ver todas las notificaciones
              <ExternalLink className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}