import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Briefcase,
  ArrowRight,
  CheckCircle,
  Zap,
  Users,
  DollarSign,
  Shield,
  Star,
  Clock,
  Sparkles
} from "lucide-react";

export default function Onboarding() {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['myProfile', user?.email],
    queryFn: () => base44.entities.PerformerProfile.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  const hasCompany = companies.length > 0;
  const hasProfile = profiles.length > 0;

  // Si ya tiene ambos perfiles, redirigir al dashboard
  React.useEffect(() => {
    if (hasCompany && hasProfile) {
      navigate('/dashboard');
    }
  }, [hasCompany, hasProfile, navigate]);

  const handleContinue = () => {
    if (!selectedType) return;
    
    setIsAnimating(true);
    
    setTimeout(() => {
      if (selectedType === 'company') {
        navigate('/company-settings');
      } else if (selectedType === 'performer') {
        navigate('/profile');
      } else if (selectedType === 'both') {
        // Primero crear perfil de performer, luego empresa
        navigate('/profile', { state: { fromOnboarding: true, createBoth: true } });
      }
    }, 500);
  };

  const accountTypes = [
    {
      id: 'company',
      title: 'Quiero Publicar Tareas',
      subtitle: 'Cuenta de Empresa',
      icon: Building2,
      color: 'blue',
      gradient: 'from-blue-500 to-blue-600',
      lightBg: 'bg-blue-50',
      borderColor: 'border-blue-500',
      features: [
        { icon: Users, text: 'Accede a miles de performers verificados' },
        { icon: Shield, text: 'NDAs y acuerdos integrados' },
        { icon: Clock, text: 'Tareas completadas en tiempo récord' },
        { icon: Star, text: 'Sistema de reseñas y calificaciones' },
      ],
      disabled: hasCompany,
      disabledText: 'Ya tienes una empresa registrada'
    },
    {
      id: 'performer',
      title: 'Quiero Trabajar en Tareas',
      subtitle: 'Cuenta de Performer',
      icon: Briefcase,
      color: 'violet',
      gradient: 'from-violet-500 to-purple-600',
      lightBg: 'bg-violet-50',
      borderColor: 'border-violet-500',
      features: [
        { icon: DollarSign, text: 'Gana dinero con tus habilidades' },
        { icon: Clock, text: 'Horarios flexibles, trabaja cuando quieras' },
        { icon: Star, text: 'Construye tu reputación y portafolio' },
        { icon: Zap, text: 'Sube de nivel y desbloquea beneficios' },
      ],
      disabled: hasProfile,
      disabledText: 'Ya tienes un perfil de performer'
    },
  ];

  // Si solo falta uno, mostrar solo esa opción
  const availableTypes = accountTypes.filter(t => !t.disabled);
  const showBothOption = !hasCompany && !hasProfile;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex items-center justify-center p-4">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute top-60 -left-40 w-80 h-80 bg-violet-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-4xl"
      >
        {/* Header */}
        <div className="text-center mb-10">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.2 }}
            className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-500/25"
          >
            <Sparkles className="w-8 h-8 text-white" />
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl md:text-4xl font-bold text-slate-900 mb-3"
          >
            ¡Bienvenido a NECSUP{user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}!
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-lg text-slate-600 max-w-xl mx-auto"
          >
            Para comenzar, cuéntanos cómo planeas usar la plataforma
          </motion.p>
        </div>

        {/* Account Type Cards */}
        <div className={`grid gap-6 mb-8 ${availableTypes.length === 1 ? 'max-w-md mx-auto' : 'md:grid-cols-2'}`}>
          <AnimatePresence>
            {availableTypes.map((type, index) => (
              <motion.div
                key={type.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
              >
                <Card
                  className={`relative cursor-pointer transition-all duration-300 overflow-hidden ${
                    selectedType === type.id
                      ? `border-2 ${type.borderColor} shadow-lg`
                      : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
                  } ${type.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  onClick={() => !type.disabled && setSelectedType(type.id)}
                >
                  {/* Selected indicator */}
                  {selectedType === type.id && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className={`absolute top-4 right-4 w-8 h-8 rounded-full bg-gradient-to-br ${type.gradient} flex items-center justify-center shadow-lg`}
                    >
                      <CheckCircle className="w-5 h-5 text-white" />
                    </motion.div>
                  )}

                  <CardContent className="p-6">
                    {/* Icon & Title */}
                    <div className="flex items-start gap-4 mb-6">
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${type.gradient} flex items-center justify-center shadow-lg`}>
                        <type.icon className="w-7 h-7 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-slate-900">{type.title}</h3>
                        <p className="text-sm text-slate-500">{type.subtitle}</p>
                      </div>
                    </div>

                    {/* Features */}
                    <div className="space-y-3">
                      {type.features.map((feature, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg ${type.lightBg} flex items-center justify-center`}>
                            <feature.icon className={`w-4 h-4 text-${type.color}-600`} />
                          </div>
                          <span className="text-sm text-slate-600">{feature.text}</span>
                        </div>
                      ))}
                    </div>

                    {type.disabled && (
                      <div className="mt-4 p-3 bg-slate-100 rounded-lg">
                        <p className="text-sm text-slate-500 text-center">{type.disabledText}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Both Option */}
        {showBothOption && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-center mb-8"
          >
            <button
              onClick={() => setSelectedType('both')}
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl transition-all ${
                selectedType === 'both'
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:shadow-md'
              }`}
            >
              {selectedType === 'both' && <CheckCircle className="w-5 h-5" />}
              <span className="font-medium">Quiero hacer ambas cosas</span>
            </button>
            <p className="text-sm text-slate-500 mt-2">
              Publica tareas y también trabaja en las de otros
            </p>
          </motion.div>
        )}

        {/* Continue Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="text-center"
        >
          <Button
            onClick={handleContinue}
            disabled={!selectedType || isAnimating}
            size="lg"
            className={`px-12 h-14 text-lg font-semibold transition-all ${
              selectedType
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 shadow-lg shadow-blue-500/25'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {isAnimating ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <Zap className="w-5 h-5" />
              </motion.div>
            ) : (
              <>
                Continuar
                <ArrowRight className="w-5 h-5 ml-2" />
              </>
            )}
          </Button>
          
          <p className="text-sm text-slate-500 mt-4">
            Podrás cambiar esto más tarde en tu configuración
          </p>
        </motion.div>

        {/* Skip Option */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-center mt-6"
        >
          <button
            onClick={() => navigate('/browse')}
            className="text-sm text-slate-500 hover:text-slate-700 underline underline-offset-4"
          >
            Omitir por ahora y explorar tareas
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}