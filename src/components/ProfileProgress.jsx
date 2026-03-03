import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  CheckCircle2,
  Circle,
  User,
  Image,
  FileText,
  Award,
  Briefcase,
  ArrowRight,
  Sparkles,
  ChevronRight,
  GraduationCap,
  MapPin,
  Link as LinkIcon
} from 'lucide-react';

/**
 * ProfileProgress - Muestra el progreso de completitud del perfil
 * 
 * @param {Object} profile - Perfil del performer
 * @param {boolean} compact - Modo compacto para sidebar
 * @param {Function} onStepClick - Callback cuando se hace click en un paso
 */
export default function ProfileProgress({ 
  profile, 
  compact = false, 
  onStepClick,
  showWhenComplete = false 
}) {
  const navigate = useNavigate();

  // Definir los pasos de completitud del perfil
  const steps = [
    {
      id: 'display_name',
      label: 'Nombre completo',
      description: 'Agrega tu nombre para que las empresas te identifiquen',
      icon: User,
      completed: !!profile?.display_name && profile.display_name.trim().length > 0,
      section: 'basic',
      priority: 1,
    },
    {
      id: 'avatar',
      label: 'Foto de perfil',
      description: 'Una foto profesional aumenta la confianza',
      icon: Image,
      completed: !!profile?.avatar_url,
      section: 'basic',
      priority: 2,
    },
    {
      id: 'bio',
      label: 'Biografía',
      description: 'Describe tu experiencia y lo que te hace único',
      icon: FileText,
      completed: !!profile?.bio && profile.bio.trim().length >= 50,
      section: 'about',
      priority: 3,
    },
    {
      id: 'skills',
      label: 'Habilidades',
      description: 'Agrega al menos 3 habilidades relevantes',
      icon: Award,
      completed: profile?.skills && profile.skills.length >= 3,
      section: 'skills',
      priority: 4,
    },
    {
      id: 'education',
      label: 'Educación',
      description: 'Tu formación académica genera confianza',
      icon: GraduationCap,
      completed: profile?.education && profile.education.length > 0,
      section: 'education',
      priority: 5,
    },
    {
      id: 'location',
      label: 'Ubicación',
      description: 'Indica tu ubicación o zona horaria',
      icon: MapPin,
      completed: !!profile?.location || !!profile?.timezone,
      section: 'basic',
      priority: 6,
    },
    {
      id: 'portfolio',
      label: 'Portafolio',
      description: 'Muestra ejemplos de tu trabajo',
      icon: LinkIcon,
      completed: profile?.portfolio_links && profile.portfolio_links.length > 0,
      section: 'portfolio',
      priority: 7,
    },
  ];

  // Calcular progreso
  const completedSteps = steps.filter(s => s.completed).length;
  const totalSteps = steps.length;
  const progressPercent = Math.round((completedSteps / totalSteps) * 100);
  const isComplete = progressPercent === 100;

  // Si está completo y no queremos mostrar, no renderizar
  if (isComplete && !showWhenComplete) {
    return null;
  }

  // Encontrar el siguiente paso incompleto
  const nextStep = steps
    .filter(s => !s.completed)
    .sort((a, b) => a.priority - b.priority)[0];

  const handleStepClick = (step) => {
    if (onStepClick) {
      onStepClick(step);
    } else {
      navigate('/profile', { state: { section: step.section } });
    }
  };

  // Modo compacto para sidebar
  if (compact) {
    return (
      <Card className="border-slate-200/60 bg-gradient-to-br from-blue-50 to-violet-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">Perfil</span>
            <span className={`text-sm font-bold ${isComplete ? 'text-green-600' : 'text-blue-600'}`}>
              {progressPercent}%
            </span>
          </div>
          <Progress value={progressPercent} className="h-2 mb-3" />
          
          {!isComplete && nextStep && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start text-xs text-slate-600 hover:text-blue-600 p-0 h-auto"
                    onClick={() => handleStepClick(nextStep)}
                  >
                    <nextStep.icon className="w-3 h-3 mr-2" />
                    {nextStep.label}
                    <ChevronRight className="w-3 h-3 ml-auto" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{nextStep.description}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          
          {isComplete && (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-xs font-medium">¡Perfil completo!</span>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // Vista completa
  return (
    <Card className="border-slate-200/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-100 to-violet-100 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-blue-600" />
            </div>
            Completa tu Perfil
          </CardTitle>
          <span className={`text-lg font-bold ${isComplete ? 'text-green-600' : 'text-blue-600'}`}>
            {progressPercent}%
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {/* Progress bar visual */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>{completedSteps} de {totalSteps} pasos completados</span>
          </div>
          <Progress value={progressPercent} className="h-3" />
        </div>

        {/* Lista de pasos */}
        <div className="space-y-2">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <TooltipProvider key={step.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => !step.completed && handleStepClick(step)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg transition-all ${
                        step.completed
                          ? 'bg-green-50 cursor-default'
                          : 'bg-slate-50 hover:bg-blue-50 hover:border-blue-200 cursor-pointer border border-transparent'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        step.completed
                          ? 'bg-green-100'
                          : 'bg-slate-200'
                      }`}>
                        {step.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                        ) : (
                          <Icon className="w-4 h-4 text-slate-500" />
                        )}
                      </div>
                      <span className={`flex-1 text-left text-sm ${
                        step.completed
                          ? 'text-green-700 line-through'
                          : 'text-slate-700'
                      }`}>
                        {step.label}
                      </span>
                      {!step.completed && (
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left">
                    <p className="max-w-xs">{step.description}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>

        {/* CTA si no está completo */}
        {!isComplete && nextStep && (
          <Button
            onClick={() => handleStepClick(nextStep)}
            className="w-full mt-4 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700"
          >
            <nextStep.icon className="w-4 h-4 mr-2" />
            Completar: {nextStep.label}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        )}

        {/* Mensaje de éxito */}
        {isComplete && (
          <div className="mt-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-green-800">¡Perfil completo!</p>
                <p className="text-sm text-green-600">
                  Ahora tienes más probabilidades de ser contratado
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * ProfileProgressBanner - Banner más prominente para el Dashboard
 */
export function ProfileProgressBanner({ profile, onComplete }) {
  const navigate = useNavigate();

  // Pasos simplificados para el banner
  const essentialSteps = [
    { id: 'avatar', label: 'Foto', completed: !!profile?.avatar_url, icon: Image },
    { id: 'bio', label: 'Bio', completed: !!profile?.bio && profile.bio.length >= 50, icon: FileText },
    { id: 'skills', label: 'Habilidades', completed: profile?.skills?.length >= 3, icon: Award },
  ];

  const completedCount = essentialSteps.filter(s => s.completed).length;
  const progressPercent = Math.round((completedCount / essentialSteps.length) * 100);

  // No mostrar si está completo
  if (progressPercent === 100) {
    return null;
  }

  return (
    <div className="mb-6 p-4 bg-gradient-to-r from-blue-500 to-violet-600 rounded-2xl text-white relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold">Completa tu perfil</h3>
              <p className="text-sm text-white/80">Aumenta tus oportunidades</p>
            </div>
          </div>
          <span className="text-2xl font-bold">{progressPercent}%</span>
        </div>

        {/* Mini checklist */}
        <div className="flex gap-2 mb-4">
          {essentialSteps.map(step => {
            const Icon = step.icon;
            return (
              <div 
                key={step.id}
                className={`flex-1 p-2 rounded-lg flex items-center gap-2 ${
                  step.completed ? 'bg-white/20' : 'bg-white/10'
                }`}
              >
                {step.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-green-300" />
                ) : (
                  <Circle className="w-4 h-4 text-white/60" />
                )}
                <span className="text-xs">{step.label}</span>
              </div>
            );
          })}
        </div>

        {/* Progress bar */}
        <div className="w-full bg-white/20 rounded-full h-2 mb-4">
          <div 
            className="bg-white rounded-full h-2 transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <Button
          onClick={() => navigate('/profile')}
          className="w-full bg-white text-violet-600 hover:bg-white/90"
        >
          Completar Ahora
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}

/**
 * ProfileProgressMini - Versión mini para navbar o headers
 */
export function ProfileProgressMini({ profile }) {
  const navigate = useNavigate();
  
  const steps = [
    { completed: !!profile?.display_name },
    { completed: !!profile?.avatar_url },
    { completed: !!profile?.bio && profile.bio.length >= 50 },
    { completed: profile?.skills?.length >= 3 },
    { completed: profile?.education?.length > 0 },
  ];

  const progressPercent = Math.round(
    (steps.filter(s => s.completed).length / steps.length) * 100
  );

  if (progressPercent === 100) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 transition-colors"
          >
            <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-xs font-bold text-blue-600">{progressPercent}%</span>
            </div>
            <span className="text-xs text-blue-600 font-medium">Completar perfil</span>
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Tu perfil está {progressPercent}% completo. ¡Complétalo para más oportunidades!</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}