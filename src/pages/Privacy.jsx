import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Lock, Eye, Database, Share2, Trash2, Mail } from "lucide-react";

export default function Privacy() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <Link to="/">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al inicio
          </Button>
        </Link>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg">
            <Lock className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Política de Privacidad</h1>
            <p className="text-slate-600 mt-1">Última actualización: Enero 2026</p>
          </div>
        </div>
      </div>

      {/* Intro */}
      <div className="mb-8 p-6 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100">
        <p className="text-slate-700 leading-relaxed">
          En NECSUP nos tomamos muy en serio la privacidad de nuestros usuarios. 
          Esta política describe cómo recopilamos, usamos y protegemos tu información personal.
        </p>
      </div>

      {/* Content */}
      <div className="space-y-8">
        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                <Database className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">1. Información que Recopilamos</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p><strong>Información proporcionada por ti:</strong></p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Nombre completo y datos de contacto</li>
                    <li>Información de perfil profesional</li>
                    <li>Historial de trabajo y habilidades</li>
                    <li>Información de pago y facturación</li>
                    <li>Comunicaciones dentro de la plataforma</li>
                  </ul>
                  <p className="mt-4"><strong>Información recopilada automáticamente:</strong></p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Dirección IP y datos del dispositivo</li>
                    <li>Cookies y tecnologías similares</li>
                    <li>Patrones de uso de la plataforma</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center flex-shrink-0">
                <Eye className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">2. Cómo Usamos tu Información</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p>Utilizamos tu información para:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Proporcionar y mejorar nuestros servicios</li>
                    <li>Procesar transacciones y pagos</li>
                    <li>Facilitar la comunicación entre usuarios</li>
                    <li>Enviar notificaciones relevantes sobre tu cuenta</li>
                    <li>Prevenir fraudes y garantizar la seguridad</li>
                    <li>Cumplir con obligaciones legales</li>
                    <li>Personalizar tu experiencia en la plataforma</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                <Share2 className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">3. Compartir Información</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p><strong>Compartimos tu información con:</strong></p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong>Otros usuarios:</strong> Perfil público visible para empresas y performers</li>
                    <li><strong>Proveedores de servicios:</strong> Procesadores de pago, almacenamiento en la nube</li>
                    <li><strong>Autoridades:</strong> Cuando sea requerido por ley</li>
                  </ul>
                  <p className="mt-4">
                    <strong>Nunca vendemos</strong> tu información personal a terceros con fines de marketing.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <Lock className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">4. Seguridad de los Datos</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p>Implementamos medidas de seguridad para proteger tu información:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Encriptación SSL/TLS para todas las comunicaciones</li>
                    <li>Almacenamiento seguro con encriptación en reposo</li>
                    <li>Acceso restringido a datos personales</li>
                    <li>Monitoreo continuo de seguridad</li>
                    <li>Auditorías de seguridad periódicas</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">5. Tus Derechos</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p>Tienes derecho a:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong>Acceder</strong> a tu información personal</li>
                    <li><strong>Rectificar</strong> datos inexactos o incompletos</li>
                    <li><strong>Eliminar</strong> tu cuenta y datos asociados</li>
                    <li><strong>Exportar</strong> tus datos en formato portable</li>
                    <li><strong>Oponerte</strong> al procesamiento de tus datos</li>
                    <li><strong>Revocar</strong> el consentimiento otorgado</li>
                  </ul>
                  <p className="mt-4">
                    Para ejercer estos derechos, contacta con nosotros a través de 
                    <span className="font-medium"> privacy@necsup.com</span>.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                <Mail className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">6. Cookies</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p>Utilizamos cookies para:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong>Esenciales:</strong> Funcionamiento básico de la plataforma</li>
                    <li><strong>Funcionales:</strong> Recordar tus preferencias</li>
                    <li><strong>Analíticas:</strong> Entender cómo usas la plataforma</li>
                  </ul>
                  <p className="mt-4">
                    Puedes gestionar las cookies desde la configuración de tu navegador.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60 bg-slate-50">
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-3">7. Contacto</h2>
            <p className="text-slate-600 leading-relaxed">
              Si tienes preguntas sobre esta política de privacidad, puedes contactarnos en 
              <span className="font-medium"> privacy@necsup.com</span> o a través de nuestra 
              página de <Link to="/support" className="text-blue-600 hover:underline">Soporte</Link>.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <div className="mt-12 text-center text-sm text-slate-500">
        <p>© 2026 NECSUP. Todos los derechos reservados.</p>
      </div>
    </div>
  );
}