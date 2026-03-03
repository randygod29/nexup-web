import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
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
import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  Mail,
  MailOpen,
  Clock,
  DollarSign,
  Calendar,
  Building2,
  CheckCircle,
  XCircle,
  Eye,
  ArrowRight,
  MessageSquare,
  Briefcase,
  Star,
  ShieldCheck,
  Loader2,
  Inbox
} from "lucide-react";

const statusConfig = {
  pending: { 
    label: "Pendiente", 
    color: "bg-amber-100 text-amber-700",
    icon: Mail
  },
  viewed: { 
    label: "Vista", 
    color: "bg-blue-100 text-blue-700",
    icon: MailOpen
  },
  accepted: { 
    label: "Aceptada", 
    color: "bg-green-100 text-green-700",
    icon: CheckCircle
  },
  declined: { 
    label: "Rechazada", 
    color: "bg-red-100 text-red-700",
    icon: XCircle
  },
  expired: { 
    label: "Expirada", 
    color: "bg-slate-100 text-slate-500",
    icon: Clock
  },
};

export default function MyInvitations() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("pending");
  const [selectedInvitation, setSelectedInvitation] = useState(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);

  // Obtener usuario actual
  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  // Obtener invitaciones del performer
  const { data: invitations = [], isLoading: invitationsLoading } = useQuery({
    queryKey: ['myInvitations', user?.email],
    queryFn: () => base44.entities.TaskInvitation.filter(
      { performer_email: user?.email },
      '-created_at'
    ),
    enabled: !!user?.email,
  });

  // Marcar como vista
  const markAsViewedMutation = useMutation({
    mutationFn: async (invitationId) => {
      return base44.entities.TaskInvitation.update(invitationId, {
        status: 'viewed',
        viewed_at: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myInvitations'] });
    },
  });

  // Aceptar invitación (ir a aplicar)
  const acceptMutation = useMutation({
    mutationFn: async (invitationId) => {
      return base44.entities.TaskInvitation.update(invitationId, {
        status: 'accepted',
        responded_at: new Date().toISOString()
      });
    },
    onSuccess: (_, invitationId) => {
      queryClient.invalidateQueries({ queryKey: ['myInvitations'] });
      const invitation = invitations.find(i => i.id === invitationId);
      if (invitation?.task_id) {
        navigate(`/task/${invitation.task_id}`);
      }
    },
  });

  // Rechazar invitación
  const declineMutation = useMutation({
    mutationFn: async (invitationId) => {
      return base44.entities.TaskInvitation.update(invitationId, {
        status: 'declined',
        responded_at: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myInvitations'] });
      setShowDetailDialog(false);
    },
  });

  // Abrir detalle y marcar como vista
  const handleViewInvitation = (invitation) => {
    setSelectedInvitation(invitation);
    setShowDetailDialog(true);
    
    if (invitation.status === 'pending') {
      markAsViewedMutation.mutate(invitation.id);
    }
  };

  // Filtrar por estado
  const filteredInvitations = invitations.filter(inv => {
    if (activeTab === 'pending') return inv.status === 'pending' || inv.status === 'viewed';
    if (activeTab === 'responded') return inv.status === 'accepted' || inv.status === 'declined';
    return inv.status === 'expired';
  });

  // Contadores
  const counts = {
    pending: invitations.filter(i => i.status === 'pending' || i.status === 'viewed').length,
    responded: invitations.filter(i => i.status === 'accepted' || i.status === 'declined').length,
    expired: invitations.filter(i => i.status === 'expired').length,
  };

  if (userLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Mail className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión</h2>
        <p className="text-slate-600 mb-6">Necesitas iniciar sesión para ver tus invitaciones</p>
        <Button onClick={() => base44.auth.redirectToLogin()}>Iniciar Sesión</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Mis Invitaciones</h1>
        <p className="mt-2 text-slate-600">
          Empresas que te han invitado a aplicar a sus tareas
        </p>
      </div>

      {/* Stats rápidas */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-amber-600">{counts.pending}</div>
            <div className="text-sm text-slate-500">Pendientes</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-green-600">{counts.responded}</div>
            <div className="text-sm text-slate-500">Respondidas</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-slate-400">{counts.expired}</div>
            <div className="text-sm text-slate-500">Expiradas</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-100 mb-6">
          <TabsTrigger value="pending" className="gap-2">
            <Mail className="w-4 h-4" />
            Pendientes
            {counts.pending > 0 && (
              <Badge className="bg-amber-500 text-white ml-1">{counts.pending}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="responded" className="gap-2">
            <CheckCircle className="w-4 h-4" />
            Respondidas
          </TabsTrigger>
          <TabsTrigger value="expired" className="gap-2">
            <Clock className="w-4 h-4" />
            Expiradas
          </TabsTrigger>
        </TabsList>

        {/* Lista de invitaciones */}
        {invitationsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
          </div>
        ) : filteredInvitations.length === 0 ? (
          <Card className="border-slate-200/60">
            <CardContent className="py-16 text-center">
              <Inbox className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {activeTab === 'pending' && 'No tienes invitaciones pendientes'}
                {activeTab === 'responded' && 'No has respondido invitaciones aún'}
                {activeTab === 'expired' && 'No tienes invitaciones expiradas'}
              </h3>
              <p className="text-slate-600">
                {activeTab === 'pending' && 'Cuando una empresa te invite a aplicar, aparecerá aquí'}
                {activeTab === 'responded' && 'Las invitaciones que aceptes o rechaces aparecerán aquí'}
                {activeTab === 'expired' && 'Las invitaciones que no respondas a tiempo aparecerán aquí'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredInvitations.map(invitation => {
              const StatusIcon = statusConfig[invitation.status]?.icon || Mail;
              
              return (
                <Card 
                  key={invitation.id} 
                  className={`border-slate-200/60 hover:shadow-lg transition-all cursor-pointer ${
                    invitation.status === 'pending' ? 'border-l-4 border-l-amber-500' : ''
                  }`}
                  onClick={() => handleViewInvitation(invitation)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      {/* Avatar empresa */}
                      <Avatar className="h-14 w-14 rounded-xl">
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white text-lg rounded-xl">
                          <Building2 className="w-6 h-6" />
                        </AvatarFallback>
                      </Avatar>

                      {/* Contenido */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-slate-900">
                                {invitation.company_name}
                              </span>
                              <Badge className={statusConfig[invitation.status]?.color}>
                                <StatusIcon className="w-3 h-3 mr-1" />
                                {statusConfig[invitation.status]?.label}
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-600 mb-2">
                              Te invitó a aplicar a:
                            </p>
                            <Link 
                              to={`/task/${invitation.task_id}`}
                              className="font-medium text-blue-600 hover:text-blue-700 hover:underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {invitation.task_title}
                            </Link>
                          </div>

                          <div className="text-right text-sm text-slate-500">
                            {formatDistanceToNow(new Date(invitation.created_at), { 
                              addSuffix: true, 
                              locale: es 
                            })}
                          </div>
                        </div>

                        {/* Mensaje preview */}
                        {invitation.message && (
                          <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                            <p className="text-sm text-slate-600 line-clamp-2">
                              <MessageSquare className="w-4 h-4 inline mr-1 text-slate-400" />
                              "{invitation.message}"
                            </p>
                          </div>
                        )}

                        {/* Acciones rápidas para pendientes */}
                        {(invitation.status === 'pending' || invitation.status === 'viewed') && (
                          <div className="flex gap-2 mt-4">
                            <Button 
                              size="sm" 
                              className="bg-green-600 hover:bg-green-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                acceptMutation.mutate(invitation.id);
                              }}
                              disabled={acceptMutation.isPending}
                            >
                              {acceptMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <>
                                  <CheckCircle className="w-4 h-4 mr-1" />
                                  Ver Tarea y Aplicar
                                </>
                              )}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              className="text-red-600 border-red-200 hover:bg-red-50"
                              onClick={(e) => {
                                e.stopPropagation();
                                declineMutation.mutate(invitation.id);
                              }}
                              disabled={declineMutation.isPending}
                            >
                              {declineMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <>
                                  <XCircle className="w-4 h-4 mr-1" />
                                  Rechazar
                                </>
                              )}
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </Tabs>

      {/* Dialog de detalle */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalle de Invitación</DialogTitle>
            <DialogDescription>
              Invitación de {selectedInvitation?.company_name}
            </DialogDescription>
          </DialogHeader>

          {selectedInvitation && (
            <div className="space-y-6 py-4">
              {/* Empresa */}
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
                <Avatar className="h-14 w-14 rounded-xl">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white rounded-xl">
                    <Building2 className="w-6 h-6" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-slate-900">
                    {selectedInvitation.company_name}
                  </p>
                  <p className="text-sm text-slate-500">
                    Invitado por: {selectedInvitation.invited_by_name || selectedInvitation.invited_by_email}
                  </p>
                </div>
              </div>

              {/* Tarea */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Tarea</label>
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                  <p className="font-medium text-slate-900">
                    {selectedInvitation.task_title}
                  </p>
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto mt-2 text-blue-600"
                    onClick={() => {
                      setShowDetailDialog(false);
                      navigate(`/task/${selectedInvitation.task_id}`);
                    }}
                  >
                    Ver detalles de la tarea
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </div>

              {/* Mensaje */}
              {selectedInvitation.message && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Mensaje</label>
                  <div className="p-4 bg-slate-50 rounded-xl">
                    <p className="text-slate-600 whitespace-pre-wrap">
                      {selectedInvitation.message}
                    </p>
                  </div>
                </div>
              )}

              {/* Fechas */}
              <div className="text-sm text-slate-500 space-y-1">
                <p>
                  Recibida: {format(new Date(selectedInvitation.created_at), "d 'de' MMMM, yyyy 'a las' HH:mm", { locale: es })}
                </p>
                {selectedInvitation.viewed_at && (
                  <p>
                    Vista: {format(new Date(selectedInvitation.viewed_at), "d 'de' MMMM, yyyy 'a las' HH:mm", { locale: es })}
                  </p>
                )}
                {selectedInvitation.responded_at && (
                  <p>
                    Respondida: {format(new Date(selectedInvitation.responded_at), "d 'de' MMMM, yyyy 'a las' HH:mm", { locale: es })}
                  </p>
                )}
              </div>

              {/* Estado actual */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-500">Estado:</span>
                <Badge className={statusConfig[selectedInvitation.status]?.color}>
                  {statusConfig[selectedInvitation.status]?.label}
                </Badge>
              </div>
            </div>
          )}

          <DialogFooter>
            {(selectedInvitation?.status === 'pending' || selectedInvitation?.status === 'viewed') && (
              <>
                <Button 
                  variant="outline"
                  className="text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => declineMutation.mutate(selectedInvitation.id)}
                  disabled={declineMutation.isPending}
                >
                  {declineMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4 mr-2" />
                  )}
                  Rechazar
                </Button>
                <Button 
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => acceptMutation.mutate(selectedInvitation.id)}
                  disabled={acceptMutation.isPending}
                >
                  {acceptMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4 mr-2" />
                  )}
                  Ver Tarea y Aplicar
                </Button>
              </>
            )}
            {(selectedInvitation?.status !== 'pending' && selectedInvitation?.status !== 'viewed') && (
              <Button variant="outline" onClick={() => setShowDetailDialog(false)}>
                Cerrar
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}