import { useEffect, useState } from 'react';
import { Bell, Check, Clock, FilePlus2, ShieldAlert } from 'lucide-react';
import { type AppPage } from '../components/TopNav.tsx';
import { WorkspaceShell } from '../components/WorkspaceShell.tsx';
import { civicApi } from '../lib/api.ts';
import {
  formatDateTime,
  getSlaRemainingInfo,
  PRIORITY_META,
  STATUS_META,
} from '../lib/format.ts';
import type { Complaint, NotificationItem, UserProfile } from '../types/civic.ts';

interface CitizenDashboardProps {
  user: UserProfile | null;
  onNavigate: (page: AppPage) => void;
  onTrackCode: (code: string) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function CitizenDashboard({
  user,
  onNavigate,
  onTrackCode,
  onOpenAuth,
  onLogout,
}: CitizenDashboardProps) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [cmpRes, notifRes] = await Promise.all([
        civicApi.getComplaints(),
        civicApi.getNotifications(),
      ]);
      setComplaints(cmpRes.complaints);
      setNotifications(notifRes.notifications);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const handleMarkAllRead = async () => {
    await civicApi.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  if (!user) {
    return (
      <WorkspaceShell
        user={null}
        currentPage="citizen"
        breadcrumb="Citizen Portal"
        onNavigate={onNavigate}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
      >
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-8 space-y-4">
          <h1 className="text-xl font-display font-bold text-[#0B1F3A]">
            Citizen Portal Sign In Required
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with the demo Citizen account or register a new account to view your submitted complaints, live SLA timers, and status notifications.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg cursor-pointer"
          >
            Open Citizen Sign In
          </button>
        </div>
      </WorkspaceShell>
    );
  }

  const totalCount = complaints.length;
  const activeCount = complaints.filter((c) => c.status !== 'resolved').length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;
  const escalatedCount = complaints.filter(
    (c) => c.status === 'escalated' || c.escalationLevel > 0
  ).length;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <WorkspaceShell
      user={user}
      currentPage="citizen"
      breadcrumb="Citizen Dashboard"
      onNavigate={onNavigate}
      onOpenAuth={onOpenAuth}
      onLogout={onLogout}
      primaryAction={{
        label: 'Report New Issue',
        onClick: () => onNavigate('report'),
      }}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-[#0B1F3A]">
              Welcome back, {user.name}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {user.ward || 'Municipal Citizen Account'} · Monitor your active grievances and SLA deadlines.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg transition-colors cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Submit New Grievance</span>
          </button>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Submitted</p>
            <p className="text-2xl font-display font-bold text-[#0B1F3A] tabular-nums mt-1">
              {totalCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Active In Queue</p>
            <p className="text-2xl font-display font-bold text-cyan-700 tabular-nums mt-1">
              {activeCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Resolved Cases</p>
            <p className="text-2xl font-display font-bold text-emerald-700 tabular-nums mt-1">
              {resolvedCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Auto-Escalated</p>
            <p className="text-2xl font-display font-bold text-red-700 tabular-nums mt-1">
              {escalatedCount}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Complaint History Table */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-display font-bold text-[#0B1F3A]">
                My Grievance History
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">{complaints.length} records</span>
            </div>

            {loading ? (
              <div className="p-6 text-sm text-slate-500">Loading your grievances...</div>
            ) : complaints.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700">No complaints submitted yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('report')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer"
                >
                  Log Your First Complaint
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {complaints.map((c) => {
                  const statusInfo = STATUS_META[c.status];
                  const sla = getSlaRemainingInfo(c.deadlineAt, c.status, c.resolvedAt);
                  return (
                    <div
                      key={c.id}
                      className="p-4 sm:p-5 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-bold text-slate-900">
                            {c.complaintCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{c.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className={PRIORITY_META[c.priority].textClass}>
                            {c.priority}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                        <p className="text-xs text-slate-500">
                          {c.departmentName} · Submitted {formatDateTime(c.submittedAt)}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span
                          className={`px-2.5 py-1 rounded text-xs font-semibold ${statusInfo.bgClass} ${statusInfo.textClass}`}
                        >
                          {statusInfo.label}
                          {c.escalationLevel > 0 ? ` (L${c.escalationLevel})` : ''}
                        </span>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-xs font-mono tabular-nums flex items-center gap-1 ${
                              sla.isOverdue
                                ? 'text-red-700 font-semibold'
                                : sla.isApproaching
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                            }`}
                          >
                            {c.escalationLevel > 0 ? (
                              <ShieldAlert className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            <span>{sla.shortLabel}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onTrackCode(c.complaintCode)}
                            className="text-xs font-semibold text-cyan-700 hover:text-cyan-900 cursor-pointer whitespace-nowrap"
                          >
                            Track →
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Real-Time Notifications */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-cyan-700" />
                <h2 className="text-base font-display font-bold text-[#0B1F3A]">
                  Status Notifications
                </h2>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:text-cyan-900 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark read</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 space-y-1 ${n.read ? 'bg-white' : 'bg-cyan-50/40'}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          n.type === 'escalation' ? 'text-red-800' : 'text-slate-900'
                        }`}
                      >
                        {n.title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                        {formatDateTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                    {n.complaintCode && (
                      <button
                        type="button"
                        onClick={() => onTrackCode(n.complaintCode!)}
                        className="text-[11px] font-mono font-semibold text-cyan-700 hover:underline cursor-pointer"
                      >
                        Inspect {n.complaintCode}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
