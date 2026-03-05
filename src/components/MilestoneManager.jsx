import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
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
  CheckCircle,
  Clock,
  DollarSign,
  Loader2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Send,
  RotateCcw,
  ThumbsUp,
  Flag,
} from "lucide-react";

// ─── Labels y colores por status ───────────────────────────────
const STATUS_LABELS = {
  pending:     { label: "Pendiente",    color: "bg-slate-100 text-slate-600 border-slate-200" },
  in_progress: { label: "En Progreso",  color: "bg-blue-100 text-blue-700 border-blue-200" },
  submitted:   { label: "Entregado",    color: "bg-amber-100 text-amber-700 border-amber-200" },
  approved:    { label: "Aprobado",     color: "bg-green-100 text-green-700 border-green-200" },
  rejected:    { label: "Con Cambios",  color: "bg-red-100 text-red-700 border-red-200" },
};

// ─── Barra de progreso ──────────────────────────────────────────
function ProgressBar({ milestones }) {
  const total    = milestones.length;
  const approved = milestones.filter(m => m.status === "approved").length;
  const pct      = total > 0 ? Math.round((approved / total) * 100) : 0;

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-slate-700">
          Progreso general
        </span>
        <span className="text-sm font-semibold text-blue-600">
          {approved}/{total} entregables aprobados ({pct}%)
        </span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2.5">
        <div
          className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Tarjeta individual de milestone ───────────────────────────
function MilestoneCard({
  milestone,
  index,
  isCompanyOwner,
  isAssignedPerformer,
  onSubmit,
  onApprove,
  onReject,
  isLoading,
}) {
  const [expanded, setExpanded]       = useState(false);
  const [submitNote, setSubmitNote]   = useState("");
  const [rejectNote, setRejectNote]   = useState("");
  const [showReject, setShowReject]   = useState(false);
  const statusInfo = STATUS_LABELS[milestone.status] || STATUS_LABELS.pending;

  const canSubmit  = isAssignedPerformer &&
    (milestone.status === "pending" || milestone.status === "in_progress" || milestone.status === "rejected");
  const canApprove = isCompanyOwner && milestone.status === "submitted";
  const canReject  = isCompanyOwner && milestone.status === "submitted";

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left"
        onClick={() => setExpanded(prev => !prev)}
      >
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
            {index + 1}
          </div>
          <div>
            <p className="font-medium text-slate-900 text-sm">{milestone.title}</p>
            {milestone.description && (
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{milestone.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0 ml-4">
          <span className="text-sm font-semibold text-emerald-700">
            ${milestone.amount}
          </span>
          <Badge className={`${statusInfo.color} border text-xs`}>
            {statusInfo.label}
          </Badge>
          {expanded
            ? <ChevronUp className="w-4 h-4 text-slate-400" />
            : <ChevronDown className="w-4 h-4 text-slate-400" />
          }
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-slate-100 p-4 bg-slate-50/50 space-y-4">
          {/* Meta info */}
          <div className="flex flex-wrap gap-4 text-sm text-slate-600">
            {milestone.due_date && (
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Fecha límite: {format(new Date(milestone.due_date), "d 'de' MMMM, yyyy", { locale: es })}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-slate-400" />
              Pago: <strong className="text-emerald-700">${milestone.amount}</strong>
            </span>
          </div>

          {/* Nota de entrega (si fue entregado) */}
          {milestone.submission_note && (
            <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
              <p className="text-xs font-semibold text-amber-700 mb-1">Nota del performer:</p>
              <p className="text-sm text-amber-800">{milestone.submission_note}</p>
            </div>
          )}

          {/* Nota de rechazo (si fue rechazado) */}
          {milestone.rejection_note && (
            <div className="bg-red-50 border border-red-100 rounded-lg p-3">
              <p className="text-xs font-semibold text-red-700 mb-1">Cambios solicitados:</p>
              <p className="text-sm text-red-800">{milestone.rejection_note}</p>
            </div>
          )}

          {/* Fechas de entrega/aprobación */}
          {milestone.submitted_at && (
            <p className="text-xs text-slate-400">
              Entregado: {format(new Date(milestone.submitted_at), "d MMM yyyy, HH:mm", { locale: es })}
            </p>
          )}
          {milestone.approved_at && (
            <p className="text-xs text-slate-400">
              Aprobado: {format(new Date(milestone.approved_at), "d MMM yyyy, HH:mm", { locale: es })}
            </p>
          )}

          {/* Acciones del performer — entregar */}
          {canSubmit && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <Textarea
                placeholder="Describe brevemente lo que entregaste (opcional)..."
                value={submitNote}
                onChange={e => setSubmitNote(e.target.value)}
                className="text-sm min-h-[80px]"
              />
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto"
                onClick={() => onSubmit(milestone.id, submitNote)}
                disabled={isLoading}
              >
                {isLoading
                  ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  : <Send className="w-4 h-4 mr-2" />
                }
                Marcar como entregado
              </Button>
            </div>
          )}

          {/* Acciones de la empresa — aprobar o rechazar */}
          {(canApprove || canReject) && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              {!showReject ? (
                <div className="flex gap-2 flex-wrap">
                  <Button
                    size="sm"
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => onApprove(milestone.id)}
                    disabled={isLoading}
                  >
                    {isLoading
                      ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      : <ThumbsUp className="w-4 h-4 mr-2" />
                    }
                    Aprobar entregable
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-200 text-red-600 hover:bg-red-50"
                    onClick={() => setShowReject(true)}
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Solicitar cambios
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Textarea
                    placeholder="Describe qué necesita corregirse..."
                    value={rejectNote}
                    onChange={e => setRejectNote(e.target.value)}
                    className="text-sm min-h-[80px]"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      onClick={() => onReject(milestone.id, rejectNote)}
                      disabled={isLoading || !rejectNote.trim()}
                    >
                      {isLoading
                        ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        : <Flag className="w-4 h-4 mr-2" />
                      }
                      Enviar cambios
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => { setShowReject(false); setRejectNote(""); }}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Componente principal ───────────────────────────────────────
export default function MilestoneManager({ taskId, isCompanyOwner, isAssignedPerformer }) {
  const queryClient = useQueryClient();

  const { data: milestones = [], isLoading } = useQuery({
    queryKey: ["milestones", taskId],
    queryFn: () => base44.entities.TaskMilestone.filter({ task_id: taskId }, "order_index"),
    enabled: !!taskId,
  });

  // ── Submit (performer) ──────────────────────────────────────
  const submitMutation = useMutation({
    mutationFn: async ({ milestoneId, note }) =>
      base44.entities.TaskMilestone.update(milestoneId, {
        status: "submitted",
        submission_note: note || null,
        submitted_at: new Date().toISOString(),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["milestones", taskId] }),
  });

  // ── Approve (empresa) ──────────────────────────────────────
  const approveMutation = useMutation({
    mutationFn: async (milestoneId) =>
      base44.entities.TaskMilestone.update(milestoneId, {
        status: "approved",
        approved_at: new Date().toISOString(),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["milestones", taskId] }),
  });

  // ── Reject (empresa) ───────────────────────────────────────
  const rejectMutation = useMutation({
    mutationFn: async ({ milestoneId, note }) =>
      base44.entities.TaskMilestone.update(milestoneId, {
        status: "rejected",
        rejection_note: note,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["milestones", taskId] }),
  });

  const isMutating =
    submitMutation.isPending ||
    approveMutation.isPending ||
    rejectMutation.isPending;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (milestones.length === 0) {
    return (
      <div className="flex items-center gap-2 p-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-500">
        <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <p className="text-sm">No hay entregables definidos para esta tarea.</p>
      </div>
    );
  }

  const totalAmount  = milestones.reduce((s, m) => s + Number(m.amount), 0);
  const paidAmount   = milestones.filter(m => m.status === "approved").reduce((s, m) => s + Number(m.amount), 0);
  const allApproved  = milestones.every(m => m.status === "approved");

  return (
    <div className="space-y-4">
      {/* Resumen financiero */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-center">
          <p className="text-xs text-slate-500 mb-1">Total del proyecto</p>
          <p className="text-lg font-bold text-slate-900">${totalAmount}</p>
        </div>
        <div className="bg-green-50 rounded-xl p-3 border border-green-100 text-center">
          <p className="text-xs text-green-600 mb-1">Aprobado</p>
          <p className="text-lg font-bold text-green-700">${paidAmount}</p>
        </div>
        <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 text-center">
          <p className="text-xs text-amber-600 mb-1">Pendiente</p>
          <p className="text-lg font-bold text-amber-700">${totalAmount - paidAmount}</p>
        </div>
      </div>

      {/* Barra de progreso */}
      <ProgressBar milestones={milestones} />

      {/* Banner todos aprobados */}
      {allApproved && (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-green-900">¡Todos los entregables aprobados!</p>
            <p className="text-sm text-green-700">El proyecto está completo.</p>
          </div>
        </div>
      )}

      {/* Lista de milestones */}
      <div className="space-y-3">
        {milestones.map((milestone, index) => (
          <MilestoneCard
            key={milestone.id}
            milestone={milestone}
            index={index}
            isCompanyOwner={isCompanyOwner}
            isAssignedPerformer={isAssignedPerformer}
            onSubmit={(milestoneId, note) => submitMutation.mutate({ milestoneId, note })}
            onApprove={(milestoneId) => approveMutation.mutate(milestoneId)}
            onReject={(milestoneId, note) => rejectMutation.mutate({ milestoneId, note })}
            isLoading={isMutating}
          />
        ))}
      </div>
    </div>
  );
}