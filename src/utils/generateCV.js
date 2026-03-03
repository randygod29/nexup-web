/**
 * generateCV.js - Generador de CV Profesional para NECSUP
 * 
 * Versión 2.0 - Diseño moderno mejorado
 * 
 * Características:
 * - Diseño profesional de dos columnas
 * - Soporte completo para caracteres especiales
 * - Integración con sistema de badges
 * - Barra de progreso de nivel
 * - QR code opcional para perfil
 * 
 * Instalación: npm install jspdf
 */

import { jsPDF } from 'jspdf';

// Colores del tema NECSUP
const COLORS = {
  primary: [59, 130, 246],       // blue-500
  primaryDark: [37, 99, 235],    // blue-600
  secondary: [139, 92, 246],     // violet-500
  dark: [15, 23, 42],            // slate-900
  darkGray: [51, 65, 85],        // slate-700
  gray: [100, 116, 139],         // slate-500
  lightGray: [148, 163, 184],    // slate-400
  light: [241, 245, 249],        // slate-100
  lighter: [248, 250, 252],      // slate-50
  white: [255, 255, 255],
  amber: [245, 158, 11],         // amber-500
  green: [34, 197, 94],          // green-500
  emerald: [16, 185, 129],       // emerald-500
  red: [239, 68, 68],            // red-500
};

// Mapeo de iconos de badges a símbolos unicode
const BADGE_ICONS = {
  'rocket': '🚀',
  'zap': '⚡',
  'briefcase': '💼',
  'award': '🏆',
  'trophy': '🏆',
  'crown': '👑',
  'star': '⭐',
  'sparkles': '✨',
  'dollar-sign': '💵',
  'wallet': '👛',
  'banknote': '💰',
  'gem': '💎',
  'trending-up': '📈',
  'flame': '🔥',
  'message-circle': '💬',
  'users': '👥',
  'shield-check': '🛡️',
  'default': '🎖️',
};

/**
 * Genera un CV profesional en PDF para un performer
 * @param {Object} performer - Datos del performer
 * @param {Array} earnedBadges - Badges obtenidos con su info completa
 * @param {Object} options - Opciones adicionales
 * @returns {jsPDF} - Documento PDF
 */
