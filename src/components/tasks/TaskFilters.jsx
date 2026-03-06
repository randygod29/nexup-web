import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  SlidersHorizontal,
  X,
  DollarSign,
  Clock,
  Tag,
  RotateCcw,
  Calendar,
  FileText,
} from "lucide-react";

const categories = [
  { value: "all", label: "Todas las categorías" },
  { value: "engineering", label: "Ingeniería" },
  { value: "programming", label: "Programación" },
  { value: "design", label: "Diseño" },
  { value: "data_entry", label: "Entrada de Datos" },
  { value: "translation", label: "Traducción" },
  { value: "writing", label: "Redacción" },
  { value: "research", label: "Investigación" },
  { value: "marketing", label: "Marketing" },
  { value: "video", label: "Video" },
  { value: "audio", label: "Audio" },
  { value: "legal", label: "Legal" },
  { value: "finance", label: "Finanzas" },
  { value: "other", label: "Otros" },
];

const sortOptions = [
  { value: "newest", label: "Más recientes" },
  { value: "payment_high", label: "Mayor pago" },
  { value: "payment_low", label: "Menor pago" },
  { value: "deadline", label: "Fecha límite próxima" },
  { value: "hours_low", label: "Tareas más rápidas" },
];

const publishedOptions = [
  { value: "all", label: "En cualquier momento" },
  { value: "24h", label: "Últimas 24 horas" },
  { value: "7d", label: "Última semana" },
  { value: "30d", label: "Último mes" },
];

const proposalOptions = [
  { value: "all", label: "Todas" },
  { value: "0", label: "Sin solicitudes" },
  { value: "0-5", label: "0 - 5 solicitudes" },
  { value: "5+", label: "5+ solicitudes" },
];

const skillOptions = [
  "JavaScript", "Python", "React", "Node.js", "TypeScript", "Java", "C++",
  "Análisis de Datos", "Machine Learning", "UI/UX Design", "Figma", "Adobe Suite",
  "Redacción de Contenido", "Copywriting", "SEO", "Redes Sociales", "Edición de Video",
  "Traducción", "Investigación", "Excel", "SQL", "AWS", "Docker"
];

