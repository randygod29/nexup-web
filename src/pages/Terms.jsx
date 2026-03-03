import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, FileText, Shield, Users, AlertTriangle, Scale } from "lucide-react";

export default function Terms() {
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
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center shadow-lg">
            <FileText className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Términos y Condiciones</h1>
            <p className="text-slate-600 mt-1">Última actualización: Enero 2026</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-8">
        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">1. Aceptación de los Términos</h2>
                <p className="text-slate-600 leading-relaxed">
                  Al acceder y utilizar NECSUP, aceptas estos términos y condiciones en su totalidad. 
                  Si no estás de acuerdo con alguna parte de estos términos, no debes utilizar nuestra plataforma.
                  NECSUP se reserva el derecho de modificar estos términos en cualquier momento, 
                  notificando a los usuarios sobre cambios significativos.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                <Shield className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">2. Uso de la Plataforma</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p>
                    NECSUP es una plataforma que conecta empresas con profesionales freelance (performers) 
                    para la realización de tareas y proyectos.
                  </p>
                  <p><strong>Los usuarios se comprometen a:</strong></p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Proporcionar información veraz y actualizada</li>
                    <li>No utilizar la plataforma para fines ilegales</li>
                    <li>Respetar los derechos de propiedad intelectual</li>
                    <li>Mantener la confidencialidad de su cuenta</li>
                    <li>Cumplir con los acuerdos establecidos en cada tarea</li>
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
                <Scale className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">3. Pagos y Comisiones</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p>
                    NECSUP actúa como intermediario en las transacciones entre empresas y performers.
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Los pagos se procesan a través de métodos seguros</li>
                    <li>NECSUP puede retener una comisión por transacción</li>
                    <li>Los fondos se liberan una vez aprobado el trabajo</li>
                    <li>El retiro mínimo es de $20 USD</li>
                    <li>Los tiempos de procesamiento varían según el método de pago</li>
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
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">4. Disputas y Resolución de Conflictos</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p>
                    En caso de disputas entre usuarios, NECSUP ofrece un sistema de mediación.
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Las disputas deben abrirse dentro de los 14 días posteriores a la entrega</li>
                    <li>NECSUP revisará las evidencias presentadas por ambas partes</li>
                    <li>La decisión de NECSUP será vinculante para ambas partes</li>
                    <li>En casos graves, NECSUP puede suspender cuentas involucradas</li>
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
                <FileText className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900 mb-3">5. Propiedad Intelectual</h2>
                <div className="text-slate-600 leading-relaxed space-y-3">
                  <p>
                    Los derechos de propiedad intelectual del trabajo realizado se transfieren 
                    a la empresa una vez completado el pago, salvo acuerdo específico en contrario.
                  </p>
                  <p>
                    Los performers pueden mostrar el trabajo en su portafolio a menos que 
                    exista un NDA que lo prohíba expresamente.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60 bg-slate-50">
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-3">6. Contacto</h2>
            <p className="text-slate-600 leading-relaxed">
              Para cualquier consulta sobre estos términos, puedes contactarnos a través de 
              nuestra página de <Link to="/support" className="text-blue-600 hover:underline">Soporte</Link> o 
              enviando un correo a <span className="font-medium">legal@necsup.com</span>.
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