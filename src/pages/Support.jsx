import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { NotificationService } from "@/services/NotificationService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  HelpCircle,
  MessageSquare,
  FileText,
  Shield,
  AlertTriangle,
  Mail,
  Phone,
  Clock,
  CheckCircle,
  Loader2,
  Send,
  ExternalLink,
  Search,
  ChevronRight
} from "lucide-react";

const faqCategories = [
  {
    title: "Primeros Pasos",
    items: [
      {
        question: "¿Cómo creo una cuenta?",
        answer: "Haz clic en el botón 'Comenzar' en la página principal y sigue el proceso de registro. Necesitarás verificar tu correo electrónico para completar la configuración."
      },
      {
        question: "¿Cuál es la diferencia entre una cuenta de Empresa y de Performer?",
        answer: "Las empresas publican tareas y contratan performers. Los performers buscan y completan tareas. Puedes ser ambos - simplemente crea ambos perfiles en tu cuenta."
      },
      {
        question: "¿Cómo me verifico?",
        answer: "Las empresas pueden solicitar verificación a través de Configuración de Empresa. Los performers construyen confianza completando tareas y ganando reseñas positivas."
      }
    ]
  },
  {
    title: "Tareas y Pagos",
    items: [
      {
        question: "¿Cómo funcionan los pagos?",
        answer: "Los pagos se mantienen en custodia cuando se asigna una tarea. Una vez que el trabajo se entrega y es aprobado por la empresa, el pago se libera a la billetera del performer."
      },
      {
        question: "¿Qué pasa si mi trabajo es rechazado injustamente?",
        answer: "Puedes abrir una disputa a través de la página de la tarea. Nuestro equipo revisará la situación y tomará una decisión justa basada en la evidencia proporcionada."
      },
      {
        question: "¿Cuándo puedo retirar mis ganancias?",
        answer: "Las ganancias están disponibles 3 días después de la aprobación. Puedes retirar vía PayPal, transferencia bancaria o crypto (mínimo $20)."
      }
    ]
  },
  {
    title: "NDAs y Acuerdos",
    items: [
      {
        question: "¿Qué es un NDA?",
        answer: "Un Acuerdo de No Divulgación (NDA) es un contrato legal que protege información confidencial. Algunas tareas requieren que firmes un NDA antes de ver los detalles completos."
      },
      {
        question: "¿Los NDAs son legalmente vinculantes?",
        answer: "Sí, todos los acuerdos en TaskFlow son contratos digitales legalmente vinculantes. Tu firma digital se registra con marca de tiempo y dirección IP."
      },
      {
        question: "¿Puedo crear plantillas de NDA personalizadas?",
        answer: "Sí, las empresas pueden crear plantillas de NDA personalizadas en la sección de Acuerdos, o usar nuestras plantillas prediseñadas."
      }
    ]
  },
  {
    title: "Disputas y Problemas",
    items: [
      {
        question: "¿Cómo reporto un problema con una tarea?",
        answer: "Ve a la página de la tarea y haz clic en 'Reportar Problema'. Proporciona información detallada sobre el problema y cualquier evidencia de respaldo."
      },
      {
        question: "¿Qué sucede durante una disputa?",
        answer: "Ambas partes pueden presentar evidencia. Nuestro equipo revisa el caso dentro de 48 horas y toma una decisión vinculante. Los fondos se retienen hasta la resolución."
      },
      {
        question: "¿Puedo apelar una decisión de disputa?",
        answer: "Puedes solicitar una apelación dentro de los 7 días de la decisión. Se debe proporcionar evidencia adicional para su consideración."
      }
    ]
  }
];

const disputeReasons = [
  { value: "work_rejected_unfairly", label: "Trabajo rechazado injustamente" },
  { value: "payment_not_received", label: "Pago no recibido" },
  { value: "work_not_delivered", label: "Trabajo no entregado" },
  { value: "quality_issues", label: "Problemas de calidad" },
  { value: "communication_problems", label: "Problemas de comunicación" },
  { value: "nda_violation", label: "Violación de NDA/Acuerdo" },
  { value: "other", label: "Otro" },
];

