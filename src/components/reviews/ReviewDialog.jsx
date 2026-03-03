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
  Star,
  Loader2,
  CheckCircle,
  Sparkles,
  MessageSquare,
  Clock
} from "lucide-react";

const ratingCategories = [
  { key: 'quality', label: 'Calidad del trabajo', icon: Sparkles, description: 'Calidad general del resultado' },
  { key: 'communication', label: 'Comunicación', icon: MessageSquare, description: 'Claridad y frecuencia de comunicación' },
  { key: 'timeliness', label: 'Puntualidad', icon: Clock, description: 'Entrega dentro del plazo acordado' },
];

function StarRating({ value, onChange, size = 'md' }) {
  const [hoverValue, setHoverValue] = useState(0);
  const sizeClass = size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          onMouseEnter={() => setHoverValue(star)}
          onMouseLeave={() => setHoverValue(0)}
          onClick={() => onChange(star)}
          className="focus:outline-none transition-transform hover:scale-110"
        >
          <Star
            className={`${sizeClass} transition-colors ${
              star <= (hoverValue || value)
                ? 'text-amber-400 fill-amber-400'
                : 'text-slate-300 hover:text-amber-200'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export default function ReviewDialog({ 
  open, 
  onOpenChange, 
  task, 
  reviewerEmail, 
  reviewerName,
  reviewerType, // 'company' o 'performer'
  revieweeEmail,
  revieweeType,
  companyId,
  onSuccess 
}) {
  const queryClient = useQueryClient();
  const [showSuccess, setShowSuccess] = useState(false);
  const [ratings, setRatings] = useState({
    overall: 0,
    quality: 0,
    communication: 0,
    timeliness: 0,
  });
  const [comment, setComment] = useState('');

  const createReviewMutation = useMutation({
    mutationFn: async (reviewData) => {
      // Crear la reseña
      await base44.entities.Review.create(reviewData);

      // Actualizar rating del reviewee
      if (revieweeType === 'performer') {
        // Obtener perfil del performer
        const profiles = await base44.entities.PerformerProfile.filter({ user_email: revieweeEmail });
        const profile = profiles[0];
        
        if (profile) {
          // Obtener todas las reseñas del performer
          const allReviews = await base44.entities.Review.filter({ reviewee_email: revieweeEmail });
          const totalReviews = allReviews.length + 1;
          const sumRatings = allReviews.reduce((sum, r) => sum + r.rating, 0) + reviewData.rating;
          const newAvgRating = sumRatings / totalReviews;

          // Calcular nuevo XP (50 XP por cada estrella en promedio)
          const xpGained = Math.round(reviewData.rating * 50);
          const newXp = (profile.xp || 0) + xpGained;
          const newLevel = Math.floor(newXp / 1000) + 1;

          await base44.entities.PerformerProfile.update(profile.id, {
            rating: newAvgRating,
            total_reviews: totalReviews,
            xp: newXp,
            level: newLevel,
          });
        }
      } else if (revieweeType === 'company') {
        // Actualizar rating de la empresa
        const companies = await base44.entities.Company.filter({ id: companyId });
        const company = companies[0];
        
        if (company) {
          const allReviews = await base44.entities.Review.filter({ 
            reviewee_type: 'company', 
            company_id: companyId 
          });
          const totalReviews = allReviews.length + 1;
          const sumRatings = allReviews.reduce((sum, r) => sum + r.rating, 0) + reviewData.rating;
          const newAvgRating = sumRatings / totalReviews;

          await base44.entities.Company.update(company.id, {
            rating: newAvgRating,
            total_reviews: totalReviews,
          });
        }
      }

      return reviewData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['performerReviews'] });
      queryClient.invalidateQueries({ queryKey: ['companyReviews'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['myCompany'] });
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        onOpenChange(false);
        resetForm();
        if (onSuccess) onSuccess();
      }, 2000);
    },
  });

  const resetForm = () => {
    setRatings({ overall: 0, quality: 0, communication: 0, timeliness: 0 });
    setComment('');
  };

  const handleSubmit = () => {
    createReviewMutation.mutate({
      task_id: task.id,
      task_title: task.title,
      reviewer_email: reviewerEmail,
      reviewer_name: reviewerName,
      reviewer_type: reviewerType,
      reviewee_email: revieweeEmail,
      reviewee_type: revieweeType,
      company_id: companyId,
      rating: ratings.overall,
      quality_rating: ratings.quality,
      communication_rating: ratings.communication,
      timeliness_rating: ratings.timeliness,
      comment: comment,
    });
  };

  const isValid = ratings.overall > 0;

  if (showSuccess) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900">¡Gracias por tu reseña!</h3>
            <p className="text-slate-600 mt-2">Tu opinión ayuda a mejorar la comunidad.</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500" />
            Calificar {revieweeType === 'performer' ? 'Performer' : 'Empresa'}
          </DialogTitle>
          <DialogDescription>
            ¿Cómo fue tu experiencia con {revieweeType === 'performer' ? 'este performer' : 'esta empresa'} en "{task?.title}"?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Calificación General */}
          <div className="text-center p-6 bg-slate-50 rounded-xl">
            <Label className="text-base font-semibold mb-4 block">Calificación General</Label>
            <div className="flex justify-center mb-2">
              <StarRating
                value={ratings.overall}
                onChange={(value) => setRatings(prev => ({ ...prev, overall: value }))}
                size="lg"
              />
            </div>
            <p className="text-sm text-slate-500">
              {ratings.overall === 0 && 'Selecciona una calificación'}
              {ratings.overall === 1 && 'Muy malo'}
              {ratings.overall === 2 && 'Malo'}
              {ratings.overall === 3 && 'Regular'}
              {ratings.overall === 4 && 'Bueno'}
              {ratings.overall === 5 && '¡Excelente!'}
            </p>
          </div>

          {/* Calificaciones Detalladas */}
          <div className="space-y-4">
            <Label className="text-sm font-medium text-slate-700">Calificaciones Detalladas (opcional)</Label>
            {ratingCategories.map(category => (
              <div key={category.key} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
                    <category.icon className="w-4 h-4 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{category.label}</p>
                    <p className="text-xs text-slate-500">{category.description}</p>
                  </div>
                </div>
                <StarRating
                  value={ratings[category.key]}
                  onChange={(value) => setRatings(prev => ({ ...prev, [category.key]: value }))}
                  size="sm"
                />
              </div>
            ))}
          </div>

          {/* Comentario */}
          <div className="space-y-2">
            <Label htmlFor="comment">Comentario (opcional)</Label>
            <Textarea
              id="comment"
              placeholder="Comparte más detalles sobre tu experiencia..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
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