export default function TaskFilters({ filters, onFilterChange, onReset }) {
  const updateFilter = (key, value) => {
    onFilterChange({ ...filters, [key]: value });
  };

  const toggleSkill = (skill) => {
    const current = filters.skills || [];
    const updated = current.includes(skill)
      ? current.filter(s => s !== skill)
      : [...current, skill];
    updateFilter('skills', updated);
  };

  const activeFiltersCount = Object.entries(filters).filter(([key, value]) => {
    if (key === 'search') return value?.length > 0;
    if (key === 'category') return value && value !== 'all';
    if (key === 'skills') return value?.length > 0;
    if (key === 'minPayment' || key === 'maxPayment') return value > 0;
    if (key === 'maxHours') return value > 0 && value < 100;
    if (key === 'publishedWithin') return value && value !== 'all';
    if (key === 'proposalRange') return value && value !== 'all';
    return false;
  }).length;

  return (
    <div className="space-y-4">
      {/* Filtros inline */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Categoría */}
        <Select
          value={filters.category || 'all'}
          onValueChange={(value) => updateFilter('category', value)}
        >
          <SelectTrigger className="w-[200px] bg-white">
            <Tag className="w-4 h-4 mr-2 text-slate-400" />
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>
          <SelectContent>
            {categories.map(cat => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Ordenar */}
        <Select
          value={filters.sortBy || 'newest'}
          onValueChange={(value) => updateFilter('sortBy', value)}
        >
          <SelectTrigger className="w-[190px] bg-white">
            <SelectValue placeholder="Ordenar por" />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map(opt => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Botón filtros avanzados */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="gap-2">
              <SlidersHorizontal className="w-4 h-4" />
              Filtros
              {activeFiltersCount > 0 && (
                <Badge className="ml-1 bg-blue-600 text-white h-5 w-5 p-0 flex items-center justify-center text-xs">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent
            side="right"
            className="w-full sm:max-w-md flex flex-col h-full"
          >
            <SheetHeader className="flex-shrink-0">
              <SheetTitle className="flex items-center justify-between">
                Filtros Avanzados
                <Button variant="ghost" size="sm" onClick={onReset} className="text-slate-500 gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reiniciar
                </Button>
              </SheetTitle>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto mt-6 space-y-7 pb-8 pr-1">
              {/* Rango de pago */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  Rango de Pago
                </Label>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <Label className="text-xs text-slate-500">Mínimo</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={filters.minPayment || ''}
                      onChange={(e) => updateFilter('minPayment', Number(e.target.value))}
                      className="mt-1"
                    />
                  </div>
                  <div className="flex-1">
                    <Label className="text-xs text-slate-500">Máximo</Label>
                    <Input
                      type="number"
                      placeholder="Sin límite"
                      value={filters.maxPayment || ''}
                      onChange={(e) => updateFilter('maxPayment', Number(e.target.value))}
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* Horas máximas */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-500" />
                    Horas Máximas
                  </Label>
                  <span className="text-sm font-medium text-slate-700">
                    {filters.maxHours || 100}h
                  </span>
                </div>
                <Slider
                  value={[filters.maxHours || 100]}
                  onValueChange={([value]) => updateFilter('maxHours', value)}
                  max={100}
                  step={5}
                />
              </div>

              {/* Fecha de publicación */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-violet-500" />
                  Fecha de Publicación
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {publishedOptions.map(opt => (
                    <Button
                      key={opt.value}
                      variant={(filters.publishedWithin || 'all') === opt.value ? 'default' : 'outline'}
                      size="sm"
                      className={`text-xs h-9 ${(filters.publishedWithin || 'all') === opt.value ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                      onClick={() => updateFilter('publishedWithin', opt.value)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Solicitudes recibidas */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-500" />
                  Solicitudes Recibidas
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {proposalOptions.map(opt => (
                    <Button
                      key={opt.value}
                      variant={(filters.proposalRange || 'all') === opt.value ? 'default' : 'outline'}
                      size="sm"
                      className={`text-xs h-9 ${(filters.proposalRange || 'all') === opt.value ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                      onClick={() => updateFilter('proposalRange', opt.value)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Habilidades */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Habilidades</Label>
                <div className="flex flex-wrap gap-2">
                  {skillOptions.map(skill => (
                    <Badge
                      key={skill}
                      variant={filters.skills?.includes(skill) ? "default" : "outline"}
                      className={`cursor-pointer transition-all text-xs ${
                        filters.skills?.includes(skill)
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

              {/* Confidencialidad */}
              {/* Tipo de pago */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-blue-500" />
                  Tipo de Pago
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'all', label: 'Todos' },
                    { value: 'fixed', label: 'Precio fijo' },
                    { value: 'hourly', label: 'Por horas' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => updateFilter('pricingType', opt.value)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                        (filters.pricingType || 'all') === opt.value
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-sm font-semibold">Confidencialidad</Label>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm text-slate-700">Mostrar tareas con NDA</span>
                    <Switch
                      checked={filters.showNda !== false}
                      onCheckedChange={(checked) => updateFilter('showNda', checked)}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm text-slate-700">Solo tareas públicas</span>
                    <Switch
                      checked={filters.publicOnly === true}
                      onCheckedChange={(checked) => updateFilter('publicOnly', checked)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        {/* Tags de skills activos */}
        {filters.skills?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {filters.skills.map(skill => (
              <Badge
                key={skill}
                className="bg-blue-100 text-blue-700 gap-1 cursor-pointer hover:bg-blue-200"
                onClick={() => toggleSkill(skill)}
              >
                {skill}
                <X className="w-3 h-3" />
              </Badge>
            ))}
          </div>
        )}

        {activeFiltersCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onReset} className="text-slate-500 gap-1">
            <X className="w-3 h-3" />
            Limpiar
          </Button>
        )}
      </div>
    </div>
  );
}