export default function Support() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showDisputeDialog, setShowDisputeDialog] = useState(false);
  const [disputeForm, setDisputeForm] = useState({
    task_id: '',
    reason: '',
    description: '',
  });

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) return base44.auth.me();
      return null;
    },
  });

  const { data: myTasks = [] } = useQuery({
    queryKey: ['myInvolvedTasks', user?.email],
    queryFn: async () => {
      const assigned = await base44.entities.Task.filter({ assigned_to: user?.email });
      const companies = await base44.entities.Company.filter({ owner_email: user?.email });
      let created = [];
      if (companies.length > 0) {
        created = await base44.entities.Task.filter({ company_id: companies[0].id });
      }
      return [...assigned, ...created];
    },
    enabled: !!user?.email,
  });

  const { data: myDisputes = [] } = useQuery({
    queryKey: ['myDisputes', user?.email],
    queryFn: () => base44.entities.Dispute.filter({ raised_by: user?.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const createDisputeMutation = useMutation({
    mutationFn: async (disputeData) => {
      const task = myTasks.find(t => t.id === disputeData.task_id);
      const isPerformer = task?.assigned_to === user.email;
      
      // La otra parte: si soy performer notifica a empresa, si soy empresa notifica a performer
      const otherPartyEmail = isPerformer 
        ? task?.created_by // El creador de la tarea (empresa)
        : task?.assigned_to;
      
      const result = await base44.entities.Dispute.create({
        ...disputeData,
        task_title: task?.title,
        raised_by: user.email,
        raised_by_type: isPerformer ? 'performer' : 'company',
        against: isPerformer ? task?.company_id : task?.assigned_to,
        company_id: task?.company_id,
        status: 'open',
      });
      
      // Notificar a la otra parte
      if (otherPartyEmail) {
        try {
          await NotificationService.disputeOpened(
            otherPartyEmail,
            user.full_name,
            task?.title,
            result.id
          );
        } catch (error) {
          console.error('Error enviando notificación de disputa:', error);
        }
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myDisputes'] });
      setShowDisputeDialog(false);
      setDisputeForm({ task_id: '', reason: '', description: '' });
    },
  });

  const filteredFaqs = searchQuery
    ? faqCategories.map(cat => ({
        ...cat,
        items: cat.items.filter(item =>
          item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.answer.toLowerCase().includes(searchQuery.toLowerCase())
        )
      })).filter(cat => cat.items.length > 0)
    : faqCategories;

  const disputeStatusColors = {
    open: "bg-amber-100 text-amber-700",
    under_review: "bg-blue-100 text-blue-700",
    resolved: "bg-green-100 text-green-700",
    escalated: "bg-red-100 text-red-700",
    closed: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/25">
          <HelpCircle className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900">Ayuda y Soporte</h1>
        <p className="mt-2 text-slate-600">
          Encuentra respuestas, abre disputas o contacta con nuestro equipo
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-4 mb-12">
        <Card className="border-slate-200/60 hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => window.location.href = 'mailto:soporte@necsup.com?subject=Soporte NECSUP'}>
          <CardContent className="p-6 text-center">
            <MessageSquare className="w-10 h-10 text-blue-600 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-900">Contactar Soporte</h3>
            <p className="text-sm text-slate-600 mt-1">Escríbenos y te respondemos en 24h</p>
          </CardContent>
        </Card>
        
        <Card 
          className="border-slate-200/60 hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => user && setShowDisputeDialog(true)}
        >
          <CardContent className="p-6 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-900">Abrir Disputa</h3>
            <p className="text-sm text-slate-600 mt-1">Reportar un problema con una tarea</p>
          </CardContent>
        </Card>
        
        <Card className="border-slate-200/60 hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => window.location.href = 'mailto:soporte@necsup.com'}>
          <CardContent className="p-6 text-center">
            <Mail className="w-10 h-10 text-violet-600 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-900">Email de Soporte</h3>
            <p className="text-sm text-slate-600 mt-1">soporte@necsup.com</p>
          </CardContent>
        </Card>
      </div>

      {/* FAQ Search */}
      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <Input
          placeholder="Buscar en preguntas frecuentes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-12 h-12 bg-white text-base"
        />
      </div>

      {/* FAQ Sections */}
      <div className="space-y-6 mb-12">
        {filteredFaqs.map((category, i) => (
          <Card key={i} className="border-slate-200/60">
            <CardHeader>
              <CardTitle className="text-lg">{category.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {category.items.map((item, j) => (
                  <AccordionItem key={j} value={`item-${i}-${j}`}>
                    <AccordionTrigger className="text-left hover:no-underline">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-slate-600">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* My Disputes */}
      {user && myDisputes.length > 0 && (
        <Card className="border-slate-200/60 mb-12">
          <CardHeader>
            <CardTitle>Mis Disputas</CardTitle>
            <CardDescription>Rastrea el estado de tus disputas abiertas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {myDisputes.map(dispute => (
                <div key={dispute.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div>
                    <p className="font-medium text-slate-900">{dispute.task_title}</p>
                    <p className="text-sm text-slate-600 mt-1 capitalize">
                      {dispute.reason?.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <Badge className={disputeStatusColors[dispute.status]}>
                    {dispute.status === 'open' ? 'Abierta' :
                     dispute.status === 'under_review' ? 'En Revisión' :
                     dispute.status === 'resolved' ? 'Resuelta' :
                     dispute.status === 'escalated' ? 'Escalada' :
                     dispute.status === 'closed' ? 'Cerrada' : dispute.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Contact Info */}
      <Card className="border-slate-200/60 bg-gradient-to-r from-blue-50 to-violet-50">
        <CardContent className="p-8">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div>
              <Clock className="w-8 h-8 text-blue-600 mx-auto mb-3" />
              <h3 className="font-semibold text-slate-900">Tiempo de Respuesta</h3>
              <p className="text-sm text-slate-600 mt-1">Generalmente dentro de 24 horas</p>
            </div>
            <div>
              <Mail className="w-8 h-8 text-violet-600 mx-auto mb-3" />
              <h3 className="font-semibold text-slate-900">Email</h3>
              <p className="text-sm text-slate-600 mt-1">soporte@necsup.com</p>
            </div>
            <div>
              <Shield className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
              <h3 className="font-semibold text-slate-900">Confianza y Seguridad</h3>
              <p className="text-sm text-slate-600 mt-1">seguridad@necsup.com</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dispute Dialog */}
      <Dialog open={showDisputeDialog} onOpenChange={setShowDisputeDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Abrir una Disputa</DialogTitle>
            <DialogDescription>
              Reporta un problema con una tarea. Nuestro equipo revisará y responderá dentro de 48 horas.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Seleccionar Tarea</Label>
              <Select
                value={disputeForm.task_id}
                onValueChange={(value) => setDisputeForm(prev => ({ ...prev, task_id: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Elige una tarea" />
                </SelectTrigger>
                <SelectContent>
                  {myTasks.map(task => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Motivo</Label>
              <Select
                value={disputeForm.reason}
                onValueChange={(value) => setDisputeForm(prev => ({ ...prev, reason: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar motivo" />
                </SelectTrigger>
                <SelectContent>
                  {disputeReasons.map(reason => (
                    <SelectItem key={reason.value} value={reason.value}>
                      {reason.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Descripción</Label>
              <Textarea
                placeholder="Describe el problema en detalle. Incluye cualquier evidencia o contexto relevante..."
                value={disputeForm.description}
                onChange={(e) => setDisputeForm(prev => ({ ...prev, description: e.target.value }))}
                rows={5}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDisputeDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => createDisputeMutation.mutate(disputeForm)}
              disabled={createDisputeMutation.isPending || !disputeForm.task_id || !disputeForm.reason || !disputeForm.description}
              className="bg-red-600 hover:bg-red-700"
            >
              {createDisputeMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Enviar Disputa
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}