import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { format, differenceInDays } from "date-fns";
import { es } from "date-fns/locale";
import TaskCard from "@/components/tasks/TaskCard";
import {
  Heart,
  Search,
  Grid3X3,
  List,
  Trash2,
  BookmarkX,
  AlertTriangle,
  Clock,
  DollarSign,
  Calendar,
  Briefcase,
  Loader2,
  Users,
  Star,
  Eye,
  UserX
} from "lucide-react";

export default function MyFavorites() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('tasks');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');
  const [taskToRemove, setTaskToRemove] = useState(null);
  const [performerToRemove, setPerformerToRemove] = useState(null);
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [clearType, setClearType] = useState('tasks'); // 'tasks' o 'performers'

  // Get current user
  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (!isAuth) return null;
      return base44.auth.me();
    },
  });

  // ==================== TAREAS FAVORITAS ====================
  const { data: favoriteTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['myFavorites', user?.email],
    queryFn: () => base44.entities.FavoriteTask.filter({ user_email: user?.email }, '-created_at'),
    enabled: !!user?.email,
  });

  const { data: allTasks = [] } = useQuery({
    queryKey: ['allTasks'],
    queryFn: () => base44.entities.Task.filter({}),
    enabled: favoriteTasks.length > 0,
  });

  const favoritesWithTasks = useMemo(() => {
    return favoriteTasks.map(fav => {
      const fullTask = allTasks.find(t => t.id === fav.task_id);
      return {
        ...fav,
        task: fullTask || {
          id: fav.task_id,
          title: fav.task_title,
          payment_amount: fav.task_payment,
          deadline: fav.task_deadline,
          company_name: fav.task_company_name,
          status: 'unknown'
        }
      };
    });
  }, [favoriteTasks, allTasks]);

  // ==================== PERFORMERS FAVORITOS ====================
  const { data: favoritePerformers = [], isLoading: performersLoading } = useQuery({
    queryKey: ['favoritePerformers', user?.email],
    queryFn: () => base44.entities.FavoritePerformer.filter({ user_email: user?.email }, '-created_at'),
    enabled: !!user?.email,
  });

  const { data: allPerformers = [] } = useQuery({
    queryKey: ['allPerformersForFavorites'],
    queryFn: () => base44.entities.PerformerProfile.filter({}),
    enabled: favoritePerformers.length > 0,
  });

  const favoritesWithPerformers = useMemo(() => {
    return favoritePerformers.map(fav => {
      const fullPerformer = allPerformers.find(p => p.id === fav.performer_id);
      return {
        ...fav,
        performer: fullPerformer || {
          id: fav.performer_id,
          display_name: fav.performer_name,
          avatar_url: fav.performer_avatar,
          rating: fav.performer_rating,
          level: fav.performer_level,
          tasks_completed: fav.performer_tasks_completed
        }
      };
    });
  }, [favoritePerformers, allPerformers]);

  // ==================== MUTATIONS ====================
  const removeTaskFavoriteMutation = useMutation({
    mutationFn: async (favoriteId) => {
      await base44.entities.FavoriteTask.delete(favoriteId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myFavorites'] });
      setTaskToRemove(null);
    },
  });

  const removePerformerFavoriteMutation = useMutation({
    mutationFn: async (favoriteId) => {
      await base44.entities.FavoritePerformer.delete(favoriteId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favoritePerformers'] });
      setPerformerToRemove(null);
    },
  });

  const clearAllTasksMutation = useMutation({
    mutationFn: async () => {
      await Promise.all(favoriteTasks.map(fav => base44.entities.FavoriteTask.delete(fav.id)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myFavorites'] });
      setShowClearDialog(false);
    },
  });

  const clearAllPerformersMutation = useMutation({
    mutationFn: async () => {
      await Promise.all(favoritePerformers.map(fav => base44.entities.FavoritePerformer.delete(fav.id)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favoritePerformers'] });
      setShowClearDialog(false);
    },
  });

  // ==================== FILTRADO Y ORDENAMIENTO ====================
  const filteredTasks = useMemo(() => {
    let result = [...favoritesWithTasks];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(fav => 
        fav.task?.title?.toLowerCase().includes(query) ||
        fav.task?.company_name?.toLowerCase().includes(query) ||
        fav.task?.skills_required?.some(s => s.toLowerCase().includes(query))
      );
    }

    switch (sortBy) {
      case 'oldest':
        result.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
        break;
      case 'deadline':
        result.sort((a, b) => new Date(a.task?.deadline || '2099-12-31') - new Date(b.task?.deadline || '2099-12-31'));
        break;
      case 'payment_high':
        result.sort((a, b) => (b.task?.payment_amount || 0) - (a.task?.payment_amount || 0));
        break;
      case 'payment_low':
        result.sort((a, b) => (a.task?.payment_amount || 0) - (b.task?.payment_amount || 0));
        break;
      case 'newest':
      default:
        result.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        break;
    }

    return result;
  }, [favoritesWithTasks, searchQuery, sortBy]);

  const filteredPerformers = useMemo(() => {
    let result = [...favoritesWithPerformers];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(fav => 
        fav.performer?.display_name?.toLowerCase().includes(query) ||
        fav.performer?.bio?.toLowerCase().includes(query) ||
        fav.performer?.skills?.some(s => s.toLowerCase().includes(query))
      );
    }

    switch (sortBy) {
      case 'oldest':
        result.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
        break;
      case 'rating':
        result.sort((a, b) => (b.performer?.rating || 0) - (a.performer?.rating || 0));
        break;
      case 'tasks':
        result.sort((a, b) => (b.performer?.tasks_completed || 0) - (a.performer?.tasks_completed || 0));
        break;
      case 'newest':
      default:
        result.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        break;
    }

    return result;
  }, [favoritesWithPerformers, searchQuery, sortBy]);

  // ==================== STATS ====================
  const taskStats = useMemo(() => {
    const now = new Date();
    return {
      total: favoriteTasks.length,
      totalValue: favoritesWithTasks.reduce((sum, f) => sum + (f.task?.payment_amount || 0), 0),
      expiringSoon: favoritesWithTasks.filter(f => {
        if (!f.task?.deadline) return false;
        const days = differenceInDays(new Date(f.task.deadline), now);
        return days >= 0 && days <= 3;
      }).length,
      unavailable: favoritesWithTasks.filter(f => f.task?.status !== 'open').length
    };
  }, [favoriteTasks, favoritesWithTasks]);

  const performerStats = useMemo(() => {
    return {
      total: favoritePerformers.length,
      avgRating: favoritePerformers.length > 0 
        ? (favoritesWithPerformers.reduce((sum, f) => sum + (f.performer?.rating || 0), 0) / favoritePerformers.length).toFixed(1)
        : '0.0',
      topRated: favoritesWithPerformers.filter(f => (f.performer?.rating || 0) >= 4.5).length,
      experienced: favoritesWithPerformers.filter(f => (f.performer?.tasks_completed || 0) >= 5).length
    };
  }, [favoritePerformers, favoritesWithPerformers]);

  // Format date safely
  const formatDate = (dateString) => {
    if (!dateString) return 'Fecha no disponible';
    try {
      return format(new Date(dateString), "d 'de' MMMM, yyyy", { locale: es });
    } catch {
      return 'Fecha inválida';
    }
  };

  // Loading state
  if (userLoading || tasksLoading || performersLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-64 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Heart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión para ver tus favoritos</h2>
        <p className="text-slate-600 mb-6">Guarda tareas y performers para revisarlos después</p>
        <Button onClick={() => navigate('/login')}>
          Iniciar Sesión
        </Button>
      </div>
    );
  }

  const currentStats = activeTab === 'tasks' ? taskStats : performerStats;
  const currentList = activeTab === 'tasks' ? filteredTasks : filteredPerformers;
  const totalFavorites = favoriteTasks.length + favoritePerformers.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <Heart className="w-8 h-8 text-red-500 fill-red-500" />
            Mis Favoritos
          </h1>
          <p className="mt-1 text-slate-600">
            {totalFavorites} elementos guardados
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
        <TabsList className="bg-slate-100 p-1">
          <TabsTrigger value="tasks" className="gap-2 data-[state=active]:bg-white">
            <Briefcase className="w-4 h-4" />
            Tareas
            {favoriteTasks.length > 0 && (
              <Badge variant="secondary" className="ml-1 bg-blue-100 text-blue-700">
                {favoriteTasks.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="performers" className="gap-2 data-[state=active]:bg-white">
            <Users className="w-4 h-4" />
            Performers
            {favoritePerformers.length > 0 && (
              <Badge variant="secondary" className="ml-1 bg-violet-100 text-violet-700">
                {favoritePerformers.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ==================== TAB: TAREAS ==================== */}
        <TabsContent value="tasks" className="mt-6">
          {/* Stats */}
          {favoriteTasks.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <Card className="border-slate-200/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-red-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{taskStats.total}</p>
                      <p className="text-xs text-slate-500">Guardadas</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <DollarSign className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">${taskStats.totalValue.toLocaleString()}</p>
                      <p className="text-xs text-slate-500">Valor Total</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{taskStats.expiringSoon}</p>
                      <p className="text-xs text-slate-500">Por Vencer</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-slate-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{taskStats.unavailable}</p>
                      <p className="text-xs text-slate-500">No Disponibles</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Alert for expiring tasks */}
          {taskStats.expiringSoon > 0 && (
            <Card className="border-amber-200 bg-amber-50 mb-6">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <div>
                    <p className="font-medium text-amber-800">
                      {taskStats.expiringSoon} {taskStats.expiringSoon === 1 ? 'tarea vence' : 'tareas vencen'} pronto
                    </p>
                    <p className="text-sm text-amber-600">Revísalas antes de que cierren</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-amber-300 text-amber-700 hover:bg-amber-100"
                  onClick={() => setSortBy('deadline')}
                >
                  Ver Urgentes
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Filters */}
          {favoriteTasks.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Buscar tareas favoritas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Más recientes</SelectItem>
                  <SelectItem value="oldest">Más antiguos</SelectItem>
                  <SelectItem value="deadline">Fecha límite</SelectItem>
                  <SelectItem value="payment_high">Mayor pago</SelectItem>
                  <SelectItem value="payment_low">Menor pago</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="icon"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="icon"
                  onClick={() => setViewMode('list')}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
              <Button
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => {
                  setClearType('tasks');
                  setShowClearDialog(true);
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Limpiar
              </Button>
            </div>
          )}

          {/* Tasks List */}
          {favoriteTasks.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/60">
              <Briefcase className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">No tienes tareas favoritas</h3>
              <p className="text-slate-600 mb-6 max-w-md mx-auto">
                Guarda tareas que te interesen para revisarlas después
              </p>
              <Button onClick={() => navigate('/browse')}>
                <Briefcase className="w-4 h-4 mr-2" />
                Explorar Tareas
              </Button>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/60">
              <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin resultados</h3>
              <p className="text-slate-600 mb-4">No se encontraron tareas con "{searchQuery}"</p>
              <Button variant="outline" onClick={() => setSearchQuery('')}>
                Limpiar Búsqueda
              </Button>
            </div>
          ) : (
            <div className={`grid gap-6 ${viewMode === 'grid' ? 'md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
              {filteredTasks.map(favorite => (
                <div key={favorite.id} className="relative">
                  {favorite.task?.deadline && differenceInDays(new Date(favorite.task.deadline), new Date()) <= 3 && differenceInDays(new Date(favorite.task.deadline), new Date()) >= 0 && (
                    <Badge className="absolute top-2 left-2 z-10 bg-amber-500 text-white">
                      <Clock className="w-3 h-3 mr-1" />
                      Vence Pronto
                    </Badge>
                  )}

                  {favorite.task?.status && favorite.task.status !== 'open' && favorite.task.status !== 'unknown' && (
                    <div className="absolute inset-0 bg-slate-900/60 rounded-2xl z-20 flex items-center justify-center">
                      <div className="text-center text-white">
                        <p className="font-medium mb-2">Tarea No Disponible</p>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setTaskToRemove(favorite)}
                        >
                          <BookmarkX className="w-4 h-4 mr-1" />
                          Eliminar
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  <TaskCard
                    task={favorite.task}
                    compact={viewMode === 'list'}
                    isFavorite={true}
                    onToggleFavorite={() => setTaskToRemove(favorite)}
                    showFavoriteButton={true}
                  />

                  <p className="text-xs text-slate-500 mt-2 text-center">
                    Guardado {formatDate(favorite.created_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ==================== TAB: PERFORMERS ==================== */}
        <TabsContent value="performers" className="mt-6">
          {/* Stats */}
          {favoritePerformers.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <Card className="border-slate-200/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-violet-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{performerStats.total}</p>
                      <p className="text-xs text-slate-500">Guardados</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                      <Star className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{performerStats.avgRating}</p>
                      <p className="text-xs text-slate-500">Rating Promedio</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                      <Star className="w-5 h-5 text-green-600 fill-green-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{performerStats.topRated}</p>
                      <p className="text-xs text-slate-500">Top Rated (4.5+)</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Briefcase className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{performerStats.experienced}</p>
                      <p className="text-xs text-slate-500">Experimentados (5+)</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Filters */}
          {favoritePerformers.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Buscar performers favoritos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Más recientes</SelectItem>
                  <SelectItem value="oldest">Más antiguos</SelectItem>
                  <SelectItem value="rating">Mejor rating</SelectItem>
                  <SelectItem value="tasks">Más tareas</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => {
                  setClearType('performers');
                  setShowClearDialog(true);
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Limpiar
              </Button>
            </div>
          )}

          {/* Performers List */}
          {favoritePerformers.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/60">
              <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">No tienes performers favoritos</h3>
              <p className="text-slate-600 mb-6 max-w-md mx-auto">
                Guarda performers para contactarlos fácilmente después
              </p>
              <Button onClick={() => navigate('/performers')}>
                <Users className="w-4 h-4 mr-2" />
                Explorar Performers
              </Button>
            </div>
          ) : filteredPerformers.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/60">
              <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin resultados</h3>
              <p className="text-slate-600 mb-4">No se encontraron performers con "{searchQuery}"</p>
              <Button variant="outline" onClick={() => setSearchQuery('')}>
                Limpiar Búsqueda
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPerformers.map(favorite => (
                <Card 
                  key={favorite.id} 
                  className="border-slate-200/60 hover:shadow-lg transition-all group relative"
                >
                  {/* Botón eliminar */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPerformerToRemove(favorite);
                    }}
                    className="absolute top-4 right-4 z-10 p-2 rounded-full bg-red-100 text-red-500 hover:bg-red-200 transition-all"
                  >
                    <Heart className="w-5 h-5 fill-red-500" />
                  </button>

                  <CardContent className="p-6">
                    {/* Header */}
                    <div className="flex items-start gap-4 pr-10">
                      <Avatar className="w-16 h-16 rounded-xl border-2 border-slate-100">
                        <AvatarImage src={favorite.performer?.avatar_url} />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white rounded-xl text-lg font-semibold">
                          {favorite.performer?.display_name?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                          {favorite.performer?.display_name}
                        </h3>
                        <p className="text-sm text-slate-500 capitalize">
                          {favorite.performer?.student_status?.replace(/_/g, ' ') || 'Performer'}
                        </p>
                        <div className="flex items-center gap-3 mt-1">
                          {(favorite.performer?.rating || 0) > 0 && (
                            <span className="flex items-center gap-1 text-sm">
                              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                              <span className="font-medium">{favorite.performer?.rating?.toFixed(1)}</span>
                            </span>
                          )}
                          <span className="text-sm text-slate-500">
                            Nivel {favorite.performer?.level || 1}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Skills */}
                    {favorite.performer?.skills?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {favorite.performer.skills.slice(0, 4).map((skill, i) => (
                          <Badge key={i} variant="secondary" className="bg-slate-100 text-slate-600 text-xs">
                            {skill}
                          </Badge>
                        ))}
                        {favorite.performer.skills.length > 4 && (
                          <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-xs">
                            +{favorite.performer.skills.length - 4}
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Stats */}
                    <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 text-center">
                      <div>
                        <p className="text-lg font-semibold text-slate-900">{favorite.performer?.tasks_completed || 0}</p>
                        <p className="text-xs text-slate-500">Tareas</p>
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-emerald-600">${favorite.performer?.total_earned || 0}</p>
                        <p className="text-xs text-slate-500">Ganado</p>
                      </div>
                    </div>

                    {/* Action */}
                    <Button 
                      variant="outline" 
                      className="w-full mt-4"
                      onClick={() => navigate(`/performer/${favorite.performer_id}`)}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      Ver Perfil
                    </Button>

                    <p className="text-xs text-slate-500 mt-3 text-center">
                      Guardado {formatDate(favorite.created_at)}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Remove Task Dialog */}
      <AlertDialog open={!!taskToRemove} onOpenChange={() => setTaskToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar de favoritos?</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que quieres eliminar "{taskToRemove?.task?.title || taskToRemove?.task_title}" de tus favoritos?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => removeTaskFavoriteMutation.mutate(taskToRemove?.id)}
              disabled={removeTaskFavoriteMutation.isPending}
            >
              {removeTaskFavoriteMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <BookmarkX className="w-4 h-4 mr-2" />
              )}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove Performer Dialog */}
      <AlertDialog open={!!performerToRemove} onOpenChange={() => setPerformerToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar de favoritos?</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que quieres eliminar a "{performerToRemove?.performer?.display_name || performerToRemove?.performer_name}" de tus favoritos?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => removePerformerFavoriteMutation.mutate(performerToRemove?.id)}
              disabled={removePerformerFavoriteMutation.isPending}
            >
              {removePerformerFavoriteMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <UserX className="w-4 h-4 mr-2" />
              )}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear All Dialog */}
      <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Limpiar todos los {clearType === 'tasks' ? 'tareas' : 'performers'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que quieres eliminar {clearType === 'tasks' ? `las ${favoriteTasks.length} tareas` : `los ${favoritePerformers.length} performers`} de tus favoritos? 
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => clearType === 'tasks' ? clearAllTasksMutation.mutate() : clearAllPerformersMutation.mutate()}
              disabled={clearAllTasksMutation.isPending || clearAllPerformersMutation.isPending}
            >
              {(clearAllTasksMutation.isPending || clearAllPerformersMutation.isPending) ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Eliminando...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar Todo
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}