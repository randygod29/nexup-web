import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, parseISO, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Briefcase,
  Clock,
  CheckCircle,
  Star,
  Calendar,
  ArrowRight,
  AlertCircle,
  Zap,
  Target,
  Activity,
  Award,
  Users
} from 'lucide-react';

// Colores del tema
const COLORS = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  slate: '#64748b',
};

// Tooltip personalizado para Recharts
const CustomTooltip = ({ active, payload, label, formatter }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 rounded-lg shadow-lg border border-slate-200">
        <p className="text-sm font-medium text-slate-900 mb-1">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {formatter ? formatter(entry.value) : entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

/**
 * EarningsChart - Gráfica de ganancias de los últimos 30 días
 */
export function EarningsChart({ transactions = [], compact = false }) {
  // Procesar transacciones para la gráfica
  const chartData = useMemo(() => {
    const days = compact ? 7 : 30;
    const data = [];
    const today = new Date();
    
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(today, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayTransactions = transactions.filter(t => {
        const tDate = t.created_at ? format(parseISO(t.created_at), 'yyyy-MM-dd') : null;
        return tDate === dateStr && t.type === 'payment';
      });
      
      const total = dayTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      
      data.push({
        date: format(date, compact ? 'EEE' : 'dd MMM', { locale: es }),
        fullDate: dateStr,
        ganancias: total,
      });
    }
    
    return data;
  }, [transactions, compact]);

  // Calcular totales del mes actual y anterior
  const { currentMonth, lastMonth, percentChange } = useMemo(() => {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);
    const lastMonthStart = startOfMonth(subDays(currentMonthStart, 1));
    const lastMonthEnd = endOfMonth(subDays(currentMonthStart, 1));

    const currentMonthTotal = transactions
      .filter(t => {
        if (!t.created_at || t.type !== 'payment') return false;
        const date = parseISO(t.created_at);
        return isWithinInterval(date, { start: currentMonthStart, end: currentMonthEnd });
      })
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const lastMonthTotal = transactions
      .filter(t => {
        if (!t.created_at || t.type !== 'payment') return false;
        const date = parseISO(t.created_at);
        return isWithinInterval(date, { start: lastMonthStart, end: lastMonthEnd });
      })
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const change = lastMonthTotal > 0 
      ? ((currentMonthTotal - lastMonthTotal) / lastMonthTotal) * 100 
      : currentMonthTotal > 0 ? 100 : 0;

    return {
      currentMonth: currentMonthTotal,
      lastMonth: lastMonthTotal,
      percentChange: change,
    };
  }, [transactions]);

  const isPositive = percentChange >= 0;
  const totalGanancias = chartData.reduce((sum, d) => sum + d.ganancias, 0);

  if (compact) {
    return (
      <Card className="border-slate-200/60">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-500">Este mes</span>
            <div className={`flex items-center gap-1 text-xs ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
              {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {Math.abs(percentChange).toFixed(0)}%
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">${currentMonth.toFixed(0)}</p>
          <div className="h-16 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorGananciasCompact" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="ganancias"
                  stroke={COLORS.primary}
                  fill="url(#colorGananciasCompact)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              Ganancias
            </CardTitle>
            <CardDescription>Últimos 30 días</CardDescription>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-slate-900">${currentMonth.toFixed(0)}</p>
            <div className={`flex items-center justify-end gap-1 text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
              {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {Math.abs(percentChange).toFixed(0)}% vs mes anterior
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorGanancias" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.2}/>
                  <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 11, fill: '#64748b' }} 
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
                interval={4}
              />
              <YAxis 
                tick={{ fontSize: 11, fill: '#64748b' }} 
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `$${value}`}
                width={50}
              />
              <RechartsTooltip 
                content={<CustomTooltip formatter={(value) => `$${value.toFixed(2)}`} />}
              />
              <Area
                type="monotone"
                dataKey="ganancias"
                stroke={COLORS.primary}
                fillOpacity={1}
                fill="url(#colorGanancias)"
                strokeWidth={2}
                name="Ganancias"
                dot={false}
                activeDot={{ r: 6, stroke: COLORS.primary, strokeWidth: 2, fill: 'white' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        
        {/* Resumen */}
        <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
          <div className="text-center">
            <p className="text-xs text-slate-500">Total 30 días</p>
            <p className="text-lg font-semibold text-slate-900">${totalGanancias.toFixed(0)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">Promedio diario</p>
            <p className="text-lg font-semibold text-slate-900">${(totalGanancias / 30).toFixed(0)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">Mes anterior</p>
            <p className="text-lg font-semibold text-slate-900">${lastMonth.toFixed(0)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * TasksChart - Gráfica de tareas completadas por semana
 */
export function TasksChart({ tasks = [], applications = [] }) {
  const chartData = useMemo(() => {
    const weeks = [];
    const today = new Date();
    
    for (let i = 3; i >= 0; i--) {
      const weekStart = subDays(today, (i + 1) * 7);
      const weekEnd = subDays(today, i * 7);
      
      const completedInWeek = tasks.filter(t => {
        if (t.status !== 'completed' || !t.updated_at) return false;
        const date = parseISO(t.updated_at);
        return isWithinInterval(date, { start: weekStart, end: weekEnd });
      }).length;

      const appliedInWeek = applications.filter(a => {
        if (!a.created_at) return false;
        const date = parseISO(a.created_at);
        return isWithinInterval(date, { start: weekStart, end: weekEnd });
      }).length;

      const inProgressInWeek = tasks.filter(t => {
        if (t.status !== 'in_progress' || !t.updated_at) return false;
        const date = parseISO(t.updated_at);
        return isWithinInterval(date, { start: weekStart, end: weekEnd });
      }).length;

      weeks.push({
        week: `Semana ${4 - i}`,
        shortWeek: `S${4 - i}`,
        completadas: completedInWeek,
        aplicaciones: appliedInWeek,
        enProgreso: inProgressInWeek,
      });
    }
    
    return weeks;
  }, [tasks, applications]);

  const totalCompleted = chartData.reduce((sum, w) => sum + w.completadas, 0);
  const totalApplications = chartData.reduce((sum, w) => sum + w.aplicaciones, 0);

  return (
    <Card className="border-slate-200/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                <Briefcase className="w-4 h-4 text-blue-600" />
              </div>
              Actividad Semanal
            </CardTitle>
            <CardDescription>Últimas 4 semanas</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis 
                dataKey="shortWeek" 
                tick={{ fontSize: 11, fill: '#64748b' }} 
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
              />
              <YAxis 
                tick={{ fontSize: 11, fill: '#64748b' }} 
                tickLine={false} 
                axisLine={false}
                width={30}
              />
              <RechartsTooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                iconType="circle"
                iconSize={8}
              />
              <Bar 
                dataKey="completadas" 
                fill={COLORS.success} 
                radius={[4, 4, 0, 0]} 
                name="Completadas"
                maxBarSize={40}
              />
              <Bar 
                dataKey="aplicaciones" 
                fill={COLORS.primary} 
                radius={[4, 4, 0, 0]} 
                name="Aplicaciones"
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Resumen */}
        <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t">
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-xs text-green-600">Completadas</p>
              <p className="text-lg font-semibold text-green-700">{totalCompleted}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
            <Briefcase className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-xs text-blue-600">Aplicaciones</p>
              <p className="text-lg font-semibold text-blue-700">{totalApplications}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * ActivityTimeline - Timeline de actividad reciente
 */
export function ActivityTimeline({ activities = [] }) {
  const navigate = useNavigate();

  // Mapeo de tipos a iconos y colores
  const activityConfig = {
    task_completed: { icon: CheckCircle, color: 'bg-green-100 text-green-600', label: 'Tarea completada' },
    task_applied: { icon: Briefcase, color: 'bg-blue-100 text-blue-600', label: 'Aplicación enviada' },
    application_accepted: { icon: CheckCircle, color: 'bg-emerald-100 text-emerald-600', label: 'Aplicación aceptada' },
    application_rejected: { icon: AlertCircle, color: 'bg-red-100 text-red-600', label: 'Aplicación rechazada' },
    review_received: { icon: Star, color: 'bg-amber-100 text-amber-600', label: 'Reseña recibida' },
    payment_received: { icon: DollarSign, color: 'bg-emerald-100 text-emerald-600', label: 'Pago recibido' },
    badge_earned: { icon: Award, color: 'bg-violet-100 text-violet-600', label: 'Badge obtenido' },
    level_up: { icon: TrendingUp, color: 'bg-purple-100 text-purple-600', label: 'Subiste de nivel' },
    new_message: { icon: Activity, color: 'bg-slate-100 text-slate-600', label: 'Nuevo mensaje' },
    task_invitation: { icon: Users, color: 'bg-cyan-100 text-cyan-600', label: 'Invitación a tarea' },
    default: { icon: Activity, color: 'bg-slate-100 text-slate-600', label: 'Actividad' },
  };

  const timelineItems = useMemo(() => {
    return activities.slice(0, 8).map((activity, index) => {
      const config = activityConfig[activity.type] || activityConfig.default;
      return {
        id: activity.id || index,
        ...activity,
        icon: config.icon,
        color: config.color,
        typeLabel: config.label,
      };
    });
  }, [activities]);

  if (timelineItems.length === 0) {
    return (
      <Card className="border-slate-200/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center">
              <Activity className="w-4 h-4 text-violet-600" />
            </div>
            Actividad Reciente
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Activity className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No hay actividad reciente</p>
            <p className="text-sm text-slate-400 mt-1">Tu actividad aparecerá aquí</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center">
            <Activity className="w-4 h-4 text-violet-600" />
          </div>
          Actividad Reciente
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {timelineItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <div 
                key={item.id} 
                className={`flex gap-3 p-2 -mx-2 rounded-lg transition-colors ${
                  item.link ? 'cursor-pointer hover:bg-slate-50' : ''
                }`}
                onClick={() => item.link && navigate(item.link)}
              >
                {/* Timeline connector */}
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${item.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  {index < timelineItems.length - 1 && (
                    <div className="w-0.5 flex-1 bg-slate-200 mt-1 mb-1" />
                  )}
                </div>
                
                {/* Content */}
                <div className="flex-1 min-w-0 pb-3">
                  <p className="font-medium text-slate-900 text-sm">{item.title}</p>
                  <p className="text-xs text-slate-500 truncate">{item.message || item.description}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {item.created_at ? format(parseISO(item.created_at), "d MMM, HH:mm", { locale: es }) : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * UpcomingDeadlines - Widget de próximos deadlines
 */
export function UpcomingDeadlines({ tasks = [] }) {
  const navigate = useNavigate();

  const upcomingTasks = useMemo(() => {
    const now = new Date();
    return tasks
      .filter(t => t.deadline && (t.status === 'in_progress' || t.status === 'under_review'))
      .map(t => ({
        ...t,
        daysLeft: differenceInDays(parseISO(t.deadline), now),
        deadlineDate: parseISO(t.deadline),
      }))
      .filter(t => t.daysLeft >= -1) // Incluir tareas vencidas ayer
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 5);
  }, [tasks]);

  const getUrgencyStyle = (daysLeft) => {
    if (daysLeft < 0) return { bg: 'bg-red-100', text: 'text-red-600', label: 'Vencida' };
    if (daysLeft === 0) return { bg: 'bg-red-100', text: 'text-red-600', label: 'Hoy' };
    if (daysLeft === 1) return { bg: 'bg-orange-100', text: 'text-orange-600', label: 'Mañana' };
    if (daysLeft <= 3) return { bg: 'bg-amber-100', text: 'text-amber-600', label: `${daysLeft} días` };
    return { bg: 'bg-blue-100', text: 'text-blue-600', label: `${daysLeft} días` };
  };

  if (upcomingTasks.length === 0) {
    return (
      <Card className="border-slate-200/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-amber-600" />
            </div>
            Próximos Deadlines
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <CheckCircle className="w-10 h-10 text-green-300 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">¡No hay deadlines próximos!</p>
            <p className="text-xs text-slate-400 mt-1">Estás al día con tus tareas</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          Próximos Deadlines
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {upcomingTasks.map(task => {
            const urgency = getUrgencyStyle(task.daysLeft);
            return (
              <TooltipProvider key={task.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div 
                      onClick={() => navigate(`/task/${task.id}`)}
                      className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 cursor-pointer transition-colors group"
                    >
                      <div className={`w-12 h-12 rounded-lg flex flex-col items-center justify-center ${urgency.bg}`}>
                        <span className={`text-xs font-bold ${urgency.text}`}>
                          {task.daysLeft < 0 ? '!' : task.daysLeft}
                        </span>
                        <span className={`text-[10px] ${urgency.text}`}>
                          {task.daysLeft < 0 ? 'Tarde' : 'días'}
                        </span>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {format(task.deadlineDate, "EEEE d 'de' MMMM", { locale: es })}
                        </p>
                      </div>

                      {task.daysLeft <= 1 && (
                        <AlertCircle className={`w-5 h-5 flex-shrink-0 ${urgency.text}`} />
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Click para ver detalles</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * PerformanceStats - Resumen de rendimiento
 */
export function PerformanceStats({ profile, tasks = [], reviews = [] }) {
  const stats = useMemo(() => {
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const totalTasks = tasks.length;
    const totalReviews = reviews.length;
    const avgRating = reviews.length > 0 
      ? reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length 
      : 0;
    
    // Calcular tasa de éxito
    const assignedTasks = tasks.filter(t => 
      ['in_progress', 'completed', 'under_review'].includes(t.status)
    ).length;
    const successRate = assignedTasks > 0 ? (completedTasks / assignedTasks) * 100 : 0;

    // Rating por estrellas
    const fiveStarReviews = reviews.filter(r => r.rating === 5).length;
    const fourStarReviews = reviews.filter(r => r.rating === 4).length;

    return {
      completedTasks,
      totalTasks,
      totalReviews,
      avgRating,
      successRate,
      fiveStarReviews,
      fourStarReviews,
      level: profile?.level || 1,
      xp: profile?.xp || 0,
      xpToNextLevel: ((profile?.level || 1) * 100) - ((profile?.xp || 0) % 100),
    };
  }, [profile, tasks, reviews]);

  return (
    <Card className="border-slate-200/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
            <Zap className="w-4 h-4 text-amber-600" />
          </div>
          Tu Rendimiento
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Nivel y XP */}
        <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-bold">
                {stats.level}
              </div>
              <div>
                <p className="font-semibold text-slate-900">Nivel {stats.level}</p>
                <p className="text-xs text-slate-500">{stats.xp} XP total</p>
              </div>
            </div>
            <Badge className="bg-violet-100 text-violet-700">
              {stats.xpToNextLevel} XP para nivel {stats.level + 1}
            </Badge>
          </div>
          <Progress value={(stats.xp % 100)} className="h-2" />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-green-50 border border-green-100">
            <div className="flex items-center gap-2 mb-1">
              <Target className="w-4 h-4 text-green-600" />
              <span className="text-xs text-green-600 font-medium">Tasa de Éxito</span>
            </div>
            <p className="text-2xl font-bold text-green-700">{stats.successRate.toFixed(0)}%</p>
          </div>
          
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
            <div className="flex items-center gap-2 mb-1">
              <Star className="w-4 h-4 text-amber-600" />
              <span className="text-xs text-amber-600 font-medium">Rating</span>
            </div>
            <p className="text-2xl font-bold text-amber-700">{stats.avgRating.toFixed(1)}</p>
          </div>
          
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="w-4 h-4 text-blue-600" />
              <span className="text-xs text-blue-600 font-medium">Completadas</span>
            </div>
            <p className="text-2xl font-bold text-blue-700">{stats.completedTasks}</p>
          </div>
          
          <div className="p-3 rounded-xl bg-violet-50 border border-violet-100">
            <div className="flex items-center gap-2 mb-1">
              <Star className="w-4 h-4 text-violet-600" />
              <span className="text-xs text-violet-600 font-medium">Reseñas 5â˜…</span>
            </div>
            <p className="text-2xl font-bold text-violet-700">{stats.fiveStarReviews}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * QuickActions - Acciones rápidas
 */
export function QuickActions({ userType = 'performer' }) {
  const navigate = useNavigate();

  const performerActions = [
    { label: 'Buscar Tareas', icon: Briefcase, action: () => navigate('/browse'), color: 'bg-blue-600 hover:bg-blue-700' },
    { label: 'Mi Perfil', icon: Users, action: () => navigate('/profile'), color: 'bg-violet-600 hover:bg-violet-700' },
    { label: 'Mis Mensajes', icon: Activity, action: () => navigate('/messages'), color: 'bg-slate-600 hover:bg-slate-700' },
  ];

  const companyActions = [
    { label: 'Publicar Tarea', icon: Briefcase, action: () => navigate('/post-task'), color: 'bg-blue-600 hover:bg-blue-700' },
    { label: 'Ver Performers', icon: Users, action: () => navigate('/performers'), color: 'bg-violet-600 hover:bg-violet-700' },
    { label: 'Mis Mensajes', icon: Activity, action: () => navigate('/messages'), color: 'bg-slate-600 hover:bg-slate-700' },
  ];

  const actions = userType === 'company' ? companyActions : performerActions;

  return (
    <Card className="border-slate-200/60 bg-gradient-to-br from-slate-50 to-white">
      <CardContent className="p-4">
        <p className="text-sm font-medium text-slate-700 mb-3">Acciones Rápidas</p>
        <div className="flex gap-2">
          {actions.map((action, index) => {
            const Icon = action.icon;
            return (
              <Button
                key={index}
                onClick={action.action}
                className={`flex-1 ${action.color} text-white`}
                size="sm"
              >
                <Icon className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">{action.label}</span>
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default {
  EarningsChart,
  TasksChart,
  ActivityTimeline,
  UpcomingDeadlines,
  PerformanceStats,
  QuickActions,
};