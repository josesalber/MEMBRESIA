import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, KeyRound, Eye, EyeOff, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { institucionesService, Institucion } from '../services/instituciones.service';

interface CredencialesModalProps {
  institucion: Institucion;
  onClose: () => void;
}

async function copiar(texto: string, etiqueta: string) {
  try {
    await navigator.clipboard.writeText(texto);
    toast.success(`${etiqueta} copiado`);
  } catch {
    toast.error('No se pudo copiar');
  }
}

function Campo({ etiqueta, valor, secreto }: { etiqueta: string; valor?: string | null; secreto?: boolean }) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <p className="text-xs font-medium text-gray-500 mb-1">{etiqueta}</p>
      <div className="flex items-center gap-1 border border-gray-200 rounded-xl pl-3 pr-1 min-h-11">
        {valor ? (
          <>
            <span className="flex-1 min-w-0 break-all font-mono text-sm text-gray-900">
              {secreto && !visible ? '••••••••••••' : valor}
            </span>
            {secreto && (
              <button
                type="button"
                onClick={() => setVisible(!visible)}
                className="p-2 text-gray-500 hover:text-gray-800 rounded-lg"
                title={visible ? 'Ocultar' : 'Mostrar'}
              >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            )}
            <button
              type="button"
              onClick={() => copiar(valor, etiqueta)}
              className="p-2 text-gray-500 hover:text-gray-800 rounded-lg"
              title="Copiar"
            >
              <Copy size={16} />
            </button>
          </>
        ) : (
          <span className="text-sm text-gray-400">No disponible</span>
        )}
      </div>
    </div>
  );
}

export function CredencialesModal({ institucion, onClose }: CredencialesModalProps) {
  const { data } = useQuery({
    queryKey: ['institucion-credenciales', institucion.id],
    queryFn: () => institucionesService.getById(institucion.id),
    gcTime: 0,
  });
  const inst = { ...institucion, ...data };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 max-h-[90dvh] overflow-y-auto p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
            <KeyRound className="text-orange-600" size={24} />
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" title="Cerrar">
            <X size={20} />
          </button>
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-1">Credenciales</h3>
        <p className="text-gray-600 mb-5">{inst.nombre}</p>

        <div className="space-y-5">
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900">Administrador</h4>
            <Campo etiqueta="Correo del administrador" valor={inst.adminEmail} />
            <Campo etiqueta="Contraseña temporal del administrador" valor={inst.adminTempPassword} secreto />
          </div>
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900">Proveedor</h4>
            <Campo etiqueta="Correo del proveedor" valor={inst.proveedorEmail} />
            <Campo etiqueta="Contraseña temporal del proveedor" valor={inst.proveedorTempPassword} secreto />
          </div>
        </div>

        <p className="text-xs text-gray-500 mt-5">
          Las contraseñas son temporales. Si el usuario ya la cambió, la que ves aquí no funciona.
        </p>
      </div>
    </div>
  );
}
