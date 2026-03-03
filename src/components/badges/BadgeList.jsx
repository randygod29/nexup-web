import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { BadgeCard, BadgeIcon } from "./BadgeCard";
import {
  Trophy,
  Star,
  Sparkles,
  Target,
  Award,
  ChevronRight,
  Lock
} from "lucide-react";

// Configuración de categorías
const categoryConfig = {
  achievement: { label: 'Logros', icon: Award },
  milestone: { label: 'Hitos', icon: Target },
  quality: { label: 'Calidad', icon: Star },
  speed: { label: 'Velocidad', icon: Sparkles },
  social: { label: 'Social', icon: Trophy },
  special: { label: 'Especiales', icon: Award }
};

/**
 * Lista compacta de badges (para header de perfil)
 */
export function BadgeListCompact({ userEmail, maxDisplay = 6 }) {
  const { data: allBadges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => base44.entities.Badge.filter({ is_active: true }, 'display_order'),
  });

  const { data: userBadges = [] } = useQuery({
    queryKey: ['userBadges', userEmail],
    queryFn: () => base44.entities.UserBadge.filter({ user_email: userEmail }, '-earned_at'),
    enabled: !!userEmail,
  });

  // Crear mapa de badges ganados
  const earnedBadgeIds = new Set(userBadges.map(ub => ub.badge_id));
  
  // Ordenar: raros primero, luego por fecha
  const rarityOrder = { legendary: 0, epic: 1, rare: 2, uncommon: 3, common: 4 };
  const sortedUserBadges = [...userBadges].sort((a, b) => {
    const badgeA = allBadges.find(b => b.id === a.badge_id);
    const badgeB = allBadges.find(b => b.id === b.badge_id);
    return (rarityOrder[badgeA?.rarity] || 5) - (rarityOrder[badgeB?.rarity] || 5);
  });

  const displayBadges = sortedUserBadges.slice(0, maxDisplay);
  const remaining = sortedUserBadges.length - maxDisplay;

  if (userBadges.length === 0) {
    return (
      <p className="text-sm text-slate-500">Sin badges aún</p>
    );
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {displayBadges.map(ub => {
        const badge = allBadges.find(b => b.id === ub.badge_id);
        if (!badge) return null;
        return (
          <BadgeIcon key={ub.id} badge={badge} size="sm" />
        );
      })}
      {remaining > 0 && (
        <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 
          flex items-center justify-center text-xs text-slate-500 font-medium">
          +{remaining}
        </div>
      )}
    </div>
  );
}

/**
 * Resumen de badges con barra de progreso
 */
export function BadgeSummary({ userEmail, showProgress = true }) {
  const { data: allBadges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => base44.entities.Badge.filter({ is_active: true }),
  });

  const { data: userBadges = [] } = useQuery({
    queryKey: ['userBadges', userEmail],
    queryFn: () => base44.entities.UserBadge.filter({ user_email: userEmail }),
    enabled: !!userEmail,
  });

  const total = allBadges.length;
  const earned = userBadges.length;
  const percentage = total > 0 ? Math.round((earned / total) * 100) : 0;
  const totalXP = userBadges.reduce((sum, ub) => {
    const badge = allBadges.find(b => b.id === ub.badge_id);
    return sum + (badge?.xp_reward || 0);
  }, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <span className="font-semibold text-slate-900">{earned}</span>
          <span className="text-slate-500">/ {total} badges</span>
        </div>
        {totalXP > 0 && (
          <Badge className="bg-violet-100 text-violet-700">
            <Sparkles className="w-3 h-3 mr-1" />
            {totalXP.toLocaleString()} XP
          </Badge>
        )}
      </div>
      
      {showProgress && (
        <div>
          <Progress value={percentage} className="h-2" />
          <p className="text-xs text-slate-500 mt-1">{percentage}% completado</p>
        </div>
      )}
    </div>
  );
}

/**
 * Grid completo de badges con filtros
 */
