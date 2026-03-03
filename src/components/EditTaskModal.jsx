/**
 * EditTaskModal — Modal para editar una tarea publicada
 * Solo disponible si: isCompanyOwner + status === 'open' o 'in_progress' sin pago
 *
 * Props:
 *   isOpen: boolean
 *   onClose: () => void
 *   task: objeto tarea completo
 *   onSuccess: () => void
 */
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pencil,
  CalendarIcon,
  Plus,
  X,
  Loader2,
  AlertTriangle,
  DollarSign,
  Clock,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

const categories = [
  { value: "engineering", label: "Ingeniería" },
  { value: "programming", label: "Programación" },
  { value: "design", label: "Diseño" },
  { value: "data_entry", label: "Entrada de Datos" },
  { value: "translation", label: "Traducción" },
  { value: "writing", label: "Redacción" },
  { value: "research", label: "Investigación" },
  { value: "marketing", label: "Marketing" },
  { value: "video", label: "Video" },
  { value: "audio", label: "Audio" },
  { value: "legal", label: "Legal" },
  { value: "finance", label: "Finanzas" },
  { value: "other", label: "Otro" },
];

const suggestedSkills = [
  "JavaScript", "Python", "React", "Node.js", "TypeScript", "Java",
  "Diseño UI/UX", "Figma", "Adobe Suite", "Redacción de Contenido",
  "SEO", "Redes Sociales", "Edición de Video", "Traducción", "Excel", "SQL",
];

