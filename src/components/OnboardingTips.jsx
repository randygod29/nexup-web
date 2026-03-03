import React, { useState, useEffect } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  HelpCircle,
  Lightbulb,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Target,
  TrendingUp,
  Shield,
  Clock,
  Star,
  DollarSign,
  Users,
  MessageSquare,
  CheckCircle,
  Zap,
  BookOpen,
  Award
} from 'lucide-react';

/**
 * HelpTip - Icono de ayuda con tooltip
 * 
 * @param {string} text - Texto del tooltip
 * @param {string} side - Lado donde aparece el tooltip
 */
export function HelpTip({ text, side = 'top' }) {
  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <button className="inline-flex items-center justify-center w-5 h-5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
            <HelpCircle className="w-4 h-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side={side} className="max-w-xs">
          <p className="text-sm">{text}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * ContextualTip - Tip contextual más elaborado
 * 
 * @param {string} type - Tipo de tip (info, success, warning, tip)
 * @param {string} title - Título del tip
 * @param {string} description - Descripción del tip
 * @param {React.ReactNode} icon - Icono personalizado
 * @param {Function} onDismiss - Callback al cerrar
 * @param {string} actionText - Texto del botón de acción
 * @param {Function} onAction - Callback de la acción
 */
export function ContextualTip({ 
  type = 'info', 
  title, 
  description, 
  icon: CustomIcon,
  onDismiss,
  actionText,
  onAction,
  className = ''
}) {
  const typeStyles = {
    info: {
      bg: 'bg-blue-50 border-blue-200',
      icon: 'bg-blue-100 text-blue-600',
      title: 'text-blue-900',
      text: 'text-blue-700',
      IconComponent: Lightbulb,
    },
    success: {
      bg: 'bg-green-50 border-green-200',
      icon: 'bg-green-100 text-green-600',
      title: 'text-green-900',
      text: 'text-green-700',
      IconComponent: CheckCircle,
    },
    warning: {
      bg: 'bg-amber-50 border-amber-200',
      icon: 'bg-amber-100 text-amber-600',
      title: 'text-amber-900',
      text: 'text-amber-700',
      IconComponent: Zap,
    },
    tip: {
      bg: 'bg-violet-50 border-violet-200',
      icon: 'bg-violet-100 text-violet-600',
      title: 'text-violet-900',
      text: 'text-violet-700',
      IconComponent: Sparkles,
    },
  };

  const style = typeStyles[type] || typeStyles.info;
  const Icon = CustomIcon || style.IconComponent;

  return (
    <div className={`relative p-4 rounded-xl border ${style.bg} ${className}`}>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="absolute top-2 right-2 p-1 rounded-full hover:bg-white/50 transition-colors"
        >
          <X className="w-4 h-4 text-slate-400" />
        </button>
      )}
      
      <div className="flex gap-3">
        <div className={`w-10 h-10 rounded-lg ${style.icon} flex items-center justify-center flex-shrink-0`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          {title && (
            <h4 className={`font-semibold ${style.title} mb-1`}>{title}</h4>
          )}
          <p className={`text-sm ${style.text}`}>{description}</p>
          
          {actionText && onAction && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onAction}
              className={`mt-2 ${style.text} hover:bg-white/50 p-0 h-auto font-medium`}
            >
              {actionText} →
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * TipsCarousel - Carrusel de tips para diferentes contextos
 * 
 * @param {string} context - Contexto actual (dashboard, tasks, profile, etc.)
 * @param {Function} onDismissAll - Callback al cerrar todos
 */
export function TipsCarousel({ context = 'general', onDismissAll }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  // Definir tips por contexto
  const tipsByContext = {
    dashboard: [
      {
        icon: Target,
        title: '¡Bienvenido a tu Dashboard!',
        description: 'Aquí puedes ver un resumen de tu actividad, tareas pendientes y estadísticas de rendimiento.',
        type: 'info',
      },
      {
        icon: TrendingUp,
        title: 'Sistema de Niveles',
        description: 'Completa tareas para ganar XP y subir de nivel. Los niveles más altos desbloquean mejores oportunidades.',
        type: 'tip',
      },
      {
        icon: Award,
        title: 'Badges y Logros',
        description: 'Gana badges completando objetivos específicos. ¡Los badges mejoran tu visibilidad ante las empresas!',
        type: 'success',
      },
    ],
    tasks: [
      {
        icon: Clock,
        title: 'Aplica Rápido',
        description: 'Las tareas con buenas ofertas se llenan rápido. Mantén tu perfil actualizado para aplicar más ágil.',
        type: 'warning',
      },
      {
        icon: BookOpen,
        title: 'Lee los Requisitos',
        description: 'Antes de aplicar, asegúrate de cumplir todos los requisitos. Las aplicaciones de calidad tienen más éxito.',
        type: 'info',
      },
      {
        icon: DollarSign,
        title: 'Presupuesto Realista',
        description: 'Propón un presupuesto competitivo basado en tu experiencia y la complejidad del trabajo.',
        type: 'tip',
      },
    ],
    profile: [
      {
        icon: Users,
        title: 'Foto Profesional',
        description: 'Los perfiles con foto reciben 3x más invitaciones. Usa una imagen clara y profesional.',
        type: 'success',
      },
      {
        icon: Star,
        title: 'Destaca tus Habilidades',
        description: 'Agrega habilidades relevantes y mantenlas actualizadas. Las empresas filtran por habilidades específicas.',
        type: 'tip',
      },
      {
        icon: Shield,
        title: 'Bio Convincente',
        description: 'Escribe una bio que destaque tu experiencia y lo que te hace único. Sé específico sobre tus logros.',
        type: 'info',
      },
    ],
    messages: [
      {
        icon: MessageSquare,
        title: 'Responde Rápido',
        description: 'Las empresas valoran respuestas rápidas. Intenta responder en menos de 24 horas.',
        type: 'warning',
      },
      {
        icon: Shield,
        title: 'Mantén la Comunicación',
        description: 'Mantén todas las comunicaciones dentro de la plataforma para protección de ambas partes.',
        type: 'info',
      },
    ],
    general: [
      {
        icon: Sparkles,
        title: 'Optimiza tu Perfil',
        description: 'Un perfil completo tiene más probabilidades de ser contactado por empresas.',
        type: 'tip',
      },
      {
        icon: TrendingUp,
        title: 'Mantente Activo',
        description: 'Los performers activos aparecen más arriba en las búsquedas de empresas.',
        type: 'success',
      },
    ],
  };

  const tips = tipsByContext[context] || tipsByContext.general;

  // Cargar estado de localStorage
  useEffect(() => {
    const savedDismissed = localStorage.getItem(`necsup_tips_dismissed_${context}`);
    if (savedDismissed === 'true') {
      setDismissed(true);
    }
  }, [context]);

  // Manejar dismiss
  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(`necsup_tips_dismissed_${context}`, 'true');
    if (onDismissAll) onDismissAll();
  };

  // No mostrar si está dismissed
  if (dismissed || tips.length === 0) {
    return null;
  }

  const currentTip = tips[currentIndex];
  const Icon = currentTip.icon;

  const goNext = () => {
    setCurrentIndex((prev) => (prev + 1) % tips.length);
  };

  const goPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + tips.length) % tips.length);
  };

  return (
    <Card className="border-slate-200/60 mb-6 overflow-hidden">
      <CardContent className="p-0">
        <div className={`p-4 ${
          currentTip.type === 'info' ? 'bg-gradient-to-r from-blue-50 to-cyan-50' :
          currentTip.type === 'success' ? 'bg-gradient-to-r from-green-50 to-emerald-50' :
          currentTip.type === 'warning' ? 'bg-gradient-to-r from-amber-50 to-orange-50' :
          'bg-gradient-to-r from-violet-50 to-purple-50'
        }`}>
          <div className="flex items-start gap-4">
            {/* Icono */}
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
              currentTip.type === 'info' ? 'bg-blue-100 text-blue-600' :
              currentTip.type === 'success' ? 'bg-green-100 text-green-600' :
              currentTip.type === 'warning' ? 'bg-amber-100 text-amber-600' :
              'bg-violet-100 text-violet-600'
            }`}>
              <Icon className="w-6 h-6" />
            </div>
            
            {/* Contenido */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-semibold text-slate-900">{currentTip.title}</h4>
                <button
                  onClick={handleDismiss}
                  className="p-1 rounded-full hover:bg-white/50 transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <p className="text-sm text-slate-600 mt-1">{currentTip.description}</p>
              
              {/* Navegación */}
              {tips.length > 1 && (
                <div className="flex items-center justify-between mt-3">
                  <div className="flex gap-1">
                    {tips.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentIndex(index)}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          index === currentIndex 
                            ? 'bg-slate-600' 
                            : 'bg-slate-300 hover:bg-slate-400'
                        }`}
                      />
                    ))}
                  </div>
                  
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={goPrev}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={goNext}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * FirstTimeModal - Modal de bienvenida para nuevos usuarios
 */
