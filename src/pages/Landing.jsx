import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import {
  Zap,
  ArrowRight,
  Shield,
  Clock,
  DollarSign,
  Users,
  CheckCircle,
  Star,
  Building2,
  GraduationCap,
  FileCheck,
  Lock,
  TrendingUp,
  Award,
  MessageSquare,
  CreditCard,
  Search,
  Plus,
  Briefcase,
} from "lucide-react";

const formatNumber = (num) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
};

const formatMoney = (num) => {
  if (num >= 1000000) return `$${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `$${(num / 1000).toFixed(1)}K`;
  return `$${num.toLocaleString()}`;
};

// Animated counter component
const AnimatedStat = ({ value, isLoading }) => {
  if (isLoading) return <Skeleton className="h-10 w-24 mx-auto" />;
  return (
    <span className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
      {value}
    </span>
  );
};

export default function Landing() {
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) return base44.auth.me();
      return null;
    },
  });

  // Dynamic stats queries
  const { data: completedTasks = [], isLoading: loadingTasks } = useQuery({
    queryKey: ['stats-completed-tasks'],
    queryFn: () => base44.entities.Task.filter({ status: 'completed' }),
    staleTime: 60000,
  });

  const { data: openTasks = [] } = useQuery({
    queryKey: ['stats-open-tasks'],
    queryFn: () => base44.entities.Task.filter({ status: 'open' }),
    staleTime: 60000,
  });

  const { data: performers = [], isLoading: loadingPerformers } = useQuery({
    queryKey: ['stats-performers'],
    queryFn: () => base44.entities.PerformerProfile.filter(),
    staleTime: 60000,
  });

  const { data: companies = [], isLoading: loadingCompanies } = useQuery({
    queryKey: ['stats-companies'],
    queryFn: () => base44.entities.Company.filter(),
    staleTime: 60000,
  });

  const { data: transactions = [], isLoading: loadingTransactions } = useQuery({
    queryKey: ['stats-transactions'],
    queryFn: () => base44.entities.Transaction.filter({ type: 'earning', status: 'completed' }),
    staleTime: 60000,
  });

  const totalCompleted = completedTasks.length;
  const totalPerformers = performers.length;
  const totalCompanies = companies.length;
  const totalPaidOut = transactions.reduce((sum, t) => sum + (t.amount || 0), 0);
  const totalOpenTasks = openTasks.length;
  const totalValue = openTasks.reduce((sum, t) => sum + (t.payment_amount || 0), 0);
  const isLoadingStats = loadingTasks || loadingPerformers || loadingCompanies || loadingTransactions;

  const steps = [
    {
      num: "01",
      title: "Publica tu tarea",
      desc: "Define lo que necesitas, establece un presupuesto y los requisitos. Listo en 2 minutos.",
      icon: Plus,
      color: "bg-teal-500",
    },
    {
      num: "02",
      title: "Recibe aplicaciones",
      desc: "Performers calificados aplican. Revisa perfiles, ratings y portafolios antes de elegir.",
      icon: Users,
      color: "bg-blue-500",
    },
    {
      num: "03",
      title: "Aprueba y paga",
      desc: "Revisa el trabajo entregado. Los fondos se liberan cuando estés satisfecho.",
      icon: CheckCircle,
      color: "bg-emerald-500",
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* ─── Sticky Nav ─── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-lg border-b border-slate-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to={createPageUrl("Landing")} className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-slate-900 tracking-tight">NECSUP</span>
            </Link>

            <nav className="hidden md:flex items-center gap-8">
              <Link to="#como-funciona" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
                Cómo Funciona
              </Link>
              <Link to="#beneficios" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
                Beneficios
              </Link>
              <Link to="#seguridad" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
                Seguridad
              </Link>
              <Link to={createPageUrl("BrowseTasks")} className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
                Explorar Tareas
              </Link>
            </nav>

            <div className="flex items-center gap-3">
              {user ? (
                <Button
                  onClick={() => navigate(createPageUrl("Dashboard"))}
                  className="bg-slate-900 hover:bg-slate-800 text-white"
                >
                  Dashboard
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    onClick={() => base44.auth.redirectToLogin()}
                    className="text-slate-600 hidden sm:flex"
                  >
                    Iniciar Sesión
                  </Button>
                  <Button
                    onClick={() => base44.auth.redirectToLogin()}
                    className="bg-slate-900 hover:bg-slate-800 text-white"
                  >
                    Crear Cuenta
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section className="relative pt-28 pb-16 lg:pt-36 lg:pb-24 overflow-hidden">
        {/* Subtle grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              {totalOpenTasks > 0 && (
                <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  {totalOpenTasks} tareas abiertas por {formatMoney(totalValue)}
                </div>
              )}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-[1.1]"
            >
              Micro-tareas.
              <br />
              <span className="text-slate-400">Macro-resultados.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-6 text-lg text-slate-600 max-w-xl leading-relaxed"
            >
              Conecta empresas con performers para tareas puntuales.
              Pagos protegidos, NDAs integrados, y un sistema de reputación
              que recompensa la calidad.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Button
                size="lg"
                onClick={() => navigate(createPageUrl("BrowseTasks"))}
                className="bg-slate-900 hover:bg-slate-800 text-white h-12 px-6 text-base"
              >
                <Search className="w-4 h-4 mr-2" />
                Explorar Tareas
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate(createPageUrl("PostTask"))}
                className="border-slate-300 hover:bg-slate-50 h-12 px-6 text-base"
              >
                <Plus className="w-4 h-4 mr-2" />
                Publicar Tarea
              </Button>
            </motion.div>
          </div>

          {/* Stats strip */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="mt-16 grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 rounded-2xl overflow-hidden border border-slate-200"
          >
            {[
              { value: isLoadingStats ? null : formatNumber(totalCompleted), label: "Tareas Completadas", icon: CheckCircle },
              { value: isLoadingStats ? null : formatNumber(totalPerformers), label: "Performers", icon: Users },
              { value: isLoadingStats ? null : formatNumber(totalCompanies), label: "Empresas", icon: Building2 },
              { value: isLoadingStats ? null : formatMoney(totalPaidOut), label: "Pagado Total", icon: DollarSign },
            ].map((stat, i) => (
              <div key={i} className="bg-white p-6 lg:p-8 text-center">
                {stat.value === null ? (
                  <Skeleton className="h-10 w-20 mx-auto mb-2" />
                ) : (
                  <p className="text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">{stat.value}</p>
                )}
                <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── How it Works ─── */}
      <section id="como-funciona" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-16">
            <p className="text-sm font-semibold text-teal-600 uppercase tracking-wider mb-2">Cómo Funciona</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Tres pasos. Sin complicaciones.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative bg-white rounded-2xl border border-slate-200/80 p-8 hover:shadow-lg hover:border-slate-300 transition-all duration-300"
              >
                <div className="flex items-center gap-4 mb-5">
                  <div className={`w-10 h-10 rounded-xl ${step.color} flex items-center justify-center`}>
                    <step.icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-5xl font-bold text-slate-100 select-none">{step.num}</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Benefits: Two Columns ─── */}
      <section id="beneficios" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-16">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider mb-2">Beneficios</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Diseñado para ambas partes
            </h2>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* For Companies */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-slate-200 overflow-hidden"
            >
              <div className="bg-slate-900 p-8">
                <div className="flex items-center gap-3 mb-3">
                  <Building2 className="w-6 h-6 text-teal-400" />
                  <h3 className="text-xl font-bold text-white">Para Empresas</h3>
                </div>
                <p className="text-slate-400 text-sm">
                  Accede a talento bajo demanda sin contratos largos.
                </p>
              </div>
              <div className="p-8 space-y-4">
                {[
                  { icon: Plus, text: "Publica tareas en minutos con plantillas" },
                  { icon: FileCheck, text: "NDAs y acuerdos de confidencialidad integrados" },
                  { icon: Star, text: "Performers verificados con sistema de reputación" },
                  { icon: CreditCard, text: "Pagos protegidos con sistema escrow" },
                  { icon: Shield, text: "Revisión de calidad antes de liberar pagos" },
                  { icon: MessageSquare, text: "Resolución de disputas imparcial" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
                      <item.icon className="w-4 h-4 text-teal-600" />
                    </div>
                    <span className="text-sm text-slate-700">{item.text}</span>
                  </div>
                ))}
                <Button
                  className="w-full mt-4 bg-slate-900 hover:bg-slate-800 h-11"
                  onClick={() => navigate(createPageUrl("PostTask"))}
                >
                  Publica Tu Primera Tarea
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>

            {/* For Performers */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-slate-200 overflow-hidden"
            >
              <div className="bg-gradient-to-r from-teal-600 to-emerald-600 p-8">
                <div className="flex items-center gap-3 mb-3">
                  <GraduationCap className="w-6 h-6 text-teal-100" />
                  <h3 className="text-xl font-bold text-white">Para Performers</h3>
                </div>
                <p className="text-teal-100 text-sm">
                  Gana dinero con tareas flexibles a tu ritmo.
                </p>
              </div>
              <div className="p-8 space-y-4">
                {[
                  { icon: Search, text: "Explora tareas que se adaptan a tus habilidades" },
                  { icon: Briefcase, text: "Construye un portafolio verificado" },
                  { icon: DollarSign, text: "Cobra cuando tu trabajo sea aprobado" },
                  { icon: TrendingUp, text: "Sube de nivel con XP y desbloquea badges" },
                  { icon: Award, text: "Gana reputación con cada tarea completada" },
                  { icon: Briefcase, text: "Trabaja remoto, sin compromisos a largo plazo" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                      <item.icon className="w-4 h-4 text-emerald-600" />
                    </div>
                    <span className="text-sm text-slate-700">{item.text}</span>
                  </div>
                ))}
                <Button
                  className="w-full mt-4 bg-teal-600 hover:bg-teal-700 h-11"
                  onClick={() => navigate(createPageUrl("BrowseTasks"))}
                >
                  Comienza a Ganar
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── Trust / Security ─── */}
      <section id="seguridad" className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-16">
            <p className="text-sm font-semibold text-teal-400 uppercase tracking-wider mb-2">Seguridad</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Tu trabajo y tu dinero, protegidos
            </h2>
            <p className="mt-4 text-slate-400 text-lg">
              Cada transacción en NECSUP está respaldada por sistemas que protegen a ambas partes.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Lock,
                title: "NDAs Integrados",
                desc: "Plantillas legales de confidencialidad que ambas partes firman antes de comenzar. Tu información sensible, protegida.",
                accent: "text-teal-400",
                bg: "bg-teal-400/10",
              },
              {
                icon: Shield,
                title: "Pagos en Escrow",
                desc: "Los fondos se retienen de forma segura y solo se liberan cuando la empresa aprueba el trabajo entregado.",
                accent: "text-blue-400",
                bg: "bg-blue-400/10",
              },
              {
                icon: MessageSquare,
                title: "Resolución de Disputas",
                desc: "Si hay desacuerdos, un proceso imparcial protege a ambas partes y asegura un resultado justo.",
                accent: "text-amber-400",
                bg: "bg-amber-400/10",
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10 hover:border-white/20 transition-colors"
              >
                <div className={`w-12 h-12 rounded-xl ${item.bg} flex items-center justify-center mb-5`}>
                  <item.icon className={`w-6 h-6 ${item.accent}`} />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Features Grid ─── */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-16">
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Plataforma</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Todo lo que necesitas en un solo lugar
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Clock, title: "Tareas Flexibles", desc: "Trabaja en lo que quieras, cuando quieras. Sin compromisos." },
              { icon: Award, title: "Sistema de XP", desc: "Gana experiencia, sube de nivel y desbloquea insignias." },
              { icon: FileCheck, title: "Portafolio Verificado", desc: "Cada tarea completada se suma a tu historial verificable." },
              { icon: Search, title: "Match Inteligente", desc: "Encuentra tareas que se alinean con tus habilidades." },
              { icon: CreditCard, title: "Stripe Integrado", desc: "Pagos seguros procesados por Stripe con múltiples métodos." },
              { icon: MessageSquare, title: "Chat en Tiempo Real", desc: "Comunicación directa entre empresa y performer." },
              { icon: Users, title: "Equipos", desc: "Gestiona tu equipo con roles y permisos definidos." },
              { icon: TrendingUp, title: "Dashboard Completo", desc: "Métricas, gráficas y seguimiento en tiempo real." },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (i % 4) * 0.08 }}
                className="bg-white rounded-xl p-6 border border-slate-200/80 hover:shadow-md hover:border-slate-300 transition-all duration-200"
              >
                <item.icon className="w-5 h-5 text-slate-400 mb-3" />
                <h3 className="text-sm font-semibold text-slate-900 mb-1">{item.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative bg-slate-900 rounded-3xl p-10 sm:p-14 overflow-hidden"
          >
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl" />

            <div className="relative">
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">
                {user ? '¿Listo para continuar?' : 'Empieza hoy, gratis'}
              </h2>
              <p className="text-slate-400 text-lg mb-8 max-w-lg">
                {user
                  ? totalCompanies > 0 || totalPerformers > 0
                    ? `${totalCompanies} empresas y ${totalPerformers} performers ya confían en NECSUP.`
                    : 'Continúa donde lo dejaste.'
                  : totalCompanies > 0 || totalPerformers > 0
                    ? `Únete a ${totalCompanies > 0 ? `${totalCompanies} empresas` : 'empresas'} y ${totalPerformers > 0 ? `${totalPerformers} performers` : 'performers'} que ya confían en NECSUP.`
                    : 'Crea tu cuenta y empieza a publicar tareas o ganar dinero hoy mismo.'
                }
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                {user ? (
                  <Button
                    size="lg"
                    onClick={() => navigate(createPageUrl("Dashboard"))}
                    className="bg-white text-slate-900 hover:bg-slate-100 h-12 px-8 text-base font-semibold"
                  >
                    Ir al Dashboard
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <>
                    <Button
                      size="lg"
                      onClick={() => base44.auth.redirectToLogin()}
                      className="bg-white text-slate-900 hover:bg-slate-100 h-12 px-8 text-base font-semibold"
                    >
                      Crear Cuenta Gratis
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={() => navigate(createPageUrl("BrowseTasks"))}
                      className="border-white/20 text-white hover:bg-white/10 h-12 px-8 text-base"
                    >
                      Explorar sin Cuenta
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold text-slate-900 tracking-tight">NECSUP</span>
            </div>
            <div className="flex items-center gap-8 text-sm text-slate-500">
              <Link to={createPageUrl("Terms")} className="hover:text-slate-900 transition-colors">Términos</Link>
              <Link to={createPageUrl("Privacy")} className="hover:text-slate-900 transition-colors">Privacidad</Link>
              <Link to={createPageUrl("Support")} className="hover:text-slate-900 transition-colors">Soporte</Link>
            </div>
            <p className="text-sm text-slate-400">&copy; 2026 NECSUP. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}