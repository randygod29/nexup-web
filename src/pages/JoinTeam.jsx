import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import {
  Users,
  Key,
  Building2,
  CheckCircle,
  XCircle,
  Loader2,
  ArrowRight,
  Shield,
  ShieldCheck,
  Briefcase,
  Crown,
  AlertTriangle,
  Sparkles
} from "lucide-react";

const roleConfig = {
  admin: {
    label: "Administrador",
    color: "bg-red-100 text-red-700",
    icon: Crown,
    description: "Control total de la empresa"
  },
  manager: {
    label: "Manager",
    color: "bg-blue-100 text-blue-700",
    icon: ShieldCheck,
    description: "Publicar tareas y aprobar trabajo"
  },
  employee: {
    label: "Empleado",
    color: "bg-slate-100 text-slate-700",
    icon: Briefcase,
    description: "Ver tareas y colaborar"
  }
};

export default function JoinTeam() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const codeFromUrl = searchParams.get('code');
  
  const [code, setCode] = useState(codeFromUrl || '');
  const [invitation, setInvitation] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) return base44.auth.me();
      return null;
    },
  });

  // Verificar código automáticamente si viene en URL
  useEffect(() => {
    if (codeFromUrl && user) {
      verifyCode(codeFromUrl);
    }
  }, [codeFromUrl, user]);

  // Verificar código
  const verifyCode = async (codeToVerify) => {
    setError('');
    setInvitation(null);

    try {
      const invitations = await base44.entities.CompanyInvitation.filter({ 
        code: codeToVerify.toUpperCase(),
        status: 'pending'
      });

      if (invitations.length === 0) {
        setError('Código inválido o expirado');
        return;
      }

      const inv = invitations[0];

      // Verificar si ya expiró
      if (new Date(inv.expires_at) < new Date()) {
        setError('Este código ha expirado');
        return;
      }

      // Verificar usos máximos
      if (inv.current_uses >= inv.max_uses) {
        setError('Este código ya alcanzó el máximo de usos');
        return;
      }

      // Verificar si ya es miembro
      const existingMember = await base44.entities.CompanyMember.filter({
        company_id: inv.company_id,
        user_email: user.email
      });

      if (existingMember.length > 0) {
        setError('Ya eres miembro de esta empresa');
        return;
      }

      setInvitation(inv);
    } catch (err) {
      setError('Error al verificar el código');
      console.error(err);
    }
  };

  // Aceptar invitación
  const joinTeamMutation = useMutation({
    mutationFn: async () => {
      // Crear membresía
      await base44.entities.CompanyMember.create({
        company_id: invitation.company_id,
        user_email: user.email,
        user_name: user.full_name || user.email,
        role: invitation.role,
        status: 'active',
        invited_by: invitation.created_by,
        invited_at: invitation.created_date,
        joined_at: new Date().toISOString(),
        permissions: getPermissionsForRole(invitation.role)
      });

      // Actualizar invitación
      await base44.entities.CompanyInvitation.update(invitation.id, {
        current_uses: invitation.current_uses + 1,
        accepted_by: user.email,
        accepted_at: new Date().toISOString(),
        status: invitation.current_uses + 1 >= invitation.max_uses ? 'accepted' : 'pending'
      });

      return true;
    },
    onSuccess: () => {
      setSuccess(true);
      queryClient.invalidateQueries({ queryKey: ['myMemberships'] });
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    },
    onError: (err) => {
      setError('Error al unirse al equipo. Intenta de nuevo.');
      console.error(err);
    }
  });

  const getPermissionsForRole = (role) => {
    switch (role) {
      case 'admin':
        return {
          can_post_tasks: true,
          can_approve_work: true,
          can_manage_payments: true,
          can_invite_members: true,
          can_view_reports: true
        };
      case 'manager':
        return {
          can_post_tasks: true,
          can_approve_work: true,
          can_manage_payments: false,
          can_invite_members: true,
          can_view_reports: true
        };
      case 'employee':
        return {
          can_post_tasks: false,
          can_approve_work: false,
          can_manage_payments: false,
          can_invite_members: false,
          can_view_reports: false
        };
      default:
        return {};
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (code.length >= 6) {
      verifyCode(code);
    }
  };

  // Estado de carga
  if (userLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8">
            <Skeleton className="h-16 w-16 rounded-2xl mx-auto mb-6" />
            <Skeleton className="h-8 w-48 mx-auto mb-4" />
            <Skeleton className="h-12 w-full mb-4" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // No autenticado
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia Sesión</h2>
            <p className="text-slate-600 mb-6">
              Necesitas iniciar sesión para unirte a un equipo
            </p>
            <Button 
              onClick={() => navigate(`/login?redirect=/join-team${codeFromUrl ? `?code=${codeFromUrl}` : ''}`)}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              Iniciar Sesión
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Éxito
  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <Card className="w-full max-w-md text-center">
            <CardContent className="p-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.2 }}
                className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6"
              >
                <CheckCircle className="w-10 h-10 text-green-600" />
              </motion.div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">¡Te has unido!</h2>
              <p className="text-slate-600 mb-2">
                Ahora eres parte de <strong>{invitation?.company_name}</strong>
              </p>
              <Badge className={roleConfig[invitation?.role]?.color}>
                {roleConfig[invitation?.role]?.label}
              </Badge>
              <p className="text-sm text-slate-500 mt-6">
                Redirigiendo al dashboard...
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex items-center justify-center p-4">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute top-60 -left-40 w-80 h-80 bg-violet-500/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="border-slate-200/60 shadow-xl">
          <CardHeader className="text-center pb-2">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/25">
              <Users className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl">Unirse a un Equipo</CardTitle>
            <CardDescription>
              Ingresa el código de invitación que recibiste
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {!invitation ? (
              // Formulario para ingresar código
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="code">Código de Invitación</Label>
                  <Input
                    id="code"
                    placeholder="XXXXXX"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="text-center text-2xl font-mono tracking-widest h-14"
                    maxLength={6}
                  />
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700"
                  >
                    <XCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </motion.div>
                )}

                <Button
                  type="submit"
                  disabled={code.length < 6}
                  className="w-full h-12 bg-blue-600 hover:bg-blue-700"
                >
                  <Key className="w-4 h-4 mr-2" />
                  Verificar Código
                </Button>
              </form>
            ) : (
              // Mostrar detalles de la invitación
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <div className="p-4 bg-slate-50 rounded-xl text-center">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center mx-auto mb-3">
                    <Building2 className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {invitation.company_name}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Te han invitado a unirte como:
                  </p>
                  <Badge className={`mt-2 ${roleConfig[invitation.role]?.color}`}>
                    {(() => {
                      const RoleIcon = roleConfig[invitation.role]?.icon || Briefcase;
                      return <RoleIcon className="w-3 h-3 mr-1" />;
                    })()}
                    {roleConfig[invitation.role]?.label}
                  </Badge>
                </div>

                <div className="p-4 bg-blue-50 rounded-xl">
                  <p className="text-sm text-blue-700">
                    <strong>Permisos que tendrás:</strong>
                  </p>
                  <ul className="mt-2 space-y-1">
                    {Object.entries(getPermissionsForRole(invitation.role))
                      .filter(([_, value]) => value)
                      .map(([perm]) => (
                        <li key={perm} className="text-sm text-blue-600 flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          {perm === 'can_post_tasks' && 'Publicar tareas'}
                          {perm === 'can_approve_work' && 'Aprobar trabajo'}
                          {perm === 'can_manage_payments' && 'Gestionar pagos'}
                          {perm === 'can_invite_members' && 'Invitar miembros'}
                          {perm === 'can_view_reports' && 'Ver reportes'}
                        </li>
                      ))
                    }
                    {Object.values(getPermissionsForRole(invitation.role)).every(v => !v) && (
                      <li className="text-sm text-blue-600 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Ver tareas de la empresa
                      </li>
                    )}
                  </ul>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setInvitation(null);
                      setCode('');
                      setError('');
                    }}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={() => joinTeamMutation.mutate()}
                    disabled={joinTeamMutation.isPending}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    {joinTeamMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4 mr-2" />
                    )}
                    Unirme
                  </Button>
                </div>
              </motion.div>
            )}

            <div className="text-center pt-4 border-t">
              <p className="text-sm text-slate-500">
                ¿No tienes un código?{' '}
                <button
                  onClick={() => navigate('/company-settings')}
                  className="text-blue-600 hover:underline font-medium"
                >
                  Crea tu propia empresa
                </button>
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}