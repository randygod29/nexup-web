import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NotificationService } from "@/services/NotificationService";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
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
  AlertTriangle,
  Loader2,
  CheckCircle,
  Scale,
  FileText,
  Clock,
  DollarSign,
  AlertCircle
} from "lucide-react";

// Razones de disputa
const DISPUTE_REASONS = [
  { 
    value: 'work_quality', 
    label: 'Calidad del trabajo insatisfactoria',
    description: 'El trabajo entregado no cumple con los requisitos acordados'
  },
  { 
    value: 'incomplete_delivery', 
    label: 'Entrega incompleta',
    description: 'El trabajo no fue entregado completo según lo acordado'
  },
  { 
    value: 'late_delivery', 
    label: 'Entrega tardía',
    description: 'El trabajo fue entregado después de la fecha límite'
  },
  { 
    value: 'no_delivery', 
    label: 'No se entregó el trabajo',
    description: 'El performer no entregó ningún trabajo'
  },
  { 
    value: 'payment_issue', 
    label: 'Problema con el pago',
    description: 'No se recibió el pago acordado'
  },
  { 
    value: 'scope_change', 
    label: 'Cambio de alcance no acordado',
    description: 'Se solicitaron cambios fuera del alcance original'
  },
  { 
    value: 'communication', 
    label: 'Falta de comunicación',
    description: 'La otra parte dejó de responder'
  },
  { 
    value: 'other', 
    label: 'Otro',
    description: 'Especifica el problema en la descripción'
  },
];

export default function DisputeDialog({ 
  open, 
  onOpenChange, 
  task,
  userEmail,
  userRole, // 'company' | 'performer'
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [expectedResolution, setExpectedResolution] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const otherPartyEmail = userRole === 'company' ? task?.assigned_to : task?.created_by;
  const otherPartyName = userRole === 'company' ? task?.assigned_performer_name : task?.company_name;

  const createDisputeMutation = useMutation({
    mutationFn: async () => {
      // Crear la disputa
      const dispute = await base44.entities.Dispute.create({
        type: 'task_dispute',
        task_id: task.id,
        task_title: task.title,
        reason: reason,
        reason_label: DISPUTE_REASONS.find(r => r.value === reason)?.label,
        description: description,
        expected_resolution: expectedResolution,
        opened_by_email: userEmail,
        opened_by_role: userRole,
        against_email: otherPartyEmail,
        against_name: otherPartyName,
        status: 'open',
        created_at: new Date().toISOString(),
      });

      // Actualizar estado de la tarea a 'disputed'
      await base44.entities.Task.update(task.id, {
        status: 'disputed',
        disputed_at: new Date().toISOString(),
      });

      // Notificar a la otra parte
      try {
        await NotificationService.disputeOpened(
          otherPartyEmail,
          task.title,
          userRole === 'company' ? task.company_name : task.assigned_performer_name
        );
      } catch (error) {
        console.error('Error enviando notificación de disputa:', error);
      }

      return dispute;
    },
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries(['task']);
      queryClient.invalidateQueries(['admin-disputes']);
    },
  });

  const handleSubmit = () => {
    if (!reason || !description.trim()) return;
    createDisputeMutation.mutate();
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setReason('');
      setDescription('');
      setExpectedResolution('');
      setSubmitted(false);
    }, 200);
  };

  if (submitted) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Scale className="w-8 h-8 text-amber-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Disputa Abierta
            </h3>
            <p className="text-slate-600 mb-4">
              Tu disputa ha sido registrada. Nuestro equipo la revisará y 
              contactará a ambas partes para encontrar una solución.
            </p>
            <div className="bg-slate-50 rounded-lg p-4 mb-6 text-left">
              <p className="text-sm text-slate-600">
                <strong>¿Qué sigue?</strong>
              </p>
              <ul className="text-sm text-slate-600 mt-2 space-y-1">
                <li>â€¢ Revisaremos los detalles de la disputa</li>
                <li>â€¢ Contactaremos a {otherPartyName}</li>
                <li>â€¢ Te notificaremos la resolución en 3-7 días</li>
              </ul>
            </div>
            <Button onClick={handleClose}>
              Entendido
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-amber-500" />
            Abrir Disputa
          </DialogTitle>
          <DialogDescription>
            Antes de abrir una disputa, te recomendamos intentar resolver el problema 
            directamente con la otra parte a través de mensajes.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Task info */}
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-slate-500">Tarea</p>
              <p className="font-medium text-slate-900">{task?.title}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500">Presupuesto</p>
              <p className="font-medium text-slate-900">${task?.budget}</p>
            </div>
          </div>

          {/* Against */}
          <div className="p-3 bg-slate-50 rounded-lg">
            <p className="text-sm text-slate-500 mb-1">Disputa contra</p>
            <p className="font-medium text-slate-900">{otherPartyName}</p>
            <p className="text-sm text-slate-500">{otherPartyEmail}</p>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label>Razón de la disputa *</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona el motivo principal" />
              </SelectTrigger>
              <SelectContent>
                {DISPUTE_REASONS.map(r => (
                  <SelectItem key={r.value} value={r.value}>
                    <div>
                      <p>{r.label}</p>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {reason && (
              <p className="text-xs text-slate-500">
                {DISPUTE_REASONS.find(r => r.value === reason)?.description}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Describe el problema en detalle *</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explica qué sucedió, cuándo ocurrió, y cualquier detalle relevante..."
              rows={4}
            />
            <p className="text-xs text-slate-500">
              Sé específico y objetivo. Incluye fechas y hechos concretos.
            </p>
          </div>

          {/* Expected resolution */}
          <div className="space-y-2">
            <Label>¿Qué solución esperas? (opcional)</Label>
            <Textarea
              value={expectedResolution}
              onChange={(e) => setExpectedResolution(e.target.value)}
              placeholder="Ej: Reembolso parcial del 50%, completar el trabajo pendiente, etc."
              rows={2}
            />
          </div>

          {/* Warning */}
          <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-medium">Información importante</p>
              <ul className="mt-1 space-y-1">
                <li>â€¢ La tarea será marcada como "En Disputa" y los pagos quedarán retenidos</li>
                <li>â€¢ Ambas partes serán notificadas</li>
                <li>â€¢ El proceso de resolución puede tomar 3-7 días hábiles</li>
                <li>â€¢ Nuestro equipo puede solicitar evidencia adicional</li>
              </ul>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!reason || !description.trim() || createDisputeMutation.isPending}
            className="bg-amber-600 hover:bg-amber-700"
          >
            {createDisputeMutation.isPending && (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            )}
            Abrir Disputa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Botón para abrir disputa (para usar en TaskDetail)
export function OpenDisputeButton({ 
  task, 
  userEmail, 
  userRole,
  variant = "outline",
  className = ""
}) {
  const [showDialog, setShowDialog] = useState(false);

  // Solo mostrar si la tarea está en progreso o en revisión
  const canDispute = task?.status === 'in_progress' || task?.status === 'under_review';

  if (!canDispute) return null;

  return (
    <>
      <Button
        variant={variant}
        onClick={() => setShowDialog(true)}
        className={`text-amber-600 border-amber-300 hover:bg-amber-50 ${className}`}
      >
        <AlertTriangle className="w-4 h-4 mr-2" />
        Abrir Disputa
      </Button>

      <DisputeDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        task={task}
        userEmail={userEmail}
        userRole={userRole}
      />
    </>
  );
}