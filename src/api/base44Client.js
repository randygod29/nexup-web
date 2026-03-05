import { supabase } from './supabase';

// Helper para crear funciones CRUD genéricas
const createEntity = (tableName) => ({
  filter: async (filters = {}, orderBy = '-created_at') => {
    let query = supabase.from(tableName).select('*');
    
    // Aplicar filtros
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        query = query.eq(key, value);
      }
    });
    
    // Aplicar orden
    if (orderBy) {
      const isDesc = orderBy.startsWith('-');
      let column = isDesc ? orderBy.slice(1) : orderBy;
      
      // Normalizar nombres de columnas comunes
      const columnMap = {
        'created_date': 'created_at',
        'updated_date': 'updated_at',
      };
      column = columnMap[column] || column;
      
      query = query.order(column, { ascending: !isDesc });
    }
    
    const { data, error } = await query;
    if (error) {
      console.error(`Error en ${tableName}:`, error.message);
      // Si el error es por columna de orden, intentar sin orden
      if (error.message?.includes('order')) {
        const { data: fallbackData } = await supabase.from(tableName).select('*');
        return fallbackData || [];
      }
      throw error;
    }
    return data || [];
  },
  
  create: async (data) => {
    const { data: result, error } = await supabase
      .from(tableName)
      .insert(data)
      .select()
      .single();
    if (error) {
      console.error(`Error creando en ${tableName}:`, error.message);
      throw error;
    }
    return result;
  },
  
  update: async (id, data) => {
    const { data: result, error } = await supabase
      .from(tableName)
      .update(data)
      .eq('id', id)
      .select()
      .single();
    if (error) {
      console.error(`Error actualizando en ${tableName}:`, error.message);
      throw error;
    }
    return result;
  },
  
  delete: async (id) => {
    const { error } = await supabase
      .from(tableName)
      .delete()
      .eq('id', id);
    if (error) {
      console.error(`Error eliminando en ${tableName}:`, error.message);
      throw error;
    }
    return true;
  },
  
  getById: async (id) => {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .eq('id', id)
      .single();
    if (error) {
      console.error(`Error obteniendo de ${tableName}:`, error.message);
      throw error;
    }
    return data;
  },
});

export const base44 = {
  auth: {
    isAuthenticated: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      return !!session;
    },
    
    me: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      return {
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0],
      };
    },
    
    signUp: async (email, password, fullName) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName }
        }
      });
      if (error) throw error;
      return data;
    },
    
    signIn: async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return data;
    },
    
    signInWithGoogle: async () => {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      });
      if (error) throw error;
      return data;
    },
    
    logout: async () => {
      try {
        await supabase.auth.signOut();
      } catch (error) {
        console.error('Error en signOut:', error);
      }
      // Limpiar todo el storage para asegurar cierre completo
      localStorage.clear();
      sessionStorage.clear();
      window.location.href = '/';
    },
    
    redirectToLogin: () => {
      window.location.href = '/login';
    },
    
    onAuthStateChange: (callback) => {
      return supabase.auth.onAuthStateChange(callback);
    },
  },
  
  entities: {
    // Entidades principales
    Task: createEntity('tasks'),
    Company: createEntity('companies'),
    PerformerProfile: createEntity('performer_profiles'),
    TaskApplication: createEntity('task_applications'),
    Agreement: createEntity('agreements'),
    Message: createEntity('messages'),
    Transaction: createEntity('transactions'),
    Dispute: createEntity('disputes'),
    Review: createEntity('reviews'),
    Notification: createEntity('notifications'),
    
    // Sistema de equipos
    CompanyMember: createEntity('company_members'),
    CompanyInvitation: createEntity('company_invitations'),
    
    // Favoritos
    FavoriteTask: createEntity('favorite_tasks'),
    FavoritePerformer: createEntity('favorite_performers'),
    
    // Invitaciones a tareas
    TaskInvitation: createEntity('task_invitations'),

    // Sistema de milestones
    TaskMilestone: createEntity('task_milestones'),
    
    // Sistema de badges
    Badge: createEntity('badges'),
    UserBadge: createEntity('user_badges'),
    
    // Sistema de chat mejorado
    MessageReaction: createEntity('message_reactions'),
    TypingIndicator: createEntity('typing_indicators'),
    Conversation: createEntity('conversations'),
  },
};

export { supabase };