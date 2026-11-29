import { useEffect, useState } from 'react';
import { Shield, User, UserCheck, X } from 'lucide-react';
import { civicApi, setAuthToken } from '../lib/api.ts';
import type { UserProfile } from '../types/civic.ts';

interface AuthModalProps {
  open: boolean;
  initialTab?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Citizen',
    name: 'Ananya Sharma',
    email: 'ananya.sharma@civic.demo',
    roleDesc: 'Report issues & track SLAs',
    icon: User,
  },
  {
    label: 'Municipal Official',
    name: 'Rajesh Kumar',
    email: 'rajesh.kumar@municipal.gov',
    roleDesc: 'Triage, assign & resolve queues',
    icon: UserCheck,
  },
  {
    label: 'Admin Commissioner',
    name: 'Dr. Siddharth Bose',
    email: 'commissioner@municipal.gov',
    roleDesc: 'Analytics, SLA config & escalations',
    icon: Shield,
  },
];

export function AuthModal({ open, initialTab = 'login', onClose, onSuccess }: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [email, setEmail] = useState('ananya.sharma@civic.demo');
  const [password, setPassword] = useState('CivicDemo@2026');
  const [name, setName] = useState('');
  const [ward, setWard] = useState('Ward 14 — Indiranagar East');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setError(null);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await civicApi.login(email, password);
      setAuthToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setError(null);
    setEmail(demoEmail);
    setPassword('CivicDemo@2026');
    setLoading(true);
    try {
      const res = await civicApi.login(demoEmail, 'CivicDemo@2026');
      setAuthToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await civicApi.register({ name, email, password, ward, phone });
      setAuthToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#0B1F3A] text-white">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-display font-semibold">
              Civic Connect Portal Access
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Sign in as a Citizen, Municipal Official, or Admin Commissioner
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer"
            aria-label="Close authentication modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                tab === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                tab === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Citizen Registration
            </button>
          </div>

          {error && (
            <div className="p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          {tab === 'login' ? (
            <>
              {/* One-click Demo Portal Access */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Demo Portals (Password: <span className="font-mono">CivicDemo@2026</span>)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {DEMO_ACCOUNTS.map((acct) => {
                    const Icon = acct.icon;
                    return (
                      <button
                        key={acct.email}
                        type="button"
                        disabled={loading}
                        onClick={() => handleQuickDemoLogin(acct.email)}
                        className="flex flex-col items-start p-3 text-left border border-slate-200 hover:border-cyan-600 hover:bg-cyan-50/40 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                          <Icon className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                          <span>{acct.label}</span>
                        </div>
                        <span className="text-[11px] text-slate-500 mt-1 leading-tight">
                          {acct.roleDesc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-3.5 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
                    placeholder="name@civic.demo"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Signing in...' : 'Sign In to Portal'}
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Karthik Rao"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="citizen@example.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98000 00000"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Municipal Ward</label>
                  <select
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-cyan-600"
                  >
                    <option value="Ward 14 — Indiranagar East">Ward 14 — Indiranagar East</option>
                    <option value="Ward 08 — Central Market">Ward 08 — Central Market</option>
                    <option value="Ward 22 — Lakeview Residency">Ward 22 — Lakeview Residency</option>
                    <option value="Ward 03 — Civic Secretariat Zone">Ward 03 — Civic Secretariat Zone</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password (min 6 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Creating Citizen Account...' : 'Create Citizen Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
