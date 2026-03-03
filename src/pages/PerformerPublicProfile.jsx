import React, { useState, useMemo } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowLeft,
  Star,
  Briefcase,
  Award,
  TrendingUp,
  GraduationCap,
  CheckCircle,
  Send,
  MessageSquare,
  ExternalLink,
  Calendar,
  Clock,
  DollarSign,
  Shield,
  User,
  Mail,
  Trophy,
  ChevronRight
} from "lucide-react";
import InvitePerformerDialog from "@/components/invitations/InvitePerformerDialog";
import { BadgeIcon, BadgeCard } from "@/components/badges/BadgeCard";
import { BadgesModal } from "@/components/badges/BadgeList";

const studentStatusLabels = {
  student: "Estudiante",
  intern: "Pasante",
  trainee: "Trainee",
  graduate: "Recién Graduado",
  professional: "Profesional",
};

export default function PerformerPublicProfile() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const performerId = id || searchParams.get('id');
  
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [showBadgesModal, setShowBadgesModal] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  // Obtener perfil del performer — soporta tanto UUID como email en la URL
  const { data: performer, isLoading } = useQuery({
    queryKey: ['performer', performerId],
    queryFn: async () => {
      // Detectar si el identificador es un email (contiene @) o un UUID
      const isEmail = performerId && performerId.includes('@');
      const profiles = isEmail
        ? await base44.entities.PerformerProfile.filter({ user_email: performerId })
        : await base44.entities.PerformerProfile.filter({ id: performerId });
      return profiles[0];
    },
    enabled: !!performerId,
  });

  // Obtener reseñas del performer
  const { data: reviews = [] } = useQuery({
    queryKey: ['performerReviews', performer?.user_email],
    queryFn: () => base44.entities.Review.filter({ 
      reviewee_email: performer?.user_email,
      reviewee_type: 'performer'
    }, '-created_date'),
    enabled: !!performer?.user_email,
  });

  // Empresas del usuario actual
  const { data: ownedCompanies = [] } = useQuery({
    queryKey: ['ownedCompanies', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  // Badges - todos los disponibles
  const { data: allBadges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => base44.entities.Badge.filter({ is_active: true }, 'display_order'),
  });

  // Badges del performer
  const { data: userBadges = [] } = useQuery({
    queryKey: ['performerBadges', performer?.user_email],
    queryFn: () => base44.entities.UserBadge.filter({ user_email: performer?.user_email }, '-earned_at'),
    enabled: !!performer?.user_email,
  });

  // Crear mapa de badges con info completa
  const performerBadges = useMemo(() => {
    return userBadges.map(ub => ({
      ...ub,
      badge: allBadges.find(b => b.id === ub.badge_id)
    })).filter(ub => ub.badge);
  }, [userBadges, allBadges]);

  const hasCompany = ownedCompanies.length > 0;

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-32 mb-6" />
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
          <div>
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!performer) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Performer no encontrado</h2>
        <p className="text-slate-600 mb-6">Este perfil no existe o ha sido eliminado.</p>
        <Button onClick={() => navigate('/performers')}>
          Ver Performers
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => navigate(-1)}
        className="mb-6 text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Volver
      </Button>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header Card */}
          <Card className="border-slate-200/60 overflow-hidden">
            <CardContent className="p-8">
              <div className="flex flex-col sm:flex-row items-start gap-6">
                <Avatar className="w-24 h-24 rounded-2xl border-4 border-slate-100">
                  <AvatarImage src={performer.avatar_url} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white rounded-2xl text-3xl font-semibold">
                    {performer.display_name?.charAt(0) || '?'}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-slate-900 mb-1">
                    {performer.display_name}
                  </h1>
                  <p className="text-slate-500 capitalize mb-3">
                    {studentStatusLabels[performer.student_status] || 'Performer'}
                  </p>

                  <div className="flex flex-wrap items-center gap-4">
                    {performer.rating > 0 && (
                      <div className="flex items-center gap-1">
                        <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                        <span className="font-semibold text-slate-900">
                          {performer.rating?.toFixed(1)}
                        </span>
                        <span className="text-sm text-slate-500">
                          ({performer.total_reviews || 0} reseñas)
                        </span>
                      </div>
                    )}
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                      Nivel {performer.level || 1}
                    </Badge>
                    <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                      {performer.tasks_completed || 0} tareas
                    </Badge>
                    {/* Badges de verificación */}
                    <Badge className="bg-green-100 text-green-700 border-green-200 gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Email verificado
                    </Badge>
                    {performer.phone_verified && (
                      <Badge className="bg-green-100 text-green-700 border-green-200 gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Tel. verificado
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* Bio */}
              {performer.bio && (
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <p className="text-slate-600 leading-relaxed">
                    {performer.bio}
                  </p>
                </div>
              )}

              {/* Education */}
              {performer.education && (
                <div className="mt-4 flex items-center gap-2 text-slate-600">
                  <GraduationCap className="w-4 h-4" />
                  {performer.education}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Skills */}
          <Card className="border-slate-200/60">
            <CardHeader>
              <CardTitle className="text-lg">Habilidades</CardTitle>
            </CardHeader>
            <CardContent>
              {performer.skills?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {performer.skills.map((skill, i) => (
                    <Badge key={i} variant="secondary" className="bg-slate-100 text-slate-700 px-3 py-1">
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">No se han agregado habilidades</p>
              )}
            </CardContent>
          </Card>

          {/* Portfolio */}
          {performer.portfolio_items?.length > 0 && (
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle className="text-lg">Portafolio</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {performer.portfolio_items.map((item, i) => (
                    <div key={i} className="border border-slate-100 rounded-xl overflow-hidden bg-white hover:shadow-md transition-shadow">
                      {item.image_url && (
                        <div className="w-full h-40 overflow-hidden bg-slate-100">
                          <img src={item.image_url} alt={item.title}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                        </div>
                      )}
                      <div className="p-4">
                        <h4 className="font-semibold text-slate-900">{item.title}</h4>
                      {item.description && (
                        <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      {item.url && (
                        <a 
                          href={item.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline mt-2"
                        >
                          Ver proyecto <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Certifications */}
          {performer.certifications?.length > 0 && (
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle className="text-lg">Certificaciones</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {performer.certifications.map((cert, i) => (
                    <div key={i} className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                        <Award className="w-6 h-6 text-amber-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-900">{cert.name}</h4>
                        <p className="text-sm text-slate-600">{cert.issuer}</p>
                        {cert.date && (
                          <p className="text-xs text-slate-500 mt-1">{cert.date}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Reviews */}
          <Card className="border-slate-200/60">
            <CardHeader>
              <CardTitle className="text-lg">Reseñas</CardTitle>
              <CardDescription>
                {reviews.length} reseñas de clientes
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reviews.length === 0 ? (
                <div className="text-center py-8">
                  <Star className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">Aún no hay reseñas</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {reviews.slice(0, 5).map((review, i) => (
                    <div key={review.id || i}>
                      <div className="flex items-start gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-slate-200 text-slate-700">
                            {review.reviewer_name?.charAt(0) || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-slate-900">
                              {review.reviewer_name || 'Anónimo'}
                            </span>
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                              <span className="text-sm font-medium">{review.rating}</span>
                            </div>
                          </div>
                          <p className="text-sm text-slate-500 mb-2">
                            {review.task_title}
                          </p>
                          {review.comment && (
                            <p className="text-slate-600 text-sm">
                              {review.comment}
                            </p>
                          )}
                          <p className="text-xs text-slate-400 mt-2">
                            {review.created_date && format(new Date(review.created_date), "d 'de' MMMM, yyyy", { locale: es })}
                          </p>
                        </div>
                      </div>
                      {i < reviews.length - 1 && <Separator className="mt-6" />}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Stats Card */}
          <Card className="border-slate-200/60 sticky top-24">
            <CardHeader>
              <CardTitle className="text-lg">Estadísticas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">{performer.tasks_completed || 0}</p>
                  <p className="text-xs text-slate-500">Tareas</p>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">{performer.total_reviews || 0}</p>
                  <p className="text-xs text-slate-500">Reseñas</p>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">{performer.level || 1}</p>
                  <p className="text-xs text-slate-500">Nivel</p>
                </div>
                <div className="text-center p-4 bg-emerald-50 rounded-xl">
                  <p className="text-2xl font-bold text-emerald-600">${performer.total_earned || 0}</p>
                  <p className="text-xs text-slate-500">Ganado</p>
                </div>
              </div>

              {/* XP Progress */}
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-slate-600">Progreso XP</span>
                  <span className="font-medium">{performer.xp || 0} XP</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-500 to-violet-500 rounded-full"
                    style={{ width: `${((performer.xp || 0) % 1000) / 10}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {1000 - ((performer.xp || 0) % 1000)} XP para nivel {(performer.level || 1) + 1}
                </p>
              </div>

              {/* Badges */}
              {performerBadges.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-medium text-slate-700">Badges</p>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-xs"
                      onClick={() => setShowBadgesModal(true)}
                    >
                      Ver todos
                      <ChevronRight className="w-3 h-3 ml-1" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {performerBadges.slice(0, 6).map((ub) => (
                      <BadgeIcon key={ub.id} badge={ub.badge} size="sm" />
                    ))}
                    {performerBadges.length > 6 && (
                      <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 
                        flex items-center justify-center text-xs text-slate-500 font-medium">
                        +{performerBadges.length - 6}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <Separator />

              {/* Actions */}
              {user && hasCompany && (
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={() => setShowInviteDialog(true)}
                >
                  <Send className="w-4 h-4 mr-2" />
                  Invitar a Aplicar
                </Button>
              )}

              {user && performer?.user_email && user.email !== performer.user_email && (
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => navigate(`/messages?with=${performer.user_email}`)}
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Enviar Mensaje
                </Button>
              )}

              {!user && (
                <div className="text-center">
                  <p className="text-sm text-slate-600 mb-3">
                    Inicia sesión para contactar a este performer
                  </p>
                  <Button 
                    className="w-full"
                    onClick={() => base44.auth.redirectToLogin()}
                  >
                    Iniciar Sesión
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Invite Dialog */}
      <InvitePerformerDialog
        isOpen={showInviteDialog}
        onClose={() => setShowInviteDialog(false)}
        performer={performer}
        onSuccess={() => {
          // Opcionalmente puedes mostrar un toast o actualizar algo
        }}
      />

      {/* Badges Modal */}
      <BadgesModal
        isOpen={showBadgesModal}
        onClose={() => setShowBadgesModal(false)}
        userEmail={performer?.user_email}
        title={`Badges de ${performer?.display_name}`}
      />
    </div>
  );
}