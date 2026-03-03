import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Star,
  MessageSquare,
  ThumbsUp,
  Clock,
  Building2,
  User,
  Quote
} from "lucide-react";

// Componente para mostrar estrellas (solo lectura)
function StarDisplay({ rating, size = "sm" }) {
  const sizes = {
    xs: "w-3 h-3",
    sm: "w-4 h-4",
    md: "w-5 h-5"
  };

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${sizes[size]} ${
            star <= rating
              ? "text-amber-400 fill-amber-400"
              : "text-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

// Componente para una reseña individual
function ReviewCard({ review }) {
  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      return format(new Date(dateString), "d 'de' MMMM, yyyy", { locale: es });
    } catch {
      return '';
    }
  };

  return (
    <Card className="border-slate-200/60">
      <CardContent className="p-5">
        {/* Header con avatar y rating */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className={`${
                review.reviewer_type === 'company' 
                  ? 'bg-blue-100 text-blue-600' 
                  : 'bg-violet-100 text-violet-600'
              }`}>
                {review.reviewer_type === 'company' ? (
                  <Building2 className="w-5 h-5" />
                ) : (
                  review.reviewer_name?.charAt(0) || <User className="w-5 h-5" />
                )}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-slate-900">
                {review.reviewer_name || 'Usuario'}
              </p>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs capitalize">
                  {review.reviewer_type === 'company' ? 'Empresa' : 'Performer'}
                </Badge>
                <span className="text-xs text-slate-500">
                  {formatDate(review.created_at)}
                </span>
              </div>
            </div>
          </div>
          
          {/* Rating principal */}
          <div className="flex items-center gap-2">
            <StarDisplay rating={review.rating} size="sm" />
            <span className="font-semibold text-slate-900">{review.rating?.toFixed(1)}</span>
          </div>
        </div>

        {/* Tarea relacionada */}
        {review.task_title && (
          <div className="mb-3 px-3 py-2 bg-slate-50 rounded-lg">
            <p className="text-xs text-slate-500">Tarea:</p>
            <p className="text-sm font-medium text-slate-700">{review.task_title}</p>
          </div>
        )}

        {/* Ratings detallados */}
        {(review.quality_rating || review.communication_rating || review.timeliness_rating) && (
          <div className="flex flex-wrap gap-4 mb-4 text-sm">
            {review.quality_rating && (
              <div className="flex items-center gap-1.5">
                <ThumbsUp className="w-3.5 h-3.5 text-blue-500" />
                <span className="text-slate-600">Calidad:</span>
                <span className="font-medium">{review.quality_rating}</span>
              </div>
            )}
            {review.communication_rating && (
              <div className="flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-violet-500" />
                <span className="text-slate-600">Comunicación:</span>
                <span className="font-medium">{review.communication_rating}</span>
              </div>
            )}
            {review.timeliness_rating && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-slate-600">Puntualidad:</span>
                <span className="font-medium">{review.timeliness_rating}</span>
              </div>
            )}
          </div>
        )}

        {/* Comentario */}
        {review.comment && (
          <div className="relative pl-4 border-l-2 border-slate-200">
            <Quote className="absolute -left-2.5 -top-1 w-5 h-5 text-slate-300 bg-white" />
            <p className="text-slate-600 text-sm leading-relaxed">
              {review.comment}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Componente de estadísticas de rating
function RatingStats({ reviews }) {
  if (!reviews || reviews.length === 0) return null;

  const avgRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length;
  const avgQuality = reviews.filter(r => r.quality_rating).reduce((sum, r) => sum + r.quality_rating, 0) / reviews.filter(r => r.quality_rating).length || 0;
  const avgCommunication = reviews.filter(r => r.communication_rating).reduce((sum, r) => sum + r.communication_rating, 0) / reviews.filter(r => r.communication_rating).length || 0;
  const avgTimeliness = reviews.filter(r => r.timeliness_rating).reduce((sum, r) => sum + r.timeliness_rating, 0) / reviews.filter(r => r.timeliness_rating).length || 0;

  // Distribución de ratings
  const distribution = [5, 4, 3, 2, 1].map(rating => ({
    rating,
    count: reviews.filter(r => Math.round(r.rating) === rating).length,
    percentage: (reviews.filter(r => Math.round(r.rating) === rating).length / reviews.length) * 100
  }));

  return (
    <Card className="border-slate-200/60 mb-6">
      <CardContent className="p-6">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Rating promedio */}
          <div className="text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
              <span className="text-4xl font-bold text-slate-900">
                {avgRating.toFixed(1)}
              </span>
              <div>
                <StarDisplay rating={Math.round(avgRating)} size="md" />
                <p className="text-sm text-slate-500 mt-1">
                  {reviews.length} {reviews.length === 1 ? 'reseña' : 'reseñas'}
                </p>
              </div>
            </div>

            {/* Promedios detallados */}
            <div className="space-y-2 mt-4">
              {avgQuality > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <ThumbsUp className="w-4 h-4 text-blue-500" />
                  <span className="text-slate-600">Calidad:</span>
                  <span className="font-medium">{avgQuality.toFixed(1)}</span>
                </div>
              )}
              {avgCommunication > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <MessageSquare className="w-4 h-4 text-violet-500" />
                  <span className="text-slate-600">Comunicación:</span>
                  <span className="font-medium">{avgCommunication.toFixed(1)}</span>
                </div>
              )}
              {avgTimeliness > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-emerald-500" />
                  <span className="text-slate-600">Puntualidad:</span>
                  <span className="font-medium">{avgTimeliness.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Distribución */}
          <div className="space-y-2">
            {distribution.map(({ rating, count, percentage }) => (
              <div key={rating} className="flex items-center gap-2">
                <span className="w-3 text-sm text-slate-600">{rating}</span>
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-amber-400 rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-8 text-xs text-slate-500 text-right">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Componente principal: Lista de reseñas
export default function ReviewList({ 
  reviews = [], 
  isLoading = false,
  showStats = true,
  title = "Reseñas",
  emptyMessage = "Aún no hay reseñas"
}) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <Card className="border-slate-200/60">
        <CardContent className="py-12 text-center">
          <Star className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">{emptyMessage}</h3>
          <p className="text-slate-500 text-sm">
            Las reseñas aparecerán aquí cuando se completen tareas
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {title && (
        <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Star className="w-5 h-5 text-amber-500" />
          {title} ({reviews.length})
        </h3>
      )}

      {showStats && <RatingStats reviews={reviews} />}

      <div className="space-y-4">
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </div>
    </div>
  );
}

// Exportar componentes individuales
export { ReviewCard, StarDisplay, RatingStats };