export function generatePerformerCV(performer, earnedBadges = [], options = {}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - (margin * 2);
  
  // Columnas
  const sidebarWidth = 65;
  const mainWidth = contentWidth - sidebarWidth - 10;
  const sidebarX = margin;
  const mainX = margin + sidebarWidth + 10;
  
  let yPosition = margin;

  // ============================================
  // SIDEBAR (Columna izquierda)
  // ============================================
  
  // Fondo del sidebar
  doc.setFillColor(...COLORS.dark);
  doc.rect(0, 0, sidebarWidth + margin + 5, pageHeight, 'F');

  // ---- AVATAR ----
  yPosition = 25;
  
  // Círculo de avatar
  doc.setFillColor(...COLORS.primary);
  doc.circle(sidebarX + sidebarWidth / 2, yPosition + 20, 22, 'F');
  
  // Borde del avatar
  doc.setDrawColor(...COLORS.white);
  doc.setLineWidth(2);
  doc.circle(sidebarX + sidebarWidth / 2, yPosition + 20, 22, 'S');
  
  // Inicial del nombre
  doc.setFontSize(28);
  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'bold');
  const initial = performer.display_name?.charAt(0)?.toUpperCase() || '?';
  doc.text(initial, sidebarX + sidebarWidth / 2, yPosition + 28, { align: 'center' });

  yPosition += 50;

  // ---- NOMBRE ----
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'bold');
  const nameLines = doc.splitTextToSize(performer.display_name || 'Sin nombre', sidebarWidth - 10);
  doc.text(nameLines, sidebarX + sidebarWidth / 2, yPosition, { align: 'center' });
  yPosition += nameLines.length * 6 + 3;

  // Status
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.lightGray);
  doc.setFont('helvetica', 'normal');
  const statusLabels = {
    student: 'Estudiante',
    intern: 'Practicante',
    trainee: 'Trainee',
    graduate: 'Recien Graduado',
    professional: 'Profesional',
  };
  const statusText = statusLabels[performer.student_status] || 'Profesional';
  doc.text(statusText, sidebarX + sidebarWidth / 2, yPosition, { align: 'center' });
  
  yPosition += 15;

  // ---- NIVEL Y PROGRESO ----
  // Caja de nivel
  doc.setFillColor(...COLORS.primaryDark);
  doc.roundedRect(sidebarX + 5, yPosition, sidebarWidth - 10, 35, 3, 3, 'F');
  
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.lightGray);
  doc.text('NIVEL', sidebarX + sidebarWidth / 2, yPosition + 8, { align: 'center' });
  
  doc.setFontSize(24);
  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.text(String(performer.level || 1), sidebarX + sidebarWidth / 2, yPosition + 22, { align: 'center' });
  
  // Barra de XP
  const xpProgress = ((performer.xp || 0) % 100) / 100;
  const barWidth = sidebarWidth - 20;
  const barX = sidebarX + 10;
  const barY = yPosition + 27;
  
  doc.setFillColor(255, 255, 255, 0.2);
  doc.roundedRect(barX, barY, barWidth, 3, 1, 1, 'F');
  
  doc.setFillColor(...COLORS.emerald);
  doc.roundedRect(barX, barY, barWidth * xpProgress, 3, 1, 1, 'F');
  
  doc.setFontSize(7);
  doc.setTextColor(...COLORS.lightGray);
  doc.text(`${performer.xp || 0} XP`, sidebarX + sidebarWidth / 2, yPosition + 34, { align: 'center' });

  yPosition += 45;

  // ---- ESTADÍSTICAS ----
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.primary);
  doc.setFont('helvetica', 'bold');
  doc.text('ESTADISTICAS', sidebarX + 5, yPosition);
  
  yPosition += 8;
  
  const stats = [
    { icon: '★', label: 'Rating', value: performer.rating ? performer.rating.toFixed(1) : 'N/A' },
    { icon: '✓', label: 'Tareas', value: String(performer.tasks_completed || 0) },
    { icon: '★', label: 'Resenas', value: String(performer.total_reviews || 0) },
    { icon: '$', label: 'Ganado', value: `$${performer.total_earned || 0}` },
  ];
  
  stats.forEach((stat, index) => {
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.lightGray);
    doc.text(stat.label, sidebarX + 5, yPosition + (index * 12));
    
    doc.setTextColor(...COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.text(stat.value, sidebarX + sidebarWidth - 5, yPosition + (index * 12), { align: 'right' });
    doc.setFont('helvetica', 'normal');
  });

  yPosition += 55;

  // ---- CONTACTO ----
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.primary);
  doc.setFont('helvetica', 'bold');
  doc.text('CONTACTO', sidebarX + 5, yPosition);
  
  yPosition += 8;
  
  if (performer.user_email) {
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.lightGray);
    doc.setFont('helvetica', 'normal');
    const emailLines = doc.splitTextToSize(performer.user_email, sidebarWidth - 10);
    doc.text(emailLines, sidebarX + 5, yPosition);
    yPosition += emailLines.length * 4 + 5;
  }

  // ---- HABILIDADES ----
  if (performer.skills && performer.skills.length > 0) {
    yPosition += 10;
    
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.primary);
    doc.setFont('helvetica', 'bold');
    doc.text('HABILIDADES', sidebarX + 5, yPosition);
    
    yPosition += 8;
    
    performer.skills.slice(0, 10).forEach((skill, index) => {
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.white);
      doc.setFont('helvetica', 'normal');
      
      // Bullet point
      doc.setFillColor(...COLORS.primary);
      doc.circle(sidebarX + 7, yPosition - 1, 1.5, 'F');
      
      const skillText = skill.length > 20 ? skill.substring(0, 18) + '...' : skill;
      doc.text(skillText, sidebarX + 12, yPosition);
      yPosition += 7;
    });
  }

  // ============================================
  // CONTENIDO PRINCIPAL (Columna derecha)
  // ============================================
  
  yPosition = margin;

  // ---- HEADER PRINCIPAL ----
  doc.setFontSize(28);
  doc.setTextColor(...COLORS.dark);
  doc.setFont('helvetica', 'bold');
  doc.text(performer.display_name || 'Sin nombre', mainX, yPosition + 10);
  
  // Línea decorativa
  doc.setFillColor(...COLORS.primary);
  doc.rect(mainX, yPosition + 15, 40, 2, 'F');
  
  yPosition += 30;

  // ---- ACERCA DE MÍ ----
  if (performer.bio) {
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.dark);
    doc.setFont('helvetica', 'bold');
    doc.text('Perfil Profesional', mainX, yPosition);
    
    yPosition += 7;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLORS.darkGray);
    
    const bioLines = doc.splitTextToSize(performer.bio, mainWidth);
    doc.text(bioLines, mainX, yPosition);
    yPosition += bioLines.length * 5 + 12;
  }

  // ---- EDUCACIÓN ----
  if (performer.education) {
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.dark);
    doc.setFont('helvetica', 'bold');
    doc.text('Educacion', mainX, yPosition);
    
    // Icono
    doc.setFillColor(...COLORS.light);
    doc.roundedRect(mainX, yPosition + 4, mainWidth, 18, 2, 2, 'F');
    
    yPosition += 7;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLORS.darkGray);
    const eduLines = doc.splitTextToSize(performer.education, mainWidth - 10);
    doc.text(eduLines, mainX + 5, yPosition + 6);
    
    yPosition += eduLines.length * 5 + 18;
  }

  // ---- LOGROS Y BADGES ----
  if (earnedBadges && earnedBadges.length > 0) {
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.dark);
    doc.setFont('helvetica', 'bold');
    doc.text('Logros Obtenidos', mainX, yPosition);
    
    yPosition += 8;
    
    // Mostrar badges en grid
    const badgeWidth = (mainWidth - 10) / 3;
    const badgeHeight = 22;
    
    earnedBadges.slice(0, 6).forEach((badge, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const badgeX = mainX + (col * (badgeWidth + 5));
      const badgeY = yPosition + (row * (badgeHeight + 5));
      
      // Fondo del badge
      doc.setFillColor(...COLORS.lighter);
      doc.roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 2, 2, 'F');
      
      // Borde izquierdo de color
      doc.setFillColor(...COLORS.primary);
      doc.rect(badgeX, badgeY, 3, badgeHeight, 'F');
      
      // Nombre del badge (puede ser string u objeto)
      const badgeName = typeof badge === 'string' ? badge : (badge.name || 'Badge');
      const displayName = badgeName.length > 15 ? badgeName.substring(0, 13) + '...' : badgeName;
      
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.dark);
      doc.setFont('helvetica', 'bold');
      doc.text(displayName, badgeX + 6, badgeY + 8);
      
      // XP reward (solo si es objeto con xp_reward)
      if (typeof badge === 'object' && badge.xp_reward) {
        doc.setFontSize(7);
        doc.setTextColor(...COLORS.emerald);
        doc.setFont('helvetica', 'normal');
        doc.text(`+${badge.xp_reward} XP`, badgeX + 6, badgeY + 15);
      }
      
      // Rareza (solo si es objeto con rarity)
      if (typeof badge === 'object' && badge.rarity) {
        const rarityColors = {
          common: COLORS.gray,
          uncommon: COLORS.green,
          rare: COLORS.primary,
          epic: COLORS.secondary,
          legendary: COLORS.amber,
        };
        doc.setFontSize(6);
        doc.setTextColor(...(rarityColors[badge.rarity] || COLORS.gray));
        doc.text(badge.rarity.toUpperCase(), badgeX + badgeWidth - 5, badgeY + 15, { align: 'right' });
      }
    });
    
    const badgeRows = Math.ceil(Math.min(earnedBadges.length, 6) / 3);
    yPosition += (badgeRows * (badgeHeight + 5)) + 10;
  }

  // ---- CERTIFICACIONES ----
  if (performer.certifications && performer.certifications.length > 0) {
    // Check for new page
    if (yPosition > pageHeight - 60) {
      doc.addPage();
      yPosition = margin;
      
      // Sidebar en nueva página
      doc.setFillColor(...COLORS.dark);
      doc.rect(0, 0, sidebarWidth + margin + 5, pageHeight, 'F');
    }
    
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.dark);
    doc.setFont('helvetica', 'bold');
    doc.text('Certificaciones', mainX, yPosition);
    
    yPosition += 8;
    
    performer.certifications.slice(0, 5).forEach((cert) => {
      // Bullet decorativo
      doc.setFillColor(...COLORS.amber);
      doc.circle(mainX + 2, yPosition + 1, 2, 'F');
      
      doc.setFontSize(10);
      doc.setTextColor(...COLORS.dark);
      doc.setFont('helvetica', 'bold');
      doc.text(cert.name || 'Certificacion', mainX + 8, yPosition + 3);
      
      if (cert.issuer) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...COLORS.gray);
        doc.text(cert.issuer, mainX + 8, yPosition + 9);
      }
      
      yPosition += 15;
    });
    
    yPosition += 5;
  }

  // ---- PORTFOLIO ----
  if (performer.portfolio_items && performer.portfolio_items.length > 0) {
    if (yPosition > pageHeight - 70) {
      doc.addPage();
      yPosition = margin;
      
      doc.setFillColor(...COLORS.dark);
      doc.rect(0, 0, sidebarWidth + margin + 5, pageHeight, 'F');
    }
    
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.dark);
    doc.setFont('helvetica', 'bold');
    doc.text('Portfolio', mainX, yPosition);
    
    yPosition += 8;
    
    performer.portfolio_items.slice(0, 4).forEach((item) => {
      // Card del proyecto
      doc.setFillColor(...COLORS.light);
      doc.roundedRect(mainX, yPosition, mainWidth, 25, 2, 2, 'F');
      
      // Título
      doc.setFontSize(10);
      doc.setTextColor(...COLORS.dark);
      doc.setFont('helvetica', 'bold');
      doc.text(item.title || 'Proyecto', mainX + 5, yPosition + 7);
      
      // Descripción
      if (item.description) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...COLORS.gray);
        const descLines = doc.splitTextToSize(item.description, mainWidth - 15);
        doc.text(descLines[0], mainX + 5, yPosition + 14);
      }
      
      // URL
      if (item.url) {
        doc.setFontSize(7);
        doc.setTextColor(...COLORS.primary);
        doc.textWithLink('Ver proyecto →', mainX + 5, yPosition + 21, { url: item.url });
      }
      
      yPosition += 30;
    });
  }

  // ============================================
  // FOOTER
  // ============================================
  
  // Footer en todas las páginas
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    
    const footerY = pageHeight - 10;
    
    // Logo/Texto NECSUP
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.gray);
    doc.setFont('helvetica', 'normal');
    doc.text('Generado en NECSUP.com', mainX, footerY);
    
    // Fecha
    const date = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    doc.text(date, pageWidth - margin, footerY, { align: 'right' });
    
    // Número de página si hay más de una
    if (totalPages > 1) {
      doc.text(`${i}/${totalPages}`, pageWidth / 2, footerY, { align: 'center' });
    }
  }

  return doc;
}

