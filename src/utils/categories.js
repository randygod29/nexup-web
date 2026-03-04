/**
 * NECSUP — Categorías y subcategorías centralizadas
 * Importar desde cualquier archivo con:
 *   import { CATEGORIES, CATEGORY_MAP, getCategoryLabel, getSubcategories } from "@/utils/categories";
 */

export const CATEGORIES = [
  {
    value: "programming",
    label: "Programación",
    icon: "💻",
    color: "bg-blue-100 text-blue-700 border-blue-200",
    subcategories: [
      { value: "web_frontend", label: "Frontend (React, Vue, Angular)" },
      { value: "web_backend", label: "Backend (Node, Python, PHP)" },
      { value: "mobile", label: "Apps Móviles" },
      { value: "apis", label: "APIs e Integraciones" },
      { value: "databases", label: "Bases de Datos" },
      { value: "devops", label: "DevOps / Cloud" },
      { value: "scripts", label: "Scripts y Automatización" },
      { value: "other_prog", label: "Otro" },
    ],
  },
  {
    value: "design",
    label: "Diseño",
    icon: "🎨",
    color: "bg-pink-100 text-pink-700 border-pink-200",
    subcategories: [
      { value: "ui_ux", label: "UI/UX" },
      { value: "graphic", label: "Diseño Gráfico" },
      { value: "branding", label: "Branding e Identidad" },
      { value: "illustration", label: "Ilustración" },
      { value: "social_media_design", label: "Diseño para Redes Sociales" },
      { value: "print", label: "Diseño Editorial / Impresión" },
      { value: "3d", label: "3D y Motion" },
      { value: "other_design", label: "Otro" },
    ],
  },
  {
    value: "marketing",
    label: "Marketing",
    icon: "📣",
    color: "bg-rose-100 text-rose-700 border-rose-200",
    subcategories: [
      { value: "social_media", label: "Redes Sociales" },
      { value: "seo_sem", label: "SEO / SEM" },
      { value: "email_mkt", label: "Email Marketing" },
      { value: "content_mkt", label: "Marketing de Contenido" },
      { value: "ads", label: "Publicidad Digital" },
      { value: "analytics", label: "Analítica y Reportes" },
      { value: "other_mkt", label: "Otro" },
    ],
  },
  {
    value: "writing",
    label: "Redacción",
    icon: "✍️",
    color: "bg-purple-100 text-purple-700 border-purple-200",
    subcategories: [
      { value: "copywriting", label: "Copywriting" },
      { value: "content_writing", label: "Artículos y Blog" },
      { value: "technical_writing", label: "Documentación Técnica" },
      { value: "ghostwriting", label: "Ghostwriting" },
      { value: "proofreading", label: "Corrección de Estilo" },
      { value: "scripts_writing", label: "Guiones" },
      { value: "other_writing", label: "Otro" },
    ],
  },
  {
    value: "data_entry",
    label: "Datos",
    icon: "📊",
    color: "bg-cyan-100 text-cyan-700 border-cyan-200",
    subcategories: [
      { value: "data_entry", label: "Captura de Datos" },
      { value: "data_analysis", label: "Análisis de Datos" },
      { value: "data_scraping", label: "Web Scraping" },
      { value: "excel_sheets", label: "Excel / Google Sheets" },
      { value: "research", label: "Investigación" },
      { value: "other_data", label: "Otro" },
    ],
  },
  {
    value: "video",
    label: "Video",
    icon: "🎬",
    color: "bg-red-100 text-red-700 border-red-200",
    subcategories: [
      { value: "editing", label: "Edición de Video" },
      { value: "animation", label: "Animación" },
      { value: "subtitles", label: "Subtítulos y Transcripción" },
      { value: "filming", label: "Filmación" },
      { value: "youtube", label: "Producción YouTube / Reel" },
      { value: "other_video", label: "Otro" },
    ],
  },
  {
    value: "translation",
    label: "Traducción",
    icon: "🌐",
    color: "bg-green-100 text-green-700 border-green-200",
    subcategories: [
      { value: "en_es", label: "Inglés ↔ Español" },
      { value: "other_lang", label: "Otros idiomas" },
      { value: "localization", label: "Localización de Software" },
      { value: "interpretation", label: "Interpretación" },
    ],
  },
  {
    value: "engineering",
    label: "Ingeniería",
    icon: "⚙️",
    color: "bg-orange-100 text-orange-700 border-orange-200",
    subcategories: [
      { value: "mechanical", label: "Mecánica" },
      { value: "electrical", label: "Eléctrica / Electrónica" },
      { value: "civil", label: "Civil / Arquitectura" },
      { value: "industrial", label: "Industrial" },
      { value: "autocad", label: "AutoCAD / Modelado" },
      { value: "other_eng", label: "Otro" },
    ],
  },
  {
    value: "legal",
    label: "Legal",
    icon: "⚖️",
    color: "bg-indigo-100 text-indigo-700 border-indigo-200",
    subcategories: [
      { value: "contracts", label: "Contratos" },
      { value: "legal_research", label: "Investigación Legal" },
      { value: "compliance", label: "Cumplimiento / Compliance" },
      { value: "other_legal", label: "Otro" },
    ],
  },
  {
    value: "finance",
    label: "Finanzas",
    icon: "💰",
    color: "bg-emerald-100 text-emerald-700 border-emerald-200",
    subcategories: [
      { value: "accounting", label: "Contabilidad" },
      { value: "tax", label: "Impuestos / Fiscal" },
      { value: "financial_analysis", label: "Análisis Financiero" },
      { value: "bookkeeping", label: "Registro Contable" },
      { value: "other_finance", label: "Otro" },
    ],
  },
  {
    value: "audio",
    label: "Audio",
    icon: "🎵",
    color: "bg-amber-100 text-amber-700 border-amber-200",
    subcategories: [
      { value: "voiceover", label: "Locución / Voz en Off" },
      { value: "music", label: "Música y Composición" },
      { value: "podcast", label: "Podcast" },
      { value: "audio_editing", label: "Edición de Audio" },
      { value: "other_audio", label: "Otro" },
    ],
  },
  {
    value: "other",
    label: "Otros",
    icon: "🔧",
    color: "bg-gray-100 text-gray-700 border-gray-200",
    subcategories: [
      { value: "virtual_assistant", label: "Asistente Virtual" },
      { value: "customer_service", label: "Atención al Cliente" },
      { value: "education", label: "Tutoría / Enseñanza" },
      { value: "other_misc", label: "Otro" },
    ],
  },
];

