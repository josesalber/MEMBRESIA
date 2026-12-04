import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, LifeBuoy, Mail, MessageCircle, Send } from 'lucide-react';
import { toast } from 'sonner';
import {
  EstadoTicket,
  PrioridadTicket,
  UpdateTicketDTO,
  categoriaTicketLabel,
  origenTicketLabel,
  estadoTicketLabel,
  prioridadTicketLabel,
  ticketsService,
} from '../services/tickets.service';
import { EstadoTicketBadge, PrioridadBadge } from '../components/TicketBadges';
import { Loader } from '../components/Loader';
import { EmptyState } from '../components/EmptyState';
import { getApiErrorMessage } from '../lib/apiError';

const field =
  'w-full px-4 py-3 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none';

export function DetalleTicket() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mensaje, setMensaje] = useState('');
  const [interno, setInterno] = useState(false);

  const { data: ticket, isLoading, error } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => ticketsService.getById(id!),
    enabled: !!id,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['tickets'] });
    queryClient.invalidateQueries({ queryKey: ['ticket', id] });
  };

  const updateMutation = useMutation({
    mutationFn: (data: UpdateTicketDTO) => ticketsService.update(id!, data),
    onSuccess: () => {
      invalidate();
      toast.success('Ticket actualizado');
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'No se pudo actualizar el ticket')),
  });

  const replyMutation = useMutation({
    mutationFn: () => ticketsService.responder(id!, { mensaje: mensaje.trim(), interno }),
    onSuccess: () => {
      invalidate();
      setMensaje('');
      toast.success(interno ? 'Nota guardada' : 'Respuesta enviada');
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'No se pudo guardar el mensaje')),
  });

  const onReply = (e: FormEvent) => {
    e.preventDefault();
    if (mensaje.trim()) replyMutation.mutate();
  };

  if (isLoading) return <Loader />;

  if (!ticket) {
    return (
      <EmptyState
        icon={LifeBuoy}
        title="No se pudo abrir el ticket"
        description={getApiErrorMessage(error, 'El ticket no está disponible.')}
        action={{ label: 'Volver a soporte', onClick: () => navigate('/tickets') }}
      />
    );
  }

  const phone = ticket.telefono?.replace(/\D/g, '');
  const waNumber = phone && phone.length === 9 ? `51${phone}` : phone;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => navigate('/tickets')}
          aria-label="Volver"
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          <ArrowLeft size={24} />
        </button>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-3xl font-bold text-gray-900 break-words">{ticket.asunto}</h1>
          <p className="text-gray-600 text-sm">
            {ticket.codigo} · {new Date(ticket.fechaCreacion).toLocaleString('es-PE')}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <PrioridadBadge prioridad={ticket.prioridad} />
            <EstadoTicketBadge estado={ticket.estado} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4 min-w-0">
          <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6">
            <p className="text-sm font-semibold text-gray-900 mb-2">{ticket.nombre}</p>
            <p className="text-gray-700 whitespace-pre-wrap break-words">{ticket.descripcion}</p>
          </div>

          {ticket.mensajes?.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl border p-4 sm:p-6 ${
                m.interno ? 'bg-yellow-50 border-yellow-200' : m.deCliente ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'
              }`}
            >
              <p className="text-sm font-semibold text-gray-900 mb-2">
                {m.autor}
                {m.interno && ' · Nota interna'}
                {m.deCliente && ' · Colegio'}
                <span className="font-normal text-gray-500">
                  {' '}· {new Date(m.fecha).toLocaleString('es-PE')}
                </span>
              </p>
              <p className="text-gray-700 whitespace-pre-wrap break-words">{m.mensaje}</p>
            </div>
          ))}

          <form onSubmit={onReply} className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 space-y-3">
            <textarea
              className={field}
              rows={4}
              maxLength={4000}
              aria-label="Mensaje"
              placeholder={interno ? 'Nota visible solo para el equipo' : 'Respuesta para el cliente'}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
            />
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={interno}
                  onChange={(e) => setInterno(e.target.checked)}
                />
                Nota interna
              </label>
              <button
                type="submit"
                disabled={!mensaje.trim() || replyMutation.isPending}
                className="px-6 py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-300 text-white font-medium rounded-xl flex items-center justify-center gap-2"
              >
                <Send size={18} />
                {interno ? 'Guardar nota' : 'Responder'}
              </button>
            </div>
          </form>
        </div>

        <aside className="space-y-4 order-first lg:order-none">
          <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              Estado
              <select
                className={`${field} mt-1`}
                value={ticket.estado}
                disabled={updateMutation.isPending}
                onChange={(e) => updateMutation.mutate({ estado: e.target.value as EstadoTicket })}
              >
                {Object.entries(estadoTicketLabel).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Prioridad
              <select
                className={`${field} mt-1`}
                value={ticket.prioridad}
                disabled={updateMutation.isPending}
                onChange={(e) =>
                  updateMutation.mutate({ prioridad: e.target.value as PrioridadTicket })
                }
              >
                {Object.entries(prioridadTicketLabel).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2 text-sm text-gray-700 break-words">
            <p><strong>Institución:</strong> {ticket.institucion || 'No indicada'}</p>
            <p><strong>Categoría:</strong> {categoriaTicketLabel[ticket.categoria]}</p>
            <p><strong>Origen:</strong> {origenTicketLabel[ticket.origen] ?? ticket.origen}</p>
            {ticket.rol && <p><strong>Reporta:</strong> {ticket.nombre} ({ticket.rol})</p>}
            {ticket.pagina && <p className="break-all"><strong>Pantalla:</strong> {ticket.pagina}</p>}
            {ticket.email && (
              <a
                className="flex items-center gap-2 text-orange-700 py-1"
                href={`mailto:${ticket.email}?subject=${encodeURIComponent(`${ticket.codigo} ${ticket.asunto}`)}`}
              >
                <Mail size={16} className="shrink-0" />
                <span className="break-all">{ticket.email}</span>
              </a>
            )}
            {waNumber && (
              <a
                className="flex items-center gap-2 text-green-700 py-1"
                href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hola ${ticket.nombre}, te escribimos de KUI por el ticket ${ticket.codigo}.`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={16} className="shrink-0" />
                {ticket.telefono}
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
