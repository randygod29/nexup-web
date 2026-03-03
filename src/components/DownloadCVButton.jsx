/**
 * DownloadCVButton.jsx
 * 
 * Componente reutilizable para descargar CV de un performer
 * Puede usarse en Profile.jsx, PerformerPublicProfile.jsx, etc.
 */

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Download, 
  FileText, 
  Eye, 
  ChevronDown,
  Loader2 
} from "lucide-react";
import { downloadCV, previewCV } from "@/utils/generateCV";

/**
 * Props:
 * - performer: Object con los datos del performer
 * - variant: "default" | "outline" | "ghost" (estilo del botón)
 * - size: "default" | "sm" | "lg" (tamaño del botón)
 * - showPreview: boolean (mostrar opción de preview)
 * - className: string (clases adicionales)
 */
export default function DownloadCVButton({ 
  performer, 
  variant = "outline",
  size = "default",
  showPreview = true,
  className = ""
}) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    if (!performer) return;
    
    setIsGenerating(true);
    try {
      // Pequeño delay para mostrar loading state
      await new Promise(resolve => setTimeout(resolve, 300));
      downloadCV(performer);
    } catch (error) {
      console.error('Error generating CV:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreview = async () => {
    if (!performer) return;
    
    setIsGenerating(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      previewCV(performer);
    } catch (error) {
      console.error('Error previewing CV:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  // Si no hay opción de preview, mostrar botón simple
  if (!showPreview) {
    return (
      <Button
        variant={variant}
        size={size}
        onClick={handleDownload}
        disabled={isGenerating || !performer}
        className={className}
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Generando...
          </>
        ) : (
          <>
            <Download className="w-4 h-4 mr-2" />
            Descargar CV
          </>
        )}
      </Button>
    );
  }

  // Con opción de preview, mostrar dropdown
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          disabled={isGenerating || !performer}
          className={className}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generando...
            </>
          ) : (
            <>
              <FileText className="w-4 h-4 mr-2" />
              CV
              <ChevronDown className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleDownload}>
          <Download className="w-4 h-4 mr-2" />
          Descargar PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handlePreview}>
          <Eye className="w-4 h-4 mr-2" />
          Vista Previa
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Versión simplificada solo con icono
 */
export function DownloadCVIconButton({ performer, className = "" }) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    if (!performer) return;
    
    setIsGenerating(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      downloadCV(performer);
    } catch (error) {
      console.error('Error generating CV:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleDownload}
      disabled={isGenerating || !performer}
      className={className}
      title="Descargar CV"
    >
      {isGenerating ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : (
        <Download className="w-5 h-5" />
      )}
    </Button>
  );
}