/**
 * Descarga el CV como archivo PDF
 * @param {Object} performer - Datos del performer
 * @param {Array} earnedBadges - Badges obtenidos
 * @param {string} filename - Nombre del archivo (opcional)
 */
export function downloadCV(performer, earnedBadges = [], filename = null) {
  const doc = generatePerformerCV(performer, earnedBadges);
  const name = filename || `CV_${performer.display_name?.replace(/\s+/g, '_') || 'performer'}_NECSUP.pdf`;
  doc.save(name);
}

/**
 * Abre el CV en una nueva pestaña para preview
 * @param {Object} performer - Datos del performer
 * @param {Array} earnedBadges - Badges obtenidos
 */
export function previewCV(performer, earnedBadges = []) {
  const doc = generatePerformerCV(performer, earnedBadges);
  const pdfBlob = doc.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  window.open(pdfUrl, '_blank');
}

/**
 * Retorna el PDF como base64 para enviar por email u otros usos
 * @param {Object} performer - Datos del performer
 * @param {Array} earnedBadges - Badges obtenidos
 * @returns {string} - PDF en formato base64
 */
export function getCVAsBase64(performer, earnedBadges = []) {
  const doc = generatePerformerCV(performer, earnedBadges);
  return doc.output('datauristring');
}

export default {
  generatePerformerCV,
  downloadCV,
  previewCV,
  getCVAsBase64,
};