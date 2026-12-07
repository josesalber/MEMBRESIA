import axios from '../lib/axios';

export type EstadoInstitucion = 'ACTIVO' | 'SUSPENDIDO' | 'VENCIDO';
export type TipoInstitucion = 'COLEGIO' | 'INSTITUTO' | 'ACADEMIA';

export const TIPOS_INSTITUCION: TipoInstitucion[] = ['COLEGIO', 'INSTITUTO', 'ACADEMIA'];

// Backend compartido por defecto para colegios nuevos. Todos los colegios usan el
// mismo backend; la separación es por institutionId. Se puede sobrescribir por colegio
// (modelo de backend dedicado) o con VITE_DEFAULT_BACKEND_URL.
export const DEFAULT_BACKEND_URL =
  (import.meta.env.VITE_DEFAULT_BACKEND_URL as string | undefined) || 'https://api2.kuiweb.com';

export const tipoInstitucionLabel: Record<TipoInstitucion, string> = {
  COLEGIO: 'Colegio',
  INSTITUTO: 'Instituto',
  ACADEMIA: 'Academia',
};

export interface Institucion {
  id: number;
  nombre: string;
  tipo: TipoInstitucion;
  emailContacto: string;
  subdominio: string;
  backendUrl: string;
  apiKey: string;
  estado: EstadoInstitucion;
  fechaVencimiento: string;
  fechaCreacion: string;
  maxEstudiantes: number | null;
  adminEmail?: string | null;
  adminTempPassword?: string | null;
  proveedorEmail?: string | null;
  proveedorTempPassword?: string | null;
}

export interface CreateInstitucionDTO {
  nombre: string;
  tipo: TipoInstitucion;
  emailContacto: string;
  subdominio: string;
  backendUrl: string;
  fechaVencimiento: string;
  maxEstudiantes?: number | null;
}

export interface UpdateInstitucionDTO extends Partial<CreateInstitucionDTO> {}

export interface RenovarInstitucionDTO {
  fechaVencimiento: string;
}

export interface LimiteEstudiantesDTO {
  maxEstudiantes: number | null;
}

export interface SubdominioDisponibleResponse {
  subdominio: string;
  disponible: boolean;
  motivo?: 'OCUPADO' | 'RESERVADO' | 'FORMATO_INVALIDO' | null;
}

export const institucionesService = {
  getAll: async (): Promise<Institucion[]> => {
    const response = await axios.get<Institucion[]>('/api/instituciones');
    return response.data;
  },

  getById: async (id: number | string): Promise<Institucion> => {
    const response = await axios.get<Institucion>(`/api/instituciones/${id}`);
    return response.data;
  },

  create: async (data: CreateInstitucionDTO): Promise<Institucion> => {
    const response = await axios.post<Institucion>('/api/instituciones', data);
    return response.data;
  },

  update: async (id: number | string, data: UpdateInstitucionDTO): Promise<Institucion> => {
    const response = await axios.put<Institucion>(`/api/instituciones/${id}`, data);
    return response.data;
  },

  delete: async (id: number | string): Promise<void> => {
    await axios.delete(`/api/instituciones/${id}`);
  },

  activar: async (id: number | string): Promise<Institucion> => {
    const response = await axios.patch<Institucion>(`/api/instituciones/${id}/activar`);
    return response.data;
  },

  suspender: async (id: number | string): Promise<Institucion> => {
    const response = await axios.patch<Institucion>(`/api/instituciones/${id}/suspender`);
    return response.data;
  },

  renovar: async (id: number | string, data: RenovarInstitucionDTO): Promise<Institucion> => {
    const response = await axios.patch<Institucion>(`/api/instituciones/${id}/renovar`, data);
    return response.data;
  },

  actualizarLimiteEstudiantes: async (
    id: number | string,
    data: LimiteEstudiantesDTO
  ): Promise<Institucion> => {
    const response = await axios.patch<Institucion>(
      `/api/instituciones/${id}/limite-estudiantes`,
      data
    );
    return response.data;
  },

  verificarSubdominio: async (
    subdominio: string,
    excludeId?: number | string
  ): Promise<SubdominioDisponibleResponse> => {
    const response = await axios.get<SubdominioDisponibleResponse>(
      `/api/instituciones/subdominio-disponible/${encodeURIComponent(subdominio)}`,
      { params: excludeId != null ? { excludeId } : undefined }
    );
    return response.data;
  },
};
