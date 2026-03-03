// ============================================
// NECSUP - Validación de perfil completo
// Reglas de negocio para bloquear acciones
// hasta que el perfil esté configurado
// ============================================

/**
 * Verifica si un performer tiene el perfil mínimo para aplicar a tareas.
 * Retorna { canApply: bool, missing: string[] }
 */
export function checkPerformerCanApply(profile) {
  const missing = [];

  if (!profile) {
    return { canApply: false, missing: ['Completa tu perfil de performer'] };
  }

  // Perfil básico
  if (!profile.display_name || profile.display_name.trim().length === 0) {
    missing.push('Nombre completo');
  }
  if (!profile.avatar_url) {
    missing.push('Foto de perfil');
  }
  if (!profile.bio || profile.bio.trim().length < 50) {
    missing.push('Biografía (mínimo 50 caracteres)');
  }
  if (!profile.skills || profile.skills.length < 3) {
    missing.push('Al menos 3 habilidades');
  }

  // Stripe Connect
  const hasStripe = profile.stripe_account_id &&
    !profile.stripe_account_id.startsWith('acct_simulated');
  if (!hasStripe) {
    missing.push('Cuenta de pagos Stripe (ve a Mi Billetera)');
  }

  return { canApply: missing.length === 0, missing };
}

/**
 * Verifica si una empresa tiene el perfil mínimo para publicar tareas.
 * Retorna { canPost: bool, missing: string[] }
 */
export function checkCompanyCanPost(company) {
  const missing = [];

  if (!company) {
    return { canPost: false, missing: ['Crea el perfil de tu empresa primero'] };
  }

  if (!company.name || company.name.trim().length === 0) {
    missing.push('Nombre de la empresa');
  }
  if (!company.description || company.description.trim().length < 20) {
    missing.push('Descripción de la empresa');
  }
  if (!company.logo_url) {
    missing.push('Logo de la empresa');
  }

  return { canPost: missing.length === 0, missing };
}