import { base44 } from "@/api/base44Client";

/**
 * Badge Service - Sistema de otorgamiento automático de badges
 * 
 * Este servicio verifica las condiciones para otorgar badges
 * y los asigna automáticamente cuando se cumplen los requisitos.
 * 
 * CATEGORÍAS VÁLIDAS (según Supabase):
 * - milestone: Hitos de cantidad (tareas completadas)
 * - quality: Calidad del trabajo (reseñas)
 * - achievement: Logros generales (ganancias, niveles, perfil)
 * - speed: Velocidad y eficiencia
 * - social: Interacción social (mensajes, reseñas dadas, equipos)
 * - special: Logros especiales (early adopter, top performer, etc.)
 */

// =====================================================
// DEFINICIÓN DE BADGES Y SUS CONDICIONES
// Los códigos deben coincidir exactamente con la BD
// =====================================================

export const BADGE_DEFINITIONS = {
  // ============ MILESTONE: Tareas completadas ============
  // Badges originales del sistema (tasks_X)
  first_task: {
    code: 'first_task',
    condition: (stats) => stats.tasks_completed >= 1,
    category: 'milestone',
  },
  tasks_5: {
    code: 'tasks_5',
    condition: (stats) => stats.tasks_completed >= 5,
    category: 'milestone',
  },
  tasks_10: {
    code: 'tasks_10',
    condition: (stats) => stats.tasks_completed >= 10,
    category: 'milestone',
  },
  tasks_25: {
    code: 'tasks_25',
    condition: (stats) => stats.tasks_completed >= 25,
    category: 'milestone',
  },
  tasks_50: {
    code: 'tasks_50',
    condition: (stats) => stats.tasks_completed >= 50,
    category: 'milestone',
  },
  tasks_100: {
    code: 'tasks_100',
    condition: (stats) => stats.tasks_completed >= 100,
    category: 'milestone',
  },
  tasks_250: {
    code: 'tasks_250',
    condition: (stats) => stats.tasks_completed >= 250,
    category: 'milestone',
  },
  // Badges adicionales (task_X - sin 's')
  task_5: {
    code: 'task_5',
    condition: (stats) => stats.tasks_completed >= 5,
    category: 'milestone',
  },
  task_10: {
    code: 'task_10',
    condition: (stats) => stats.tasks_completed >= 10,
    category: 'milestone',
  },
  task_25: {
    code: 'task_25',
    condition: (stats) => stats.tasks_completed >= 25,
    category: 'milestone',
  },
  task_50: {
    code: 'task_50',
    condition: (stats) => stats.tasks_completed >= 50,
    category: 'milestone',
  },
  task_100: {
    code: 'task_100',
    condition: (stats) => stats.tasks_completed >= 100,
    category: 'milestone',
  },

  // ============ QUALITY: Reseñas recibidas ============
  first_review: {
    code: 'first_review',
    condition: (stats) => stats.five_star_reviews >= 1,
    category: 'quality',
  },
  review_5: {
    code: 'review_5',
    condition: (stats) => stats.five_star_reviews >= 5,
    category: 'quality',
  },
  review_10: {
    code: 'review_10',
    condition: (stats) => stats.five_star_reviews >= 10,
    category: 'quality',
  },
  review_25: {
    code: 'review_25',
    condition: (stats) => stats.five_star_reviews >= 25,
    category: 'quality',
  },
  // Rating promedio (badges existentes)
  rating_4: {
    code: 'rating_4',
    condition: (stats) => stats.average_rating >= 4.0 && stats.total_reviews >= 5,
    category: 'quality',
  },
  rating_45: {
    code: 'rating_45',
    condition: (stats) => stats.average_rating >= 4.5 && stats.total_reviews >= 10,
    category: 'quality',
  },
  rating_5: {
    code: 'rating_5',
    condition: (stats) => stats.average_rating >= 4.9 && stats.total_reviews >= 20,
    category: 'quality',
  },

  // ============ ACHIEVEMENT: Ganancias ============
  earned_100: {
    code: 'earned_100',
    condition: (stats) => stats.total_earned >= 100,
    category: 'achievement',
  },
  earned_500: {
    code: 'earned_500',
    condition: (stats) => stats.total_earned >= 500,
    category: 'achievement',
  },
  earned_1000: {
    code: 'earned_1000',
    condition: (stats) => stats.total_earned >= 1000,
    category: 'achievement',
  },
  earned_5000: {
    code: 'earned_5000',
    condition: (stats) => stats.total_earned >= 5000,
    category: 'achievement',
  },
  earned_10000: {
    code: 'earned_10000',
    condition: (stats) => stats.total_earned >= 10000,
    category: 'achievement',
  },

  // ============ ACHIEVEMENT: Niveles ============
  level_5: {
    code: 'level_5',
    condition: (stats) => stats.level >= 5,
    category: 'achievement',
  },
  level_10: {
    code: 'level_10',
    condition: (stats) => stats.level >= 10,
    category: 'achievement',
  },
  level_25: {
    code: 'level_25',
    condition: (stats) => stats.level >= 25,
    category: 'achievement',
  },
  level_50: {
    code: 'level_50',
    condition: (stats) => stats.level >= 50,
    category: 'achievement',
  },

  // ============ ACHIEVEMENT: Perfil ============
  profile_complete: {
    code: 'profile_complete',
    condition: (stats) => stats.profile_complete === true,
    category: 'achievement',
  },

  // ============ SPEED: Velocidad ============
  fast_delivery: {
    code: 'fast_delivery',
    condition: (stats) => stats.fast_deliveries >= 3,
    category: 'speed',
  },
  speed_demon: {
    code: 'speed_demon',
    condition: (stats) => stats.tasks_today >= 3,
    category: 'speed',
  },
  perfect_week: {
    code: 'perfect_week',
    condition: (stats) => stats.tasks_this_week >= 7,
    category: 'speed',
  },

  // ============ SOCIAL: Comunicación ============
  communicator: {
    code: 'communicator',
    condition: (stats) => stats.messages_sent >= 100,
    category: 'social',
  },
  helpful_reviewer: {
    code: 'helpful_reviewer',
    condition: (stats) => stats.reviews_given >= 10,
    category: 'social',
  },
  team_player: {
    code: 'team_player',
    condition: (stats) => stats.team_tasks >= 5,
    category: 'social',
  },

  // ============ SPECIAL: Logros especiales ============
  verified_performer: {
    code: 'verified_performer',
    condition: (stats) => stats.is_verified === true,
    category: 'special',
  },
  streak_7: {
    code: 'streak_7',
    condition: (stats) => stats.current_streak >= 7,
    category: 'special',
  },
  // early_adopter y top_performer se otorgan manualmente
};

