import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Search,
  Star,
  Briefcase,
  Award,
  TrendingUp,
  Filter,
  Users,
  CheckCircle,
  Clock,
  Send,
  Heart,
  GraduationCap,
  MapPin,
  Loader2,
  ChevronDown,
  ChevronUp,
  X,
  SlidersHorizontal,
  Globe,
  Sparkles,
  Shield,
} from "lucide-react";

const skillOptions = [
  "JavaScript", "Python", "React", "Node.js", "TypeScript", "Java", "C++",
  "Data Analysis", "Machine Learning", "UI/UX Design", "Figma", "Adobe Suite",
  "Content Writing", "Copywriting", "SEO", "Social Media", "Video Editing",
  "Translation", "Research", "Excel", "SQL", "AWS", "Docker"
];

const studentStatuses = {
  student: { label: "Estudiante", color: "bg-blue-100 text-blue-700" },
  intern: { label: "Practicante", color: "bg-purple-100 text-purple-700" },
  trainee: { label: "Trainee", color: "bg-cyan-100 text-cyan-700" },
  graduate: { label: "Recién Graduado", color: "bg-green-100 text-green-700" },
  professional: { label: "Profesional", color: "bg-amber-100 text-amber-700" },
};

export default function BrowsePerformers() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('all');
  const [sortBy, setSortBy] = useState('rating');
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [selectedPerformer, setSelectedPerformer] = useState(null);
  const [selectedTaskForInvite, setSelectedTaskForInvite] = useState('');
  
  // Filtros avanzados
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [minLevel, setMinLevel] = useState(0);
  const [minTasksCompleted, setMinTasksCompleted] = useState(0);
  const [studentStatusFilter, setStudentStatusFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('');

  // Get current user
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  // Get user's company for invitations
  const { data: companies = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  const company = companies[0];

  // Get company's open tasks for invitation
  const { data: companyTasks = [] } = useQuery({
    queryKey: ['companyOpenTasks', company?.id],
    queryFn: () => base44.entities.Task.filter({ company_id: company?.id, status: 'open' }),
    enabled: !!company?.id,
  });

  // Get all performers
  const { data: performers = [], isLoading } = useQuery({
    queryKey: ['allPerformers'],
    queryFn: () => base44.entities.PerformerProfile.filter({}, '-rating'),
  });

  // Get user's favorite performers
  const { data: favoritePerformers = [] } = useQuery({
    queryKey: ['favoritePerformers', user?.email],
    queryFn: () => base44.entities.FavoritePerformer.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: async (performer) => {
      const existing = favoritePerformers.find(f => f.performer_id === performer.id);
      if (existing) {
        await base44.entities.FavoritePerformer.delete(existing.id);
      } else {
        await base44.entities.FavoritePerformer.create({
          user_email: user.email,
          performer_id: performer.id,
          performer_email: performer.user_email,
          performer_name: performer.display_name,
          performer_avatar: performer.avatar_url,
          performer_rating: performer.rating || 0,
          performer_level: performer.level || 1,
          performer_tasks_completed: performer.tasks_completed || 0,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favoritePerformers'] });
    },
  });

  // Send invitation mutation
  const sendInvitationMutation = useMutation({
    mutationFn: async ({ performer, taskId }) => {
      const task = companyTasks.find(t => t.id === taskId);
      
      // Verificar si ya existe una invitación pendiente
      const existingInvitations = await base44.entities.TaskInvitation.filter({
        task_id: taskId,
        performer_email: performer.user_email,
        status: 'pending'
      });
      
      if (existingInvitations.length > 0) {
        throw new Error('Ya existe una invitación pendiente para este performer en esta tarea');
      }
      
      // Crear la invitación
      await base44.entities.TaskInvitation.create({
        task_id: taskId,
        task_title: task?.title,
        performer_email: performer.user_email,
        performer_id: performer.id,
        performer_name: performer.display_name,
        company_id: company.id,
        company_name: company.name,
        company_email: user.email,
        status: 'pending',
        message: `Te invitamos a participar en nuestra tarea "${task?.title}"`,
        payment_amount: task?.payment_amount,
      });
      
      // Crear notificación para el performer
      await base44.entities.Notification.create({
        user_email: performer.user_email,
        type: 'task_invitation',
        title: '¡Nueva invitación!',
        message: `${company.name} te ha invitado a participar en "${task?.title}"`,
        link: '/invitations',
        read: false,
        task_id: taskId,
        task_title: task?.title,
        from_user_email: user.email,
        from_user_name: company.name,
      });
    },
    onSuccess: () => {
      setShowInviteDialog(false);
      setSelectedTaskForInvite('');
      setSelectedPerformer(null);
      // Podrías agregar un toast de éxito aquí
    },
    onError: (error) => {
      console.error('Error enviando invitación:', error);
      // Podrías agregar un toast de error aquí
    },
  });

  // Check if performer is favorite
  const isFavoritePerformer = (performerId) => {
    return favoritePerformers.some(f => f.performer_id === performerId);
  };

  // Filter and sort performers
  const filteredPerformers = useMemo(() => {
    let result = [...performers];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.display_name?.toLowerCase().includes(query) ||
        p.bio?.toLowerCase().includes(query) ||
        p.skills?.some(s => s.toLowerCase().includes(query))
      );
    }

    // Skill filter
    if (selectedSkill && selectedSkill !== 'all') {
      result = result.filter(p =>
        p.skills?.some(s => s.toLowerCase().includes(selectedSkill.toLowerCase()))
      );
    }

    // Rating filter
    if (minRating > 0) {
      result = result.filter(p => (p.rating || 0) >= minRating);
    }

    // Level filter
    if (minLevel > 0) {
      result = result.filter(p => (p.level || 1) >= minLevel);
    }

    // Tasks completed filter
    if (minTasksCompleted > 0) {
      result = result.filter(p => (p.tasks_completed || 0) >= minTasksCompleted);
    }

    // Student status filter
    if (studentStatusFilter && studentStatusFilter !== 'all') {
      result = result.filter(p => p.student_status === studentStatusFilter);
    }

    // Availability filter
    if (availabilityFilter && availabilityFilter !== 'all') {
      result = result.filter(p => p.availability === availabilityFilter);
    }

    // Location filter
    if (locationFilter) {
      const locQuery = locationFilter.toLowerCase();
      result = result.filter(p => 
        p.location?.toLowerCase().includes(locQuery) ||
        p.timezone?.toLowerCase().includes(locQuery)
      );
    }

    // Sort
    switch (sortBy) {
      case 'rating':
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'tasks':
        result.sort((a, b) => (b.tasks_completed || 0) - (a.tasks_completed || 0));
        break;
      case 'level':
        result.sort((a, b) => (b.level || 1) - (a.level || 1));
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
        break;
      case 'earnings':
        result.sort((a, b) => (b.total_earned || 0) - (a.total_earned || 0));
        break;
      case 'name':
        result.sort((a, b) => (a.display_name || '').localeCompare(b.display_name || ''));
        break;
    }

    return result;
  }, [performers, searchQuery, selectedSkill, sortBy, minRating, minLevel, minTasksCompleted, studentStatusFilter, availabilityFilter, locationFilter]);

  // Count active filters
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (minRating > 0) count++;
    if (minLevel > 0) count++;
    if (minTasksCompleted > 0) count++;
    if (studentStatusFilter !== 'all') count++;
    if (availabilityFilter !== 'all') count++;
    if (locationFilter) count++;
    return count;
  }, [minRating, minLevel, minTasksCompleted, studentStatusFilter, availabilityFilter, locationFilter]);

  // Clear all filters
  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedSkill('all');
    setSortBy('rating');
    setMinRating(0);
    setMinLevel(0);
    setMinTasksCompleted(0);
    setStudentStatusFilter('all');
    setAvailabilityFilter('all');
    setLocationFilter('');
  };

  // Stats
  const totalPerformers = performers.length;
  const topRated = performers.filter(p => (p.rating || 0) >= 4.5).length;
  const experienced = performers.filter(p => (p.tasks_completed || 0) >= 10).length;
  const totalFavorites = favoritePerformers.length;

  const handleInvite = (performer) => {
    setSelectedPerformer(performer);
    setShowInviteDialog(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Buscar Performers</h1>
        <p className="mt-2 text-slate-600">
          Encuentra el talento perfecto para tus micro-tareas
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
            <Users className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{totalPerformers}</p>
            <p className="text-xs text-slate-500">Performers</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
            <Star className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{topRated}</p>
            <p className="text-xs text-slate-500">Top Rated (4.5+)</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
            <Award className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{experienced}</p>
            <p className="text-xs text-slate-500">Experimentados</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
            <Heart className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{totalFavorites}</p>
            <p className="text-xs text-slate-500">Mis Favoritos</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6 mb-8">
        {/* Filtros principales */}
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Buscar por nombre, habilidad o bio..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 bg-slate-50 border-slate-200"
            />
          </div>

          {/* Skill Filter */}
          <Select value={selectedSkill} onValueChange={setSelectedSkill}>
            <SelectTrigger className="w-full md:w-[200px] h-12">
              <Filter className="w-4 h-4 mr-2 text-slate-400" />
              <SelectValue placeholder="Habilidad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las habilidades</SelectItem>
              {skillOptions.map(skill => (
                <SelectItem key={skill} value={skill}>{skill}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort */}
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full md:w-[180px] h-12">
              <TrendingUp className="w-4 h-4 mr-2 text-slate-400" />
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rating">Mayor Rating</SelectItem>
              <SelectItem value="tasks">Más Tareas</SelectItem>
              <SelectItem value="level">Mayor Nivel</SelectItem>
              <SelectItem value="earnings">Más Ganancias</SelectItem>
              <SelectItem value="newest">Más Recientes</SelectItem>
              <SelectItem value="name">Nombre A-Z</SelectItem>
            </SelectContent>
          </Select>

          {/* Toggle Advanced Filters */}
          <Button
            variant={showAdvancedFilters ? "default" : "outline"}
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className="h-12 gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filtros
            {activeFiltersCount > 0 && (
              <Badge className="bg-blue-600 text-white ml-1">
                {activeFiltersCount}
              </Badge>
            )}
            {showAdvancedFilters ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* Filtros avanzados colapsables */}
        <Collapsible open={showAdvancedFilters} onOpenChange={setShowAdvancedFilters}>
          <CollapsibleContent className="mt-6 pt-6 border-t border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Rating mínimo con Slider */}
              <div className="space-y-4">
                <Label className="flex items-center justify-between text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500" />
                    Rating Mínimo
                  </span>
                  <span className="text-amber-600 font-semibold">
                    {minRating > 0 ? `${minRating}+ â` : 'Cualquiera'}
                  </span>
                </Label>
                <Slider
                  value={[minRating]}
                  onValueChange={([value]) => setMinRating(value)}
                  max={5}
                  step={0.5}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>0</span>
                  <span>2.5</span>
                  <span>5</span>
                </div>
              </div>

              {/* Nivel mínimo con Slider */}
              <div className="space-y-4">
                <Label className="flex items-center justify-between text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-violet-500" />
                    Nivel Mínimo
                  </span>
                  <span className="text-violet-600 font-semibold">
                    {minLevel > 0 ? `Nivel ${minLevel}+` : 'Cualquiera'}
                  </span>
                </Label>
                <Slider
                  value={[minLevel]}
                  onValueChange={([value]) => setMinLevel(value)}
                  max={50}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>1</span>
                  <span>25</span>
                  <span>50</span>
                </div>
              </div>

              {/* Tareas completadas mínimas con Slider */}
              <div className="space-y-4">
                <Label className="flex items-center justify-between text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    Tareas Completadas
                  </span>
                  <span className="text-green-600 font-semibold">
                    {minTasksCompleted > 0 ? `${minTasksCompleted}+` : 'Cualquiera'}
                  </span>
                </Label>
                <Slider
                  value={[minTasksCompleted]}
                  onValueChange={([value]) => setMinTasksCompleted(value)}
                  max={100}
                  step={5}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>0</span>
                  <span>50</span>
                  <span>100+</span>
                </div>
              </div>

              {/* Status de estudiante */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <GraduationCap className="w-4 h-4 text-blue-500" />
                  Tipo de Perfil
                </Label>
                <Select value={studentStatusFilter} onValueChange={setStudentStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos los perfiles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los perfiles</SelectItem>
                    <SelectItem value="student">Estudiante</SelectItem>
                    <SelectItem value="intern">Practicante</SelectItem>
                    <SelectItem value="trainee">Trainee</SelectItem>
                    <SelectItem value="graduate">Recién Graduado</SelectItem>
                    <SelectItem value="professional">Profesional</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Disponibilidad */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Clock className="w-4 h-4 text-emerald-500" />
                  Disponibilidad
                </Label>
                <Select value={availabilityFilter} onValueChange={setAvailabilityFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Cualquier disponibilidad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Cualquier disponibilidad</SelectItem>
                    <SelectItem value="full_time">Tiempo completo</SelectItem>
                    <SelectItem value="part_time">Medio tiempo</SelectItem>
                    <SelectItem value="weekends">Fines de semana</SelectItem>
                    <SelectItem value="flexible">Flexible</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Ubicación */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Globe className="w-4 h-4 text-cyan-500" />
                  Ubicación / Zona Horaria
                </Label>
                <Input
                  placeholder="Ej: México, GMT-6, CDMX..."
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="h-10"
                />
              </div>
            </div>

            {/* Botón limpiar filtros */}
            {activeFiltersCount > 0 && (
              <div className="mt-6 flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAllFilters}
                  className="text-slate-500 hover:text-slate-700"
                >
                  <X className="w-4 h-4 mr-2" />
                  Limpiar todos los filtros
                </Button>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* Results */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-slate-600">
            <span className="font-semibold text-slate-900">{filteredPerformers.length}</span> performers encontrados
            {activeFiltersCount > 0 && (
              <span className="text-slate-400 ml-2">
                ({activeFiltersCount} filtro{activeFiltersCount !== 1 ? 's' : ''} activo{activeFiltersCount !== 1 ? 's' : ''})
              </span>
            )}
          </p>
        </div>
        {favoritePerformers.length > 0 && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => navigate('/my-favorites')}
            className="gap-2"
          >
            <Heart className="w-4 h-4 text-red-500 fill-red-500" />
            Ver Favoritos ({favoritePerformers.length})
          </Button>
        )}
      </div>

      {/* Performers Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <div className="flex items-start gap-4">
                <Skeleton className="w-16 h-16 rounded-xl" />
                <div className="flex-1">
                  <Skeleton className="h-5 w-32 mb-2" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
              <Skeleton className="h-16 w-full mt-4" />
              <div className="flex gap-2 mt-4">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredPerformers.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/60">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No se encontraron performers</h3>
          <p className="text-slate-600">
            Intenta ajustar los filtros de búsqueda
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPerformers.map(performer => {
            const status = studentStatuses[performer.student_status] || studentStatuses.professional;
            const isFavorite = isFavoritePerformer(performer.id);
            
            return (
              <div 
                key={performer.id} 
                className="group bg-white rounded-2xl border border-slate-200/60 p-6 hover:shadow-xl hover:border-blue-200 transition-all duration-300 relative"
              >
                {/* Favorite Button - SIN ANIMACIÃâN DE CARGA */}
                {user && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavoriteMutation.mutate(performer);
                    }}
                    className={`absolute top-4 right-4 z-10 p-2 rounded-full transition-all ${
                      isFavorite 
                        ? 'bg-red-100 text-red-500 hover:bg-red-200' 
                        : 'bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-red-500'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isFavorite ? 'fill-red-500' : ''}`} />
                  </button>
                )}

                {/* Header */}
                <div className="flex items-start gap-4">
                  <Avatar className="h-16 w-16 rounded-xl border-2 border-slate-100">
                    <AvatarImage src={performer.avatar_url} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white text-xl rounded-xl">
                      {performer.display_name?.charAt(0) || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 pr-8">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-semibold text-slate-900 truncate">
                        {performer.display_name}
                      </h3>
                      <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" title="Email verificado" />
                      {performer.phone_verified && (
                        <Shield className="w-3.5 h-3.5 text-green-500 flex-shrink-0" title="Teléfono verificado" />
                      )}
                    </div>
                    <Badge className={`${status.color} mt-1`}>
                      {status.label}
                    </Badge>
                    {performer.rating > 0 && (
                      <div className="flex items-center gap-1 mt-2">
                        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                        <span className="text-sm font-medium text-slate-700">
                          {performer.rating.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-500">
                          ({performer.total_reviews || 0} reseñas)
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bio */}
                <p className="mt-4 text-sm text-slate-600 line-clamp-2">
                  {performer.bio || 'Sin descripción'}
                </p>

                {/* Education */}
                {performer.education && (
                  <div className="flex items-center gap-2 mt-3 text-sm text-slate-500">
                    <GraduationCap className="w-4 h-4" />
                    <span className="truncate">{performer.education}</span>
                  </div>
                )}

                {/* Skills */}
                <div className="flex flex-wrap gap-2 mt-4">
                  {performer.skills?.slice(0, 3).map((skill, i) => (
                    <Badge key={i} variant="secondary" className="bg-slate-100 text-slate-600">
                      {skill}
                    </Badge>
                  ))}
                  {performer.skills?.length > 3 && (
                    <Badge variant="secondary" className="bg-slate-100 text-slate-600">
                      +{performer.skills.length - 3}
                    </Badge>
                  )}
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-slate-100 text-sm">
                  <div className="flex items-center gap-1 text-slate-600">
                    <Briefcase className="w-4 h-4 text-slate-400" />
                    <span>{performer.tasks_completed || 0} tareas</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-600">
                    <Award className="w-4 h-4 text-slate-400" />
                    <span>Nivel {performer.level || 1}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate(`/performer/${performer.id}`)}
                  >
                    Ver Perfil
                  </Button>
                  {company && (
                    <Button
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                      onClick={() => handleInvite(performer)}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Invitar
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Invite Dialog */}
      <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invitar a {selectedPerformer?.display_name}</DialogTitle>
            <DialogDescription>
              Selecciona una tarea para enviar la invitación
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Performer Info */}
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <Avatar className="h-12 w-12 rounded-lg">
                <AvatarImage src={selectedPerformer?.avatar_url} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white rounded-lg">
                  {selectedPerformer?.display_name?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-slate-900">{selectedPerformer?.display_name}</p>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  {selectedPerformer?.rating > 0 && (
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      {selectedPerformer.rating.toFixed(1)}
                    </span>
                  )}
                  <span>Ã¢â¬Â¢</span>
                  <span>{selectedPerformer?.tasks_completed || 0} tareas</span>
                </div>
              </div>
            </div>

            {/* Task Selection */}
            <div className="space-y-2">
              <Label>Selecciona una Tarea</Label>
              <Select value={selectedTaskForInvite} onValueChange={setSelectedTaskForInvite}>
                <SelectTrigger>
                  <SelectValue placeholder="Elige una tarea abierta" />
                </SelectTrigger>
                <SelectContent>
                  {companyTasks.map(task => (
                    <SelectItem key={task.id} value={task.id}>
                      <div className="flex items-center gap-2">
                        <span className="truncate">{task.title}</span>
                        <Badge variant="outline" className="ml-auto">
                          ${task.payment_amount}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {companyTasks.length === 0 && (
              <div className="text-center py-4 text-slate-500">
                <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-sm">No tienes tareas abiertas</p>
                <Button 
                  variant="link" 
                  className="mt-2"
                  onClick={() => navigate('/post-task')}
                >
                  Publicar una tarea
                </Button>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowInviteDialog(false)}>
              Cancelar
            </Button>
            <Button 
              className="bg-blue-600 hover:bg-blue-700"
              disabled={!selectedTaskForInvite || sendInvitationMutation.isPending}
              onClick={() => {
                sendInvitationMutation.mutate({
                  performer: selectedPerformer,
                  taskId: selectedTaskForInvite
                });
              }}
            >
              {sendInvitationMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Enviar Invitación
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}