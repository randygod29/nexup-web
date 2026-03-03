import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Send,
  Loader2,
  CheckCircle,
  Briefcase,
  DollarSign,
  Calendar,
  AlertCircle,
  Star
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function InvitePerformerDialog({ 
  isOpen, 
  onClose, 
  performer, // { email, display_name, avatar_url, skills, rating }
  preselectedTaskId = null,
  onSuccess 
}) {
  const queryClient = useQueryClient();
  const [selectedTaskId, setSelectedTaskId] = useState(preselectedTaskId || '');
  const [message, setMessage] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  // Get current user
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  // Get user's company
  const { data: companies = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  const company = companies[0];

  // Get company's open tasks
  const { data: openTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['companyOpenTasks', company?.id],
    queryFn: () => base44.entities.Task.filter({ 
      company_id: company?.id, 
      status: 'open' 
    }, '-created_at'),
    enabled: !!company?.id && isOpen,
  });

  // Check existing invitations to avoid duplicates
  const { data: existingInvitations = [] } = useQuery({
    queryKey: ['existingInvitations', performer?.email, company?.id],
    queryFn: () => base44.entities.TaskInvitation.filter({ 
      performer_email: performer?.email,
      company_id: company?.id,
      status: 'pending'
    }),
    enabled: !!performer?.email && !!company?.id && isOpen,
  });

  // Tasks already invited
  const invitedTaskIds = existingInvitations.map(inv => inv.task_id);
  const availableTasks = openTasks.filter(t => !invitedTaskIds.includes(t.id));

  const inviteMutation = useMutation({
    mutationFn: async (invitationData) => {
      return base44.entities.TaskInvitation.create(invitationData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['existingInvitations'] });
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        resetForm();
        onClose();
        onSuccess?.();
      }, 2000);
    },
  });

  const handleInvite = () => {
    const selectedTask = openTasks.find(t => t.id === selectedTaskId);
    
    inviteMutation.mutate({
      task_id: selectedTaskId,
      task_title: selectedTask?.title,
      company_id: company?.id,
      company_name: company?.name,
      invited_by_email: user?.email,
      invited_by_name: user?.full_name,
      performer_email: performer?.email || performer?.user_email,
      performer_name: performer?.display_name,
      message: message || null,
      status: 'pending'
    });
  };

  const resetForm = () => {
    setSelectedTaskId(preselectedTaskId || '');
    setMessage('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const selectedTask = openTasks.find(t => t.id === selectedTaskId);

  // Success state
  if (showSuccess) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              ¡Invitación Enviada!
            </h3>
            <p className="text-slate-600">
              {performer?.display_name} recibirá una notificación
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-500" />
            Invitar a Aplicar
          </DialogTitle>
          <DialogDescription>
            Invita a este performer a aplicar a una de tus tareas
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Performer info */}
          <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
            <Avatar className="h-14 w-14">
              <AvatarImage src={performer?.avatar_url} />
              <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-500 text-white text-lg">
                {performer?.display_name?.charAt(0) || 'P'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-semibold text-slate-900">{performer?.display_name}</p>
              <p className="text-sm text-slate-500">{performer?.email || performer?.user_email}</p>
              {performer?.rating > 0 && (
                <div className="flex items-center gap-1 mt-1">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="text-sm font-medium">{performer?.rating?.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Skills */}
          {performer?.skills?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {performer.skills.slice(0, 6).map((skill, i) => (
                <Badge key={i} variant="secondary" className="bg-blue-50 text-blue-700">
                  {skill}
                </Badge>
              ))}
              {performer.skills.length > 6 && (
                <Badge variant="secondary">+{performer.skills.length - 6}</Badge>
              )}
            </div>
          )}

          {/* Task selection */}
          <div className="space-y-2">
            <Label>Seleccionar Tarea *</Label>
            {tasksLoading ? (
              <div className="h-10 bg-slate-100 rounded animate-pulse" />
            ) : availableTasks.length === 0 ? (
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">
                      {openTasks.length === 0 
                        ? 'No tienes tareas abiertas' 
                        : 'Ya invitaste a este performer a todas tus tareas abiertas'
                      }
                    </p>
                    <p className="text-xs text-amber-600 mt-1">
                      {openTasks.length === 0 
                        ? 'Crea una tarea primero para poder invitar performers'
                        : 'Espera su respuesta o crea nuevas tareas'
                      }
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                <SelectTrigger>
                  <SelectValue placeholder="Elige una tarea..." />
                </SelectTrigger>
                <SelectContent>
                  {availableTasks.map(task => (
                    <SelectItem key={task.id} value={task.id}>
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-slate-400" />
                        <span className="truncate max-w-[250px]">{task.title}</span>
                        <span className="text-slate-500">${task.payment_amount}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Selected task preview */}
          {selectedTask && (
            <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
              <p className="font-medium text-slate-900 mb-2">{selectedTask.title}</p>
              <div className="flex flex-wrap gap-3 text-sm text-slate-600">
                <span className="flex items-center gap-1">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  ${selectedTask.payment_amount}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-blue-500" />
                  {format(new Date(selectedTask.deadline), "d MMM", { locale: es })}
                </span>
              </div>
            </div>
          )}

          {/* Custom message */}
          <div className="space-y-2">
            <Label htmlFor="message">Mensaje Personalizado (opcional)</Label>
            <Textarea
              id="message"
              placeholder="Cuéntale por qué crees que sería ideal para esta tarea..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              maxLength={500}
            />
            <p className="text-xs text-slate-500 text-right">
              {message.length}/500
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleInvite}
            disabled={!selectedTaskId || inviteMutation.isPending || availableTasks.length === 0}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {inviteMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Enviar Invitación
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}