// Map para lookup rápido por value
export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map(cat => [cat.value, cat])
);

// Backwards compatibility: data → data_entry
CATEGORY_MAP['data'] = CATEGORY_MAP['data_entry'];
CATEGORY_MAP['research'] = CATEGORY_MAP['data_entry'];

// Mapa plano de todas las subcategorías
export const SUBCATEGORY_MAP = Object.fromEntries(
  CATEGORIES.flatMap(cat =>
    cat.subcategories.map(sub => [sub.value, { ...sub, categoryValue: cat.value, categoryLabel: cat.label }])
  )
);

// Helpers
export const getCategoryLabel = (value) =>
  CATEGORY_MAP[value]?.label || value?.replace(/_/g, ' ') || '';

export const getCategoryColor = (value) =>
  CATEGORY_MAP[value]?.color || 'bg-gray-100 text-gray-700 border-gray-200';

export const getCategoryIcon = (value) =>
  CATEGORY_MAP[value]?.icon || '🔧';

export const getSubcategories = (categoryValue) =>
  CATEGORY_MAP[categoryValue]?.subcategories || [];

export const getSubcategoryLabel = (value) =>
  SUBCATEGORY_MAP[value]?.label || value?.replace(/_/g, ' ') || '';

// Lista para selects (con opción "Todas")
export const CATEGORIES_FOR_FILTER = [
  { value: 'all', label: 'Todas las categorías', icon: '📋' },
  ...CATEGORIES,
];