import { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, UserPlus } from 'lucide-react';
import { type AppPage } from '../components/TopNav.tsx';
import { WorkspaceShell } from '../components/WorkspaceShell.tsx';
import { civicApi } from '../lib/api.ts';
import { formatDateTime } from '../lib/format.ts';
import type {
  Department,
  DepartmentCode,
  EscalationRecord,
  PlatformAnalytics,
  SlaConfig,
  UserProfile,
  UserRole,
} from '../types/civic.ts';

interface AdminDashboardProps {
  user: UserProfile | null;
  onNavigate: (page: AppPage) => void;
  onTrackCode: (code: string) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function AdminDashboard({
  user,
  onNavigate,
  onTrackCode,
  onOpenAuth,
  onLogout,
}: AdminDashboardProps) {
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [escalations, setEscalations] = useState<EscalationRecord[]>([]);
  const [slaConfig, setSlaConfig] = useState<SlaConfig>({
    Critical: 12,
    High: 24,
    Medium: 48,
    Low: 72,
    escalationGraceHours: 12,
  });

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('CivicDemo@2026');
  const [newRole, setNewRole] = useState<UserRole>('official');
  const [newDept, setNewDept] = useState<DepartmentCode>('SANITATION');
  const [notice, setNotice] = useState<string | null>(null);

  const loadOverview = async () => {
    if (!user || user.role !== 'admin') return;
    const res = await civicApi.getAdminOverview();
    setAnalytics(res.analytics);
    setUsers(res.users);
    setDepartments(res.departments);
    setEscalations(res.escalations);
    setSlaConfig(res.slaConfig);
  };

  useEffect(() => {
    loadOverview().catch(() => {});
  }, [user?.id]);

  if (!user || user.role !== 'admin') {
    return (
      <WorkspaceShell
        user={user}
        currentPage="admin"
        breadcrumb="Admin Analytics Console"
        onNavigate={onNavigate}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
      >
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-8 space-y-4">
          <h1 className="text-xl font-display font-bold text-[#0B1F3A]">
            Admin Commissioner Access Required
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with the Municipal Commissioner account to view citywide analytics, configure SLA deadlines, monitor escalations, and manage departments.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer"
          >
            Sign In as Admin
          </button>
        </div>
      </WorkspaceShell>
    );
  }

  const handleSaveSla = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await civicApi.updateSlaConfig(slaConfig);
    setSlaConfig(res.slaConfig);
    setNotice('Municipal SLA deadlines updated for future complaints and escalation checks.');
  };

  const handleTriggerSweep = async () => {
    const res = await civicApi.runEscalationSweep();
    setEscalations(res.escalations);
    await loadOverview();
    setNotice(
      res.escalatedCount > 0
        ? `Automatic sweep triggered ${res.escalatedCount} new escalation(s).`
        : 'SLA sweep finished — no additional overdue escalations needed.'
    );
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await civicApi.createUser({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        departmentCode: newRole === 'official' ? newDept : undefined,
      });
      setUsers((prev) => [...prev, res.user]);
      setNewName('');
      setNewEmail('');
      setNotice(`Added ${res.user.name} (${res.user.role}).`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to create user.');
    }
  };

  const maxCategoryTotal = Math.max(
    1,
    ...(analytics?.byCategory.map((c) => c.total) ?? [1])
  );