export default function EditTaskModal({ isOpen, onClose, task, onSuccess }) {
  const queryClient = useQueryClient();
  const [skillInput, setSkillInput] = useState('');

  // Pre-poblar con datos actuales de la tarea
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    detailed_requirements: '',
    category: '',
    estimated_hours: '',
    payment_amount: '',
    deadline: null,
    skills_required: [],
  });

  useEffect(() => {
    if (task && isOpen) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        detailed_requirements: task.detailed_requirements || '',
        category: task.category || '',
        estimated_hours: task.estimated_hours?.toString() || '',
        payment_amount: task.payment_amount?.toString() || '',
        deadline: task.deadline ? parseISO(task.deadline) : null,
        skills_required: task.skills_required || [],
      });
    }
  }, [task, isOpen]);

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addSkill = (skill) => {
    const s = skill.trim();
    if (s && !formData.skills_required.includes(s)) {
      updateField('skills_required', [...formData.skills_required, s]);
    }
    setSkillInput('');
  };

  const removeSkill = (skill) => {
    updateField('skills_required', formData.skills_required.filter(s => s !== skill));
  };

  const handleClose = () => {
    setSkillInput('');
    onClose();
  };

  // Validación
  const isValid =
    formData.title.trim() &&
    formData.description.trim() &&
    formData.category &&
    formData.deadline &&
    formData.payment_amount;

  // Detectar si hubo cambios reales
  const hasChanges = task && (
    formData.title !== (task.title || '') ||
    formData.description !== (task.description || '') ||
    formData.detailed_requirements !== (task.detailed_requirements || '') ||
    formData.category !== (task.category || '') ||
    formData.estimated_hours !== (task.estimated_hours?.toString() || '') ||
    formData.payment_amount !== (task.payment_amount?.toString() || '') ||
    (formData.deadline && task.deadline
      ? format(formData.deadline, 'yyyy-MM-dd') !== task.deadline
      : !!formData.deadline !== !!task.deadline) ||
    JSON.stringify(formData.skills_required) !== JSON.stringify(task.skills_required || [])
  );

  const editMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Task.update(task.id, {
        title: formData.title.trim(),
        description: formData.description.trim(),
        detailed_requirements: formData.detailed_requirements.trim() || null,
        category: formData.category,
        estimated_hours: formData.estimated_hours ? Number(formData.estimated_hours) : null,
        payment_amount: Number(formData.payment_amount),
        deadline: formData.deadline ? format(formData.deadline, 'yyyy-MM-dd') : null,
        skills_required: formData.skills_required,
        updated_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', task?.id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      handleClose();
      if (onSuccess) onSuccess();
    },
  });

  // Si la tarea ya tiene pago, no se puede editar el monto
  const paymentLocked = task?.payment_status === 'in_escrow' || task?.payment_status === 'released';

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="w-5 h-5 text-blue-600" />
            Editar Tarea
          </DialogTitle>
          <DialogDescription>
            Modifica los detalles de la tarea. Los performers que ya aplicaron verán los cambios.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">

          {/* Aviso si tiene aplicaciones */}
          {task?.status === 'in_progress' && (
            <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                Esta tarea ya tiene un performer asignado. Solo puedes modificar descripción, requisitos y fecha límite.
              </p>
            </div>
          )}

          {/* Título */}
          <div className="space-y-2">
            <Label htmlFor="edit-title">Título de la Tarea *</Label>
            <Input
              id="edit-title"
              placeholder="ej., Crear una landing page para startup"
              value={formData.title}
              onChange={(e) => updateField('title', e.target.value)}
              disabled={task?.status === 'in_progress'}
            />
          </div>

          {/* Descripción */}
          <div className="space-y-2">
            <Label htmlFor="edit-desc">Descripción Corta *</Label>
            <Textarea
              id="edit-desc"
              placeholder="Describe brevemente la tarea..."
              value={formData.description}
              onChange={(e) => updateField('description', e.target.value)}
              rows={3}
            />
          </div>

          {/* Requisitos detallados */}
          <div className="space-y-2">
            <Label htmlFor="edit-req">Requisitos Detallados</Label>
            <Textarea
              id="edit-req"
              placeholder="Proporciona requisitos específicos, entregables y otros detalles..."
              value={formData.detailed_requirements}
              onChange={(e) => updateField('detailed_requirements', e.target.value)}
              rows={4}
            />
          </div>

          {/* Categoría + Fecha */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Categoría *</Label>
              <Select
                value={formData.category}
                onValueChange={(v) => updateField('category', v)}
                disabled={task?.status === 'in_progress'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona categoría" />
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

            <div className="space-y-2">
              <Label>Fecha Límite *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.deadline
                      ? format(formData.deadline, "d 'de' MMMM, yyyy", { locale: es })
                      : 'Selecciona fecha límite'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.deadline}
                    onSelect={(date) => updateField('deadline', date)}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Pago + Horas */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-amount">
                Monto del Pago (MXN) *
                {paymentLocked && (
                  <span className="ml-2 text-xs text-slate-400 font-normal">(bloqueado — pago realizado)</span>
                )}
              </Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="edit-amount"
                  type="number"
                  placeholder="1000"
                  value={formData.payment_amount}
                  onChange={(e) => updateField('payment_amount', e.target.value)}
                  className="pl-9"
                  disabled={paymentLocked}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-hours">Horas Estimadas</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="edit-hours"
                  type="number"
                  placeholder="5"
                  value={formData.estimated_hours}
                  onChange={(e) => updateField('estimated_hours', e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {/* Habilidades */}
          <div className="space-y-3">
            <Label>Habilidades Requeridas</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Agregar habilidad..."
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill(skillInput);
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => addSkill(skillInput)}
                disabled={!skillInput.trim()}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {formData.skills_required.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.skills_required.map((skill, i) => (
                  <Badge key={i} className="bg-blue-100 text-blue-700 gap-1 pr-1">
                    {skill}
                    <button
                      onClick={() => removeSkill(skill)}
                      className="ml-1 hover:text-blue-900 rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {suggestedSkills
                .filter(s => !formData.skills_required.includes(s))
                .slice(0, 8)
                .map(skill => (
                  <Badge
                    key={skill}
                    variant="outline"
                    className="cursor-pointer hover:bg-slate-100 text-xs"
                    onClick={() => addSkill(skill)}
                  >
                    + {skill}
                  </Badge>
                ))}
            </div>
          </div>

        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            onClick={() => editMutation.mutate()}
            disabled={!isValid || !hasChanges || editMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {editMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Pencil className="w-4 h-4 mr-2" />
                Guardar Cambios
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}