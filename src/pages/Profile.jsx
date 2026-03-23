import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44, supabase } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  User,
  Mail,
  GraduationCap,
  Award,
  Plus,
  X,
  Star,
  Briefcase,
  Wallet,
  TrendingUp,
  Edit2,
  Save,
  Loader2,
  CheckCircle,
  Upload,
  Link as LinkIcon,
  ExternalLink,
  Download,
  FileText,
  Eye,
  ChevronDown,
  ShieldCheck,
  Phone,
  ImageIcon,
} from "lucide-react";
import { downloadCV, previewCV } from "@/utils/generateCV";

const skillSuggestions = [
  "JavaScript", "Python", "React", "Node.js", "TypeScript", "Java", "C++",
  "Data Analysis", "Machine Learning", "UI/UX Design", "Figma", "Adobe Suite",
  "Content Writing", "Copywriting", "SEO", "Social Media", "Video Editing",
  "Translation", "Research", "Excel", "SQL", "AWS", "Docker"
];

const studentStatuses = [
  { value: "student", label: "Current Student" },
  { value: "intern", label: "Intern" },
  { value: "trainee", label: "Trainee" },
  { value: "graduate", label: "Recent Graduate" },
  { value: "professional", label: "Professional" },
];

function PortfolioImageUpload({ currentUrl, onUpload, userEmail, index }) {
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) return;
    setIsUploading(true);
    try {
      const ext = file.name.split('.').pop().toLowerCase();
      const folder = userEmail?.replace('@', '_').replace('.', '_') || 'unknown';
      const fileName = `${folder}/item_${index}_${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('portfolios').upload(fileName, file, { upsert: true });
      if (!error) {
        const { data: urlData } = supabase.storage.from('portfolios').getPublicUrl(fileName);
        onUpload(urlData.publicUrl);
      }
    } catch (err) {
      console.error('Error subiendo imagen de portfolio:', err);
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm"
        onClick={() => inputRef.current?.click()} disabled={isUploading} className="text-xs h-7">
        {isUploading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Upload className="w-3 h-3 mr-1" />}
        {currentUrl ? 'Cambiar imagen' : 'Subir imagen'}
      </Button>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp"
        onChange={handleFile} className="hidden" />
    </>
  );
}

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation(); // ← CORRECCIÓN: Leer navigation state
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [isGeneratingCV, setIsGeneratingCV] = useState(false);
  const [activeTab, setActiveTab] = useState('profile'); // ← Para cambiar tab programáticamente
  const [formData, setFormData] = useState({
    display_name: '',
    bio: '',
    avatar_url: '',
    skills: [],
    education: '',
    student_status: 'student',
    portfolio_items: [],
    certifications: [],
    phone_number: '',
  });

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: profiles = [], isLoading: profileLoading, refetch } = useQuery({
    queryKey: ['myProfile', user?.email],
    queryFn: () => base44.entities.PerformerProfile.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  const profile = profiles[0];

  // ===== CORRECCIÓN: Activar edición cuando viene de ProfileProgress =====
  useEffect(() => {
    if (location.state?.section) {
      // Activar modo edición automáticamente
      setIsEditing(true);
      
      // Cambiar a la tab correcta según la sección
      const sectionToTab = {
        'basic': 'profile',
        'about': 'profile',
        'skills': 'profile',
        'education': 'profile',
        'portfolio': 'portfolio',
      };
      
      const targetTab = sectionToTab[location.state.section] || 'profile';
      setActiveTab(targetTab);
      
      // Limpiar el state para evitar que se reactive al navegar
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);
  // =====================================================================

  useEffect(() => {
    if (profile) {
      setFormData({
        display_name: profile.display_name || '',
        bio: profile.bio || '',
        avatar_url: profile.avatar_url || '',
        skills: profile.skills || [],
        education: profile.education || '',
        student_status: profile.student_status || 'student',
        portfolio_items: profile.portfolio_items || [],
        certifications: profile.certifications || [],
        phone_number: profile.phone_number || '',
      });
    } else if (user) {
      setFormData(prev => ({
        ...prev,
        display_name: user.full_name || '',
      }));
    }
  }, [profile, user]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (profile) {
        return base44.entities.PerformerProfile.update(profile.id, data);
      } else {
        return base44.entities.PerformerProfile.create({
          ...data,
          user_email: user.email,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      setIsEditing(false);
    },
  });

  const handleSave = () => {
    saveMutation.mutate(formData);
  };

  // CV Download handlers
  const handleDownloadCV = async () => {
    if (!profile) return;
    setIsGeneratingCV(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      downloadCV(profile);
    } catch (error) {
      console.error('Error generating CV:', error);
    } finally {
      setIsGeneratingCV(false);
    }
  };

  const handlePreviewCV = async () => {
    if (!profile) return;
    setIsGeneratingCV(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      previewCV(profile);
    } catch (error) {
      console.error('Error previewing CV:', error);
    } finally {
      setIsGeneratingCV(false);
    }
  };

  const addSkill = (skill) => {
    if (skill && !formData.skills.includes(skill)) {
      setFormData(prev => ({
        ...prev,
        skills: [...prev.skills, skill]
      }));
    }
    setSkillInput('');
  };

  const removeSkill = (skill) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill)
    }));
  };

  const addPortfolioItem = () => {
    setFormData(prev => ({
      ...prev,
      portfolio_items: [...prev.portfolio_items, { title: '', description: '', url: '', image_url: '' }]
    }));
  };

  const updatePortfolioItem = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      portfolio_items: prev.portfolio_items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const removePortfolioItem = (index) => {
    setFormData(prev => ({
      ...prev,
      portfolio_items: prev.portfolio_items.filter((_, i) => i !== index)
    }));
  };

  const addCertification = () => {
    setFormData(prev => ({
      ...prev,
      certifications: [...prev.certifications, { name: '', issuer: '', date: '', url: '' }]
    }));
  };

  const updateCertification = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      certifications: prev.certifications.map((cert, i) => 
        i === index ? { ...cert, [field]: value } : cert
      )
    }));
  };

  const removeCertification = (index) => {
    setFormData(prev => ({
      ...prev,
      certifications: prev.certifications.filter((_, i) => i !== index)
    }));
  };

  if (userLoading || profileLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <Skeleton className="h-64 rounded-2xl mb-6" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Sign in to view your profile</h2>
        <Button onClick={() => base44.auth.redirectToLogin()}>Sign In</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-slate-900">My Profile</h1>
        <div className="flex items-center gap-2">
          {/* CV Download Button */}
          {profile && !isEditing && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={isGeneratingCV}>
                  {isGeneratingCV ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generando...
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4 mr-2" />
                      CV
                      <ChevronDown className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleDownloadCV}>
                  <Download className="w-4 h-4 mr-2" />
                  Descargar PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handlePreviewCV}>
                  <Eye className="w-4 h-4 mr-2" />
                  Vista Previa
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          
          {/* Edit Button */}
          {profile && !isEditing && (
            <Button onClick={() => setIsEditing(true)} variant="outline">
              <Edit2 className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      {profile && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="border-slate-200/60">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-slate-900">{profile.level || 1}</div>
              <div className="text-sm text-slate-500">Nivel</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200/60">
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center gap-1 text-2xl font-bold text-slate-900">
                {profile.rating?.toFixed(1) || '0.0'}
                <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              </div>
              <div className="text-sm text-slate-500">Rating</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200/60">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-slate-900">{profile.tasks_completed || 0}</div>
              <div className="text-sm text-slate-500">Completadas</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200/60">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-emerald-600">${profile.total_earned || 0}</div>
              <div className="text-sm text-slate-500">Ganado</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* CORRECCIÓN: Usar value y onValueChange para control programático */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-100">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          <TabsTrigger value="certifications">Certifications</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card className="border-slate-200/60">
            <CardHeader>
              <CardTitle>Información de Perfil</CardTitle>
              <CardDescription>
                {isEditing || !profile ? 'Fill in your details to get started' : 'Your public profile information'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar & Basic Info */}
              <div className="flex items-start gap-6">
                <div className="relative">
                  <Avatar className="w-24 h-24 rounded-2xl border-4 border-slate-100">
                    <AvatarImage src={formData.avatar_url} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white text-2xl rounded-2xl">
                      {formData.display_name?.charAt(0) || user.email?.charAt(0)?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="flex-1 space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nombre</Label>
                      {isEditing || !profile ? (
                        <Input
                          value={formData.display_name}
                          onChange={(e) => setFormData(prev => ({ ...prev, display_name: e.target.value }))}
                          placeholder="Tu nombre completo"
                        />
                      ) : (
                        <p className="text-slate-900 font-medium">{profile.display_name}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>Estado</Label>
                      {isEditing || !profile ? (
                        <Select
                          value={formData.student_status}
                          onValueChange={(value) => setFormData(prev => ({ ...prev, student_status: value }))}
                        >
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
                      ) : (
                        <Badge variant="outline" className="capitalize">
                          {profile.student_status?.replace(/_/g, ' ')}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Avatar URL (when editing) */}
              {(isEditing || !profile) && (
                <div className="space-y-2">
                  <Label>Avatar URL</Label>
                  <Input
                    value={formData.avatar_url}
                    onChange={(e) => setFormData(prev => ({ ...prev, avatar_url: e.target.value }))}
                    placeholder="https://example.com/avatar.jpg"
                  />
                </div>
              )}

              {/* Email (read-only) */}
              <div className="space-y-2">
                <Label>Correo electrónico</Label>
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="w-4 h-4" />
                  {user.email}
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-2">
                <Label>Bio</Label>
                {isEditing || !profile ? (
                  <Textarea
                    value={formData.bio}
                    onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                    placeholder="Cuéntale a las empresas sobre ti, tu experiencia y qué tipo de proyectos buscas..."
                    rows={4}
                  />
                ) : (
                  <p className="text-slate-600">{profile.bio || 'No bio added yet'}</p>
                )}
              </div>

              {/* Education */}
              <div className="space-y-2">
                <Label>Educación</Label>
                {isEditing || !profile ? (
                  <Input
                    value={formData.education}
                    onChange={(e) => setFormData(prev => ({ ...prev, education: e.target.value }))}
                    placeholder="ej. Ingeniería en Sistemas en UNAM"
                  />
                ) : (
                  <div className="flex items-center gap-2 text-slate-600">
                    <GraduationCap className="w-4 h-4" />
                    {profile.education || 'Not specified'}
                  </div>
                )}
              </div>

              {/* Skills */}
              <div className="space-y-3">
                <Label>Habilidades</Label>
                {(isEditing || !profile) && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add a skill..."
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill(skillInput))}
                    />
                    <Button type="button" variant="outline" onClick={() => addSkill(skillInput)}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                )}
                
                <div className="flex flex-wrap gap-2">
                  {(isEditing || !profile ? formData.skills : profile.skills || []).map((skill, i) => (
                    <Badge key={i} className="bg-blue-100 text-blue-700 gap-1">
                      {skill}
                      {(isEditing || !profile) && (
                        <X className="w-3 h-3 cursor-pointer hover:text-blue-900" onClick={() => removeSkill(skill)} />
                      )}
                    </Badge>
                  ))}
                </div>

                {(isEditing || !profile) && (
                  <div className="mt-2">
                    <p className="text-xs text-slate-500 mb-2">Suggested:</p>
                    <div className="flex flex-wrap gap-1">
                      {skillSuggestions.filter(s => !formData.skills.includes(s)).slice(0, 8).map(skill => (
                        <Badge
                          key={skill}
                          variant="outline"
                          className="cursor-pointer hover:bg-slate-100 text-xs"
                          onClick={() => addSkill(skill)}
                        >
                          + {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ===== SECCIÓN DE VERIFICACIÓN ===== */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-green-600" />
                  Verificación
                </h3>

                {/* Email verificado — automático */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span className="text-sm text-slate-700">{user?.email}</span>
                  </div>
                  <Badge className="bg-green-100 text-green-700 border-green-200">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Verificado
                  </Badge>
                </div>

                {/* Teléfono */}
                <div className="p-3 rounded-xl border border-slate-100 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400" />
                      <span className="text-sm text-slate-700">Teléfono</span>
                    </div>
                    {profile?.phone_number && profile?.phone_verified ? (
                      <Badge className="bg-green-100 text-green-700 border-green-200">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Verificado
                      </Badge>
                    ) : profile?.phone_number ? (
                      <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">
                        Pendiente
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-slate-400">
                        Sin agregar
                      </Badge>
                    )}
                  </div>
                  {(isEditing || !profile) && (
                    <Input
                      placeholder="+52 55 1234 5678"
                      value={formData.phone_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))}
                      className="h-8 text-sm"
                    />
                  )}
                  {!isEditing && profile?.phone_number && (
                    <p className="text-sm text-slate-600">{profile.phone_number}</p>
                  )}
                </div>
              </div>
              {/* ================================== */}

              {/* Save/Cancel Buttons */}
              {(isEditing || !profile) && (
                <div className="flex gap-3 pt-4">
                  {profile && (
                    <Button variant="outline" onClick={() => setIsEditing(false)}>
                      Cancelar
                    </Button>
                  )}
                  <Button
                    onClick={handleSave}
                    disabled={saveMutation.isPending || !formData.display_name}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {saveMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Guardando...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        {profile ? 'Guardar Cambios' : 'Crear Perfil'}
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="portfolio">
          <Card className="border-slate-200/60">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Portafolio</CardTitle>
                <CardDescription>Muestra tus trabajos anteriores a posibles clientes</CardDescription>
              </div>
              {(isEditing || !profile) && (
                <Button variant="outline" onClick={addPortfolioItem}>
                  <Plus className="w-4 h-4 mr-2" />
                  Agregar proyecto
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {formData.portfolio_items.length === 0 ? (
                <div className="text-center py-12">
                  <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">Aún no tienes proyectos en tu portafolio</p>
                  {!isEditing && profile && (
                    <Button variant="outline" className="mt-4"
                      onClick={() => { setIsEditing(true); addPortfolioItem(); }}>
                      <Plus className="w-4 h-4 mr-2" />
                      Agrega tu primer proyecto
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {formData.portfolio_items.map((item, i) => (
                    <div key={i} className="border border-slate-200 rounded-xl overflow-hidden">
                      {(isEditing || !profile) ? (
                        <div className="p-4 space-y-3">
                          <div className="flex items-center gap-3">
                            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200">
                              {item.image_url
                                ? <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                                : <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-6 h-6 text-slate-300" /></div>
                              }
                            </div>
                            <div className="flex-1 space-y-1">
                              <PortfolioImageUpload currentUrl={item.image_url}
                                onUpload={(url) => updatePortfolioItem(i, 'image_url', url)}
                                userEmail={user?.email} index={i} />
                              <p className="text-xs text-slate-400">JPG, PNG · Máx. 2MB</p>
                            </div>
                          </div>
                          <div className="flex justify-between gap-2">
                            <Input placeholder="Nombre del proyecto" value={item.title}
                              onChange={(e) => updatePortfolioItem(i, 'title', e.target.value)} className="flex-1" />
                            <Button variant="ghost" size="icon" onClick={() => removePortfolioItem(i)}>
                              <X className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                          <Textarea placeholder="Descripción del proyecto" value={item.description}
                            onChange={(e) => updatePortfolioItem(i, 'description', e.target.value)} rows={2} />
                          <Input placeholder="URL del proyecto (GitHub, Behance, etc.)" value={item.url}
                            onChange={(e) => updatePortfolioItem(i, 'url', e.target.value)} />
                        </div>
                      ) : (
                        <div>
                          {item.image_url && (
                            <div className="w-full h-40 overflow-hidden bg-slate-100">
                              <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                            </div>
                          )}
                          <div className="p-4">
                            <h4 className="font-semibold text-slate-900">{item.title}</h4>
                            {item.description && <p className="text-sm text-slate-600 mt-1 line-clamp-2">{item.description}</p>}
                            {item.url && (
                              <a href={item.url} target="_blank" rel="noopener noreferrer"
                                className="text-sm text-blue-600 hover:underline mt-2 inline-flex items-center gap-1">
                                Ver proyecto <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="certifications">
          <Card className="border-slate-200/60">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Certificaciones</CardTitle>
                <CardDescription>Agrega tus certificaciones y logros profesionales</CardDescription>
              </div>
              {(isEditing || !profile) && (
                <Button variant="outline" onClick={addCertification}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Certification
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {formData.certifications.length === 0 ? (
                <div className="text-center py-12">
                  <Award className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">No certifications added yet</p>
                  {!isEditing && profile && (
                    <Button 
                      variant="outline" 
                      className="mt-4"
                      onClick={() => {
                        setIsEditing(true);
                        addCertification();
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add your first certification
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {formData.certifications.map((cert, i) => (
                    <div key={i} className="p-4 border border-slate-200 rounded-xl">
                      {(isEditing || !profile) ? (
                        <div className="grid md:grid-cols-2 gap-3">
                          <Input
                            placeholder="Nombre de la certificación"
                            value={cert.name}
                            onChange={(e) => updateCertification(i, 'name', e.target.value)}
                          />
                          <Input
                            placeholder="Organización emisora"
                            value={cert.issuer}
                            onChange={(e) => updateCertification(i, 'issuer', e.target.value)}
                          />
                          <Input
                            type="date"
                            value={cert.date}
                            onChange={(e) => updateCertification(i, 'date', e.target.value)}
                          />
                          <div className="flex gap-2">
                            <Input
                              placeholder="URL de verificación (opcional)"
                              value={cert.url}
                              onChange={(e) => updateCertification(i, 'url', e.target.value)}
                            />
                            <Button variant="ghost" size="icon" onClick={() => removeCertification(i)}>
                              <X className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                            <Award className="w-6 h-6 text-amber-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-slate-900">{cert.name}</h4>
                            <p className="text-sm text-slate-600">{cert.issuer}</p>
                            {cert.date && <p className="text-xs text-slate-500 mt-1">{cert.date}</p>}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}