export function FirstTimeModal({ isOpen, onClose, userName }) {
  if (!isOpen) return null;

  const features = [
    {
      icon: Sparkles,
      title: 'Completa tu Perfil',
      description: 'Un perfil completo aumenta tus posibilidades de ser contratado.',
    },
    {
      icon: Target,
      title: 'Busca Tareas',
      description: 'Explora tareas que coincidan con tus habilidades.',
    },
    {
      icon: TrendingUp,
      title: 'Sube de Nivel',
      description: 'Gana XP completando tareas y desbloquea beneficios.',
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
        {/* Header con gradiente */}
        <div className="bg-gradient-to-r from-blue-600 to-violet-600 p-6 text-white text-center">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold">¡Bienvenido{userName ? `, ${userName}` : ''}!</h2>
          <p className="text-white/80 mt-2">
            Estás a punto de comenzar tu viaje como performer
          </p>
        </div>

        {/* Contenido */}
        <div className="p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Primeros pasos:</h3>
          <div className="space-y-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="flex gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-slate-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-900">{feature.title}</h4>
                    <p className="text-sm text-slate-500">{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <Button
            onClick={onClose}
            className="w-full mt-6 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700"
          >
            ¡Comenzar!
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * QuickTip - Tip inline pequeño
 */
export function QuickTip({ children, variant = 'default' }) {
  const variants = {
    default: 'bg-slate-100 text-slate-600',
    info: 'bg-blue-100 text-blue-700',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-amber-100 text-amber-700',
  };

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${variants[variant]}`}>
      <Lightbulb className="w-3 h-3" />
      {children}
    </div>
  );
}

export default {
  HelpTip,
  ContextualTip,
  TipsCarousel,
  FirstTimeModal,
  QuickTip,
};