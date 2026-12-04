import axios from '../lib/axios';

export type EstadoTicket = 'ABIERTO' | 'EN_PROCESO' | 'ESPERANDO_CLIENTE' | 'RESUELTO' | 'CERRADO';
export type PrioridadTicket = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
export type CategoriaTicket = 'ACCESO' | 'ACADEMICO' | 'PAGOS' | 'ERROR' | 'LICENCIA' | 'OTRO';
export type OrigenTicket = 'LANDING' | 'CENTRAL' | 'PLATAFORMA';

export const origenTicketLabel: Record<OrigenTicket, string> = {
  LANDING: 'Web (landing)',
  CENTRAL: 'Central',
  PLATAFORMA: 'Plataforma del colegio',
};

export const estadoTicketLabel: Record<EstadoTicket, string> = {
  ABIERTO: 'Abierto',
  EN_PROCESO: 'En proceso',
  ESPERANDO_CLIENTE: 'Esperando cliente',
  RESUELTO: 'Resuelto',
  CERRADO: 'Cerrado',
};

export const prioridadTicketLabel: Record<PrioridadTicket, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
};

export const categoriaTicketLabel: Record<CategoriaTicket, string> = {
  ACCESO: 'Acceso o contraseña',
  ACADEMICO: 'Académico',
  PAGOS: 'Pagos y facturación',
  ERROR: 'Error del sistema',
  LICENCIA: 'Licencia',
  OTRO: 'Otro',
};

export interface MensajeTicket {
  id: number;
  autor: string;
  mensaje: string;
  interno: boolean;
  fecha: string;
  /** true = lo escribió el colegio desde la plataforma. */
  deCliente?: boolean;
}

export interface Ticket {
  id: number;
  codigo: string;
  asunto: string;
  descripcion: string;
  categoria: CategoriaTicket;
  prioridad: PrioridadTicket;
  estado: EstadoTicket;
  origen: OrigenTicket;
  nombre: string;
  email: string | null;
  telefono: string | null;
  institucion: string | null;
  institucionId: number | null;
  /** Solo origen PLATAFORMA: rol de quien reporta y pantalla donde estaba. */
  rol?: string | null;
  pagina?: string | null;
  fechaCreacion: string;
  fechaActualizacion: string;
  mensajes?: MensajeTicket[];
}

export interface CreateTicketDTO {
  asunto: string;
  descripcion: string;
  categoria: CategoriaTicket;
  prioridad: PrioridadTicket;
  institucionId?: number | null;
}

export interface UpdateTicketDTO {
  estado?: EstadoTicket;
  prioridad?: PrioridadTicket;
}

export const ticketsService = {
  getAll: async (): Promise<Ticket[]> => {
    const response = await axios.get<Ticket[]>('/api/soporte/tickets');
    return response.data;
  },

  getById: async (id: number | string): Promise<Ticket> => {
    const response = await axios.get<Ticket>(`/api/soporte/tickets/${id}`);
    return response.data;
  },

  create: async (data: CreateTicketDTO): Promise<Ticket> => {
    const response = await axios.post<Ticket>('/api/soporte/tickets', data);
    return response.data;
  },

  update: async (id: number | string, data: UpdateTicketDTO): Promise<Ticket> => {
    const response = await axios.patch<Ticket>(`/api/soporte/tickets/${id}`, data);
    return response.data;
  },

  responder: async (
    id: number | string,
    data: { mensaje: string; interno: boolean }
  ): Promise<Ticket> => {
    const response = await axios.post<Ticket>(`/api/soporte/tickets/${id}/mensajes`, data);
    return response.data;
  },
};
