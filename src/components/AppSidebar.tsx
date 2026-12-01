import { Link, useLocation } from 'react-router';
import { LayoutDashboard, Building2, PlusCircle, LogOut, LifeBuoy, X } from 'lucide-react';
import { useAuth } from '../store/AuthContext';
import { useNavigate } from 'react-router';

const menuItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/instituciones', label: 'Instituciones', icon: Building2 },
  { path: '/instituciones/crear', label: 'Crear Institución', icon: PlusCircle },
  { path: '/tickets', label: 'Soporte', icon: LifeBuoy },
];

interface AppSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AppSidebar({ isOpen, onClose }: AppSidebarProps) {
  const location = useLocation();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside
      className={`w-64 max-w-[85vw] bg-white border-r border-gray-200 h-dvh fixed left-0 top-0 z-40 flex flex-col transition-transform duration-200 lg:translate-x-0 lg:visible ${
        isOpen ? 'translate-x-0' : '-translate-x-full invisible'
      }`}
    >
      <div className="relative p-6 border-b border-gray-200">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="absolute right-3 top-3 p-3 rounded-lg text-gray-500 hover:bg-gray-100 lg:hidden"
        >
          <X size={20} />
        </button>
        <h1 className="text-2xl font-bold text-orange-600">KUI</h1>
        <p className="text-sm text-gray-600 mt-1">Central</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {menuItems.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path === '/tickets' && location.pathname.startsWith('/tickets/'));
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                isActive
                  ? 'bg-orange-50 text-orange-600 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-200">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 w-full transition-colors"
        >
          <LogOut size={20} />
          <span className="font-medium">Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  );
}
