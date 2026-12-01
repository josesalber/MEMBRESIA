import {
  EstadoTicket,
  PrioridadTicket,
  estadoTicketLabel,
  prioridadTicketLabel,
} from '../services/tickets.service';

const estadoClass: Record<EstadoTicket, string> = {
  ABIERTO: 'bg-orange-100 text-orange-700 border-orange-200',
  EN_PROCESO: 'bg-blue-100 text-blue-700 border-blue-200',
  ESPERANDO_CLIENTE: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  RESUELTO: 'bg-green-100 text-green-700 border-green-200',
  CERRADO: 'bg-gray-100 text-gray-600 border-gray-200',
};

const prioridadClass: Record<PrioridadTicket, string> = {
  BAJA: 'bg-gray-100 text-gray-600 border-gray-200',
  MEDIA: 'bg-blue-100 text-blue-700 border-blue-200',
  ALTA: 'bg-orange-100 text-orange-700 border-orange-200',
  CRITICA: 'bg-red-100 text-red-700 border-red-200',
};

const base = 'inline-block whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium border';

export function EstadoTicketBadge({ estado }: { estado: EstadoTicket }) {
  return <span className={`${base} ${estadoClass[estado]}`}>{estadoTicketLabel[estado]}</span>;
}

export function PrioridadBadge({ prioridad }: { prioridad: PrioridadTicket }) {
  return (
    <span className={`${base} ${prioridadClass[prioridad]}`}>{prioridadTicketLabel[prioridad]}</span>
  );
}
