import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  FileText,
  Shield,
  Lock,
  CheckCircle,
  Clock,
  Plus,
  Eye,
  Download,
  Loader2,
  AlertTriangle,
  Copy,
  Pencil
} from "lucide-react";

const agreementTemplates = [
  {
    id: 'nda-standard',
    type: 'nda',
    title: 'NDA Estándar',
    description: 'Acuerdo de confidencialidad básico para tareas generales',
    content: `ACUERDO DE CONFIDENCIALIDAD (NDA)

Este Acuerdo de Confidencialidad ("Acuerdo") se celebra a partir de [FECHA] entre:

PARTE DIVULGADORA: [NOMBRE DE LA EMPRESA] ("Empresa")
PARTE RECEPTORA: [NOMBRE DEL PERFORMER] ("Performer")

1. INFORMACIÓN CONFIDENCIAL
"Información Confidencial" significa cualquier información no pública divulgada por la Empresa al Performer, incluyendo pero no limitándose a:
- Estrategias y planes de negocio
- Datos técnicos y especificaciones
- Diseños y características de productos
- Información de clientes
- Datos financieros y proyecciones
- Cualquier información marcada como "confidencial"

2. OBLIGACIONES
El Performer se compromete a:
- Mantener toda la Información Confidencial en estricta confidencialidad
- No divulgar Información Confidencial a terceros
- Usar la Información Confidencial únicamente para completar la tarea asignada
- Devolver o destruir toda la Información Confidencial al finalizar la tarea o cuando sea solicitado

3. EXCLUSIONES
Este Acuerdo no aplica a información que:
- Era de conocimiento público al momento de la divulgación
- Se hizo pública sin culpa del Performer
- Fue desarrollada de forma independiente por el Performer

4. VIGENCIA
Este Acuerdo permanecerá vigente por dos (2) años a partir de la fecha de firma.

5. LEY APLICABLE
Este Acuerdo se regirá por la ley aplicable.

Al aceptar este Acuerdo, ambas partes aceptan los términos establecidos.`
  },
  {
    id: 'nda-strict',
    type: 'nda',
    title: 'NDA Estricto',
    description: 'NDA reforzado con protecciones adicionales',
    content: `ACUERDO DE CONFIDENCIALIDAD ESTRICTO

Este Acuerdo de Confidencialidad Estricto ("Acuerdo") es un contrato legalmente vinculante...

[Versión reforzada con términos más estrictos y penalidades]`
  },
  {
    id: 'service-agreement',
    type: 'service',
    title: 'Acuerdo de Servicio',
    description: 'Términos estándar de servicio para la realización de tareas',
    content: `ACUERDO DE SERVICIO

Este Acuerdo de Servicio establece los términos bajo los cuales el Performer realizará la tarea asignada...

1. ALCANCE DEL TRABAJO
2. ENTREGABLES
3. TÉRMINOS DE PAGO
4. PROPIEDAD INTELECTUAL
5. GARANTÍAS
6. LIMITACIÓN DE RESPONSABILIDAD`
  }
];

const statusColors = {
  pending: "bg-amber-100 text-amber-700",
  signed: "bg-green-100 text-green-700",
  expired: "bg-slate-100 text-slate-700",
  revoked: "bg-red-100 text-red-700",
};

const statusLabels = {
  pending: "Pendiente",
  signed: "Firmado",
  expired: "Expirado",
  revoked: "Revocado",
};

