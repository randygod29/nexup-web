import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/services/NotificationService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Users,
  UserPlus,
  Mail,
  Key,
  Copy,
  Check,
  MoreVertical,
  Shield,
  ShieldCheck,
  UserCog,
  Trash2,
  Send,
  Loader2,
  Clock,
  CheckCircle,
  XCircle,
  Link as LinkIcon,
  RefreshCw,
  Building2,
  Crown,
  Briefcase,
  Eye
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

const statusConfig = {
  pending: { label: "Pendiente", color: "bg-amber-100 text-amber-700" },
  active: { label: "Activo", color: "bg-green-100 text-green-700" },
  inactive: { label: "Inactivo", color: "bg-slate-100 text-slate-700" }
};

// Generar código aleatorio de 6 caracteres
const generateCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

export default function TeamManagement() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteType, setInviteType] = useState('email'); // 'email' o 'code'
  const [inviteForm, setInviteForm] = useState({
    email: '',
    role: 'employee',
    maxUses: 1
  });
  const [generatedCode, setGeneratedCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [memberToEdit, setMemberToEdit] = useState(null);

  // Obtener usuario actual
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  // Obtener empresa del usuario
  const { data: companies = [] } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  // También buscar si es miembro de alguna empresa
  const { data: memberships = [] } = useQuery({
    queryKey: ['myMemberships', user?.email],
    queryFn: () => base44.entities.CompanyMember.filter({ user_email: user?.email, status: 'active' }),
    enabled: !!user?.email,
  });

  // Determinar la empresa activa y el rol del usuario
  const ownedCompany = companies[0];
  const memberCompany = memberships[0];
  
  const company = ownedCompany || (memberCompany ? { id: memberCompany.company_id } : null);
  const userRole = ownedCompany ? 'admin' : memberCompany?.role;
  const canManageTeam = userRole === 'admin' || userRole === 'manager';
  const canInvite = userRole === 'admin' || (memberCompany?.permissions?.can_invite_members);

  // Obtener miembros de la empresa
  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ['companyMembers', company?.id],
    queryFn: () => base44.entities.CompanyMember.filter({ company_id: company?.id }),
    enabled: !!company?.id,
  });

  // Obtener invitaciones pendientes
  const { data: invitations = [], isLoading: invitationsLoading } = useQuery({
    queryKey: ['companyInvitations', company?.id],
    queryFn: () => base44.entities.CompanyInvitation.filter({ company_id: company?.id, status: 'pending' }),
    enabled: !!company?.id && canManageTeam,
  });

  // Mutación para crear invitación por email
  const createEmailInvitationMutation = useMutation({
    mutationFn: async (data) => {
      const code = generateCode();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // Expira en 7 días

      const invitation = await base44.entities.CompanyInvitation.create({
        company_id: company.id,
        company_name: ownedCompany?.name || 'Empresa',
        type: 'email',
        code: code,
        email: data.email,
        role: data.role,
        created_by: user.email,
        status: 'pending',
        expires_at: expiresAt.toISOString(),
        max_uses: 1,
        current_uses: 0
      });

      // Notificar al invitado
      try {
        const inviterName = user.full_name || user.email;
        const companyName = ownedCompany?.name || 'la empresa';
        await NotificationService.teamInvitation(
          data.email,
          companyName,
          inviterName,
          data.role,
          '/invitations'
        );
      } catch (e) {
        console.warn('Error notificando al invitado:', e.message);
      }

      return invitation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companyInvitations'] });
      setShowInviteDialog(false);
      setInviteForm({ email: '', role: 'employee', maxUses: 1 });
    },
  });

  // Mutación para crear invitación por código
  const createCodeInvitationMutation = useMutation({
    mutationFn: async (data) => {
      const code = generateCode();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      const invitation = await base44.entities.CompanyInvitation.create({
        company_id: company.id,
        company_name: ownedCompany?.name || 'Empresa',
        type: 'code',
        code: code,
        role: data.role,
        created_by: user.email,
        status: 'pending',
        expires_at: expiresAt.toISOString(),
        max_uses: data.maxUses,
        current_uses: 0
      });

      setGeneratedCode(code);
      return invitation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companyInvitations'] });
    },
  });

  // Mutación para actualizar rol de miembro
  const updateMemberRoleMutation = useMutation({
    mutationFn: async ({ memberId, newRole }) => {
      const permissions = getPermissionsForRole(newRole);
      return base44.entities.CompanyMember.update(memberId, { 
        role: newRole,
        permissions: permissions
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companyMembers'] });
      setMemberToEdit(null);
    },
  });

  // Mutación para eliminar miembro
  const deleteMemberMutation = useMutation({
    mutationFn: async (memberId) => {
      return base44.entities.CompanyMember.delete(memberId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companyMembers'] });
      setMemberToDelete(null);
    },
  });

  // Mutación para cancelar invitación
  const cancelInvitationMutation = useMutation({
    mutationFn: async (invitationId) => {
      return base44.entities.CompanyInvitation.update(invitationId, { status: 'cancelled' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companyInvitations'] });
    },
  });

  // Obtener permisos según rol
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

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getInviteLink = (code) => {
    return `${window.location.origin}/join-team?code=${code}`;
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión</h2>
        <p className="text-slate-600 mb-4">Necesitas iniciar sesión para gestionar tu equipo</p>
        <Button onClick={() => navigate('/login')}>Iniciar Sesión</Button>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Sin empresa</h2>
        <p className="text-slate-600 mb-4">Necesitas crear o unirte a una empresa primero</p>
        <div className="flex gap-3 justify-center">
          <Button onClick={() => navigate('/company-settings')}>Crear Empresa</Button>
          <Button variant="outline" onClick={() => navigate('/join-team')}>Unirse a Equipo</Button>
        </div>
      </div>
    );
  }

  // Agregar owner a la lista de miembros si es dueño
  const allMembers = ownedCompany ? [
    {
      id: 'owner',
      user_email: ownedCompany.owner_email,
      user_name: user.full_name || 'Propietario',
      role: 'admin',
      status: 'active',
      isOwner: true
    },
    ...members.filter(m => m.user_email !== ownedCompany.owner_email)
  ] : members;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Gestión de Equipo</h1>
          <p className="mt-2 text-slate-600">
            Administra los miembros y permisos de tu empresa
          </p>
        </div>
        {canInvite && (
          <Button 
            onClick={() => setShowInviteDialog(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Invitar Miembro
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-slate-900">{allMembers.length}</div>
            <div className="text-sm text-slate-500">Total Miembros</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600">
              {allMembers.filter(m => m.role === 'admin').length}
            </div>
            <div className="text-sm text-slate-500">Administradores</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {allMembers.filter(m => m.role === 'manager').length}
            </div>
            <div className="text-sm text-slate-500">Managers</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/60">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-amber-600">
              {invitations.length}
            </div>
            <div className="text-sm text-slate-500">Invitaciones Pendientes</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="members">
        <TabsList className="bg-slate-100 mb-6">
          <TabsTrigger value="members">Miembros</TabsTrigger>
          {canManageTeam && <TabsTrigger value="invitations">Invitaciones</TabsTrigger>}
          {canManageTeam && <TabsTrigger value="roles">Roles y Permisos</TabsTrigger>}
        </TabsList>

        {/* Tab: Miembros */}
        <TabsContent value="members">
          <Card className="border-slate-200/60">
            <CardHeader>
              <CardTitle>Miembros del Equipo</CardTitle>
              <CardDescription>Todas las personas con acceso a tu empresa</CardDescription>
            </CardHeader>
            <CardContent>
              {membersLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
                      <Skeleton className="w-12 h-12 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-32 mb-2" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : allMembers.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">No hay miembros aún</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {allMembers.map((member) => {
                    const role = roleConfig[member.role];
                    const RoleIcon = role?.icon || Briefcase;
                    
                    return (
                      <div 
                        key={member.id} 
                        className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white">
                              {member.user_name?.charAt(0) || member.user_email?.charAt(0)?.toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-slate-900">
                                {member.user_name || member.user_email}
                              </p>
                              {member.isOwner && (
                                <Badge className="bg-amber-100 text-amber-700 text-xs">
                                  <Crown className="w-3 h-3 mr-1" />
                                  Propietario
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-slate-500">{member.user_email}</p>
                            {member.joined_at && (
                              <p className="text-xs text-slate-400 mt-1">
                                Se unió {format(new Date(member.joined_at), "d 'de' MMMM, yyyy", { locale: es })}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <Badge className={role?.color}>
                            <RoleIcon className="w-3 h-3 mr-1" />
                            {role?.label}
                          </Badge>
                          
                          {canManageTeam && !member.isOwner && member.user_email !== user.email && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setMemberToEdit(member)}>
                                  <UserCog className="w-4 h-4 mr-2" />
                                  Cambiar Rol
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => setMemberToDelete(member)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Eliminar
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Invitaciones */}
        {canManageTeam && (
          <TabsContent value="invitations">
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle>Invitaciones Pendientes</CardTitle>
                <CardDescription>Invitaciones enviadas que aún no han sido aceptadas</CardDescription>
              </CardHeader>
              <CardContent>
                {invitationsLoading ? (
                  <div className="space-y-4">
                    {[1, 2].map(i => (
                      <Skeleton key={i} className="h-20 rounded-xl" />
                    ))}
                  </div>
                ) : invitations.length === 0 ? (
                  <div className="text-center py-12">
                    <Mail className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600">No hay invitaciones pendientes</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {invitations.map((invitation) => (
                      <div 
                        key={invitation.id}
                        className="flex items-center justify-between p-4 bg-slate-50 rounded-xl"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            invitation.type === 'email' ? 'bg-blue-100' : 'bg-violet-100'
                          }`}>
                            {invitation.type === 'email' ? (
                              <Mail className="w-5 h-5 text-blue-600" />
                            ) : (
                              <Key className="w-5 h-5 text-violet-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">
                              {invitation.type === 'email' ? invitation.email : `Código: ${invitation.code}`}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge className={roleConfig[invitation.role]?.color}>
                                {roleConfig[invitation.role]?.label}
                              </Badge>
                              {invitation.type === 'code' && (
                                <span className="text-xs text-slate-500">
                                  Usos: {invitation.current_uses}/{invitation.max_uses}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {invitation.type === 'code' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => copyToClipboard(getInviteLink(invitation.code))}
                            >
                              <Copy className="w-4 h-4 mr-1" />
                              Copiar Link
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => cancelInvitationMutation.mutate(invitation.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Tab: Roles y Permisos */}
        {canManageTeam && (
          <TabsContent value="roles">
            <Card className="border-slate-200/60">
              <CardHeader>
                <CardTitle>Roles y Permisos</CardTitle>
                <CardDescription>Entiende qué puede hacer cada rol</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {Object.entries(roleConfig).map(([key, config]) => {
                    const RoleIcon = config.icon;
                    const permissions = getPermissionsForRole(key);
                    
                    return (
                      <div key={key} className="p-4 border border-slate-200 rounded-xl">
                        <div className="flex items-center gap-3 mb-4">
                          <div className={`w-10 h-10 rounded-lg ${config.color} flex items-center justify-center`}>
                            <RoleIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-slate-900">{config.label}</h4>
                            <p className="text-sm text-slate-500">{config.description}</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {Object.entries(permissions).map(([perm, value]) => (
                            <div key={perm} className="flex items-center gap-2">
                              {value ? (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                              ) : (
                                <XCircle className="w-4 h-4 text-slate-300" />
                              )}
                              <span className={`text-sm ${value ? 'text-slate-700' : 'text-slate-400'}`}>
                                {perm === 'can_post_tasks' && 'Publicar tareas'}
                                {perm === 'can_approve_work' && 'Aprobar trabajo'}
                                {perm === 'can_manage_payments' && 'Gestionar pagos'}
                                {perm === 'can_invite_members' && 'Invitar miembros'}
                                {perm === 'can_view_reports' && 'Ver reportes'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Dialog: Invitar Miembro */}
      <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invitar Miembro</DialogTitle>
            <DialogDescription>
              Invita a alguien a unirse a tu equipo
            </DialogDescription>
          </DialogHeader>

          <Tabs value={inviteType} onValueChange={setInviteType}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="email" className="gap-2">
                <Mail className="w-4 h-4" />
                Por Email
              </TabsTrigger>
              <TabsTrigger value="code" className="gap-2">
                <Key className="w-4 h-4" />
                Por Código
              </TabsTrigger>
            </TabsList>

            <TabsContent value="email" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Email del invitado</Label>
                <Input
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label>Rol</Label>
                <Select
                  value={inviteForm.role}
                  onValueChange={(value) => setInviteForm(prev => ({ ...prev, role: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {userRole === 'admin' && (
                      <SelectItem value="admin">Administrador</SelectItem>
                    )}
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="employee">Empleado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={() => createEmailInvitationMutation.mutate(inviteForm)}
                disabled={!inviteForm.email || createEmailInvitationMutation.isPending}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {createEmailInvitationMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Enviar Invitación
              </Button>
            </TabsContent>

            <TabsContent value="code" className="space-y-4 mt-4">
              {generatedCode ? (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-xl text-center">
                    <p className="text-sm text-slate-500 mb-2">Código de invitación</p>
                    <p className="text-3xl font-mono font-bold text-slate-900 tracking-wider">
                      {generatedCode}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => copyToClipboard(generatedCode)}
                    >
                      {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                      {copied ? 'Copiado!' : 'Copiar Código'}
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => copyToClipboard(getInviteLink(generatedCode))}
                    >
                      <LinkIcon className="w-4 h-4 mr-2" />
                      Copiar Link
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    className="w-full"
                    onClick={() => setGeneratedCode('')}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Generar Nuevo Código
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>Rol</Label>
                    <Select
                      value={inviteForm.role}
                      onValueChange={(value) => setInviteForm(prev => ({ ...prev, role: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {userRole === 'admin' && (
                          <SelectItem value="admin">Administrador</SelectItem>
                        )}
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="employee">Empleado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Máximo de usos</Label>
                    <Select
                      value={inviteForm.maxUses.toString()}
                      onValueChange={(value) => setInviteForm(prev => ({ ...prev, maxUses: parseInt(value) }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 uso</SelectItem>
                        <SelectItem value="5">5 usos</SelectItem>
                        <SelectItem value="10">10 usos</SelectItem>
                        <SelectItem value="999">Ilimitado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    onClick={() => createCodeInvitationMutation.mutate(inviteForm)}
                    disabled={createCodeInvitationMutation.isPending}
                    className="w-full bg-violet-600 hover:bg-violet-700"
                  >
                    {createCodeInvitationMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Key className="w-4 h-4 mr-2" />
                    )}
                    Generar Código
                  </Button>
                </>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Dialog: Editar Rol */}
      <Dialog open={!!memberToEdit} onOpenChange={() => setMemberToEdit(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cambiar Rol</DialogTitle>
            <DialogDescription>
              Actualiza el rol de {memberToEdit?.user_name || memberToEdit?.user_email}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <Select
              value={memberToEdit?.role}
              onValueChange={(value) => setMemberToEdit(prev => prev ? { ...prev, role: value } : null)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {userRole === 'admin' && (
                  <SelectItem value="admin">Administrador</SelectItem>
                )}
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="employee">Empleado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setMemberToEdit(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => updateMemberRoleMutation.mutate({
                memberId: memberToEdit?.id,
                newRole: memberToEdit?.role
              })}
              disabled={updateMemberRoleMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {updateMemberRoleMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Guardar Cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alert: Confirmar Eliminación */}
      <AlertDialog open={!!memberToDelete} onOpenChange={() => setMemberToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar miembro?</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas eliminar a {memberToDelete?.user_name || memberToDelete?.user_email} del equipo? 
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMemberMutation.mutate(memberToDelete?.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMemberMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}