import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Briefcase,
  Search,
  LayoutDashboard,
  FileText,
  HelpCircle,
  Menu,
  Plus,
  User,
  LogOut,
  Building2,
  Bell,
  ChevronDown,
  Zap,
  MessageSquare,
  Wallet,
  Users,
  Crown,
  ShieldCheck,
  Heart,
  Mail,
} from "lucide-react";
import NotificationDropdown from "@/components/notifications/NotificationDropdown";

const roleLabels = {
  admin: { label: 'Admin', color: 'bg-red-100 text-red-700', icon: Crown },
  manager: { label: 'Manager', color: 'bg-blue-100 text-blue-700', icon: ShieldCheck },
  employee: { label: 'Empleado', color: 'bg-slate-100 text-slate-700', icon: Briefcase },
};

export default function Layout({ children, currentPageName }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ====== FIN DIAGNÓSTICO ======

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) return base44.auth.me();
      return null;
    },
  });

  // Empresas donde el usuario es dueño
  const { data: ownedCompanies = [], isLoading: companyLoading } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  // Membresías del usuario en otras empresas
  const { data: memberships = [], isLoading: membershipLoading } = useQuery({
    queryKey: ['myMemberships', user?.email],
    queryFn: () => base44.entities.CompanyMember.filter({ user_email: user?.email, status: 'active' }),
    enabled: !!user?.email,
  });

  // Perfil de performer
  const { data: profiles = [], isLoading: profileLoading } = useQuery({
    queryKey: ['myProfile', user?.email],
    queryFn: () => base44.entities.PerformerProfile.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  const hasOwnCompany = ownedCompanies && ownedCompanies.length > 0;
  const hasMembership = memberships && memberships.length > 0;
  const hasCompanyAccess = hasOwnCompany || hasMembership;
  const hasProfile = profiles && profiles.length > 0;
  const performerProfile = profiles?.[0];
  const ownedCompany = ownedCompanies?.[0];
  const membership = memberships?.[0];

  // Determinar el rol del usuario en la empresa
  const getUserRole = () => {
    if (hasOwnCompany) return 'admin';
    if (hasMembership) return membership.role;
    return null;
  };

  const userRole = getUserRole();

  // Determinar permisos
  const canPostTasks = userRole === 'admin' || userRole === 'manager' || membership?.permissions?.can_post_tasks;
  const canManageTeam = userRole === 'admin' || userRole === 'manager';

  // Páginas que no requieren onboarding
  const publicPages = ['Landing', 'Login', 'BrowseTasks', 'BrowsePerformers', 'PerformerPublicProfile', 'Support', 'Onboarding', 'TaskDetail', 'JoinTeam', 'MyInvitations'];
  const setupPages = ['Profile', 'CompanySettings'];
  
  // Detectar si necesita onboarding
  const needsOnboarding = user && !hasCompanyAccess && !hasProfile;
  const isPublicPage = publicPages.includes(currentPageName);
  const isSetupPage = setupPages.includes(currentPageName);
  const isLoading = userLoading || companyLoading || profileLoading || membershipLoading;

  // Redirigir a onboarding si es necesario
  useEffect(() => {
    if (!isLoading && user && needsOnboarding && !isPublicPage && !isSetupPage) {
      navigate('/onboarding');
    }
  }, [isLoading, user, needsOnboarding, isPublicPage, isSetupPage, navigate]);

  // Navegación base
  const baseNavItems = [
    { name: "BrowseTasks", label: "Buscar Tareas", href: "/browse", icon: Search, public: true },
    { name: "BrowsePerformers", label: "Buscar Performers", href: "/performers", icon: Users, public: true },
  ];

  // Items adicionales según el tipo de usuario y permisos
  const getNavItems = () => {
    const items = [...baseNavItems];

    if (user) {
      // Solo mostrar "Publicar Tarea" si tiene permisos
      if (canPostTasks) {
        items.push({ name: "PostTask", label: "Publicar Tarea", href: "/post-task", icon: Plus });
      }
      
      if (hasCompanyAccess || hasProfile) {
        items.push({ name: "Dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard });
        items.push({ name: "Messages", label: "Mensajes", href: "/messages", icon: MessageSquare });
      }
      
      items.push({ name: "Support", label: "Soporte", href: "/support", icon: HelpCircle, public: true });
    }

    return items;
  };

  const navItems = getNavItems();

  const isLanding = currentPageName === "Landing";
  const isOnboarding = currentPageName === "Onboarding";
  const isJoinTeam = currentPageName === "JoinTeam";

  // Landing page tiene su propio layout
  if (isLanding) {
    return (
      <div className="min-h-screen bg-white">
        <style>{`
          :root {
            --primary: 220 90% 56%;
            --primary-foreground: 0 0% 100%;
            --accent: 262 83% 58%;
            --accent-foreground: 0 0% 100%;
          }
        `}</style>
        {children}
      </div>
    );
  }

  // Onboarding y JoinTeam tienen su propio layout
  if (isOnboarding || isJoinTeam) {
    return (
      <div className="min-h-screen">
        <style>{`
          :root {
            --primary: 220 90% 56%;
            --primary-foreground: 0 0% 100%;
            --accent: 262 83% 58%;
            --accent-foreground: 0 0% 100%;
          }
        `}</style>
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <style>{`
        :root {
          --primary: 220 90% 56%;
          --primary-foreground: 0 0% 100%;
          --accent: 262 83% 58%;
          --accent-foreground: 0 0% 100%;
        }
        /* Padding inferior en mobile para evitar que el contenido quede bajo la bottom nav */
        @media (max-width: 1023px) {
          main { padding-bottom: 72px; }
        }
      `}</style>
      
      {/* ===== HEADER ===== */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-shadow">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                NECSUP
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                    location.pathname === item.href
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Right section */}
            <div className="flex items-center gap-2">

              {/* Notificaciones — solo desktop */}
              {user && (
                <div className="hidden lg:block">
                  <NotificationDropdown />
                </div>
              )}

              {/* User Menu — solo desktop */}
              {user ? (
                <div className="hidden lg:block">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="gap-2 pl-2 pr-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={performerProfile?.avatar_url} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white text-sm">
                            {user.full_name?.charAt(0) || user.email?.charAt(0)?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium text-slate-700">
                          {user.full_name || 'Usuario'}
                        </span>
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64">
                      <div className="px-3 py-2 border-b">
                        <p className="text-sm font-medium">{user.full_name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {hasProfile && (
                            <Badge variant="secondary" className="text-xs bg-violet-100 text-violet-700">Performer</Badge>
                          )}
                          {hasOwnCompany && (
                            <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700">
                              <Crown className="w-3 h-3 mr-1" />Propietario
                            </Badge>
                          )}
                          {hasMembership && !hasOwnCompany && userRole && (
                            <Badge variant="secondary" className={`text-xs ${roleLabels[userRole]?.color}`}>
                              {roleLabels[userRole]?.label}
                            </Badge>
                          )}
                          {!hasProfile && !hasCompanyAccess && (
                            <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-700">Sin configurar</Badge>
                          )}
                        </div>
                      </div>

                      {(!hasProfile || !hasCompanyAccess) && (
                        <>
                          <DropdownMenuItem onClick={() => navigate('/onboarding')} className="text-blue-600">
                            <Zap className="w-4 h-4 mr-2" />Completar perfil
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                        </>
                      )}

                      {hasProfile && (
                        <DropdownMenuItem onClick={() => navigate('/profile')}>
                          <User className="w-4 h-4 mr-2" />Mi Perfil
                        </DropdownMenuItem>
                      )}
                      {hasProfile && (
                        <DropdownMenuItem onClick={() => navigate('/favorites')}>
                          <Heart className="w-4 h-4 mr-2" />Mis Favoritos
                        </DropdownMenuItem>
                      )}
                      {hasProfile && (
                        <DropdownMenuItem onClick={() => navigate('/invitations')}>
                          <Mail className="w-4 h-4 mr-2" />Mis Invitaciones
                        </DropdownMenuItem>
                      )}
                      {hasOwnCompany && (
                        <DropdownMenuItem onClick={() => navigate('/company-settings')}>
                          <Building2 className="w-4 h-4 mr-2" />Config. Empresa
                        </DropdownMenuItem>
                      )}
                      {hasCompanyAccess && (
                        <DropdownMenuItem onClick={() => navigate('/team')}>
                          <Users className="w-4 h-4 mr-2" />Mi Equipo
                          {hasOwnCompany && (
                            <Badge variant="secondary" className="ml-auto text-xs bg-blue-100 text-blue-700">Admin</Badge>
                          )}
                        </DropdownMenuItem>
                      )}
                      {(hasProfile || hasCompanyAccess) && (
                        <>
                          <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                            <LayoutDashboard className="w-4 h-4 mr-2" />Dashboard
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('/wallet')}>
                            <Wallet className="w-4 h-4 mr-2" />Billetera
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('/agreements')}>
                            <FileText className="w-4 h-4 mr-2" />Acuerdos
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('/notifications')}>
                            <Bell className="w-4 h-4 mr-2" />Notificaciones
                          </DropdownMenuItem>
                        </>
                      )}

                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => base44.auth.logout()} className="text-red-600">
                        <LogOut className="w-4 h-4 mr-2" />Cerrar Sesión
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : (
                /* Botones login — se muestran en desktop y mobile */
                <div className="hidden lg:flex items-center gap-2">
                  <Button variant="ghost" onClick={() => navigate('/login')} className="text-slate-600">
                    Iniciar Sesión
                  </Button>
                  <Button onClick={() => navigate('/login')} className="bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white shadow-lg shadow-blue-500/25">
                    Comenzar
                  </Button>
                </div>
              )}

              {/* ===== MOBILE: campana + hamburger ===== */}
              <div className="flex items-center gap-1 lg:hidden">
                {user && <NotificationDropdown />}
                
                <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative">
                      <Menu className="w-5 h-5" />
                    </Button>
                  </SheetTrigger>

                  <SheetContent side="right" className="w-80 p-0">
                    <SheetHeader className="p-4 border-b">
                      <div className="flex items-center justify-between">
                        <SheetTitle className="flex items-center gap-2">
                          {user ? (
                            <>
                              <Avatar className="h-9 w-9">
                                <AvatarImage src={performerProfile?.avatar_url} />
                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white text-sm">
                                  {user.full_name?.charAt(0) || user.email?.charAt(0)?.toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="text-left">
                                <p className="text-sm font-semibold text-slate-900">{user.full_name || 'Usuario'}</p>
                                <p className="text-xs text-slate-500 font-normal">{user.email}</p>
                              </div>
                            </>
                          ) : (
                            <span className="text-base font-semibold">Menú</span>
                          )}
                        </SheetTitle>
                      </div>
                    </SheetHeader>

                    <div className="overflow-y-auto h-full pb-20">
                      {/* Navegación principal */}
                      <div className="p-3">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-2 mb-2">Explorar</p>
                        {navItems.map((item) => (
                          <Link
                            key={item.name}
                            to={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                              location.pathname === item.href
                                ? "bg-blue-50 text-blue-700"
                                : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
                            }`}
                          >
                            <item.icon className="w-5 h-5 flex-shrink-0" />
                            {item.label}
                          </Link>
                        ))}
                      </div>

                      {/* Sección personal si está logueado */}
                      {user && (hasProfile || hasCompanyAccess) && (
                        <div className="p-3 border-t">
                          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-2 mb-2">Mi cuenta</p>
                          
                          {hasProfile && (
                            <Link to="/profile" onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100">
                              <User className="w-5 h-5" />Mi Perfil
                            </Link>
                          )}
                          {(hasProfile || hasCompanyAccess) && (
                            <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}
                              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${location.pathname === '/dashboard' ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}>
                              <LayoutDashboard className="w-5 h-5" />Dashboard
                            </Link>
                          )}
                          {hasProfile && (
                            <Link to="/wallet" onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100">
                              <Wallet className="w-5 h-5" />Billetera
                            </Link>
                          )}
                          {hasProfile && (
                            <Link to="/favorites" onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100">
                              <Heart className="w-5 h-5" />Mis Favoritos
                            </Link>
                          )}
                          {hasProfile && (
                            <Link to="/invitations" onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100">
                              <Mail className="w-5 h-5" />Mis Invitaciones
                            </Link>
                          )}
                          {hasOwnCompany && (
                            <Link to="/company-settings" onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100">
                              <Building2 className="w-5 h-5" />Config. Empresa
                            </Link>
                          )}
                          {hasCompanyAccess && (
                            <Link to="/team" onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100">
                              <Users className="w-5 h-5" />Mi Equipo
                            </Link>
                          )}
                          <Link to="/notifications" onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100">
                            <Bell className="w-5 h-5" />Notificaciones
                          </Link>
                          <Link to="/agreements" onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100">
                            <FileText className="w-5 h-5" />Acuerdos
                          </Link>
                        </div>
                      )}

                      {/* Sin cuenta configurada */}
                      {user && !hasProfile && !hasCompanyAccess && (
                        <div className="p-3 border-t">
                          <Link to="/onboarding" onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium bg-blue-50 text-blue-700">
                            <Zap className="w-5 h-5" />Completar perfil
                          </Link>
                        </div>
                      )}

                      {/* Sin login */}
                      {!user && (
                        <div className="p-3 border-t space-y-2">
                          <Button className="w-full" onClick={() => { navigate('/login'); setMobileMenuOpen(false); }}>
                            Iniciar Sesión
                          </Button>
                          <Button variant="outline" className="w-full" onClick={() => { navigate('/login'); setMobileMenuOpen(false); }}>
                            Registrarse
                          </Button>
                        </div>
                      )}

                      {/* Logout */}
                      {user && (
                        <div className="p-3 border-t">
                          <button
                            onClick={() => base44.auth.logout()}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 w-full text-left"
                          >
                            <LogOut className="w-5 h-5" />Cerrar Sesión
                          </button>
                        </div>
                      )}
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
              {/* ===================================== */}

            </div>
          </div>
        </div>
      </header>

      {/* Banner onboarding incompleto */}
      {user && needsOnboarding && !isSetupPage && (
        <div className="bg-gradient-to-r from-blue-600 to-violet-600 text-white py-3 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <p className="text-sm font-medium flex items-center gap-2">
              <Zap className="w-4 h-4 flex-shrink-0" />
              <span>Completa tu perfil para acceder a todas las funciones</span>
            </p>
            <Button size="sm" variant="secondary" onClick={() => navigate('/onboarding')}
              className="bg-white text-blue-600 hover:bg-blue-50 flex-shrink-0">
              Completar
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="min-h-[calc(100vh-4rem)]">
        {children}
      </main>

      {/* ===== BOTTOM NAVIGATION — solo mobile ===== */}
      {user && (hasProfile || hasCompanyAccess) && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 safe-area-pb">
          <div className="flex items-center justify-around h-16 px-2">

            {/* Buscar tareas */}
            <Link to="/browse"
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${location.pathname === '/browse' ? 'text-blue-600' : 'text-slate-500'}`}>
              <Search className="w-5 h-5" />
              <span className="text-[10px] font-medium">Buscar</span>
            </Link>

            {/* Mensajes */}
            <Link to="/messages"
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${location.pathname === '/messages' ? 'text-blue-600' : 'text-slate-500'}`}>
              <MessageSquare className="w-5 h-5" />
              <span className="text-[10px] font-medium">Mensajes</span>
            </Link>

            {/* Publicar — botón central destacado si tiene permisos */}
            {canPostTasks ? (
              <Link to="/post-task"
                className={`flex flex-col items-center gap-0.5 -mt-4 px-3 py-1.5 rounded-2xl shadow-lg transition-all ${
                  location.pathname === '/post-task'
                    ? 'bg-blue-700 text-white shadow-blue-400/40'
                    : 'bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-blue-400/30'
                }`}>
                <Plus className="w-6 h-6" />
                <span className="text-[10px] font-medium">Publicar</span>
              </Link>
            ) : (
              /* Si no puede publicar, muestra Performers en el centro */
              <Link to="/performers"
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${location.pathname === '/performers' ? 'text-blue-600' : 'text-slate-500'}`}>
                <Users className="w-5 h-5" />
                <span className="text-[10px] font-medium">Performers</span>
              </Link>
            )}

            {/* Dashboard */}
            <Link to="/dashboard"
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${location.pathname === '/dashboard' ? 'text-blue-600' : 'text-slate-500'}`}>
              <LayoutDashboard className="w-5 h-5" />
              <span className="text-[10px] font-medium">Dashboard</span>
            </Link>

            {/* Menú (abre Sheet) */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors text-slate-500">
              <Avatar className="h-5 w-5">
                <AvatarImage src={performerProfile?.avatar_url} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white text-[10px]">
                  {user.full_name?.charAt(0) || user.email?.charAt(0)?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-[10px] font-medium">Más</span>
            </button>

          </div>
        </nav>
      )}
      {/* ========================================= */}

      {/* Footer — solo desktop */}
      <footer className="hidden lg:block bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-slate-900">NECSUP</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-500">
              <Link to="/terms" className="hover:text-slate-900 transition-colors">Términos</Link>
              <Link to="/privacy" className="hover:text-slate-900 transition-colors">Privacidad</Link>
              <Link to="/support" className="hover:text-slate-900 transition-colors">Ayuda</Link>
            </div>
            <p className="text-sm text-slate-500">&copy; 2026 NECSUP. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}