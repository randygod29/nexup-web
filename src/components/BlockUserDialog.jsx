import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Ban,
  Loader2,
  CheckCircle,
  UserX,
  AlertTriangle,
  Shield
} from "lucide-react";

export default function BlockUserDialog({ 
  open, 
  onOpenChange, 
  targetEmail,
  targetName,
  blockerEmail 
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const blockUserMutation = useMutation({
    mutationFn: async () => {
      // Crear registro de bloqueo
      // Nota: Necesitas crear la tabla 'blocked_users' en Supabase
      return await base44.entities.BlockedUser.create({
        blocker_email: blockerEmail,
        blocked_email: targetEmail,
        blocked_name: targetName,
        reason: reason,
        created_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries(['blockedUsers']);
    },
  });

  const handleSubmit = () => {
    blockUserMutation.mutate();
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setReason('');
      setSubmitted(false);
    }, 200);
  };

  if (submitted) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Usuario Bloqueado
            </h3>
            <p className="text-slate-600 mb-6">
              <strong>{targetName}</strong> ha sido bloqueado. 
              Ya no podrá contactarte ni ver tu perfil.
            </p>
            <Button onClick={handleClose}>
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ban className="w-5 h-5 text-red-500" />
            Bloquear Usuario
          </DialogTitle>
          <DialogDescription>
            Al bloquear a este usuario, no podrá contactarte ni interactuar contigo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* User info */}
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <UserX className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">{targetName}</p>
              <p className="text-sm text-slate-500">{targetEmail}</p>
            </div>
          </div>

          {/* Reason (optional) */}
          <div className="space-y-2">
            <Label>Razón (opcional)</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="¿Por qué quieres bloquear a este usuario?"
              rows={3}
            />
          </div>

          {/* Info */}
          <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-slate-600">
              <p className="font-medium">Al bloquear a este usuario:</p>
              <ul className="mt-1 space-y-1">
                <li>â€¢ No podrá enviarte mensajes</li>
                <li>â€¢ No podrá ver tu perfil</li>
                <li>â€¢ No podrá aplicar a tus tareas</li>
                <li>â€¢ Puedes desbloquearlo en cualquier momento</li>
              </ul>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={blockUserMutation.isPending}
            className="bg-red-600 hover:bg-red-700"
          >
            {blockUserMutation.isPending && (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            )}
            Bloquear Usuario
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Botón de bloqueo reutilizable
export function BlockUserButton({ 
  targetEmail, 
  targetName, 
  blockerEmail,
  variant = "ghost",
  size = "sm",
  showLabel = false,
  className = ""
}) {
  const [showDialog, setShowDialog] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setShowDialog(true)}
        className={`text-slate-500 hover:text-red-600 hover:bg-red-50 ${className}`}
      >
        <Ban className="w-4 h-4" />
        {showLabel && <span className="ml-2">Bloquear</span>}
      </Button>

      <BlockUserDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        targetEmail={targetEmail}
        targetName={targetName}
        blockerEmail={blockerEmail}
      />
    </>
  );
}

// Componente para ver lista de usuarios bloqueados
export function BlockedUsersList({ userEmail }) {
  const queryClient = useQueryClient();

  const { data: blockedUsers = [], isLoading } = useQuery({
    queryKey: ['blockedUsers', userEmail],
    queryFn: () => base44.entities.BlockedUser.filter({ blocker_email: userEmail }),
    enabled: !!userEmail,
  });

  const unblockMutation = useMutation({
    mutationFn: (id) => base44.entities.BlockedUser.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['blockedUsers']);
    },
  });

  if (isLoading) {
    return <div className="text-center py-8 text-slate-500">Cargando...</div>;
  }

  if (blockedUsers.length === 0) {
    return (
      <div className="text-center py-8">
        <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500">No has bloqueado a ningún usuario</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {blockedUsers.map(blocked => (
        <div 
          key={blocked.id} 
          className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <UserX className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">{blocked.blocked_name}</p>
              <p className="text-sm text-slate-500">{blocked.blocked_email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => unblockMutation.mutate(blocked.id)}
            disabled={unblockMutation.isPending}
          >
            {unblockMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Desbloquear'
            )}
          </Button>
        </div>
      ))}
    </div>
  );
}