// =====================================================
// CONFIGURACIÓN DE XP Y NIVELES
// =====================================================

export const LEVEL_CONFIG = {
  xpPerLevel: 100,
  multiplier: 1.5,
  
  getXPForLevel: (level) => {
    return Math.floor(100 * Math.pow(1.5, level - 1));
  },
  
  getLevelFromXP: (xp) => {
    let level = 1;
    let xpNeeded = 100;
    let totalXPNeeded = 0;
    
    while (totalXPNeeded + xpNeeded <= xp) {
      totalXPNeeded += xpNeeded;
      level++;
      xpNeeded = Math.floor(100 * Math.pow(1.5, level - 1));
    }
    
    return {
      level,
      currentLevelXP: xp - totalXPNeeded,
      xpForNextLevel: xpNeeded,
      progress: ((xp - totalXPNeeded) / xpNeeded) * 100
    };
  }
};

export const XP_REWARDS = {
  TASK_COMPLETED: 50,
  REVIEW_5_STARS: 20,
  REVIEW_4_STARS: 10,
  REVIEW_3_STARS: 5,
  BADGE_EARNED: 25,
  FIRST_TASK: 100,
};

// =====================================================
// SERVICIO DE BADGES
// =====================================================

export const BadgeService = {
  /**
   * Verifica y otorga badges para un usuario
   * @param {string} userEmail - Email del usuario
   * @param {string} category - Categoría opcional para filtrar
   * @returns {Array} - Badges nuevos otorgados
   */
  async checkAndAwardBadges(userEmail, category = null) {
    try {
      // 1. Obtener perfil del usuario
      const profiles = await base44.entities.PerformerProfile.filter({ user_email: userEmail });
      const profile = profiles[0];
      
      if (!profile) {
        console.log('No se encontró perfil para:', userEmail);
        return [];
      }

      // 2. Obtener badges que ya tiene el usuario
      const existingBadges = await base44.entities.UserBadge.filter({ user_email: userEmail });
      const earnedBadgeCodes = existingBadges.map(ub => ub.badge_code).filter(Boolean);

      // 3. Obtener estadísticas del usuario
      const stats = await this.getUserStats(userEmail, profile);

      // 4. Obtener todos los badges de la base de datos
      const allBadges = await base44.entities.Badge.filter({ is_active: true });

      // 5. Verificar qué badges puede ganar
      const newBadges = [];
      const definitions = category 
        ? Object.values(BADGE_DEFINITIONS).filter(d => d.category === category)
        : Object.values(BADGE_DEFINITIONS);

      for (const definition of definitions) {
        // Skip si ya tiene el badge
        if (earnedBadgeCodes.includes(definition.code)) {
          continue;
        }

        // Verificar si cumple la condición
        if (definition.condition(stats)) {
          // Buscar el badge en la BD
          const badge = allBadges.find(b => b.code === definition.code);
          
          if (badge) {
            // Otorgar el badge (try/catch para evitar duplicate key)
            try {
              await base44.entities.UserBadge.create({
                user_email: userEmail,
                badge_id: badge.id,
                badge_code: badge.code,
                earned_at: new Date().toISOString(),
              });
            } catch (err) {
              if (err.message?.includes('duplicate') || err.message?.includes('unique')) {
                console.log(`Badge ${badge.code} ya existe para ${userEmail}, skip.`);
                continue;
              }
              throw err;
            }

            // Agregar XP por badge
            const xpReward = badge.xp_reward || XP_REWARDS.BADGE_EARNED;
            await this.addXP(userEmail, profile, xpReward);

            // Enviar notificación
            await this.notifyBadgeEarned(userEmail, badge);

            newBadges.push(badge);
            console.log(`Badge otorgado: ${badge.name} a ${userEmail}`);
          }
        }
      }

      return newBadges;
    } catch (error) {
      console.error('Error verificando badges:', error);
      return [];
    }
  },

  /**
   * Obtiene estadísticas del usuario para verificar badges
   */
  async getUserStats(userEmail, profile) {
    const stats = {
      // Stats del perfil
      tasks_completed: profile.tasks_completed || 0,
      total_earned: profile.total_earned || 0,
      level: profile.level || 1,
      xp: profile.xp || 0,
      total_reviews: profile.total_reviews || 0,
      average_rating: profile.rating || 0,
      is_verified: profile.verified || false,
      profile_complete: this.isProfileComplete(profile),
      
      // Stats a calcular
      five_star_reviews: 0,
      messages_sent: 0,
      reviews_given: 0,
      tasks_today: 0,
      tasks_this_week: 0,
      fast_deliveries: 0,
      team_tasks: 0,
      current_streak: 0,
    };

    try {
      // Contar reseñas de 5 estrellas recibidas
      const reviewsReceived = await base44.entities.Review.filter({ reviewee_email: userEmail });
      stats.five_star_reviews = reviewsReceived.filter(r => r.rating === 5).length;
      stats.total_reviews = reviewsReceived.length;
      
      // Calcular rating promedio
      if (reviewsReceived.length > 0) {
        const sum = reviewsReceived.reduce((acc, r) => acc + (r.rating || 0), 0);
        stats.average_rating = sum / reviewsReceived.length;
      }

      // Contar reseñas dadas
      const reviewsGiven = await base44.entities.Review.filter({ reviewer_email: userEmail });
      stats.reviews_given = reviewsGiven.length;

      // Contar mensajes enviados
      const messages = await base44.entities.Message.filter({ sender_email: userEmail });
      stats.messages_sent = messages.length;

      // Contar tareas completadas hoy y esta semana
      const tasks = await base44.entities.Task.filter({ assigned_to: userEmail, status: 'completed' });
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);

      stats.tasks_today = tasks.filter(t => {
        const completedDate = new Date(t.approved_at || t.completed_at || t.updated_at);
        return completedDate >= today;
      }).length;

      stats.tasks_this_week = tasks.filter(t => {
        const completedDate = new Date(t.approved_at || t.completed_at || t.updated_at);
        return completedDate >= weekAgo;
      }).length;

      // Contar entregas rápidas (completadas antes del deadline)
      stats.fast_deliveries = tasks.filter(t => {
        if (!t.deadline || !t.approved_at) return false;
        return new Date(t.approved_at) < new Date(t.deadline);
      }).length;

    } catch (error) {
      console.error('Error obteniendo stats adicionales:', error);
    }

    return stats;
  },

  /**
   * Verifica si el perfil está completo
   */
  isProfileComplete(profile) {
    return !!(
      profile.display_name &&
      profile.bio &&
      profile.avatar_url &&
      profile.skills?.length > 0
    );
  },

  /**
   * Agrega XP al usuario y verifica subida de nivel
   */
  async addXP(userEmail, profile, xpAmount) {
    try {
      const currentXP = profile.xp || 0;
      const currentLevel = profile.level || 1;
      const newXP = currentXP + xpAmount;
      
      const levelInfo = LEVEL_CONFIG.getLevelFromXP(newXP);
      const newLevel = levelInfo.level;

      await base44.entities.PerformerProfile.update(profile.id, {
        xp: newXP,
        level: newLevel,
      });

      if (newLevel > currentLevel) {
        await this.notifyLevelUp(userEmail, newLevel);
        
        // Verificar badges de nivel después de un momento
        setTimeout(() => {
          this.checkAndAwardBadges(userEmail, 'achievement');
        }, 1000);
      }

      return { newXP, newLevel, leveledUp: newLevel > currentLevel };
    } catch (error) {
      console.error('Error agregando XP:', error);
      return null;
    }
  },

  /**
   * Notifica al usuario que ganó un badge
   */
  async notifyBadgeEarned(userEmail, badge) {
    try {
      await base44.entities.Notification.create({
        user_email: userEmail,
        type: 'badge_earned',
        title: '¡Nuevo Badge Desbloqueado!',
        message: `Has obtenido el badge "${badge.name}": ${badge.description}`,
        link: '/profile',
        read: false,
      });
    } catch (error) {
      console.error('Error notificando badge:', error);
    }
  },

  /**
   * Notifica al usuario que subió de nivel
   */
  async notifyLevelUp(userEmail, newLevel) {
    try {
      await base44.entities.Notification.create({
        user_email: userEmail,
        type: 'level_up',
        title: '¡Subiste de Nivel!',
        message: `¡Felicidades! Has alcanzado el nivel ${newLevel}`,
        link: '/profile',
        read: false,
      });
    } catch (error) {
      console.error('Error notificando level up:', error);
    }
  },

  // =====================================================
  // MÉTODOS DE CONVENIENCIA
  // =====================================================

  /**
   * Llamar después de completar una tarea
   */
  async onTaskCompleted(userEmail) {
    const milestoneBadges = await this.checkAndAwardBadges(userEmail, 'milestone');
    const speedBadges = await this.checkAndAwardBadges(userEmail, 'speed');
    return [...milestoneBadges, ...speedBadges];
  },

  /**
   * Llamar después de recibir una reseña
   */
  async onReviewReceived(userEmail) {
    return this.checkAndAwardBadges(userEmail, 'quality');
  },

  /**
   * Llamar después de dar una reseña
   */
  async onReviewGiven(userEmail) {
    return this.checkAndAwardBadges(userEmail, 'social');
  },

  /**
   * Llamar después de un pago
   */
  async onPaymentReceived(userEmail) {
    return this.checkAndAwardBadges(userEmail, 'achievement');
  },

  /**
   * Llamar después de enviar mensajes
   */
  async onMessageSent(userEmail) {
    return this.checkAndAwardBadges(userEmail, 'social');
  },

  /**
   * Llamar después de actualizar el perfil
   */
  async onProfileUpdated(userEmail) {
    return this.checkAndAwardBadges(userEmail, 'achievement');
  },

  /**
   * Verifica todos los badges para un usuario
   */
  async syncAllBadges(userEmail) {
    return this.checkAndAwardBadges(userEmail, null);
  },
};

export default BadgeService;