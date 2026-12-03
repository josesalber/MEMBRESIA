import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ArrowLeft, Save, Check, X, Loader2 } from 'lucide-react';
import {
  institucionesService,
  CreateInstitucionDTO,
  TIPOS_INSTITUCION,
  tipoInstitucionLabel,
  DEFAULT_BACKEND_URL,
} from '../services/instituciones.service';
import { getApiErrorMessage } from '../lib/apiError';
import { slugifySubdominio, validarSubdominio } from '../lib/subdominio';

const institucionSchema = z.object({
  nombre: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  tipo: z.enum(['COLEGIO', 'INSTITUTO', 'ACADEMIA'] as const),
  emailContacto: z.string().email('Email inválido'),
  subdominio: z.string().superRefine((value, ctx) => {
    const message = validarSubdominio(value);
    if (message) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    }
  }),
  backendUrl: z.string().url('URL inválida'),
  fechaVencimiento: z.string().min(1, 'La fecha de vencimiento es obligatoria'),
  maxEstudiantes: z
    .string()
    .optional()
    .refine(
      (v) => !v || (Number.isInteger(Number(v)) && Number(v) >= 1),
      'Debe ser un entero mayor o igual a 1'
    ),
});

type InstitucionForm = z.infer<typeof institucionSchema>;

export function CrearInstitucion() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<InstitucionForm>({
    resolver: zodResolver(institucionSchema),
    defaultValues: { subdominio: '', backendUrl: DEFAULT_BACKEND_URL },
  });

  // Si el usuario edita el subdominio a mano, dejamos de autogenerarlo desde el nombre.
  const subdominioEditadoManual = useRef(false);
  const nombre = watch('nombre');
  const subdominio = watch('subdominio') ?? '';

  // Autogenera el subdominio a partir del nombre mientras no se haya tocado a mano.
  useEffect(() => {
    if (subdominioEditadoManual.current) return;
    setValue('subdominio', slugifySubdominio(nombre || ''), { shouldValidate: true });
  }, [nombre, setValue]);

  // Consulta de disponibilidad con debounce. Solo corre si el formato es válido.
  const [debouncedSubdominio, setDebouncedSubdominio] = useState('');
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedSubdominio(subdominio), 400);
    return () => clearTimeout(handle);
  }, [subdominio]);

  const formatoValido = validarSubdominio(debouncedSubdominio) === null;
  const disponibilidad = useQuery({
    queryKey: ['subdominio-disponible', debouncedSubdominio],
    queryFn: () => institucionesService.verificarSubdominio(debouncedSubdominio),
    enabled: formatoValido,
    staleTime: 10_000,
    retry: false,
  });

  const subdominioOcupado =
    formatoValido && disponibilidad.data?.disponible === false;
  const subdominioLibre =
    formatoValido && disponibilidad.data?.disponible === true;
  const verificando =
    formatoValido && (disponibilidad.isLoading || debouncedSubdominio !== subdominio);

  const createMutation = useMutation({
    mutationFn: (data: CreateInstitucionDTO) => institucionesService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instituciones'] });
      toast.success('Institución creada correctamente');
      navigate('/instituciones');
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'No se pudo registrar la institución'));
    },
  });

  const onSubmit = (data: InstitucionForm) => {
    if (subdominioOcupado) {
      toast.error('El subdominio ya está en uso, elige otro');
      return;
    }
    const { maxEstudiantes, ...rest } = data;
    createMutation.mutate({
      ...rest,
      maxEstudiantes: maxEstudiantes ? Number(maxEstudiantes) : null,
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/instituciones')}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Crear Institución</h1>
          <p className="text-gray-600">Registra una nueva institución en el sistema</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nombre de la Institución
            </label>
            <input
              {...register('nombre')}
              type="text"
              placeholder="Ej: Colegio San José"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
            />
            {errors.nombre && (
              <p className="text-red-500 text-sm mt-1">{errors.nombre.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo</label>
            <select
              {...register('tipo')}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
            >
              <option value="">Selecciona un tipo</option>
              {TIPOS_INSTITUCION.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipoInstitucionLabel[tipo]}
                </option>
              ))}
            </select>
            {errors.tipo && <p className="text-red-500 text-sm mt-1">{errors.tipo.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email de Contacto
            </label>
            <input
              {...register('emailContacto')}
              type="email"
              placeholder="contacto@institucion.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
            />
            {errors.emailContacto && (
              <p className="text-red-500 text-sm mt-1">{errors.emailContacto.message}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Subdominio</label>
            <div className="relative">
              <input
                {...register('subdominio', {
                  onChange: (e) => {
                    subdominioEditadoManual.current = true;
                    e.target.value = slugifySubdominio(e.target.value);
                  },
                })}
                type="text"
                placeholder="institucion"
                className="w-full pl-4 pr-28 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 text-sm text-gray-400">
                {verificando && <Loader2 size={16} className="animate-spin" />}
                {!verificando && subdominioLibre && <Check size={16} className="text-green-600" />}
                {!verificando && subdominioOcupado && <X size={16} className="text-red-600" />}
                .kuiweb.com
              </span>
            </div>
            {errors.subdominio ? (
              <p className="text-red-500 text-sm mt-1">{errors.subdominio.message}</p>
            ) : subdominioOcupado ? (
              <p className="text-red-500 text-sm mt-1">Ese subdominio ya está en uso</p>
            ) : subdominioLibre ? (
              <p className="text-green-600 text-sm mt-1">
                Disponible · {subdominio}.kuiweb.com
              </p>
            ) : (
              <p className="text-gray-400 text-sm mt-1">
                Se genera del nombre. Solo minúsculas, números y guiones.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Backend URL</label>
            <input
              {...register('backendUrl')}
              type="url"
              placeholder="https://api.institucion.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
            />
            {errors.backendUrl ? (
              <p className="text-red-500 text-sm mt-1">{errors.backendUrl.message}</p>
            ) : (
              <p className="text-gray-400 text-sm mt-1">
                Backend compartido por defecto. Cámbialo solo si el colegio usa uno propio.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fecha de Vencimiento
            </label>
            <input
              {...register('fechaVencimiento')}
              type="date"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
            />
            {errors.fechaVencimiento && (
              <p className="text-red-500 text-sm mt-1">{errors.fechaVencimiento.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Límite de estudiantes
            </label>
            <input
              {...register('maxEstudiantes')}
              type="number"
              min={1}
              placeholder="Vacío = sin límite"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
            />
            {errors.maxEstudiantes ? (
              <p className="text-red-500 text-sm mt-1">{errors.maxEstudiantes.message}</p>
            ) : (
              <p className="text-gray-400 text-sm mt-1">
                Déjalo vacío para no aplicar tope de estudiantes.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-4 mt-8">
          <button
            type="button"
            onClick={() => navigate('/instituciones')}
            className="flex-1 px-6 py-3 border border-gray-300 rounded-xl text-gray-700 font-medium hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={createMutation.isPending || subdominioOcupado || verificando}
            className="flex-1 px-6 py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-300 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Save size={20} />
            {createMutation.isPending ? 'Guardando...' : 'Crear Institución'}
          </button>
        </div>
      </form>
    </div>
  );
}
