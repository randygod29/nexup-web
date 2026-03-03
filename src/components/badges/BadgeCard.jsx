import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Award,
  Rocket,
  MessageSquare,
  UserCheck,
  ShieldCheck,
  TrendingUp,
  Briefcase,
  Star,
  Crown,
  Zap,
  ThumbsUp,
  Sparkles,
  DollarSign,
  Wallet,
  Banknote,
  Gem,
  Timer,
  MessageCircle,
  Users,
  Gift,
  Trophy,
  Flame,
  Lock
} from "lucide-react";

// Mapa de iconos por nombre
const iconMap = {
  'award': Award,
  'rocket': Rocket,
  'message-square': MessageSquare,
  'user-check': UserCheck,
  'shield-check': ShieldCheck,
  'trending-up': TrendingUp,
  'briefcase': Briefcase,
  'star': Star,
  'crown': Crown,
  'zap': Zap,
  'thumbs-up': ThumbsUp,
  'sparkles': Sparkles,
  'dollar-sign': DollarSign,
  'wallet': Wallet,
  'banknote': Banknote,
  'gem': Gem,
  'timer': Timer,
  'message-circle': MessageCircle,
  'users': Users,
  'gift': Gift,
  'trophy': Trophy,
  'flame': Flame
};

// Colores por badge
const colorMap = {
  'blue': { bg: 'bg-blue-100', text: 'text-blue-600', border: 'border-blue-200' },
  'green': { bg: 'bg-green-100', text: 'text-green-600', border: 'border-green-200' },
  'violet': { bg: 'bg-violet-100', text: 'text-violet-600', border: 'border-violet-200' },
  'emerald': { bg: 'bg-emerald-100', text: 'text-emerald-600', border: 'border-emerald-200' },
  'amber': { bg: 'bg-amber-100', text: 'text-amber-600', border: 'border-amber-200' },
  'purple': { bg: 'bg-purple-100', text: 'text-purple-600', border: 'border-purple-200' },
  'red': { bg: 'bg-red-100', text: 'text-red-600', border: 'border-red-200' },
  'cyan': { bg: 'bg-cyan-100', text: 'text-cyan-600', border: 'border-cyan-200' },
  'pink': { bg: 'bg-pink-100', text: 'text-pink-600', border: 'border-pink-200' },
  'indigo': { bg: 'bg-indigo-100', text: 'text-indigo-600', border: 'border-indigo-200' },
  'rose': { bg: 'bg-rose-100', text: 'text-rose-600', border: 'border-rose-200' },
  'orange': { bg: 'bg-orange-100', text: 'text-orange-600', border: 'border-orange-200' }
};

// Colores por rareza
const rarityConfig = {
  'common': { label: 'Común', color: 'bg-slate-100 text-slate-700' },
  'uncommon': { label: 'Poco Común', color: 'bg-green-100 text-green-700' },
  'rare': { label: 'Raro', color: 'bg-blue-100 text-blue-700' },
  'epic': { label: 'Ã‰pico', color: 'bg-purple-100 text-purple-700' },
  'legendary': { label: 'Legendario', color: 'bg-amber-100 text-amber-700' }
};

/**
 * Badge pequeño con tooltip (para listas compactas)
 */
export function BadgeIcon({ badge, size = "md", showTooltip = true, locked = false }) {
  const Icon = iconMap[badge.icon] || Award;
  const colors = colorMap[badge.color] || colorMap.blue;
  
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-12 h-12"
  };
  
  const iconSizes = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6"
  };

  const badgeElement = (
    <div 
      className={`${sizeClasses[size]} rounded-xl ${colors.bg} border ${colors.border} 
        flex items-center justify-center transition-all hover:scale-110
        ${locked ? 'opacity-40 grayscale' : ''}`}
    >
      {locked ? (
        <Lock className={`${iconSizes[size]} text-slate-400`} />
      ) : (
        <Icon className={`${iconSizes[size]} ${colors.text}`} />
      )}
    </div>
  );

  if (!showTooltip) return badgeElement;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {badgeElement}
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          <p className="font-semibold">{badge.name}</p>
          <p className="text-xs text-slate-500">{badge.description}</p>
          {!locked && badge.xp_reward && (
            <p className="text-xs text-violet-600 mt-1">+{badge.xp_reward} XP</p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * Card completo de badge (para mostrar detalle)
 */
export function BadgeCard({ badge, earnedAt = null, showXP = true, compact = false }) {
  const Icon = iconMap[badge.icon] || Award;
  const colors = colorMap[badge.color] || colorMap.blue;
  const rarity = rarityConfig[badge.rarity] || rarityConfig.common;
  const isEarned = !!earnedAt;

  if (compact) {
    return (
      <div className={`flex items-center gap-3 p-3 rounded-xl border ${colors.border} ${colors.bg} 
        ${!isEarned ? 'opacity-40 grayscale' : ''}`}>
        <div className={`w-10 h-10 rounded-lg ${colors.bg} flex items-center justify-center`}>
          {isEarned ? (
            <Icon className={`w-5 h-5 ${colors.text}`} />
          ) : (
            <Lock className="w-5 h-5 text-slate-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-900 truncate">{badge.name}</p>
          <p className="text-xs text-slate-500 truncate">{badge.description}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative p-4 rounded-2xl border-2 ${colors.border} ${colors.bg}
      ${!isEarned ? 'opacity-50 grayscale' : ''} transition-all hover:shadow-lg`}>
      
      {/* Rarity badge */}
      <Badge className={`absolute top-3 right-3 ${rarity.color} text-xs`}>
        {rarity.label}
      </Badge>

      <div className="flex items-start gap-4">
        <div className={`w-14 h-14 rounded-xl ${colors.bg} border ${colors.border} 
          flex items-center justify-center flex-shrink-0`}>
          {isEarned ? (
            <Icon className={`w-7 h-7 ${colors.text}`} />
          ) : (
            <Lock className="w-7 h-7 text-slate-400" />
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-slate-900">{badge.name}</h4>
          <p className="text-sm text-slate-600 mt-1">{badge.description}</p>
          
          {isEarned && earnedAt && (
            <p className="text-xs text-slate-500 mt-2">
              Obtenido {format(new Date(earnedAt), "d MMM yyyy", { locale: es })}
            </p>
          )}
          
          {showXP && badge.xp_reward > 0 && (
            <div className="flex items-center gap-1 mt-2">
              <Sparkles className="w-3 h-3 text-violet-500" />
              <span className="text-xs text-violet-600 font-medium">+{badge.xp_reward} XP</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Badge de logro reciente (para notificaciones)
 */
export function BadgeAchievement({ badge }) {
  const Icon = iconMap[badge.icon] || Award;
  const colors = colorMap[badge.color] || colorMap.blue;

  return (
    <div className={`flex items-center gap-3 p-4 rounded-xl ${colors.bg} border ${colors.border}`}>
      <div className={`w-12 h-12 rounded-xl bg-white/50 flex items-center justify-center`}>
        <Icon className={`w-6 h-6 ${colors.text}`} />
      </div>
      <div>
        <p className="text-sm text-slate-600">¡Nuevo badge desbloqueado!</p>
        <p className="font-semibold text-slate-900">{badge.name}</p>
        {badge.xp_reward > 0 && (
          <p className="text-xs text-violet-600">+{badge.xp_reward} XP</p>
        )}
      </div>
    </div>
  );
}

export default BadgeCard;