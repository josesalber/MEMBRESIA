import { Menu, User } from 'lucide-react';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  return (
    <header className="h-16 bg-white border-b border-gray-200 fixed top-0 right-0 left-0 lg:left-64 z-20 px-4 lg:px-8 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Abrir menú"
          className="p-3 -ml-2 rounded-lg text-gray-700 hover:bg-gray-100 lg:hidden"
        >
          <Menu size={22} />
        </button>
        <h2 className="text-base sm:text-lg font-semibold text-gray-900 truncate">Panel Administrativo</h2>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
          <User size={20} className="text-orange-600" />
        </div>
        <div className="hidden sm:block">
          <p className="text-sm font-medium text-gray-900">Administrador</p>
        </div>
      </div>
    </header>
  );
}
