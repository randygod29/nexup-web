/**
 * DeliveryModal — Modal reutilizable para entregar trabajo
 * Usado en Dashboard.jsx y TaskDetail.jsx
 *
 * Props:
 *  - isOpen: boolean
 *  - onClose: () => void
 *  - task: { id, title, payment_amount }
 *  - userEmail: string
 *  - userName: string
 *  - companyEmail: string
 *  - onSuccess: () => void  (callback tras entrega exitosa)
 */
import React, { useState, useRef } from "react";
import { base44, supabase } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NotificationService } from "@/services/NotificationService";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Send,
  Paperclip,
  X,
  Loader2,
  AlertTriangle,
  ImageIcon,
  File,
} from "lucide-react";

export default function DeliveryModal({ isOpen, onClose, task, userEmail, userName, companyEmail, onSuccess }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryLink, setDeliveryLink] = useState('');
  const [deliveryFiles, setDeliveryFiles] = useState([]);
  const [actualHours, setActualHours] = useState('');
  const [uploadProgress, setUploadProgress] = useState(false);

  const handleClose = () => {
    setDeliveryNotes('');
    setDeliveryLink('');
    setDeliveryFiles([]);
    setActualHours('');
    setUploadProgress(false);
    onClose();
  };

  const submitWorkMutation = useMutation({
    mutationFn: async () => {
      setUploadProgress(true);

      // Subir archivos a Supabase Storage
      let uploadedFiles = [];
      if (deliveryFiles.length > 0) {
        for (const file of deliveryFiles) {
          try {
            const fileName = `deliveries/${task.id}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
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
                type: file.type,
                size: file.size,
              });
            }
          } catch (e) {
            console.error('Error subiendo archivo:', e);
          }
        }
      }
      setUploadProgress(false);

      // Actualizar tarea
      await base44.entities.Task.update(task.id, {
        status: 'under_review',
        submitted_at: new Date().toISOString(),
        delivery_notes: deliveryNotes || null,
        delivery_link: deliveryLink || null,
        delivery_files: uploadedFiles.length > 0 ? JSON.stringify(uploadedFiles) : null,
        actual_hours: actualHours ? parseFloat(actualHours) : null,
      });

      // Mensaje automático en el chat
      try {
        let msgContent = `📦 He entregado mi trabajo para la tarea "${task.title}".`;
        if (deliveryNotes) msgContent += `\n\nNotas: ${deliveryNotes}`;
        if (deliveryLink) msgContent += `\n\n— Enlace: ${deliveryLink}`;
        if (uploadedFiles.length > 0) {
          msgContent += `\n\n📎 Archivos adjuntos (${uploadedFiles.length}):`;
          uploadedFiles.forEach(f => { msgContent += `\n• ${f.name}`; });
        }

        const conversationId = `conv_${task.id}_`;
        const existingConvs = await base44.entities.Message.filter({ conversation_id: { startsWith: conversationId } });
        const convId = existingConvs.length > 0
          ? existingConvs[0].conversation_id
          : `conv_${task.id}_${Date.now()}`;

        await base44.entities.Message.create({
          conversation_id: convId,
          task_id: task.id,
          sender_email: userEmail,
          sender_name: userName,
          recipient_email: companyEmail,
          content: msgContent,
          read: false,
          message_type: uploadedFiles.length > 0 ? 'file' : 'text',
          attachments: uploadedFiles,
        });
      } catch (e) {
        console.warn('No se pudo enviar mensaje automático:', e.message);
      }

      // Notificación
      try {
        await NotificationService.taskCompleted(companyEmail, task.title, userName, task.id);
      } catch (e) {
        console.warn('Error notificación:', e.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignedTasks'] });
      queryClient.invalidateQueries({ queryKey: ['companyTasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', task?.id] });
      handleClose();
      if (onSuccess) onSuccess();
    },
  });

  const canSubmit = (deliveryNotes.trim() || deliveryLink.trim() || deliveryFiles.length > 0)
    && !submitWorkMutation.isPending
    && !uploadProgress;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="w-5 h-5 text-green-600" />
            Entregar Trabajo
          </DialogTitle>
          <DialogDescription>
            Describe lo que has realizado y adjunta archivos o enlaces
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Info de la tarea */}
          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="text-sm text-slate-500">Tarea</p>
            <p className="font-medium text-slate-900">{task?.title}</p>
            {task?.payment_amount > 0 && (
              <p className="text-sm text-green-600 mt-1">Pago: ${task?.payment_amount}</p>
            )}
          </div>

          {/* Descripción */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Descripción del trabajo realizado</label>
            <Textarea
              placeholder="Explica qué hiciste, qué archivos incluyes, notas importantes..."
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              rows={4}
            />
          </div>

          {/* Horas realmente dedicadas */}
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Horas realmente dedicadas
              <span className="text-slate-400 font-normal ml-1">(opcional)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0.5"
                max="999"
                step="0.5"
                placeholder="ej. 4.5"
                value={actualHours}
                onChange={(e) => setActualHours(e.target.value)}
                className="flex h-10 w-32 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              />
              <span className="text-sm text-slate-500">horas</span>
              {task?.estimated_hours && (
                <span className="text-xs text-slate-400">
                  (estimadas: {task.estimated_hours}h)
                </span>
              )}
            </div>
          </div>

          {/* Archivos */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Archivos adjuntos</label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.txt,.csv,.json,.js,.py,.html,.css,.fig,.sketch,.ai,.psd,.mp4,.mov,.mp3"
              onChange={(e) => {
                setDeliveryFiles(prev => [...prev, ...Array.from(e.target.files)]);
                e.target.value = '';
              }}
            />

            {deliveryFiles.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {deliveryFiles.map((file, idx) => {
                  const isImage = file.type?.startsWith('image/');
                  const sizeStr = file.size > 1024 * 1024
                    ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                    : `${(file.size / 1024).toFixed(0)} KB`;
                  return (
                    <div key={idx} className="flex items-center gap-3 p-2 bg-slate-50 rounded-lg border border-slate-200">
                      <div className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 ${isImage ? 'bg-blue-100' : 'bg-slate-200'}`}>
                        {isImage
                          ? <ImageIcon className="w-4 h-4 text-blue-600" />
                          : <File className="w-4 h-4 text-slate-600" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate">{file.name}</p>
                        <p className="text-xs text-slate-500">{sizeStr}</p>
                      </div>
                      <button
                        onClick={() => setDeliveryFiles(prev => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full border-dashed"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="w-4 h-4 mr-2" />
              {deliveryFiles.length > 0
                ? `Agregar más archivos (${deliveryFiles.length} seleccionados)`
                : 'Seleccionar archivos'
              }
            </Button>
            <p className="text-xs text-slate-500">
              Imágenes, PDFs, documentos, código, archivos comprimidos, etc. (máx. 50 MB por archivo)
            </p>
          </div>

          {/* Enlace */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Enlace adicional (opcional)</label>
            <input
              type="url"
              placeholder="https://drive.google.com/... o enlace externo"
              value={deliveryLink}
              onChange={(e) => setDeliveryLink(e.target.value)}
              className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            />
          </div>

          {/* Aviso */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                Al entregar, la tarea pasará a revisión. La empresa revisará tu trabajo y podrá aprobarlo o solicitar cambios.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            onClick={() => submitWorkMutation.mutate()}
            disabled={!canSubmit}
            className="bg-green-600 hover:bg-green-700"
          >
            {(submitWorkMutation.isPending || uploadProgress) ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {deliveryFiles.length > 0 ? 'Subiendo archivos...' : 'Enviando...'}
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Entregar Trabajo
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}