  return (
    <WorkspaceShell
      user={user}
      currentPage="admin"
      breadcrumb="Admin Commissioner Console"
      onNavigate={onNavigate}
      onOpenAuth={onOpenAuth}
      onLogout={onLogout}
      primaryAction={{
        label: 'Run SLA Sweep',
        onClick: handleTriggerSweep,
      }}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-[#0B1F3A]">
              Municipal Command &amp; SLA Analytics
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Citywide grievance performance, escalation oversight, and SLA policy administration.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTriggerSweep}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Trigger Automatic Escalation Sweep</span>
          </button>
        </div>

        {notice && (
          <div className="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 text-xs font-medium text-cyan-950">
            {notice}
          </div>
        )}

        {/* Executive KPI Grid */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Registered Citizens</p>
              <p className="text-2xl font-display font-bold text-[#0B1F3A] tabular-nums mt-1">
                {analytics.totalCitizens}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Total Complaints</p>
              <p className="text-2xl font-display font-bold text-[#0B1F3A] tabular-nums mt-1">
                {analytics.totalComplaints}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Active / Pending</p>
              <p className="text-2xl font-display font-bold text-cyan-700 tabular-nums mt-1">
                {analytics.pendingCount + analytics.assignedCount + analytics.inProgressCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Resolved</p>
              <p className="text-2xl font-display font-bold text-emerald-700 tabular-nums mt-1">
                {analytics.resolvedCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Overdue Now</p>
              <p className="text-2xl font-display font-bold text-red-700 tabular-nums mt-1">
                {analytics.overdueCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">SLA Compliance</p>
              <p className="text-2xl font-display font-bold text-[#0B1F3A] tabular-nums mt-1">
                {analytics.slaComplianceRate}%
              </p>
            </div>
          </div>
        )}

        {/* Analytics Charts & Department Performance */}
        {analytics && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-display font-bold text-[#0B1F3A]">
                Complaints by Category
              </h2>
              <div className="space-y-3.5">
                {analytics.byCategory.map((item) => {
                  const pct = Math.round((item.total / maxCategoryTotal) * 100);
                  return (
                    <div key={item.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{item.category}</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {item.total} total · {item.resolved} resolved · {item.escalated} esc
                        </span>
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-cyan-700 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-display font-bold text-[#0B1F3A] mb-4">
                Department Performance &amp; SLA Compliance
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">Department</th>
                      <th className="py-2 font-semibold">Head Officer</th>
                      <th className="py-2 font-semibold text-right">Assigned</th>
                      <th className="py-2 font-semibold text-right">Resolved</th>
                      <th className="py-2 font-semibold text-right">Overdue</th>
                      <th className="py-2 font-semibold text-right">SLA %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {analytics.byDepartment.map((d) => (
                      <tr key={d.code}>
                        <td className="py-3 font-medium text-slate-900">{d.name}</td>
                        <td className="py-3 text-slate-600">{d.headOfficer}</td>
                        <td className="py-3 text-right font-mono">{d.total}</td>
                        <td className="py-3 text-right font-mono text-emerald-700">{d.resolved}</td>
                        <td className="py-3 text-right font-mono text-red-700">{d.overdue}</td>
                        <td className="py-3 text-right font-mono font-semibold">
                          {d.complianceRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SLA Config & Escalation Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSla}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-display font-bold text-[#0B1F3A]">
                Configurable SLA Deadlines (Hours)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust resolution targets and Level 1-to-Level 2 escalation grace windows.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {(
                [
                  ['Critical', 'Critical SLA (h)'],
                  ['High', 'High SLA (h)'],
                  ['Medium', 'Medium SLA (h)'],
                  ['Low', 'Low SLA (h)'],
                  ['escalationGraceHours', 'L1 -> L2 Grace (h)'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block font-medium text-slate-700 mb-1">{label}</label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={slaConfig[field]}
                    onChange={(e) =>
                      setSlaConfig((prev) => ({ ...prev, [field]: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-xs font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg cursor-pointer"
            >
              Update Municipal SLA Policy
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-700" />
                <h2 className="text-base font-display font-bold text-[#0B1F3A]">
                  Automatic Escalation Audit Feed
                </h2>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {escalations.length} events
              </span>
            </div>

            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {escalations.map((esc) => (
                <div
                  key={esc.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onTrackCode(esc.complaintCode)}
                      className="font-mono font-bold text-red-800 hover:underline cursor-pointer"
                    >
                      {esc.complaintCode}
                    </button>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span className="font-semibold text-slate-900">
                      Level {esc.fromLevel} → Level {esc.toLevel} ({esc.escalatedToName})
                    </span>
                    <p className="text-slate-600 mt-0.5">{esc.reason}</p>
                  </div>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {formatDateTime(esc.triggeredAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* User & Department Management */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-display font-bold text-[#0B1F3A] mb-4">
              Registered Users &amp; Municipal Roster
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 font-semibold">Name</th>
                    <th className="py-2 font-semibold">Email</th>
                    <th className="py-2 font-semibold">Role</th>
                    <th className="py-2 font-semibold">Ward / Dept</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 font-medium text-slate-900">{u.name}</td>
                      <td className="py-2.5 font-mono text-slate-600">{u.email}</td>
                      <td className="py-2.5 capitalize font-semibold text-cyan-800">{u.role}</td>
                      <td className="py-2.5 text-slate-600">
                        {u.departmentCode || u.ward || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleCreateUser}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-cyan-700" />
              <h2 className="text-base font-display font-bold text-[#0B1F3A]">
                Provision Official / User
              </h2>
            </div>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full Name"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="official">Official</option>
                <option value="citizen">Citizen</option>
                <option value="admin">Admin</option>
              </select>
              {newRole === 'official' ? (
                <select
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value as DepartmentCode)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {departments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Password"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              )}
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg cursor-pointer"
            >
              Add Account to Municipal Directory
            </button>
          </form>
        </div>
      </div>
    </WorkspaceShell>
  );
}
