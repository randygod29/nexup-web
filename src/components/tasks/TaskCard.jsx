import React from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Clock,
  DollarSign,
  Shield,
  ShieldCheck,
  Star,
  Zap,
  Lock,
  Calendar,
  Heart,
  FileText,
  Users,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

const categoryColors = {
  engineering: "bg-orange-100 text-orange-700 border-orange-200",
  programming: "bg-blue-100 text-blue-700 border-blue-200",
  design: "bg-pink-100 text-pink-700 border-pink-200",
  data_entry: "bg-slate-100 text-slate-700 border-slate-200",
  translation: "bg-green-100 text-green-700 border-green-200",
  writing: "bg-purple-100 text-purple-700 border-purple-200",
  research: "bg-cyan-100 text-cyan-700 border-cyan-200",
  marketing: "bg-rose-100 text-rose-700 border-rose-200",
  video: "bg-red-100 text-red-700 border-red-200",
  audio: "bg-amber-100 text-amber-700 border-amber-200",
  legal: "bg-indigo-100 text-indigo-700 border-indigo-200",
  finance: "bg-emerald-100 text-emerald-700 border-emerald-200",
  other: "bg-gray-100 text-gray-700 border-gray-200",
};

const categoryLabels = {
  engineering: "Ingeniería",
  programming: "Programación",
  design: "Diseño",
  data_entry: "Entrada de Datos",
  translation: "Traducción",
  writing: "Redacción",
  research: "Investigación",
  marketing: "Marketing",
  video: "Video",
  audio: "Audio",
  legal: "Legal",
  finance: "Finanzas",
  other: "Otros",
};

const confidentialityBadge = {
  public: null,
  standard: { icon: Shield, color: "text-slate-500", label: "Estándar" },
  confidential: { icon: ShieldCheck, color: "text-amber-600", label: "Confidencial" },
  highly_confidential: { icon: Lock, color: "text-red-600", label: "Muy Confidencial" },
};

const timeAgo = (dateStr) => {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: es });
  } catch {
    return '';
  }
};

export default function TaskCard({
  task,
  compact = false,
  isFavorite = false,
  onToggleFavorite,
  showFavoriteButton = true,
}) {
  const navigate = useNavigate();
  const conf = confidentialityBadge[task.confidentiality_level];
  const appCount = task.applications_count || 0;

  const handleFavoriteClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(task);
    }
  };

  const handleCardClick = () => {
    navigate(`/task/${task.id}`);
  };

  return (
    <div
      onClick={handleCardClick}
      className={`group relative bg-white rounded-2xl border border-slate-200/60 hover:border-blue-200 hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer ${compact ? 'p-4' : 'p-6'}`}
    >
      {/* Urgent/Featured Badge */}
      {task.boost_level && task.boost_level !== 'none' && (
        <div className={`absolute top-0 left-0 px-3 py-1 text-xs font-medium rounded-br-xl ${
          task.boost_level === 'urgent'
            ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white'
            : 'bg-gradient-to-r from-blue-500 to-violet-500 text-white'
        }`}>
          <Zap className="w-3 h-3 inline mr-1" />
          {task.boost_level === 'urgent' ? 'Urgente' : 'Destacada'}
        </div>
      )}

      {/* Favorite Button */}
      {showFavoriteButton && onToggleFavorite && (
        <button
          onClick={handleFavoriteClick}
          className={`absolute top-3 right-3 p-2 rounded-full transition-all z-10 ${
            isFavorite
              ? 'bg-red-50 text-red-500 hover:bg-red-100'
              : 'bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 opacity-0 group-hover:opacity-100'
          }`}
        >
          <Heart
            className={`w-5 h-5 transition-all ${isFavorite ? 'fill-red-500' : ''}`}
          />
        </button>
      )}

      {/* Header: Company + Title */}
      <div className={`flex items-start gap-4 ${task.boost_level && task.boost_level !== 'none' ? 'mt-6' : ''}`}>
        <Avatar className="h-12 w-12 rounded-xl border-2 border-slate-100 flex-shrink-0">
          <AvatarImage src={task.company_logo} />
          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white rounded-xl text-sm font-semibold">
            {task.company_name?.charAt(0) || 'C'}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0 pr-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm text-slate-600 truncate">{task.company_name}</span>
            {task.company_verified && (
              <ShieldCheck className="w-4 h-4 text-blue-500 flex-shrink-0" />
            )}
            {task.company_rating > 0 && (
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                {task.company_rating.toFixed(1)}
              </span>
            )}
          </div>
          <h3 className={`font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 ${compact ? 'text-base' : 'text-lg'}`}>
            {task.title}
          </h3>
        </div>
      </div>

      {/* Published time + Applications count */}
      <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
        {task.created_date && (
          <span>Publicado {timeAgo(task.created_date)}</span>
        )}
        <span className="w-1 h-1 rounded-full bg-slate-300" />
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {appCount > 0
            ? `${appCount} ${appCount === 1 ? 'solicitud' : 'solicitudes'}`
            : 'Sin solicitudes'
          }
        </span>
      </div>

      {/* Description */}
      {!compact && task.description && (
        <p className="mt-3 text-sm text-slate-600 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Category + Skills */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {task.category && (
          <Badge className={`${categoryColors[task.category]} border font-normal`}>
            {categoryLabels[task.category] || task.category.replace(/_/g, ' ')}
          </Badge>
        )}
        {task.skills_required?.slice(0, compact ? 2 : 3).map((skill, i) => (
          <Badge key={i} variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-200 font-normal text-xs">
            {skill}
          </Badge>
        ))}
        {task.skills_required?.length > (compact ? 2 : 3) && (
          <Badge variant="secondary" className="bg-slate-100 text-slate-600 font-normal text-xs">
            +{task.skills_required.length - (compact ? 2 : 3)}
          </Badge>
        )}
      </div>

      {/* Meta Info Footer */}
      <div className={`flex flex-wrap items-center gap-4 ${compact ? 'mt-3' : 'mt-5'} pt-4 border-t border-slate-100`}>
        <div className="flex items-center gap-1.5 text-sm">
          <DollarSign className="w-4 h-4 text-emerald-500" />
          <span className="font-semibold text-slate-900">
            {task.pricing_type === 'hourly'
              ? `$${task.hourly_rate}/hr`
              : `$${task.payment_amount}${task.currency && task.currency !== 'USD' ? ` ${task.currency}` : ''}`
            }
          </span>
          {task.pricing_type === 'hourly' && (
            <span className="text-xs text-slate-400">· ~{task.estimated_hours}h</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-sm text-slate-600">
          <Clock className="w-4 h-4 text-slate-400" />
          <span>{task.estimated_hours}h est.</span>
        </div>

        {task.deadline && (
          <div className="flex items-center gap-1.5 text-sm text-slate-600">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>{format(new Date(task.deadline), "d MMM", { locale: es })}</span>
          </div>
        )}

        {task.requires_nda && (
          <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50 gap-1">
            <Lock className="w-3 h-3" />
            NDA
          </Badge>
        )}

        {conf && (
          <div className={`flex items-center gap-1 text-xs ${conf.color}`}>
            <conf.icon className="w-3.5 h-3.5" />
            <span>{conf.label}</span>
          </div>
        )}
      </div>

      {/* ERP Level indicator */}
      {task.erp_level > 0 && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
          <Shield className="w-3 h-3" />
          <span>Nivel mínimo requerido: {task.erp_level}</span>
        </div>
      )}
    </div>
  );
}