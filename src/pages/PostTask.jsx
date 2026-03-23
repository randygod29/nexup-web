import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44, supabase } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Calendar as CalendarIcon,
  DollarSign,
  Clock,
  Lock,
  Zap,
  X,
  Plus,
  Building2,
  ArrowRight,
  Loader2,
  CheckCircle,
  AlertTriangle,
  ShieldAlert,
  Paperclip,
  Trash2,
  FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const categories = [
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
  { value: "other", label: "Otro" },
];

const confidentialityLevels = [
  { value: "public", label: "Público", description: "Cualquiera puede ver todos los detalles" },
  { value: "standard", label: "Estándar", description: "Confidencialidad básica" },
  { value: "confidential", label: "Confidencial", description: "NDA requerido para ver detalles" },
  { value: "highly_confidential", label: "Altamente Confidencial", description: "NDA estricto + verificación" },
];

const suggestedSkills = [
  "JavaScript", "Python", "React", "Node.js", "TypeScript", "Java", "C++",
  "Análisis de Datos", "Machine Learning", "Diseño UI/UX", "Figma", "Adobe Suite",
  "Redacción de Contenido", "Copywriting", "SEO", "Redes Sociales", "Edición de Video",
  "Traducción", "Investigación", "Excel", "SQL", "AWS", "Docker"
];

