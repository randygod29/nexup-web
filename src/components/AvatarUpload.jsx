import React, { useState, useRef } from "react";
import { supabase } from "@/api/base44Client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, Camera, X } from "lucide-react";

// ============================================
// COMPONENTE: AvatarUpload
// Sube imágenes a Supabase Storage y devuelve la URL pública.
//
// Props:
//   currentUrl   — URL actual de la imagen (string)
//   onUpload     — callback(url) cuando se completa el upload
//   fallback     — letra/texto para el AvatarFallback
//   bucket       — nombre del bucket en Supabase Storage (default: 'avatars')
//   folder       — subcarpeta dentro del bucket (default: '')
//   size         — tamaño del avatar: 'sm' | 'md' | 'lg' (default: 'lg')
//   shape        — 'circle' | 'rounded' (default: 'rounded')
//   disabled     — deshabilitar el upload (default: false)
// ============================================
export default function AvatarUpload({
  currentUrl,
  onUpload,
  fallback = '?',
  bucket = 'avatars',
  folder = '',
  size = 'lg',
  shape = 'rounded',
  disabled = false,
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [preview, setPreview] = useState(null);
  const inputRef = useRef(null);

  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-16 h-16',
    lg: 'w-24 h-24',
  };

  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const avatarSize = sizeClasses[size] || sizeClasses.lg;

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo
    if (!file.type.startsWith('image/')) {
      setError('Solo se permiten imágenes (JPG, PNG, WebP)');
      return;
    }

    // Validar tamaño (máx 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setError('La imagen no puede superar 2MB');
      return;
    }

    setError(null);

    // Preview local inmediato
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(file);

    // Subir a Supabase Storage
    setIsUploading(true);
    try {
      const ext = file.name.split('.').pop().toLowerCase();
      const fileName = folder
        ? `${folder}/${Date.now()}.${ext}`
        : `${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName);

      if (onUpload) onUpload(urlData.publicUrl);
      setPreview(null); // Limpiar preview — la URL real ya se pasó arriba
    } catch (err) {
      console.error('Error subiendo imagen:', err);
      setError('No se pudo subir la imagen. Verifica que el bucket existe en Supabase Storage.');
      setPreview(null);
    } finally {
      setIsUploading(false);
      // Limpiar el input para permitir volver a seleccionar el mismo archivo
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = () => {
    setPreview(null);
    if (onUpload) onUpload('');
  };

  const displayUrl = preview || currentUrl;

  return (
    <div className="relative inline-block">
      {/* Avatar */}
      <Avatar className={`${avatarSize} ${shapeClass} border-4 border-slate-100`}>
        <AvatarImage src={displayUrl} />
        <AvatarFallback className={`bg-gradient-to-br from-blue-500 to-violet-500 text-white text-2xl ${shapeClass}`}>
          {fallback}
        </AvatarFallback>
      </Avatar>

      {/* Overlay de carga */}
      {isUploading && (
        <div className={`absolute inset-0 ${shapeClass} bg-black/50 flex items-center justify-center`}>
          <Loader2 className="w-5 h-5 text-white animate-spin" />
        </div>
      )}

      {/* Botón de cámara (solo si no está disabled ni cargando) */}
      {!disabled && !isUploading && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="absolute -bottom-1 -right-1 w-7 h-7 bg-blue-600 hover:bg-blue-700 rounded-full flex items-center justify-center shadow-md transition-colors"
          title="Cambiar imagen"
        >
          <Camera className="w-3.5 h-3.5 text-white" />
        </button>
      )}

      {/* Botón de eliminar (solo si hay imagen) */}
      {!disabled && !isUploading && displayUrl && (
        <button
          type="button"
          onClick={handleRemove}
          className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center shadow-md transition-colors"
          title="Eliminar imagen"
        >
          <X className="w-3 h-3 text-white" />
        </button>
      )}

      {/* Input de archivo oculto */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Error */}
      {error && (
        <p className="absolute top-full mt-1 left-0 text-xs text-red-600 whitespace-nowrap">
          {error}
        </p>
      )}
    </div>
  );
}