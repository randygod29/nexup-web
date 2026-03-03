import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NotificationService } from "@/services/NotificationService";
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
  Star,
  Loader2,
  CheckCircle,
  MessageSquare,
  Zap,
  Clock,
  ThumbsUp
} from "lucide-react";

// Componente de estrellas interactivas
function StarRating({ value, onChange, size = "md", label, disabled = false }) {
  const [hoverValue, setHoverValue] = useState(0);
  
  const sizes = {
    sm: "w-5 h-5",
    md: "w-7 h-7",
    lg: "w-9 h-9"
  };
  
  return (
    <div className="space-y-1">
      {label && <Label className="text-sm text-slate-600">{label}</Label>}
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={disabled}
            className={`transition-all ${disabled ? 'cursor-default' : 'cursor-pointer hover:scale-110'}`}
            onMouseEnter={() => !disabled && setHoverValue(star)}
            onMouseLeave={() => !disabled && setHoverValue(0)}
            onClick={() => !disabled && onChange(star)}
          >
            <Star
              className={`${sizes[size]} transition-colors ${
                star <= (hoverValue || value)
                  ? "text-amber-400 fill-amber-400"
                  : "text-slate-300"
              }`}
            />
          </button>
        ))}
        {value > 0 && (
          <span className="ml-2 text-sm font-medium text-slate-600">
            {value}.0
          </span>
        )}
      </div>
    </div>
  );
}

// Rating labels
const ratingLabels = {
  1: "Muy malo",
  2: "Malo",
  3: "Regular",
  4: "Bueno",
  5: "Excelente"
};

export default function ReviewForm({ 
  isOpen, 
  onClose, 
  task,
  revieweeEmail,
  revieweeName,
  revieweeType, // 'performer' o 'company'
  reviewerEmail,
  reviewerName,
  reviewerType, // 'company' o 'performer'
  companyId,
  onSuccess
}) {
  const queryClient = useQueryClient();
  const [showSuccess, setShowSuccess] = useState(false);
  
  const [formData, setFormData] = useState({
    rating: 0,
    quality_rating: 0,
    communication_rating: 0,
    timeliness_rating: 0,
    comment: ''
  });

  const createReviewMutation = useMutation({
    mutationFn: async (reviewData) => {
      const result = await base44.entities.Review.create(reviewData);
      
      // Notificar al reseñado
      try {
        await NotificationService.newReview(
          reviewData.reviewee_email,
          reviewData.reviewer_name,
          reviewData.rating,
          reviewData.task_title,
          result.id
        );
      } catch (error) {
        console.error('Error enviando notificación de reseña:', error);
      }

      // Verificar badges si es reseña de 5 estrellas
      if (reviewData.rating === 5) {
        try {
          const { BadgeService } = await import('@/services/BadgeService');
          await BadgeService.onReviewReceived(reviewData.reviewee_email);
        } catch (error) {
          console.error('Error verificando badges:', error);
        }
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['performerProfile'] });
      queryClient.invalidateQueries({ queryKey: ['myCompany'] });
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        onClose();
        onSuccess?.();
      }, 2000);
    },
  });

  const handleSubmit = () => {
    createReviewMutation.mutate({
      task_id: task?.id,
      task_title: task?.title,
      reviewer_email: reviewerEmail,
      reviewer_name: reviewerName,
      reviewer_type: reviewerType,
      reviewee_email: revieweeEmail,
      reviewee_type: revieweeType,
      company_id: companyId,
      rating: formData.rating,
      quality_rating: formData.quality_rating || null,
      communication_rating: formData.communication_rating || null,
      timeliness_rating: formData.timeliness_rating || null,
      comment: formData.comment || null
    });
  };

  const resetForm = () => {
    setFormData({
      rating: 0,
      quality_rating: 0,
      communication_rating: 0,
      timeliness_rating: 0,
      comment: ''
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const isValid = formData.rating > 0;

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
              ¡Reseña Enviada!
            </h3>
            <p className="text-slate-600">
              Gracias por compartir tu experiencia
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
            <Star className="w-5 h-5 text-amber-500" />
            Dejar Reseña
          </DialogTitle>
          <DialogDescription>
            {revieweeType === 'performer' 
              ? `Califica el trabajo de ${revieweeName || 'el performer'} en esta tarea`
              : `Califica tu experiencia con ${revieweeName || 'la empresa'}`
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Task info */}
          {task && (
            <div className="p-3 bg-slate-50 rounded-lg">
              <p className="text-sm text-slate-500">Tarea</p>
              <p className="font-medium text-slate-900">{task.title}</p>
            </div>
          )}

          {/* Rating principal */}
          <div className="space-y-2">
            <Label className="text-base font-medium">Calificación General *</Label>
            <StarRating
              value={formData.rating}
              onChange={(val) => setFormData(prev => ({ ...prev, rating: val }))}
              size="lg"
            />
            {formData.rating > 0 && (
              <p className="text-sm text-slate-600 mt-1">
                {ratingLabels[formData.rating]}
              </p>
            )}
          </div>

          {/* Ratings detallados */}
          <div className="space-y-4 p-4 bg-slate-50 rounded-xl">
            <p className="text-sm font-medium text-slate-700">Calificación Detallada (opcional)</p>
            
            <div className="grid gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ThumbsUp className="w-4 h-4 text-blue-500" />
                  <span className="text-sm text-slate-600">Calidad del trabajo</span>
                </div>
                <StarRating
                  value={formData.quality_rating}
                  onChange={(val) => setFormData(prev => ({ ...prev, quality_rating: val }))}
                  size="sm"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-violet-500" />
                  <span className="text-sm text-slate-600">Comunicación</span>
                </div>
                <StarRating
                  value={formData.communication_rating}
                  onChange={(val) => setFormData(prev => ({ ...prev, communication_rating: val }))}
                  size="sm"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm text-slate-600">Puntualidad</span>
                </div>
                <StarRating
                  value={formData.timeliness_rating}
                  onChange={(val) => setFormData(prev => ({ ...prev, timeliness_rating: val }))}
                  size="sm"
                />
              </div>
            </div>
          </div>

          {/* Comentario */}
          <div className="space-y-2">
            <Label htmlFor="comment">Comentario (opcional)</Label>
            <Textarea
              id="comment"
              placeholder={
                revieweeType === 'performer'
                  ? "Describe tu experiencia trabajando con este performer..."
                  : "Describe tu experiencia trabajando con esta empresa..."
              }
              value={formData.comment}
              onChange={(e) => setFormData(prev => ({ ...prev, comment: e.target.value }))}
              rows={4}
              maxLength={1000}
            />
            <p className="text-xs text-slate-500 text-right">
              {formData.comment.length}/1000
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!isValid || createReviewMutation.isPending}
            className="bg-amber-500 hover:bg-amber-600"
          >
            {createReviewMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Star className="w-4 h-4 mr-2" />
                Enviar Reseña
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Exportar también StarRating para uso en otros componentes
export { StarRating };