export default function PostTask() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [skillInput, setSkillInput] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    detailed_requirements: '',
    category: '',
    subcategory: '',
    custom_nda_text: '',
    estimated_hours: '',
    payment_amount: '',
    pricing_type: 'fixed',
    hourly_rate: '',
    deadline: null,
    skills_required: [],
    confidentiality_level: 'public',
    requires_nda: false,
    is_urgent: false,
    boost_level: 'none',
    has_milestones: false,
  });

  // Milestones locales (se crean en Supabase después de crear la tarea)
  const [milestoneItems, setMilestoneItems] = useState([
    { title: '', description: '', amount: '', due_date: '' },
  ]);

  // Archivos adjuntos de referencia
  const [taskFiles, setTaskFiles] = useState([]);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  // Empresa propia
  const { data: ownedCompanies = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  // Membresías en otras empresas
  const { data: memberships = [] } = useQuery({
    queryKey: ['myMemberships', user?.email],
    queryFn: () => base44.entities.CompanyMember.filter({ user_email: user?.email, status: 'active' }),
    enabled: !!user?.email,
  });

  const ownedCompany = ownedCompanies[0];
  const membership = memberships[0];

  // Determinar empresa activa y permisos
  const hasOwnCompany = !!ownedCompany;
  const hasMembership = !!membership;
  
  // El usuario puede publicar si es dueño, admin, manager, o tiene permiso explícito
  const userRole = hasOwnCompany ? 'admin' : membership?.role;
  const canPostTasks = hasOwnCompany || 
                       userRole === 'admin' || 
                       userRole === 'manager' || 
                       membership?.permissions?.can_post_tasks;

  // Info de la empresa para publicar
  const { data: companyInfo } = useQuery({
    queryKey: ['companyInfo', membership?.company_id],
    queryFn: async () => {
      const companies = await base44.entities.Company.filter({ id: membership?.company_id });
      return companies[0];
    },
    enabled: !!membership?.company_id && !hasOwnCompany,
  });

  // Usar la empresa propia o la del membership
  const company = hasOwnCompany ? ownedCompany : companyInfo;

  const createTaskMutation = useMutation({
    mutationFn: async (taskData) => {
      return base44.entities.Task.create(taskData);
    },
    onSuccess: async (createdTask) => {
      // Subir archivos adjuntos si hay
      if (taskFiles.length > 0) {
        try {
          const uploadedFiles = [];
          for (const file of taskFiles) {
            const fileName = `tasks/${createdTask.id}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
            const { error } = await supabase.storage
              .from('task-files')
              .upload(fileName, file, { upsert: true });
            if (!error) {
              const { data: urlData } = supabase.storage
                .from('task-files')
                .getPublicUrl(fileName);
              uploadedFiles.push({
                name: file.name,
                url: urlData.publicUrl,
                size: file.size,
                type: file.type,
              });
            }
          }
          if (uploadedFiles.length > 0) {
            await supabase
              .from('tasks')
              .update({ task_files: JSON.stringify(uploadedFiles) })
              .eq('id', createdTask.id);
          }
        } catch (err) {
          console.warn("Error subiendo archivos:", err.message);
        }
      }

      // Si la tarea usa milestones, crearlos en Supabase
      if (formData.has_milestones && milestoneItems.length > 0) {
        const validMilestones = milestoneItems.filter(m => m.title && m.amount);
        await Promise.all(
          validMilestones.map((m, index) =>
            base44.entities.TaskMilestone.create({
              task_id: createdTask.id,
              title: m.title,
              description: m.description || null,
              amount: Number(m.amount),
              due_date: m.due_date || null,
              order_index: index,
              status: 'pending',
            })
          )
        );
      }
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setShowSuccess(true);
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    },
  });

  const handleSubmit = async () => {
    const isHourly = formData.pricing_type === 'hourly';
    const taskData = {
      ...formData,
      company_id: company?.id,
      company_name: company?.name,
      company_logo: company?.logo_url,
      company_verified: company?.verified,
      company_rating: company?.rating || 0,
      estimated_hours: Number(formData.estimated_hours),
      pricing_type: formData.pricing_type,
      hourly_rate: isHourly ? Number(formData.hourly_rate) : 0,
      payment_amount: formData.has_milestones
        ? milestoneItems.reduce((sum, m) => sum + (Number(m.amount) || 0), 0)
        : isHourly
          ? Number(formData.hourly_rate) * Number(formData.estimated_hours)
          : Number(formData.payment_amount),
      deadline: formData.deadline ? format(formData.deadline, 'yyyy-MM-dd') : null,
      status: 'open',
      created_by: user?.email,
      has_milestones: formData.has_milestones,
      milestones_total: formData.has_milestones
        ? milestoneItems.reduce((sum, m) => sum + (Number(m.amount) || 0), 0)
        : 0,
    };

    createTaskMutation.mutate(taskData);
  };

  const addSkill = (skill) => {
    if (skill && !formData.skills_required.includes(skill)) {
      setFormData(prev => ({
        ...prev,
        skills_required: [...prev.skills_required, skill]
      }));
    }
    setSkillInput('');
  };

  const removeSkill = (skill) => {
    setFormData(prev => ({
      ...prev,
      skills_required: prev.skills_required.filter(s => s !== skill)
    }));
  };

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // No autenticado
  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión para publicar tareas</h2>
        <p className="text-slate-600 mb-6">Necesitas iniciar sesión para publicar tareas</p>
        <Button onClick={() => navigate('/login')}>
          Iniciar Sesión
        </Button>
      </div>
    );
  }

  // Sin empresa ni membresía
  if (!hasOwnCompany && !hasMembership) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Configura tu empresa primero</h2>
        <p className="text-slate-600 mb-6">Necesitas crear un perfil de empresa antes de publicar tareas</p>
        <Button onClick={() => navigate('/company-settings')}>
          Crear Perfil de Empresa
        </Button>
      </div>
    );
  }

  // Sin permisos para publicar
  if (!canPostTasks) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShieldAlert className="w-16 h-16 text-amber-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Sin Permisos</h2>
        <p className="text-slate-600 mb-6">
          No tienes permisos para publicar tareas en esta empresa. 
          Contacta a un administrador para solicitar acceso.
        </p>
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            Ir al Dashboard
          </Button>
          <Button onClick={() => navigate('/browse')}>
            Buscar Tareas
          </Button>
        </div>
      </div>
    );
  }

  if (showSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6"
        >
          <CheckCircle className="w-10 h-10 text-green-600" />
        </motion.div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">¡Tarea Publicada!</h2>
        <p className="text-slate-600">Tu tarea ya está visible para los performers.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Publicar Nueva Tarea</h1>
        <p className="mt-2 text-slate-600">
          Completa los detalles para encontrar a la persona ideal para tu micro-tarea
        </p>
        {/* Mostrar empresa */}
        <div className="mt-3 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-slate-400" />
          <span className="text-sm text-slate-600">Publicando como: <strong>{company?.name}</strong></span>
          {!hasOwnCompany && (
            <Badge variant="secondary" className="text-xs">
              {userRole === 'manager' ? 'Manager' : 'Miembro'}
            </Badge>
          )}
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-4 mb-10">
        {[1, 2, 3].map((s) => (
          <React.Fragment key={s}>
            <button
              onClick={() => step > s && setStep(s)}
              className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                step >= s
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              {s}
            </button>
            {s < 3 && (
              <div className={`w-16 h-1 rounded-full ${step > s ? 'bg-blue-600' : 'bg-slate-200'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Basic Info */}
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle>Detalles de la Tarea</CardTitle>
                <CardDescription>Describe qué necesitas que se haga</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="title">Título de la Tarea *</Label>
                  <Input
                    id="title"
                    placeholder="ej., Crear una landing page para startup"
                    value={formData.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    className="h-12"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Descripción Corta *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe brevemente la tarea..."
                    value={formData.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="detailed">Requisitos Detallados</Label>
                  <Textarea
                    id="detailed"
                    placeholder="Proporciona requisitos específicos, entregables y otros detalles..."
                    value={formData.detailed_requirements}
                    onChange={(e) => updateField('detailed_requirements', e.target.value)}
                    rows={5}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Categoría *</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => updateField('category', value)}
                    >
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="Selecciona categoría" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map(cat => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Fecha Límite *</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full h-12 justify-start font-normal">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.deadline 
                            ? format(formData.deadline, "d 'de' MMMM, yyyy", { locale: es }) 
                            : 'Selecciona fecha límite'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={formData.deadline}
                          onSelect={(date) => updateField('deadline', date)}
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Subcategoría <span className="text-slate-400 font-normal">(opcional)</span></Label>
                  <input
                    type="text"
                    placeholder="Ej: React, Diseño de logos, Traducción técnica..."
                    value={formData.subcategory}
                    onChange={(e) => updateField('subcategory', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex justify-end">
                  <Button
                    onClick={() => setStep(2)}
                    disabled={!formData.title || !formData.description || !formData.category || !formData.deadline}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Continuar
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 2: Skills & Payment */}
        {step === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle>Habilidades y Pago</CardTitle>
                <CardDescription>Define requisitos y compensación</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <Label>Habilidades Requeridas</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Agregar habilidad..."
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill(skillInput))}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => addSkill(skillInput)}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {formData.skills_required.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {formData.skills_required.map((skill, i) => (
                        <Badge key={i} className="bg-blue-100 text-blue-700 gap-1">
                          {skill}
                          <X
                            className="w-3 h-3 cursor-pointer hover:text-blue-900"
                            onClick={() => removeSkill(skill)}
                          />
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="mt-4">
                    <p className="text-xs text-slate-500 mb-2">Habilidades sugeridas:</p>
                    <div className="flex flex-wrap gap-2">
                      {suggestedSkills.slice(0, 10).map(skill => (
                        <Badge
                          key={skill}
                          variant="outline"
                          className="cursor-pointer hover:bg-slate-100"
                          onClick={() => addSkill(skill)}
                        >
                          + {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Selector tipo de precio */}
                  <div className="md:col-span-2 space-y-2">
                    <Label>Tipo de Precio *</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => updateField('pricing_type', 'fixed')}
                        className={`flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all ${
                          formData.pricing_type === 'fixed'
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-600 hover:border-blue-300'
                        }`}
                      >
                        <DollarSign className="w-5 h-5" />
                        <span className="font-semibold text-sm">Precio Fijo</span>
                        <span className="text-xs opacity-70">Monto acordado al inicio</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateField('pricing_type', 'hourly')}
                        className={`flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all ${
                          formData.pricing_type === 'hourly'
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-600 hover:border-blue-300'
                        }`}
                      >
                        <Clock className="w-5 h-5" />
                        <span className="font-semibold text-sm">Por Hora</span>
                        <span className="text-xs opacity-70">Tarifa × horas reales</span>
                      </button>
                    </div>
                  </div>

                  {/* Campo según tipo */}
                  {formData.pricing_type === 'fixed' ? (
                    <div className="space-y-2">
                      <Label htmlFor="payment">Monto del Pago (USD) *</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <Input
                          id="payment"
                          type="number"
                          placeholder="100"
                          value={formData.payment_amount}
                          onChange={(e) => updateField('payment_amount', e.target.value)}
                          className="h-12 pl-10"
                          disabled={formData.has_milestones}
                        />
                      </div>
                      {formData.has_milestones && (
                        <p className="text-xs text-slate-500">El monto se calcula de los entregables.</p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="hourly_rate">Tarifa por Hora (USD) *</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <Input
                          id="hourly_rate"
                          type="number"
                          placeholder="25"
                          value={formData.hourly_rate}
                          onChange={(e) => updateField('hourly_rate', e.target.value)}
                          className="h-12 pl-10"
                        />
                      </div>
                      {formData.hourly_rate && formData.estimated_hours && (
                        <p className="text-xs text-blue-600 font-medium">
                          Estimado: ${(Number(formData.hourly_rate) * Number(formData.estimated_hours)).toFixed(0)} USD
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="hours">Horas Estimadas *</Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <Input
                        id="hours"
                        type="number"
                        placeholder="5"
                        value={formData.estimated_hours}
                        onChange={(e) => updateField('estimated_hours', e.target.value)}
                        className="h-12 pl-10"
                      />
                    </div>
                  </div>
                </div>

                {/* ── Toggle Milestones ── */}
                <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Dividir en entregables</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Define partes del proyecto con pagos individuales por cada entregable aprobado.
                    </p>
                  </div>
                  <Switch
                    checked={formData.has_milestones}
                    onCheckedChange={(val) => updateField('has_milestones', val)}
                  />
                </div>

                {/* ── Editor de milestones ── */}
                {formData.has_milestones && (
                  <div className="space-y-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-semibold text-blue-800">Entregables del proyecto</p>
                      <span className="text-xs text-blue-600 font-medium">
                        Total: ${milestoneItems.reduce((s, m) => s + (Number(m.amount) || 0), 0)}
                      </span>
                    </div>

                    {milestoneItems.map((item, index) => (
                      <div key={index} className="bg-white rounded-lg border border-blue-100 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-blue-700">
                            Entregable {index + 1}
                          </span>
                          {milestoneItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setMilestoneItems(prev => prev.filter((_, i) => i !== index))}
                              className="text-slate-400 hover:text-red-500 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Título del entregable *"
                            value={item.title}
                            onChange={e => setMilestoneItems(prev =>
                              prev.map((m, i) => i === index ? { ...m, title: e.target.value } : m)
                            )}
                            className="col-span-2 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                          />
                          <input
                            type="number"
                            placeholder="Monto (USD) *"
                            value={item.amount}
                            onChange={e => setMilestoneItems(prev =>
                              prev.map((m, i) => i === index ? { ...m, amount: e.target.value } : m)
                            )}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                          />
                          <input
                            type="date"
                            value={item.due_date}
                            onChange={e => setMilestoneItems(prev =>
                              prev.map((m, i) => i === index ? { ...m, due_date: e.target.value } : m)
                            )}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 text-slate-600"
                          />
                          <input
                            type="text"
                            placeholder="Descripción (opcional)"
                            value={item.description}
                            onChange={e => setMilestoneItems(prev =>
                              prev.map((m, i) => i === index ? { ...m, description: e.target.value } : m)
                            )}
                            className="col-span-2 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                          />
                        </div>
                      </div>
                    ))}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setMilestoneItems(prev => [
                        ...prev,
                        { title: '', description: '', amount: '', due_date: '' }
                      ])}
                      className="w-full border-blue-200 text-blue-700 hover:bg-blue-100"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Agregar entregable
                    </Button>
                  </div>
                )}

                <div className="flex gap-4">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    Atrás
                  </Button>
                  <Button
                    onClick={() => setStep(3)}
                    disabled={
                      !formData.estimated_hours ||
                      (formData.has_milestones
                        ? milestoneItems.filter(m => m.title && m.amount).length === 0
                        : formData.pricing_type === 'hourly'
                          ? !formData.hourly_rate
                          : !formData.payment_amount)
                    }
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                  >
                    Continuar
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 3: Confidentiality & Boost */}
        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle>Confidencialidad y Opciones</CardTitle>
                <CardDescription>Configura privacidad y opciones de destaque</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <Label>Nivel de Confidencialidad</Label>
                  <div className="grid md:grid-cols-2 gap-3">
                    {confidentialityLevels.map(level => (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => updateField('confidentiality_level', level.value)}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                          formData.confidentiality_level === level.value
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <p className="font-medium text-slate-900">{level.label}</p>
                        <p className="text-sm text-slate-500">{level.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Lock className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="font-medium text-slate-900">Requiere NDA</p>
                      <p className="text-sm text-slate-500">Los performers deben firmar NDA antes de ver los detalles</p>
                    </div>
                  </div>
                  <Switch
                    checked={formData.requires_nda}
                    onCheckedChange={(checked) => updateField('requires_nda', checked)}
                  />
                </div>

                {formData.requires_nda && (
                  <div className="space-y-2">
                    <Label>Texto del NDA <span className="text-slate-400 font-normal">(opcional — si lo dejas vacío se usa el NDA estándar de NECSUP)</span></Label>
                    <Textarea
                      placeholder="Escribe aquí el texto personalizado de tu acuerdo de confidencialidad..."
                      value={formData.custom_nda_text}
                      onChange={(e) => updateField('custom_nda_text', e.target.value)}
                      rows={6}
                      className="text-sm"
                    />
                  </div>
                )}

                <div className="space-y-3">
                  <Label className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-slate-500" />
                    Archivos de Referencia
                    <span className="text-slate-400 font-normal text-sm">(opcional)</span>
                  </Label>
                  <p className="text-sm text-slate-500">
                    Sube documentos, imágenes o archivos que los performers necesiten para entender la tarea.
                  </p>
                  
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-blue-300 transition-colors">
                    <input
                      type="file"
                      multiple
                      id="task-files-input"
                      className="hidden"
                      onChange={(e) => {
                        const newFiles = Array.from(e.target.files || []);
                        setTaskFiles(prev => [...prev, ...newFiles]);
                        e.target.value = '';
                      }}
                    />
                    <label htmlFor="task-files-input" className="cursor-pointer">
                      <Paperclip className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-medium text-slate-600">
                        Clic para seleccionar archivos
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        PDF, imágenes, documentos — máx. 10MB por archivo
                      </p>
                    </label>
                  </div>

                  {taskFiles.length > 0 && (
                    <div className="space-y-2">
                      {taskFiles.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-700 truncate">{file.name}</p>
                              <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setTaskFiles(prev => prev.filter((_, i) => i !== idx))}
                            className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <p className="text-xs text-slate-400">{taskFiles.length} archivo{taskFiles.length > 1 ? 's' : ''} seleccionado{taskFiles.length > 1 ? 's' : ''}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <Label>Destacar tu Tarea</Label>
                  <div className="grid md:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => updateField('boost_level', 'none')}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        formData.boost_level === 'none'
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="font-medium text-slate-900">Estándar</p>
                      <p className="text-sm text-slate-500">Listado gratuito</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateField('boost_level', 'featured')}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        formData.boost_level === 'featured'
                          ? 'border-violet-500 bg-violet-50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Zap className="w-4 h-4 text-violet-600" />
                        <p className="font-medium text-slate-900">Destacada</p>
                      </div>
                      <p className="text-sm text-slate-500">Resaltada en búsqueda</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateField('boost_level', 'urgent')}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        formData.boost_level === 'urgent'
                          ? 'border-red-500 bg-red-50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Zap className="w-4 h-4 text-red-600" />
                        <p className="font-medium text-slate-900">Urgente</p>
                      </div>
                      <p className="text-sm text-slate-500">Prioridad máxima</p>
                    </button>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <Button variant="outline" onClick={() => setStep(2)}>
                    Atrás
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={createTaskMutation.isPending}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700"
                  >
                    {createTaskMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Publicando...
                      </>
                    ) : (
                      <>
                        Publicar Tarea
                        <CheckCircle className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}