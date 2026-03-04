import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './Layout';


// Páginas
import Landing from './pages/Landing';
import Login from './pages/Login';
import BrowseTasks from './pages/BrowseTasks';
import Browseperformers from './pages/Browseperformers';
import TaskDetail from './pages/TaskDetail';
import PostTask from './pages/PostTask';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import PerformerPublicProfile from './pages/PerformerPublicProfile';
import CompanySettings from './pages/CompanySettings';
import Messages from './pages/Messages';
import Wallet from './pages/Wallet';
import Agreements from './pages/Agreements';
import Support from './pages/Support';
import Onboarding from './pages/Onboarding';
import Notifications from './pages/Notifications';
import TeamManagement from './pages/TeamManagement';
import JoinTeam from './pages/JoinTeam';
import MyFavorites from './pages/MyFavorites';
import MyInvitations from './pages/MyInvitations';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import AdminDashboard from './pages/AdminDashboard';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutos
      retry: 1,
    },
  },
});

// Componente para rutas que requieren autenticación
function ProtectedRoute({ children, pageName }) {
  return (
    <Layout currentPageName={pageName}>
      {children}
    </Layout>
  );
}

// Componente para rutas públicas
function PublicRoute({ children, pageName }) {
  return (
    <Layout currentPageName={pageName}>
      {children}
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Landing - Página principal pública */}
          <Route path="/" element={
            <PublicRoute pageName="Landing">
              <Landing />
            </PublicRoute>
          } />

          <Route path="/admin" element={<AdminDashboard />} />

          {/* Login - Página de inicio de sesión (SIN Layout) */}
          <Route path="/login" element={<Login />} />

          {/* Rutas Públicas */}
          <Route path="/browse" element={
            <PublicRoute pageName="BrowseTasks">
              <BrowseTasks />
            </PublicRoute>
          } />

          <Route path="/performers" element={
            <PublicRoute pageName="Browseperformers">
              <Browseperformers />
            </PublicRoute>
          } />

          <Route path="/performer/:id" element={
            <PublicRoute pageName="PerformerPublicProfile">
              <PerformerPublicProfile />
            </PublicRoute>
          } />

          <Route path="/performer" element={
            <PublicRoute pageName="PerformerPublicProfile">
              <PerformerPublicProfile />
            </PublicRoute>
          } />

          <Route path="/task/:id" element={
            <PublicRoute pageName="TaskDetail">
              <TaskDetail />
            </PublicRoute>
          } />

          <Route path="/task" element={
            <PublicRoute pageName="TaskDetail">
              <TaskDetail />
            </PublicRoute>
          } />

          <Route path="/support" element={
            <PublicRoute pageName="Support">
              <Support />
            </PublicRoute>
          } />

          {/* Páginas legales */}
          <Route path="/terms" element={
            <PublicRoute pageName="Terms">
              <Terms />
            </PublicRoute>
          } />

          <Route path="/privacy" element={
            <PublicRoute pageName="Privacy">
              <Privacy />
            </PublicRoute>
          } />

          {/* Onboarding - Requiere login pero no perfil completo */}
          <Route path="/onboarding" element={
            <ProtectedRoute pageName="Onboarding">
              <Onboarding />
            </ProtectedRoute>
          } />

          {/* Unirse a equipo - Página especial con su propio layout */}
          <Route path="/join-team" element={
            <PublicRoute pageName="JoinTeam">
              <JoinTeam />
            </PublicRoute>
          } />

          {/* Rutas Protegidas - Requieren autenticación */}
          <Route path="/dashboard" element={
            <ProtectedRoute pageName="Dashboard">
              <Dashboard />
            </ProtectedRoute>
          } />

          <Route path="/post-task" element={
            <ProtectedRoute pageName="PostTask">
              <PostTask />
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute pageName="Profile">
              <Profile />
            </ProtectedRoute>
          } />

          <Route path="/company-settings" element={
            <ProtectedRoute pageName="CompanySettings">
              <CompanySettings />
            </ProtectedRoute>
          } />

          <Route path="/messages" element={
            <ProtectedRoute pageName="Messages">
              <Messages />
            </ProtectedRoute>
          } />

          <Route path="/wallet" element={
            <ProtectedRoute pageName="Wallet">
              <Wallet />
            </ProtectedRoute>
          } />

          <Route path="/favorites" element={
            <ProtectedRoute pageName="MyFavorites">
              <MyFavorites />
            </ProtectedRoute>
          } />

          <Route path="/invitations" element={
            <ProtectedRoute pageName="MyInvitations">
              <MyInvitations />
            </ProtectedRoute>
          } />

          <Route path="/agreements" element={
            <ProtectedRoute pageName="Agreements">
              <Agreements />
            </ProtectedRoute>
          } />

          <Route path="/notifications" element={
            <ProtectedRoute pageName="Notifications">
              <Notifications />
            </ProtectedRoute>
          } />

          {/* Gestión de Equipo - Requiere empresa */}
          <Route path="/team" element={
            <ProtectedRoute pageName="TeamManagement">
              <TeamManagement />
            </ProtectedRoute>
          } />

          {/* Redirecciones para rutas antiguas o incorrectas */}
          <Route path="/browse-tasks" element={<Navigate to="/browse" replace />} />
          <Route path="/browse-performers" element={<Navigate to="/performers" replace />} />
          
          {/* 404 - Redirigir a home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;