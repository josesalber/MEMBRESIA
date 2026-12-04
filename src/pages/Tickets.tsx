import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { Inbox, LifeBuoy, Plus, RefreshCcw, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  CategoriaTicket,
  CreateTicketDTO,
  EstadoTicket,
  PrioridadTicket,
  categoriaTicketLabel,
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

const emptyForm: CreateTicketDTO = {
  asunto: '',
  descripcion: '',
  categoria: 'ERROR',
  prioridad: 'MEDIA',
};

export function Tickets() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [estado, setEstado] = useState<EstadoTicket | 'PENDIENTES' | 'TODOS'>('PENDIENTES');
  const [prioridad, setPrioridad] = useState<PrioridadTicket | 'TODAS'>('TODAS');
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<CreateTicketDTO>(emptyForm);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['tickets'],
    queryFn: ticketsService.getAll,
    refetchInterval: 60_000,
  });

  const createMutation = useMutation({
    mutationFn: ticketsService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Ticket creado');
      setForm(emptyForm);
      setIsCreating(false);
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'No se pudo crear el ticket')),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.asunto.trim() || !form.descripcion.trim()) return;
    createMutation.mutate(form);
  };

  if (isLoading) return <Loader />;

  const tickets = data ?? [];
  const pendiente = (s: EstadoTicket) => s !== 'RESUELTO' && s !== 'CERRADO';
  const term = search.trim().toLowerCase();

  const filtered = tickets
    .filter((t) =>
      estado === 'TODOS' ? true : estado === 'PENDIENTES' ? pendiente(t.estado) : t.estado === estado
    )
    .filter((t) => prioridad === 'TODAS' || t.prioridad === prioridad)
    .filter(
      (t) =>
        !term ||
        [t.codigo, t.asunto, t.nombre, t.institucion, t.email].some((v) =>
          v?.toLowerCase().includes(term)
        )
    )
    .sort((a, b) => b.fechaActualizacion.localeCompare(a.fechaActualizacion));

  const counts = [
    { label: 'Abiertos', value: tickets.filter((t) => t.estado === 'ABIERTO').length },
    { label: 'En proceso', value: tickets.filter((t) => t.estado === 'EN_PROCESO').length },
    {
      label: 'Críticos pendientes',
      value: tickets.filter((t) => t.prioridad === 'CRITICA' && pendiente(t.estado)).length,
    },
    { label: 'Resueltos', value: tickets.filter((t) => t.estado === 'RESUELTO').length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Soporte</h1>
          <p className="text-gray-600">Tickets de clientes e incidencias internas</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Actualizar"
            className="px-4 py-3 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <RefreshCcw size={20} className={isFetching ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={() => setIsCreating((v) => !v)}
            className="flex-1 sm:flex-none px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-xl flex items-center justify-center gap-2"
          >
            {isCreating ? <X size={20} /> : <Plus size={20} />}
            {isCreating ? 'Cerrar' : 'Nuevo ticket'}
          </button>
        </div>
      </div>

      {isCreating && (
        <form
          onSubmit={onSubmit}
          className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-6 grid gap-4 md:grid-cols-2"
        >
          <input
            className={`${field} md:col-span-2`}
            placeholder="Asunto"
            aria-label="Asunto"
            maxLength={150}
            required
            value={form.asunto}
            onChange={(e) => setForm({ ...form, asunto: e.target.value })}
          />
          <select
            className={field}
            aria-label="Categoría"
            value={form.categoria}
            onChange={(e) => setForm({ ...form, categoria: e.target.value as CategoriaTicket })}
          >
            {Object.entries(categoriaTicketLabel).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select
            className={field}
            aria-label="Prioridad"
            value={form.prioridad}
            onChange={(e) => setForm({ ...form, prioridad: e.target.value as PrioridadTicket })}
          >
            {Object.entries(prioridadTicketLabel).map(([value, label]) => (
              <option key={value} value={value}>Prioridad {label.toLowerCase()}</option>
            ))}
          </select>
          <textarea
            className={`${field} md:col-span-2`}
            placeholder="Descripción"
            aria-label="Descripción"
            rows={4}
            maxLength={4000}
            required
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          />
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="md:col-span-2 px-6 py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-300 text-white font-medium rounded-xl"
          >
            {createMutation.isPending ? 'Creando...' : 'Crear ticket'}
          </button>
        </form>
      )}

      {isError ? (
        <div className="bg-white rounded-2xl border border-gray-200">
          <EmptyState
            icon={LifeBuoy}
            title="No se pudieron cargar los tickets"
            description={getApiErrorMessage(
              error,
              'Verifica que el backend ya tenga el módulo de soporte.'
            )}
            action={{ label: 'Reintentar', onClick: () => refetch() }}
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {counts.map((c) => (
              <div key={c.label} className="bg-white rounded-2xl border border-gray-200 p-4">
                <p className="text-sm text-gray-600">{c.label}</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900">{c.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200">
            <div className="p-4 sm:p-6 border-b border-gray-200 grid gap-3 md:grid-cols-[1fr_auto_auto]">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="search"
                  className={`${field} pl-12`}
                  placeholder="Buscar ticket..."
                  aria-label="Buscar tickets"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className={field}
                aria-label="Filtrar por estado"
                value={estado}
                onChange={(e) => setEstado(e.target.value as typeof estado)}
              >
                <option value="PENDIENTES">Pendientes</option>
                <option value="TODOS">Todos los estados</option>
                {Object.entries(estadoTicketLabel).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <select
                className={field}
                aria-label="Filtrar por prioridad"
                value={prioridad}
                onChange={(e) => setPrioridad(e.target.value as typeof prioridad)}
              >
                <option value="TODAS">Todas las prioridades</option>
                {Object.entries(prioridadTicketLabel).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Sin tickets"
                description="No hay tickets con estos filtros."
              />
            ) : (
              <ul className="divide-y divide-gray-200">
                {filtered.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => navigate(`/tickets/${t.id}`)}
                      className="w-full text-left p-4 sm:px-6 hover:bg-orange-50 flex flex-col md:flex-row md:items-center gap-2 md:gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 break-words">{t.asunto}</p>
                        <p className="text-sm text-gray-500 break-words">
                          {t.codigo} · {t.institucion || t.nombre} ·{' '}
                          {t.origen === 'PLATAFORMA' ? 'Plataforma · ' : ''}
                          {new Date(t.fechaActualizacion).toLocaleString('es-PE')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <PrioridadBadge prioridad={t.prioridad} />
                        <EstadoTicketBadge estado={t.estado} />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
