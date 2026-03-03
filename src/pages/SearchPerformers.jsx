import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Search,
  Star,
  Briefcase,
  GraduationCap,
  Award,
  Filter,
  SlidersHorizontal,
  Users,
  TrendingUp,
  CheckCircle,
  X,
  ArrowRight,
  MessageSquare
} from "lucide-react";

const skillOptions = [
  "JavaScript", "Python", "React", "Node.js", "TypeScript", "Java", "C++",
  "Data Analysis", "Machine Learning", "UI/UX Design", "Figma", "Adobe Suite",
  "Content Writing", "Copywriting", "SEO", "Social Media", "Video Editing",
  "Translation", "Research", "Excel", "SQL", "AWS", "Docker"
];

const studentStatuses = [
  { value: "all", label: "Todos" },
  { value: "student", label: "Estudiante" },
  { value: "intern", label: "Pasante" },
  { value: "trainee", label: "Trainee" },
  { value: "graduate", label: "Recién Graduado" },
  { value: "professional", label: "Profesional" },
];

export default function SearchPerformers() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [minLevel, setMinLevel] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('rating');

  const { data: performers = [], isLoading } = useQuery({
    queryKey: ['allPerformers'],
    queryFn: () => base44.entities.PerformerProfile.filter({}),
  });

  const filteredPerformers = useMemo(() => {
    let result = [...performers];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.display_name?.toLowerCase().includes(query) ||
        p.bio?.toLowerCase().includes(query) ||
        p.education?.toLowerCase().includes(query) ||
        p.skills?.some(s => s.toLowerCase().includes(query))
      );
    }

    // Skills filter
    if (selectedSkills.length > 0) {
      result = result.filter(p =>
        selectedSkills.some(skill =>
          p.skills?.some(s => s.toLowerCase().includes(skill.toLowerCase()))
        )
      );
    }

    // Rating filter
    if (minRating > 0) {
      result = result.filter(p => (p.rating || 0) >= minRating);
    }

    // Level filter
    if (minLevel > 1) {
      result = result.filter(p => (p.level || 1) >= minLevel);
    }

    // Status filter
    if (statusFilter !== 'all') {
      result = result.filter(p => p.student_status === statusFilter);
    }

    // Sorting
    switch (sortBy) {
      case 'rating':
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'level':
        result.sort((a, b) => (b.level || 1) - (a.level || 1));
        break;
      case 'tasks':
        result.sort((a, b) => (b.tasks_completed || 0) - (a.tasks_completed || 0));
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
        break;
      default:
        break;
    }

    return result;
  }, [performers, searchQuery, selectedSkills, minRating, minLevel, statusFilter, sortBy]);

  const toggleSkill = (skill) => {
    setSelectedSkills(prev =>
      prev.includes(skill)
        ? prev.filter(s => s !== skill)
        : [...prev, skill]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedSkills([]);
    setMinRating(0);
    setMinLevel(1);
    setStatusFilter('all');
    setSortBy('rating');
  };

  const activeFiltersCount = [
    selectedSkills.length > 0,
    minRating > 0,
    minLevel > 1,
    statusFilter !== 'all'
  ].filter(Boolean).length;

  // Stats
  const totalPerformers = performers.length;
  const topRatedCount = performers.filter(p => (p.rating || 0) >= 4.5).length;
  const avgTasksCompleted = performers.length > 0
    ? Math.round(performers.reduce((sum, p) => sum + (p.tasks_completed || 0), 0) / performers.length)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Buscar Performers</h1>
        <p className="mt-2 text-slate-600">
          Encuentra el talento perfecto para tus tareas
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card className="border-slate-200/60">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalPerformers}</p>
              <p className="text-xs text-slate-500">Performers</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <Star className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{topRatedCount}</p>
              <p className="text-xs text-slate-500">Top Rated (4.5+)</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{avgTasksCompleted}</p>
              <p className="text-xs text-slate-500">Tareas Promedio</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6 mb-8">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Buscar por nombre, habilidades, educación..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 text-base"
            />
          </div>

          {/* Sort */}
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[180px] h-12">
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rating">Mayor Calificación</SelectItem>
              <SelectItem value="level">Mayor Nivel</SelectItem>
              <SelectItem value="tasks">Más Tareas</SelectItem>
              <SelectItem value="newest">Más Recientes</SelectItem>
            </SelectContent>
          </Select>

          {/* Filters Sheet */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="h-12 gap-2">
                <SlidersHorizontal className="w-4 h-4" />
                Filtros
                {activeFiltersCount > 0 && (
                  <Badge className="ml-1 bg-blue-600 text-white">{activeFiltersCount}</Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-md overflow-y-auto">
              <SheetHeader>
                <SheetTitle className="flex items-center justify-between">
                  Filtros Avanzados
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-slate-500">
                    Limpiar
                  </Button>
                </SheetTitle>
              </SheetHeader>

              <div className="mt-8 space-y-8">
                {/* Status Filter */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-slate-900">Estado</label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {studentStatuses.map(status => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Rating Filter */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-900">Calificación Mínima</label>
                    <span className="text-sm font-medium text-slate-700 flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      {minRating.toFixed(1)}+
                    </span>
                  </div>
                  <Slider
                    value={[minRating]}
                    onValueChange={([value]) => setMinRating(value)}
                    max={5}
                    step={0.5}
                  />
                </div>

                {/* Level Filter */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-900">Nivel Mínimo</label>
                    <span className="text-sm font-medium text-slate-700">
                      Nivel {minLevel}+
                    </span>
                  </div>
                  <Slider
                    value={[minLevel]}
                    onValueChange={([value]) => setMinLevel(value)}
                    min={1}
                    max={10}
                    step={1}
                  />
                </div>

                {/* Skills Filter */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-slate-900">Habilidades</label>
                  <div className="flex flex-wrap gap-2">
                    {skillOptions.map(skill => (
                      <Badge
                        key={skill}
                        variant={selectedSkills.includes(skill) ? "default" : "outline"}
                        className={`cursor-pointer transition-all ${
                          selectedSkills.includes(skill)
                            ? 'bg-blue-600 hover:bg-blue-700'
                            : 'hover:bg-slate-100'
                        }`}
                        onClick={() => toggleSkill(skill)}
                      >
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Active Skill Filters */}
        {selectedSkills.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100">
            {selectedSkills.map(skill => (
              <Badge
                key={skill}
                className="bg-blue-100 text-blue-700 gap-1 cursor-pointer hover:bg-blue-200"
                onClick={() => toggleSkill(skill)}
              >
                {skill}
                <X className="w-3 h-3" />
              </Badge>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setSelectedSkills([])} className="text-slate-500 h-6 px-2">
              Limpiar
            </Button>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-slate-600">
          <span className="font-semibold text-slate-900">{filteredPerformers.length}</span> performers encontrados
        </p>
      </div>

      {/* Performers Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="border-slate-200/60">
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <Skeleton className="w-16 h-16 rounded-xl" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-32 mb-2" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
                <Skeleton className="h-12 w-full mb-4" />
                <div className="flex gap-2">
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredPerformers.length === 0 ? (
        <Card className="border-slate-200/60">
          <CardContent className="py-16 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No se encontraron performers</h3>
            <p className="text-slate-600 mb-4">
              Intenta ajustar los filtros o buscar con otros términos
            </p>
            <Button variant="outline" onClick={clearFilters}>
              Limpiar Filtros
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPerformers.map(performer => (
            <Card key={performer.id} className="border-slate-200/60 hover:shadow-lg transition-all group">
              <CardContent className="p-6">
                {/* Header */}
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="w-16 h-16 rounded-xl border-2 border-slate-100">
                    <AvatarImage src={performer.avatar_url} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white text-xl rounded-xl">
                      {performer.display_name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {performer.display_name}
                    </h3>
                    <p className="text-sm text-slate-500 capitalize">
                      {performer.student_status?.replace(/_/g, ' ') || 'Performer'}
                    </p>
                    {performer.education && (
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1 truncate">
                        <GraduationCap className="w-3 h-3" />
                        {performer.education}
                      </p>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 mb-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span className="font-medium">{(performer.rating || 0).toFixed(1)}</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-500">
                    <Briefcase className="w-4 h-4" />
                    <span>{performer.tasks_completed || 0} tareas</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-500">
                    <Award className="w-4 h-4" />
                    <span>Nivel {performer.level || 1}</span>
                  </div>
                </div>

                {/* Bio */}
                {performer.bio && (
                  <p className="text-sm text-slate-600 line-clamp-2 mb-4">
                    {performer.bio}
                  </p>
                )}

                {/* Skills */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {performer.skills?.slice(0, 4).map((skill, i) => (
                    <Badge key={i} variant="secondary" className="bg-slate-100 text-slate-600 text-xs">
                      {skill}
                    </Badge>
                  ))}
                  {performer.skills?.length > 4 && (
                    <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-xs">
                      +{performer.skills.length - 4}
                    </Badge>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate(`/performer/${performer.user_email}`)}
                  >
                    Ver Perfil
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate(`/messages?with=${performer.user_email}`)}
                  >
                    <MessageSquare className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}