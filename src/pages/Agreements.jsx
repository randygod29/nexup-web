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
  Pencil,
  Briefcase,
} from "lucide-react";

const agreementTemplates = [
  {
    id: 'nda-standard',
    type: 'nda',
    title: 'Standard NDA',
    description: 'Basic non-disclosure agreement for general tasks',
    content: `NON-DISCLOSURE AGREEMENT

This Non-Disclosure Agreement ("Agreement") is entered into as of [DATE] by and between:

DISCLOSING PARTY: [COMPANY NAME] ("Company")
RECEIVING PARTY: [PERFORMER NAME] ("Performer")

1. CONFIDENTIAL INFORMATION
"Confidential Information" means any non-public information disclosed by Company to Performer, including but not limited to:
- Business strategies and plans
- Technical data and specifications
- Product designs and features
- Customer and client information
- Financial data and projections
- Any information marked as "confidential"

2. OBLIGATIONS
The Performer agrees to:
- Hold all Confidential Information in strict confidence
- Not disclose any Confidential Information to third parties
- Use Confidential Information solely for the purpose of completing the assigned task
- Return or destroy all Confidential Information upon request or task completion

3. EXCLUSIONS
This Agreement does not apply to information that:
- Was publicly known at the time of disclosure
- Becomes publicly known through no fault of the Performer
- Was independently developed by the Performer

4. TERM
This Agreement shall remain in effect for two (2) years from the date of signing.

5. GOVERNING LAW
This Agreement shall be governed by applicable law.

By accepting this Agreement, both parties agree to the terms stated above.`
  },
  {
    id: 'nda-strict',
    type: 'nda',
    title: 'Strict NDA',
    description: 'Enhanced NDA with additional protections',
    content: `STRICT NON-DISCLOSURE AGREEMENT

This Strict Non-Disclosure Agreement ("Agreement") is a legally binding contract...

[Enhanced version with stricter terms and penalties]`
  },
  {
    id: 'service-agreement',
    type: 'service',
    title: 'Service Agreement',
    description: 'Standard service terms for task completion',
    content: `SERVICE AGREEMENT

This Service Agreement outlines the terms under which the Performer will complete the assigned task...

1. SCOPE OF WORK
2. DELIVERABLES
3. PAYMENT TERMS
4. INTELLECTUAL PROPERTY
5. WARRANTIES
6. LIMITATION OF LIABILITY`
  }
];

const statusColors = {
  pending: "bg-amber-100 text-amber-700",
  signed: "bg-green-100 text-green-700",
  expired: "bg-slate-100 text-slate-700",
  revoked: "bg-red-100 text-red-700",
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
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Sign in to view agreements</h2>
        <Button onClick={() => base44.auth.redirectToLogin()}>Sign In</Button>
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
            Consulta los acuerdos que has firmado y gestiona tus plantillas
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
          {company && <TabsTrigger value="templates">Plantillas NDA</TabsTrigger>}
          <TabsTrigger value="library">Biblioteca</TabsTrigger>
        </TabsList>

        {/* Mis Acuerdos */}
        <TabsContent value="my-agreements">
          {myAgreements.length === 0 ? (
            <Card className="border-slate-200/60">
              <CardContent className="py-16 text-center">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin acuerdos firmados</h3>
                <p className="text-slate-600">
                  Los NDAs que firmes al aplicar a tareas aparecerán aquí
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
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          agreement.type === 'nda' ? 'bg-amber-100' : 'bg-blue-100'
                        }`}>
                          {agreement.type === 'nda' ? (
                            <Lock className="w-6 h-6 text-amber-600" />
                          ) : (
                            <FileText className="w-6 h-6 text-blue-600" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">{agreement.title}</h3>
                          <p className="text-sm text-slate-600 mt-1">
                            {agreement.type === 'nda' ? 'Acuerdo de Confidencialidad' : 'Acuerdo de Servicio'}
                          </p>
                          {agreement.signed_at && (
                            <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-green-500" />
                              Firmado el {format(new Date(agreement.signed_at), "d 'de' MMMM, yyyy", { locale: es })}
                            </p>
                          )}
                          {agreement.task_id && (
                            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                              <Briefcase className="w-3 h-3" />
                              Tarea ID: {agreement.task_id}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={statusColors[agreement.status] || 'bg-slate-100 text-slate-600'}>
                          {agreement.status === 'signed' ? 'Firmado' : agreement.status === 'pending' ? 'Pendiente' : agreement.status}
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

        {/* Company Templates */}
        {company && (
          <TabsContent value="templates">
            {companyTemplates.length === 0 ? (
              <Card className="border-slate-200/60">
                <CardContent className="py-16 text-center">
                  <Shield className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin plantillas creadas</h3>
                  <p className="text-slate-600 mb-4">
                    Crea plantillas NDA para usar al publicar tareas confidenciales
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
                          <p className="text-sm text-slate-600 mt-1 capitalize">
                            {template.type?.replace(/_/g, ' ')} Template
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <Button variant="outline" size="sm" className="flex-1">
                          <Pencil className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1">
                          <Copy className="w-4 h-4 mr-1" />
                          Duplicate
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        )}

        {/* Biblioteca */}
        <TabsContent value="library">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agreementTemplates.map(template => (
              <Card key={template.id} className="border-slate-200/60 hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-2 ${
                    template.type === 'nda' ? 'bg-amber-100' : 'bg-blue-100'
                  }`}>
                    {template.type === 'nda' ? (
                      <Lock className="w-6 h-6 text-amber-600" />
                    ) : (
                      <FileText className="w-6 h-6 text-blue-600" />
                    )}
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
                      Preview
                    </Button>
                    {company && (
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => handleUseTemplate(template)}
                      >
                        Use Template
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Create/Edit Template Dialog */}
      <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Agreement Template</DialogTitle>
            <DialogDescription>
              Create a reusable template for your task agreements
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Template Name</Label>
              <Input
                placeholder="e.g., Standard NDA for Design Tasks"
                value={selectedTemplate?.title || ''}
                onChange={(e) => setSelectedTemplate(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Agreement Content</Label>
              <Textarea
                placeholder="Enter the full agreement text..."
                value={selectedTemplate?.content || ''}
                onChange={(e) => setSelectedTemplate(prev => ({ ...prev, content: e.target.value }))}
                rows={15}
                className="font-mono text-sm"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTemplateDialog(false)}>
              Cancel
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
                  Saving...
                </>
              ) : (
                'Save Template'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{previewAgreement?.title}</DialogTitle>
            <DialogDescription>
              {previewAgreement?.type === 'nda' ? 'Non-Disclosure Agreement' : 'Service Agreement'}
            </DialogDescription>
          </DialogHeader>

          <div className="bg-slate-50 rounded-xl p-6 text-sm text-slate-700 whitespace-pre-wrap font-mono">
            {previewAgreement?.content}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPreviewDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}