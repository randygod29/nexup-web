import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import TaskCard from "@/components/tasks/TaskCard";
import TaskFilters from "@/components/tasks/TaskFilters";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Briefcase,
  Zap,
  Clock,
  TrendingUp,
  Grid3X3,
  List,
  Heart,
  Search,
  X,
} from "lucide-react";
import { CATEGORIES } from "@/utils/categories";

export default function BrowseTasks() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    sortBy: 'newest',
    skills: [],
    minPayment: 0,
    maxPayment: 0,
    maxHours: 100,
    showNda: true,
    publicOnly: false,
    pricingType: 'all',
  });
  const [viewMode, setViewMode] = useState('grid');

  // Usuario actual
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) return base44.auth.me();
      return null;
    },
  });

  // Tareas abiertas
  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.filter({ status: 'open' }, '-created_date'),
  });

  // Favoritos del usuario
  const { data: favorites = [] } = useQuery({
    queryKey: ['myFavorites', user?.email],
    queryFn: () => base44.entities.FavoriteTask.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  // Set de IDs de favoritos para busqueda rapida
  const favoriteIds = useMemo(() => {
    return new Set(favorites.map(f => f.task_id));
  }, [favorites]);

  // Agregar favorito
  const addFavoriteMutation = useMutation({
    mutationFn: async (task) => {
      return base44.entities.FavoriteTask.create({
        user_email: user.email,
        task_id: task.id,
        task_title: task.title,
        task_payment: task.payment_amount,
        task_deadline: task.deadline,
        task_company_name: task.company_name,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myFavorites'] });
    },
  });

  // Eliminar favorito
  const removeFavoriteMutation = useMutation({
    mutationFn: async (taskId) => {
      const favorite = favorites.find(f => f.task_id === taskId);
      if (favorite) {
        return base44.entities.FavoriteTask.delete(favorite.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myFavorites'] });
    },
  });

  // Toggle favorito
  const handleToggleFavorite = (task) => {
    if (!user) {
      base44.auth.redirectToLogin();
      return;
    }

    if (favoriteIds.has(task.id)) {
      removeFavoriteMutation.mutate(task.id);
    } else {
      addFavoriteMutation.mutate(task);
    }
  };

  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(task =>
        task.title?.toLowerCase().includes(searchLower) ||
        task.description?.toLowerCase().includes(searchLower) ||
        task.skills_required?.some(skill => skill.toLowerCase().includes(searchLower))
      );
    }

    // Category filter
    if (filters.category && filters.category !== 'all') {
      result = result.filter(task => task.category === filters.category);
    }

    // Skills filter
    if (filters.skills?.length > 0) {
      result = result.filter(task =>
        filters.skills.some(skill =>
          task.skills_required?.some(s => s.toLowerCase().includes(skill.toLowerCase()))
        )
      );
    }

    // Payment filter
    if (filters.minPayment > 0) {
      result = result.filter(task => task.payment_amount >= filters.minPayment);
    }
    if (filters.maxPayment > 0) {
      result = result.filter(task => task.payment_amount <= filters.maxPayment);
    }

    // Hours filter
    if (filters.maxHours < 100) {
      result = result.filter(task => task.estimated_hours <= filters.maxHours);
    }

    // NDA filter
    if (!filters.showNda) {
      result = result.filter(task => !task.requires_nda);
    }

    // Public only
    if (filters.publicOnly) {
      result = result.filter(task => task.confidentiality_level === 'public');
    }

    // Pricing type filter
    if (filters.pricingType && filters.pricingType !== 'all') {
      result = result.filter(task => task.pricing_type === filters.pricingType);
    }

    // Sorting
    switch (filters.sortBy) {
      case 'payment_high':
        result.sort((a, b) => (b.payment_amount || 0) - (a.payment_amount || 0));
        break;
      case 'payment_low':
        result.sort((a, b) => (a.payment_amount || 0) - (b.payment_amount || 0));
        break;
      case 'deadline':
        result.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
        break;
      case 'hours_low':
        result.sort((a, b) => (a.estimated_hours || 0) - (b.estimated_hours || 0));
        break;
      default:
        result.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    }

    // Boost featured/urgent to top
    result.sort((a, b) => {
      if (a.boost_level === 'urgent' && b.boost_level !== 'urgent') return -1;
      if (b.boost_level === 'urgent' && a.boost_level !== 'urgent') return 1;
      if (a.boost_level === 'featured' && b.boost_level !== 'featured' && b.boost_level !== 'urgent') return -1;
      if (b.boost_level === 'featured' && a.boost_level !== 'featured' && a.boost_level !== 'urgent') return 1;
      return 0;
    });

    return result;
  }, [tasks, filters]);

  const resetFilters = () => {
    setFilters({
      search: '',
      category: 'all',
      sortBy: 'newest',
      skills: [],
      minPayment: 0,
      maxPayment: 0,
      maxHours: 100,
      showNda: true,
      publicOnly: false,
      pricingType: 'all',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Buscar Tareas</h1>
          <p className="mt-2 text-slate-600">
            Encuentra la tarea perfecta para tus habilidades
          </p>
        </div>
        {user && favorites.length > 0 && (
          <Link to="/favorites">
            <Button variant="outline" className="gap-2">
              <Heart className="w-4 h-4 text-red-500 fill-red-500" />
              Mis Favoritos
              <Badge className="bg-red-100 text-red-700 ml-1">
                {favorites.length}
              </Badge>
            </Button>
          </Link>
        )}
      </div>

      {/* Hero Search Bar */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <Input
          placeholder="Buscar por título, descripción o habilidades..."
          value={filters.search || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          className="pl-12 h-14 bg-white border-slate-200 rounded-2xl text-base shadow-sm focus:shadow-md transition-shadow"
        />
        {filters.search && (
          <button
            onClick={() => setFilters(prev => ({ ...prev, search: '' }))}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{tasks.length}</p>
            <p className="text-xs text-slate-500">Tareas Abiertas</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
            <Zap className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">
              {tasks.filter(t => t.boost_level === 'urgent').length}
            </p>
            <p className="text-xs text-slate-500">Urgentes</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">
              ${tasks.reduce((sum, t) => sum + (t.payment_amount || 0), 0).toLocaleString()}
            </p>
            <p className="text-xs text-slate-500">Valor Total</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
            <Clock className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">
              {tasks.filter(t => (t.estimated_hours || 0) <= 5).length}
            </p>
            <p className="text-xs text-slate-500">{`Tareas R\u00e1pidas (\u22645h)`}</p>
          </div>
        </div>
      </div>

      {/* Category Quick-Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
        <button
          onClick={() => setFilters(prev => ({ ...prev, category: 'all' }))}
          className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-all ${
            filters.category === 'all'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-600'
          }`}
        >
          📋 Todas
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat.value}
            onClick={() => setFilters(prev => ({ ...prev, category: cat.value }))}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-all whitespace-nowrap ${
              filters.category === cat.value
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-600'
            }`}
          >
            {cat.icon} {cat.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/60 p-4 mb-4">
        <TaskFilters
          filters={filters}
          onFilterChange={setFilters}
          onReset={resetFilters}
        />
      </div>

      {/* Active Filter Chips */}
      {(() => {
        const chips = [];
        if (filters.category && filters.category !== 'all') {
          const cat = CATEGORIES.find(c => c.value === filters.category);
          chips.push({ key: 'category', label: cat ? `${cat.icon} ${cat.label}` : filters.category });
        }
        if (filters.pricingType && filters.pricingType !== 'all') {
          chips.push({ key: 'pricingType', label: filters.pricingType === 'fixed' ? '💰 Precio fijo' : '⏱ Por horas' });
        }
        if (filters.minPayment > 0) chips.push({ key: 'minPayment', label: `Desde $${filters.minPayment}` });
        if (filters.maxPayment > 0) chips.push({ key: 'maxPayment', label: `Hasta $${filters.maxPayment}` });
        if (filters.maxHours < 100) chips.push({ key: 'maxHours', label: `≤${filters.maxHours}h` });
        if (filters.skills?.length > 0) filters.skills.forEach(s => chips.push({ key: `skill:${s}`, label: s, skillName: s }));
        if (!filters.showNda) chips.push({ key: 'showNda', label: 'Sin NDA' });
        if (filters.publicOnly) chips.push({ key: 'publicOnly', label: 'Solo públicas' });
        if (chips.length === 0) return null;
        return (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-xs text-slate-500 font-medium">Filtros activos:</span>
            {chips.map(chip => (
              <button
                key={chip.key}
                onClick={() => {
                  if (chip.key === 'category') setFilters(p => ({ ...p, category: 'all' }));
                  else if (chip.key === 'pricingType') setFilters(p => ({ ...p, pricingType: 'all' }));
                  else if (chip.key === 'minPayment') setFilters(p => ({ ...p, minPayment: 0 }));
                  else if (chip.key === 'maxPayment') setFilters(p => ({ ...p, maxPayment: 0 }));
                  else if (chip.key === 'maxHours') setFilters(p => ({ ...p, maxHours: 100 }));
                  else if (chip.key === 'showNda') setFilters(p => ({ ...p, showNda: true }));
                  else if (chip.key === 'publicOnly') setFilters(p => ({ ...p, publicOnly: false }));
                  else if (chip.skillName) setFilters(p => ({ ...p, skills: p.skills.filter(s => s !== chip.skillName) }));
                }}
                className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-sm hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors group"
              >
                {chip.label}
                <X className="w-3 h-3 opacity-60 group-hover:opacity-100" />
              </button>
            ))}
            <button
              onClick={resetFilters}
              className="text-xs text-slate-400 hover:text-red-500 transition-colors underline underline-offset-2"
            >
              Limpiar todo
            </button>
          </div>
        );
      })()}

      {/* Results Header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-slate-600">
          {filters.search ? (
            <>
              <span className="font-semibold text-slate-900">{filteredTasks.length}</span> resultados para{' '}
              <span className="font-semibold text-blue-600">"{filters.search}"</span>
            </>
          ) : (
            <><span className="font-semibold text-slate-900">{filteredTasks.length}</span> tareas encontradas</>
          )}
        </p>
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
      </div>

      {/* Task Grid/List */}
      {isLoading ? (
        <div className={`grid gap-6 ${viewMode === 'grid' ? 'md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <div className="flex items-start gap-4">
                <Skeleton className="w-12 h-12 rounded-xl" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-5 w-full" />
                </div>
              </div>
              <Skeleton className="h-12 w-full mt-4" />
              <div className="flex gap-2 mt-4">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <div className="flex gap-4 mt-4 pt-4 border-t">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/60">
          <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No se encontraron tareas</h3>
          <p className="text-slate-600 mb-4">
            Intenta ajustar los filtros o vuelve m\u00e1s tarde
          </p>
          <Button variant="outline" onClick={resetFilters}>
            Limpiar Filtros
          </Button>
        </div>
      ) : (
        <div className={`grid gap-6 ${viewMode === 'grid' ? 'md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {filteredTasks.map(task => (
            <TaskCard 
              key={task.id} 
              task={task} 
              compact={viewMode === 'list'}
              isFavorite={favoriteIds.has(task.id)}
              onToggleFavorite={handleToggleFavorite}
              showFavoriteButton={true}
            />
          ))}
        </div>
      )}
    </div>
  );
}