export default function Agreements() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("my-agreements");
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [previewAgreement, setPreviewAgreement] = useState(null);

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: myAgreements = [], isLoading: agreementsLoading } = useQuery({
    queryKey: ['myAgreements', user?.email],
    queryFn: () => base44.entities.Agreement.filter({ performer_email: user?.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  const company = companies[0];

  const { data: companyTemplates = [] } = useQuery({
    queryKey: ['companyTemplates', company?.id],
    queryFn: () => base44.entities.Agreement.filter({ company_id: company?.id, is_template: true }),
    enabled: !!company?.id,
  });

  const createTemplateMutation = useMutation({
    mutationFn: async (templateData) => {
      return base44.entities.Agreement.create({
        ...templateData,
        company_id: company.id,
        is_template: true,
        status: 'pending'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companyTemplates'] });
      setShowTemplateDialog(false);
    },
  });

  const handleUseTemplate = (template) => {
    setSelectedTemplate({
      title: template.title,
      type: template.type,
      content: template.content,
    });
    setShowTemplateDialog(true);
  };

  if (userLoading || agreementsLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión para ver tus acuerdos</h2>
        <Button onClick={() => base44.auth.redirectToLogin()}>Iniciar Sesión</Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Acuerdos y NDAs</h1>
          <p className="mt-2 text-slate-600">
            Gestiona tus acuerdos firmados y plantillas de NDA
          </p>
        </div>
        {company && (
          <Button onClick={() => setShowTemplateDialog(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Crear Plantilla
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-100 mb-6">
          <TabsTrigger value="my-agreements">Mis Acuerdos</TabsTrigger>
          {company && <TabsTrigger value="templates">Mis Plantillas</TabsTrigger>}
          <TabsTrigger value="library">Biblioteca</TabsTrigger>
        </TabsList>

        {/* Mis Acuerdos */}
        <TabsContent value="my-agreements">
          {myAgreements.length === 0 ? (
            <Card className="border-slate-200/60">
              <CardContent className="py-16 text-center">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin Acuerdos Aún</h3>
                <p className="text-slate-600">
                  Los acuerdos que firmes para tareas aparecerán aquí
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {myAgreements.map(agreement => (
                <Card key={agreement.id} className="border-slate-200/60">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                          <Lock className="w-6 h-6 text-amber-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {agreement.task_title || agreement.title || 'Acuerdo de Confidencialidad'}
                          </h3>
                          <p className="text-sm text-slate-600 mt-1">
                            {agreement.company_name || 'Empresa'} • NDA
                          </p>
                          {agreement.task_id && (
                            <p className="text-xs text-slate-400 mt-1">Tarea ID: {agreement.task_id}</p>
                          )}
                          {agreement.signed_at && (
                            <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-green-500" />
                              Firmado el {format(new Date(agreement.signed_at), "d 'de' MMMM, yyyy", { locale: es })}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={statusColors[agreement.status] || statusColors.pending}>
                          {statusLabels[agreement.status] || agreement.status}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setPreviewAgreement(agreement);
                            setShowPreviewDialog(true);
                          }}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Ver
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Plantillas de Empresa */}
        {company && (
          <TabsContent value="templates">
            {companyTemplates.length === 0 ? (
              <Card className="border-slate-200/60">
                <CardContent className="py-16 text-center">
                  <Shield className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin Plantillas Creadas</h3>
                  <p className="text-slate-600 mb-4">
                    Crea plantillas de NDA para usar al publicar tareas confidenciales
                  </p>
                  <Button onClick={() => setShowTemplateDialog(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Crear Plantilla
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {companyTemplates.map(template => (
                  <Card key={template.id} className="border-slate-200/60">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                          <Lock className="w-6 h-6 text-amber-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-slate-900">{template.title}</h3>
                          <p className="text-sm text-slate-600 mt-1">Plantilla NDA</p>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <Button variant="outline" size="sm" className="flex-1">
                          <Pencil className="w-4 h-4 mr-1" />
                          Editar
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1">
                          <Copy className="w-4 h-4 mr-1" />
                          Duplicar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        )}

        {/* Biblioteca de Plantillas */}
        <TabsContent value="library">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agreementTemplates.map(template => (
              <Card key={template.id} className="border-slate-200/60 hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center mb-2">
                    <Lock className="w-6 h-6 text-amber-600" />
                  </div>
                  <CardTitle className="text-lg">{template.title}</CardTitle>
                  <CardDescription>{template.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setPreviewAgreement(template);
                        setShowPreviewDialog(true);
                      }}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Vista Previa
                    </Button>
                    {company && (
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => handleUseTemplate(template)}
                      >
                        Usar
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Crear Plantilla Dialog */}
      <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crear Plantilla de Acuerdo</DialogTitle>
            <DialogDescription>
              Crea una plantilla reutilizable para tus acuerdos de tareas
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nombre de la Plantilla</Label>
              <Input
                placeholder="Ej: NDA estándar para tareas de diseño"
                value={selectedTemplate?.title || ''}
                onChange={(e) => setSelectedTemplate(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Contenido del Acuerdo</Label>
              <Textarea
                placeholder="Escribe el texto completo del acuerdo..."
                value={selectedTemplate?.content || ''}
                onChange={(e) => setSelectedTemplate(prev => ({ ...prev, content: e.target.value }))}
                rows={15}
                className="font-mono text-sm"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTemplateDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => createTemplateMutation.mutate({
                title: selectedTemplate?.title,
                type: selectedTemplate?.type || 'nda',
                content: selectedTemplate?.content,
              })}
              disabled={createTemplateMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {createTemplateMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Guardando...
                </>
              ) : (
                'Guardar Plantilla'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Vista Previa Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {previewAgreement?.task_title || previewAgreement?.title || 'Acuerdo de Confidencialidad'}
            </DialogTitle>
            <DialogDescription>
              {previewAgreement?.company_name ? `${previewAgreement.company_name} • ` : ''}NDA
              {previewAgreement?.signed_at && ` • Firmado el ${format(new Date(previewAgreement.signed_at), "d 'de' MMMM, yyyy", { locale: es })}`}
            </DialogDescription>
          </DialogHeader>

          <div className="bg-slate-50 rounded-xl p-6 text-sm text-slate-700 whitespace-pre-wrap font-mono">
            {previewAgreement?.nda_text || previewAgreement?.content || 'Sin contenido disponible'}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPreviewDialog(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}