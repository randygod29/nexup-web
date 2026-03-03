import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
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
  Star,
  CheckCircle,
  XCircle,
  Loader2,
  Briefcase,
  GraduationCap,
  Clock,
  MessageSquare,
  ExternalLink,
  Award,
  TrendingUp,
  FileText,
  User,
  DollarSign,
} from "lucide-react";

/**
 * ApplicantReviewModal
 * 
 * Modal que muestra el perfil completo de un performer antes de aceptar/rechazar su aplicación.
 * Usado en TaskDetail.jsx y Dashboard.jsx
 * 
 * Props:
 * - applicant: { id, performer_email, performer_name, cover_letter, created_date, status, task_title?, task_id? }
 * - isOpen: boolean
 * - onClose: () => void
 * - onAccept: (applicant) => void
 * - onReject: (applicant) => void
 * - isAccepting: boolean (mutation isPending)
 * - isRejecting: boolean (mutation isPending)
 * - showTaskInfo: boolean (show task name - useful in Dashboard where multiple tasks)
 */
export default function ApplicantReviewModal({
  applicant,
  isOpen,
  onClose,
  onAccept,
  onReject,
  isAccepting = false,
  isRejecting = false,
  showTaskInfo = false,
}) {
  const navigate = useNavigate();

  // Fetch performer profile
  const { data: performer, isLoading: profileLoading } = useQuery({
    queryKey: ['performerByEmail', applicant?.performer_email],
    queryFn: async () => {
      const profiles = await base44.entities.PerformerProfile.filter({ 
        user_email: applicant.performer_email 
      });
      return profiles[0] || null;
    },
    enabled: !!applicant?.performer_email && isOpen,
  });

  // Fetch reviews about this performer
  const { data: reviews = [] } = useQuery({
    queryKey: ['performerReviews', applicant?.performer_email],
    queryFn: () => base44.entities.Review.filter({ 
      reviewee_email: applicant.performer_email,
      reviewee_type: 'performer'
    }, '-created_date'),
    enabled: !!applicant?.performer_email && isOpen,
  });

  // Fetch badges
  const { data: allBadges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => base44.entities.Badge.filter({ is_active: true }, 'display_order'),
    enabled: isOpen,
  });

  const { data: userBadges = [] } = useQuery({
    queryKey: ['performerBadges', applicant?.performer_email],
    queryFn: () => base44.entities.UserBadge.filter({ 
      user_email: applicant.performer_email 
    }, '-earned_at'),
    enabled: !!applicant?.performer_email && isOpen,
  });

  const performerBadges = useMemo(() => {
    return userBadges.map(ub => ({
      ...ub,
      badge: allBadges.find(b => b.id === ub.badge_id)
    })).filter(ub => ub.badge);
  }, [userBadges, allBadges]);

  // Stats
  const avgRating = performer?.rating || 0;
  const totalReviews = performer?.total_reviews || reviews.length || 0;
  const tasksCompleted = performer?.tasks_completed || 0;
  const level = performer?.level || 1;
  const isPending = applicant?.status === 'pending';

  if (!applicant) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <User className="w-5 h-5 text-blue-600" />
            Revisar Aplicante
          </DialogTitle>
          {showTaskInfo && applicant.task_title && (
            <DialogDescription>
              Aplicación para: <span className="font-medium text-slate-700">{applicant.task_title}</span>
            </DialogDescription>
          )}
        </DialogHeader>

        {profileLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* ── Profile Header ── */}
            <div className="flex items-start gap-4">
              <Avatar className="w-16 h-16 rounded-xl border-2 border-slate-100">
                <AvatarImage src={performer?.avatar_url} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white rounded-xl text-xl font-semibold">
                  {applicant.performer_name?.charAt(0) || '?'}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <h3 className="text-xl font-bold text-slate-900">
                  {performer?.display_name || applicant.performer_name}
                </h3>
                {performer?.bio && (
                  <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">{performer.bio}</p>
                )}
                {performer?.education && (
                  <div className="flex items-center gap-1.5 text-sm text-slate-500 mt-1">
                    <GraduationCap className="w-3.5 h-3.5" />
                    {performer.education}
                  </div>
                )}
              </div>

              {performer && (
                <Button 
                  variant="outline" 
                  size="sm"
                  className="shrink-0 gap-1.5 text-xs"
                  onClick={() => {
                    navigate(`/performer/${performer.id}`);
                    onClose();
                  }}
                >
                  <ExternalLink className="w-3 h-3" />
                  Ver Perfil
                </Button>
              )}
            </div>

            {/* ── Stats Grid ── */}
            <div className="grid grid-cols-4 gap-3">
              <div className="bg-amber-50 rounded-xl p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span className="text-lg font-bold text-slate-900">
                    {avgRating > 0 ? avgRating.toFixed(1) : '—'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{totalReviews} reseñas</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <TrendingUp className="w-4 h-4 text-blue-500" />
                  <span className="text-lg font-bold text-slate-900">{level}</span>
                </div>
                <p className="text-xs text-slate-500">Nivel</p>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Briefcase className="w-4 h-4 text-emerald-500" />
                  <span className="text-lg font-bold text-slate-900">{tasksCompleted}</span>
                </div>
                <p className="text-xs text-slate-500">Completadas</p>
              </div>
              <div className="bg-violet-50 rounded-xl p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Award className="w-4 h-4 text-violet-500" />
                  <span className="text-lg font-bold text-slate-900">{performerBadges.length}</span>
                </div>
                <p className="text-xs text-slate-500">Badges</p>
              </div>
            </div>

            {/* ── Skills ── */}
            {performer?.skills?.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Habilidades</h4>
                <div className="flex flex-wrap gap-1.5">
                  {performer.skills.map((skill, i) => (
                    <Badge key={i} variant="secondary" className="bg-slate-100 text-slate-600 text-xs px-2.5 py-0.5">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* ── Badges ── */}
            {performerBadges.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Badges</h4>
                <div className="flex flex-wrap gap-2">
                  {performerBadges.slice(0, 6).map((ub) => (
                    <div 
                      key={ub.id}
                      className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5"
                      title={ub.badge.description}
                    >
                      {ub.badge.icon ? (
                        <span className="text-base">{ub.badge.icon}</span>
                      ) : (
                        <Award className="w-4 h-4 text-amber-600" />
                      )}
                      <span className="text-xs font-medium text-amber-800">{ub.badge.name}</span>
                    </div>
                  ))}
                  {performerBadges.length > 6 && (
                    <span className="text-xs text-slate-400 self-center">+{performerBadges.length - 6} más</span>
                  )}
                </div>
              </div>
            )}

            <Separator />

            {/* ── Cover Letter ── */}
            <div>
              {/* Tarifa propuesta */}
              {applicant.proposed_amount != null && (
                <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-between">
                  <span className="text-sm font-medium text-blue-800 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4" />
                    Tarifa propuesta
                  </span>
                  <div className="text-right">
                    <span className="text-lg font-bold text-blue-700">${applicant.proposed_amount}</span>
                    {applicant.task_payment_amount && applicant.proposed_amount !== applicant.task_payment_amount && (
                      <p className={`text-xs ${applicant.proposed_amount < applicant.task_payment_amount ? 'text-green-600' : 'text-amber-600'}`}>
                        {applicant.proposed_amount < applicant.task_payment_amount
                          ? `$${(applicant.task_payment_amount - applicant.proposed_amount).toFixed(0)} menos que el publicado`
                          : `$${(applicant.proposed_amount - applicant.task_payment_amount).toFixed(0)} más que el publicado`}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-500" />
                Carta de Presentación
              </h4>
              {applicant.cover_letter ? (
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {applicant.cover_letter}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic">No incluyó carta de presentación</p>
              )}
              <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Aplicó el {applicant.created_date 
                  ? format(new Date(applicant.created_date), "d 'de' MMMM, yyyy", { locale: es })
                  : 'fecha desconocida'}
              </p>
            </div>

            {/* ── Recent Reviews ── */}
            {reviews.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-amber-500" />
                  Reseñas Recientes ({reviews.length})
                </h4>
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  {reviews.slice(0, 3).map((review) => (
                    <div key={review.id} className="bg-white rounded-lg border border-slate-100 p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-slate-900">
                          {review.reviewer_name || 'Cliente'}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              className={`w-3 h-3 ${i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} 
                            />
                          ))}
                        </div>
                      </div>
                      {review.comment && (
                        <p className="text-xs text-slate-600 line-clamp-2">{review.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No profile found */}
            {!performer && !profileLoading && (
              <div className="bg-slate-50 rounded-xl p-4 text-center">
                <User className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Este performer aún no ha completado su perfil</p>
              </div>
            )}
          </div>
        )}

        {/* ── Footer Actions ── */}
        {isPending && (
          <DialogFooter className="flex-col sm:flex-row gap-2 pt-4 border-t border-slate-100">
            <Button
              variant="outline"
              className="flex-1 text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
              onClick={() => onReject(applicant)}
              disabled={isAccepting || isRejecting}
            >
              {isRejecting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4 mr-2" />
              )}
              Rechazar
            </Button>
            <Button
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              onClick={() => onAccept(applicant)}
              disabled={isAccepting || isRejecting}
            >
              {isAccepting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" />
              )}
              Aceptar Performer
            </Button>
          </DialogFooter>
        )}

        {/* Already processed */}
        {!isPending && (
          <div className={`flex items-center justify-center gap-2 rounded-lg p-3 text-sm font-medium ${
            applicant.status === 'accepted' 
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-slate-50 text-slate-600 border border-slate-200'
          }`}>
            {applicant.status === 'accepted' ? (
              <><CheckCircle className="w-4 h-4" /> Aplicación aceptada</>
            ) : (
              <><XCircle className="w-4 h-4" /> Aplicación rechazada</>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}