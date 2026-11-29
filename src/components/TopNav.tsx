import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { UserProfile } from '../types/civic.ts';

export type AppPage =
  | 'landing'
  | 'citizen'
  | 'report'
  | 'track'
  | 'official'
  | 'admin'
  | 'assistant';

interface TopNavProps {
  currentPage: AppPage;
  user: UserProfile | null;
  variant?: 'navy' | 'light';
  onNavigate: (page: AppPage) => void;
  onOpenAuth: (tab?: 'login' | 'register') => void;
}

export function TopNav({
  currentPage,
  user,
  variant = 'light',
  onNavigate,
  onOpenAuth,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isNavy = variant === 'navy';

  const scrollToSection = (sectionId: string) => {
    if (currentPage !== 'landing') {
      onNavigate('landing');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePortalClick = () => {
    if (!user) {
      onOpenAuth('login');
      return;
    }
    if (user.role === 'admin') onNavigate('admin');
    else if (user.role === 'official') onNavigate('official');
    else onNavigate('citizen');
  };

  const landingNavLinks = [
    { label: 'Home', action: () => onNavigate('landing'), active: currentPage === 'landing' },
    { label: 'About', action: () => scrollToSection('about'), active: false },
    { label: 'Features', action: () => scrollToSection('features'), active: false },
    { label: 'How It Works', action: () => scrollToSection('how-it-works'), active: false },
    { label: 'Stats', action: () => scrollToSection('stats'), active: false },
  ];

  const innerNavLinks = [
    { label: 'Overview', action: () => onNavigate('landing'), active: currentPage === 'landing' },
    { label: 'Track Complaint', action: () => onNavigate('track'), active: currentPage === 'track' },
    { label: 'Report Issue', action: () => onNavigate('report'), active: currentPage === 'report' },
    { label: 'AI Assistant', action: () => onNavigate('assistant'), active: currentPage === 'assistant' },
    {
      label: user ? (user.role === 'admin' ? 'Admin' : user.role === 'official' ? 'Municipal' : 'Dashboard') : 'Portals',
      action: handlePortalClick,
      active: ['citizen', 'official', 'admin'].includes(currentPage),
    },
  ];

  const links = isNavy ? landingNavLinks : innerNavLinks;

  return (
    <header
      className={`sticky top-0 z-40 border-b ${
        isNavy
          ? 'bg-[#062147] border-white/10 text-white'
          : 'bg-white/95 backdrop-blur-sm border-slate-200 text-slate-900'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Mark + Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 rounded"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="16" cy="16" r="15" fill="#0B3B78" stroke="#38BDF8" strokeWidth="1.5" />
            <rect x="9" y="13" width="4" height="11" rx="0.8" fill="#E0F2FE" />
            <rect x="14" y="8" width="5" height="16" rx="0.8" fill="#38BDF8" />
            <rect x="20" y="15" width="4" height="9" rx="0.8" fill="#E0F2FE" />
            <path d="M8 24.5C11.5 22 20.5 22 24 24.5" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>Civic Connect</span>
        </button>

        {/* Zone 2: Single-line Text Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary navigation">
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                isNavy
                  ? item.active
                    ? 'bg-[#0284C7] text-white'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                  : item.active
                    ? 'text-slate-900 border-b-2 border-cyan-600 rounded-none'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Auth / Portal Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={handlePortalClick}
              className={`hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isNavy
                  ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                  : 'bg-[#0B1F3A] hover:bg-[#132F54] text-white'
              }`}
            >
              {user.role === 'admin'
                ? 'Admin Console'
                : user.role === 'official'
                  ? 'Official Queue'
                  : 'My Dashboard'}
            </button>
          ) : isNavy ? (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="px-4 py-1.5 text-xs font-semibold text-white border border-white/40 hover:bg-white/10 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Register
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Portal Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`md:hidden p-2 rounded-lg cursor-pointer ${
              isNavy ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'
            }`}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className={`md:hidden border-t px-4 py-3 space-y-1 ${
            isNavy ? 'bg-[#062147] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                item.action();
              }}
              className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                isNavy ? 'hover:bg-white/10' : 'hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-white/15 flex gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handlePortalClick();
                }}
                className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#0284C7] rounded-lg"
              >
                Open Workspace
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                  className="flex-1 px-4 py-2 text-sm font-semibold border border-current rounded-lg"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('register');
                  }}
                  className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-[#0284C7] rounded-lg"
                >
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
