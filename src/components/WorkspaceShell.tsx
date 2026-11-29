import type { ReactNode } from 'react';
import {
  BarChart3,
  Bot,
  ClipboardList,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogOut,
  Search,
} from 'lucide-react';
import type { UserProfile } from '../types/civic.ts';
import type { AppPage } from './TopNav.tsx';

interface WorkspaceShellProps {
  user: UserProfile | null;
  currentPage: AppPage;
  breadcrumb: string;
  onNavigate: (page: AppPage) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  children: ReactNode;
}

export function WorkspaceShell({
  user,
  currentPage,
  breadcrumb,
  onNavigate,
  onOpenAuth,
  onLogout,
  primaryAction,
  children,
}: WorkspaceShellProps) {
  const navItems: Array<{
    id: AppPage;
    label: string;
    icon: typeof Home;
    visible: boolean;
  }> = [
    { id: 'landing', label: 'Public Portal', icon: Home, visible: true },
    {
      id: 'citizen',
      label: 'Citizen Dashboard',
      icon: LayoutDashboard,
      visible: !user || user.role === 'citizen',
    },
    { id: 'report', label: 'Report Complaint', icon: FilePlus2, visible: true },
    { id: 'track', label: 'Track Complaint', icon: Search, visible: true },
    {
      id: 'official',
      label: 'Official Queue',
      icon: ClipboardList,
      visible: user?.role === 'official' || user?.role === 'admin',
    },
    {
      id: 'admin',
      label: 'Admin Analytics',
      icon: BarChart3,
      visible: user?.role === 'admin',
    },
    { id: 'assistant', label: 'AI Assistant', icon: Bot, visible: true },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#0B1F3A] text-white border-r border-slate-800 shrink-0">
        <div className="h-16 px-6 flex items-center border-b border-slate-800">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-display font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
          >
            Civic Connect
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Workspace navigation">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          {user ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                <p className="text-xs text-slate-300 capitalize">
                  {user.role} {user.departmentCode ? `· ${user.departmentCode}` : user.ward ? `· ${user.ward.split('—')[0].trim()}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-700 rounded-lg transition-colors cursor-pointer"
            >
              Sign In / Register
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="lg:hidden text-base font-display font-bold text-slate-900 whitespace-nowrap cursor-pointer"
            >
              Civic Connect
            </button>
            <span className="lg:hidden text-slate-300">/</span>
            <span className="text-sm font-medium text-slate-600 truncate">{breadcrumb}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!user ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Portal Sign In
              </button>
            ) : (
              <>
                <span className="hidden sm:inline text-xs text-slate-500 whitespace-nowrap">
                  {user.name} · <span className="capitalize">{user.role}</span>
                </span>
                {primaryAction && (
                  <button
                    type="button"
                    onClick={primaryAction.onClick}
                    className="px-4 py-2 text-xs font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {primaryAction.label}
                  </button>
                )}
              </>
            )}
          </div>
        </header>

        {/* Mobile Quick Nav Strip */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto px-4 py-2 bg-white border-b border-slate-200">
          {navItems
            .filter((item) => item.visible)
            .map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPage === item.id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
        </div>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