export function BadgeGrid({ userEmail, showLocked = true }) {
  const [activeCategory, setActiveCategory] = useState("all");

  const { data: allBadges = [], isLoading: badgesLoading } = useQuery({
    queryKey: ['badges'],
    queryFn: () => base44.entities.Badge.filter({ is_active: true }, 'display_order'),
  });

  const { data: userBadges = [], isLoading: userBadgesLoading } = useQuery({
    queryKey: ['userBadges', userEmail],
    queryFn: () => base44.entities.UserBadge.filter({ user_email: userEmail }),
    enabled: !!userEmail,
  });

  // Crear mapa de badges ganados
  const earnedMap = useMemo(() => {
    const map = new Map();
    userBadges.forEach(ub => map.set(ub.badge_id, ub.earned_at));
    return map;
  }, [userBadges]);

  // Filtrar por categoría
  const filteredBadges = useMemo(() => {
    let badges = [...allBadges];
    
    if (activeCategory !== "all") {
      badges = badges.filter(b => b.category === activeCategory);
    }
    
    if (!showLocked) {
      badges = badges.filter(b => earnedMap.has(b.id));
    }
    
    // Ordenar: ganados primero, luego por display_order
    badges.sort((a, b) => {
      const aEarned = earnedMap.has(a.id);
      const bEarned = earnedMap.has(b.id);
      if (aEarned && !bEarned) return -1;
      if (!aEarned && bEarned) return 1;
      return (a.display_order || 0) - (b.display_order || 0);
    });
    
    return badges;
  }, [allBadges, activeCategory, showLocked, earnedMap]);

  // Contar por categoría
  const categoryCounts = useMemo(() => {
    const counts = { all: allBadges.length };
    allBadges.forEach(b => {
      counts[b.category] = (counts[b.category] || 0) + 1;
    });
    return counts;
  }, [allBadges]);

  if (badgesLoading || userBadgesLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map(i => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={activeCategory === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveCategory("all")}
        >
          Todos ({categoryCounts.all})
        </Button>
        {Object.entries(categoryConfig).map(([key, config]) => (
          <Button
            key={key}
            variant={activeCategory === key ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveCategory(key)}
          >
            {config.label} ({categoryCounts[key] || 0})
          </Button>
        ))}
      </div>

      {/* Badge grid */}
      {filteredBadges.length === 0 ? (
        <div className="text-center py-12">
          <Lock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">No hay badges en esta categoría</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBadges.map(badge => (
            <BadgeCard
              key={badge.id}
              badge={badge}
              earnedAt={earnedMap.get(badge.id)}
              showXP={true}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Modal de todos los badges
 */
export function BadgesModal({ isOpen, onClose, userEmail, title = "Badges y Logros" }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            {title}
          </DialogTitle>
          <DialogDescription>
            Desbloquea badges completando tareas y mejorando tu perfil
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <BadgeSummary userEmail={userEmail} />
          <BadgeGrid userEmail={userEmail} showLocked={true} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Sección de badges para página de perfil
 */
export function BadgeSection({ userEmail }) {
  const [showAllBadges, setShowAllBadges] = useState(false);

  const { data: allBadges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => base44.entities.Badge.filter({ is_active: true }, 'display_order'),
  });

  const { data: userBadges = [] } = useQuery({
    queryKey: ['userBadges', userEmail],
    queryFn: () => base44.entities.UserBadge.filter({ user_email: userEmail }, '-earned_at'),
    enabled: !!userEmail,
  });

  // Últimos badges ganados
  const recentBadges = userBadges.slice(0, 4).map(ub => ({
    ...ub,
    badge: allBadges.find(b => b.id === ub.badge_id)
  })).filter(ub => ub.badge);

  return (
    <Card className="border-slate-200/60">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            Badges
          </CardTitle>
          <CardDescription>
            {userBadges.length} de {allBadges.length} desbloqueados
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowAllBadges(true)}>
          Ver todos
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </CardHeader>
      <CardContent>
        {userBadges.length === 0 ? (
          <div className="text-center py-8">
            <Lock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600">Aún no has desbloqueado ningún badge</p>
            <p className="text-sm text-slate-500 mt-1">Completa tareas para ganar badges</p>
          </div>
        ) : (
          <>
            <BadgeSummary userEmail={userEmail} />
            
            <div className="mt-6">
              <p className="text-sm font-medium text-slate-700 mb-3">Badges recientes</p>
              <div className="grid grid-cols-2 gap-3">
                {recentBadges.map(ub => (
                  <BadgeCard
                    key={ub.id}
                    badge={ub.badge}
                    earnedAt={ub.earned_at}
                    compact={true}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </CardContent>

      <BadgesModal
        isOpen={showAllBadges}
        onClose={() => setShowAllBadges(false)}
        userEmail={userEmail}
      />
    </Card>
  );
}

export default {
  BadgeListCompact,
  BadgeSummary,
  BadgeGrid,
  BadgesModal,
  BadgeSection
};