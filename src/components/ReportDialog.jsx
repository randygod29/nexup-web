import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
  Flag,
  AlertTriangle,
  Loader2,
  CheckCircle,
  User,
  Briefcase,
  MessageSquare
} from "lucide-react";

// Categorías de reportes según el tipo
const REPORT_CATEGORIES = {
  user: [
    { value: 'spam', label: 'Spam o publicidad no solicitada' },
    { value: 'harassment', label: 'Acoso o comportamiento abusivo' },
    { value: 'fraud', label: 'Fraude o estafa' },
    { value: 'fake_profile', label: 'Perfil falso o suplantación' },
    { value: 'inappropriate', label: 'Contenido inapropiado' },
    { value: 'other', label: 'Otro' },
  ],
  task: [
    { value: 'scam', label: 'Posible estafa o fraude' },
    { value: 'misleading', label: 'Información engañosa' },
    { value: 'illegal', label: 'Actividad ilegal' },
    { value: 'underpaid', label: 'Pago injusto o explotación' },
    { value: 'spam', label: 'Spam o duplicado' },
    { value: 'other', label: 'Otro' },
  ],
  message: [
    { value: 'spam', label: 'Spam' },
    { value: 'harassment', label: 'Acoso' },
    { value: 'threats', label: 'Amenazas' },
    { value: 'inappropriate', label: 'Contenido inapropiado' },
    { value: 'scam', label: 'Intento de estafa' },
    { value: 'other', label: 'Otro' },
  ],
};

const TYPE_LABELS = {
  user: 'Usuario',
  task: 'Tarea',
  message: 'Mensaje',
};

const TYPE_ICONS = {
  user: User,
  task: Briefcase,
  message: MessageSquare,
};

export default function ReportDialog({ 
  open, 
  onOpenChange, 
  type, // 'user' | 'task' | 'message'
  targetId,
  targetName,
  reporterEmail 
}) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const categories = REPORT_CATEGORIES[type] || [];
  const Icon = TYPE_ICONS[type] || Flag;

  const createReportMutation = useMutation({
    mutationFn: async (reportData) => {
      // Crear el reporte en la tabla de disputes con tipo 'report'
      return await base44.entities.Dispute.create({
        type: 'report',
        report_type: type,
        target_id: targetId,
        target_name: targetName,
        category: category,
        reason: categories.find(c => c.value === category)?.label || category,
        description: description,
        opened_by_email: reporterEmail,
        status: 'open',
        created_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries(['admin-disputes']);
    },
  });

  const handleSubmit = () => {
    if (!category || !description.trim()) return;
    createReportMutation.mutate();
  };

  const handleClose = () => {
    onOpenChange(false);
    // Reset después de cerrar
    setTimeout(() => {
      setCategory('');
      setDescription('');
      setSubmitted(false);
    }, 200);
  };

  if (submitted) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Reporte Enviado
            </h3>
            <p className="text-slate-600 mb-6">
              Gracias por ayudarnos a mantener la comunidad segura. 
              Revisaremos tu reporte y tomaremos las medidas necesarias.
            </p>
            <Button onClick={handleClose}>
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="w-5 h-5 text-red-500" />
            Reportar {TYPE_LABELS[type]}
          </DialogTitle>
          <DialogDescription>
            Ayúdanos a mantener NECSUP seguro. Tu reporte será revisado por nuestro equipo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Target info */}
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
            <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
              <Icon className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">{TYPE_LABELS[type]}</p>
              <p className="font-medium text-slate-900">{targetName}</p>
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label>¿Cuál es el problema?</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona una categoría" />
              </SelectTrigger>
              <SelectContent>
                {categories.map(cat => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Describe el problema</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Proporciona detalles específicos sobre lo que observaste..."
              rows={4}
            />
            <p className="text-xs text-slate-500">
              Incluye cualquier detalle relevante que pueda ayudarnos a investigar.
            </p>
          </div>

          {/* Warning */}
          <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-medium">Reportes falsos</p>
              <p>Los reportes falsos o malintencionados pueden resultar en sanciones a tu cuenta.</p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!category || !description.trim() || createReportMutation.isPending}
            className="bg-red-600 hover:bg-red-700"
          >
            {createReportMutation.isPending && (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            )}
            Enviar Reporte
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Botón de reporte reutilizable
export function ReportButton({ 
  type, 
  targetId, 
  targetName, 
  reporterEmail,
  variant = "ghost",
  size = "sm",
  showLabel = false,
  className = ""
}) {
  const [showDialog, setShowDialog] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setShowDialog(true)}
        className={`text-slate-500 hover:text-red-600 hover:bg-red-50 ${className}`}
      >
        <Flag className="w-4 h-4" />
        {showLabel && <span className="ml-2">Reportar</span>}
      </Button>

      <ReportDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        type={type}
        targetId={targetId}
        targetName={targetName}
        reporterEmail={reporterEmail}
      />
    </>
  );
}