import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { EvidenceImage } from '../components/EvidenceImage.tsx';
import { type AppPage } from '../components/TopNav.tsx';
import { WardMapPicker } from '../components/WardMapPicker.tsx';
import { WorkspaceShell } from '../components/WorkspaceShell.tsx';
import { civicApi } from '../lib/api.ts';
import {
  formatDateTime,
  getEscalationLabel,
  getSlaRemainingInfo,
  PRIORITY_META,
  STATUS_META,
} from '../lib/format.ts';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  Department,
  DepartmentCode,
  UserProfile,
} from '../types/civic.ts';

interface OfficialDashboardProps {
  user: UserProfile | null;
  onNavigate: (page: AppPage) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function OfficialDashboard({
  user,
  onNavigate,
  onOpenAuth,
  onLogout,
}: OfficialDashboardProps) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<ComplaintCategory | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<ComplaintPriority | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Inspector edit form state
  const [editStatus, setEditStatus] = useState<ComplaintStatus>('assigned');
  const [editDept, setEditDept] = useState<DepartmentCode>('SANITATION');
  const [editPriority, setEditPriority] = useState<ComplaintPriority>('High');
  const [editRemarks, setEditRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadQueue = async () => {
    if (!user || (user.role !== 'official' && user.role !== 'admin')) return;
    const [cmpRes, anaRes] = await Promise.all([
      civicApi.getComplaints(),
      civicApi.getPublicAnalytics(),
    ]);
    setComplaints(cmpRes.complaints);
    setDepartments(anaRes.departments);
    if (!selectedId && cmpRes.complaints.length > 0) {
      setSelectedId(cmpRes.complaints[0].id);
    }
  };

  useEffect(() => {
    loadQueue().catch(() => {});
  }, [user?.id]);

  const selectedComplaint = useMemo(
    () => complaints.find((c) => c.id === selectedId) || null,
    [complaints, selectedId]
  );

  useEffect(() => {
    if (selectedComplaint) {
      setEditStatus(selectedComplaint.status);
      setEditDept(selectedComplaint.departmentCode);
      setEditPriority(selectedComplaint.priority);
      setEditRemarks(selectedComplaint.officialRemarks);
      setFeedback(null);
    }
  }, [selectedComplaint?.id]);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${c.complaintCode} ${c.title} ${c.location.ward} ${c.location.address} ${c.departmentName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, statusFilter, categoryFilter, priorityFilter, searchQuery]);

  if (!user || (user.role !== 'official' && user.role !== 'admin')) {
    return (
      <WorkspaceShell
        user={user}
        currentPage="official"
        breadcrumb="Municipal Official Queue"
        onNavigate={onNavigate}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
      >
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-8 space-y-4">
          <h1 className="text-xl font-display font-bold text-[#0B1F3A]">
            Municipal Official Access Required
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with the Municipal Official or Admin Commissioner account to triage complaints, review Gemini AI recommendations, and manage SLA deadlines.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer"
          >
            Sign In as Official
          </button>
        </div>
      </WorkspaceShell>
    );
  }

  const handleUpdateComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await civicApi.updateComplaint(selectedComplaint.id, {
        status: editStatus,
        departmentCode: editDept,
        priority: editPriority,
        officialRemarks: editRemarks,
        markAiReviewed: true,
      });
      setComplaints((prev) =>
        prev.map((c) => (c.id === res.complaint.id ? res.complaint : c))
      );
      setFeedback('Complaint record updated and citizen notified.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSimulateEscalation = async () => {
    if (!selectedComplaint) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await civicApi.simulateEscalation(selectedComplaint.id);
      setComplaints((prev) =>
        prev.map((c) => (c.id === res.complaint.id ? res.complaint : c))
      );
      setEditStatus(res.complaint.status);
      setFeedback(
        `Simulated SLA expiry: escalated to Level ${res.complaint.escalationLevel} (${res.complaint.escalatedTo}).`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSweep = async () => {
    const res = await civicApi.runEscalationSweep();
    setComplaints(res.complaints);
    setFeedback(
      res.escalatedCount > 0
        ? `SLA Sweep triggered ${res.escalatedCount} new automatic escalation(s).`
        : 'SLA Sweep completed — all overdue tickets are already escalated.'
    );
  };

  const counts = {
    all: complaints.length,
    submitted: complaints.filter((c) => c.status === 'submitted').length,
    assigned: complaints.filter((c) => c.status === 'assigned').length,
    in_progress: complaints.filter((c) => c.status === 'in_progress').length,
    escalated: complaints.filter((c) => c.status === 'escalated').length,
    resolved: complaints.filter((c) => c.status === 'resolved').length,
  };

  return (
    <WorkspaceShell
      user={user}
      currentPage="official"
      breadcrumb="Municipal Official Dashboard"
      onNavigate={onNavigate}
      onOpenAuth={onOpenAuth}
      onLogout={onLogout}
      primaryAction={{
        label: 'Run SLA Check',
        onClick: handleSweep,
      }}
    >
      <div className="space-y-5">
        {/* Top Filters & Segmented Status Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-display font-bold text-[#0B1F3A]">
                Departmental Grievance Operations
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Review AI-triaged submissions, update field status, and monitor SLA deadlines.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSweep}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Check SLA Deadlines</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['all', `All (${counts.all})`],
                ['submitted', `Submitted (${counts.submitted})`],
                ['assigned', `Assigned (${counts.assigned})`],
                ['in_progress', `In Progress (${counts.in_progress})`],
                ['escalated', `Escalated (${counts.escalated})`],
                ['resolved', `Resolved (${counts.resolved})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, ward, address..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ComplaintCategory | 'all')}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-cyan-600"
            >
              <option value="all">All Categories</option>
              <option value="Garbage Accumulation">Garbage Accumulation</option>
              <option value="Damaged Roads">Damaged Roads</option>
              <option value="Blocked Drains">Blocked Drains</option>
              <option value="Streetlight Failures">Streetlight Failures</option>
              <option value="Water Supply Problems">Water Supply Problems</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as ComplaintPriority | 'all')}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-cyan-600"
            >
              <option value="all">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {/* Table + Inspector Split */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Queue Table */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-4 font-semibold">ID &amp; Issue</th>
                    <th className="py-3 px-3 font-semibold">Department</th>
                    <th className="py-3 px-3 font-semibold">Priority</th>
                    <th className="py-3 px-3 font-semibold">SLA Status</th>
                    <th className="py-3 px-4 font-semibold text-right">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No complaints match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((c) => {
                      const sla = getSlaRemainingInfo(c.deadlineAt, c.status, c.resolvedAt);
                      const statusInfo = STATUS_META[c.status];
                      const active = c.id === selectedComplaint?.id;
                      return (
                        <tr
                          key={c.id}
                          onClick={() => setSelectedId(c.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-cyan-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <p className="font-mono font-bold text-slate-900">{c.complaintCode}</p>
                            <p className="font-medium text-slate-800 truncate max-w-[200px] mt-0.5">
                              {c.title}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                              {c.location.ward}
                            </p>
                          </td>
                          <td className="py-3 px-3 text-slate-700">{c.departmentCode}</td>
                          <td className={`py-3 px-3 ${PRIORITY_META[c.priority].textClass}`}>
                            {c.priority}
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums">
                            <span
                              className={
                                sla.isOverdue
                                  ? 'text-red-700 font-semibold'
                                  : sla.isApproaching
                                    ? 'text-amber-700 font-semibold'
                                    : 'text-slate-600'
                              }
                            >
                              {sla.shortLabel}
                            </span>
                            {c.escalationLevel > 0 && (
                              <span className="block text-[10px] text-red-700 font-sans font-semibold">
                                Level {c.escalationLevel}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span
                              className={`inline-block px-2 py-0.5 rounded font-semibold ${statusInfo.bgClass} ${statusInfo.textClass}`}
                            >
                              {statusInfo.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right 5 Cols: Inspector & Controls */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            {selectedComplaint ? (
              <>
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-mono font-bold text-cyan-800">
                      {selectedComplaint.complaintCode} · {selectedComplaint.category}
                    </p>
                    <h2 className="text-base font-display font-bold text-slate-900 mt-1">
                      {selectedComplaint.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Reported by {selectedComplaint.citizenName} ·{' '}
                      {formatDateTime(selectedComplaint.submittedAt)}
                    </p>
                  </div>
                </div>

                {feedback && (
                  <div className="p-3 rounded-lg bg-cyan-50 border border-cyan-200 text-xs text-cyan-950 font-medium">
                    {feedback}
                  </div>
                )}

                <div className="aspect-[16/10] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                  <EvidenceImage
                    src={selectedComplaint.imageUrl}
                    alt={selectedComplaint.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  {selectedComplaint.description}
                </p>

                <WardMapPicker
                  latitude={selectedComplaint.location.latitude}
                  longitude={selectedComplaint.location.longitude}
                  ward={selectedComplaint.location.ward}
                />

                {/* AI Recommendation Review Box */}
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>Gemini AI Advisory</span>
                    <span className="text-cyan-800">
                      {selectedComplaint.aiAnalysis.reviewedByOfficial
                        ? 'Reviewed by Official'
                        : 'Pending Officer Verification'}
                    </span>
                  </div>
                  <p className="text-slate-700">{selectedComplaint.aiAnalysis.suggestedAction}</p>
                  <p className="text-slate-500">
                    Rationale: {selectedComplaint.aiAnalysis.priorityReason}
                  </p>
                </div>

                {selectedComplaint.escalationLevel > 0 && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        {getEscalationLabel(selectedComplaint.escalationLevel)}
                      </p>
                      <p className="mt-0.5">
                        Escalated to: {selectedComplaint.escalatedTo || 'Higher Authority'}
                      </p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleUpdateComplaint} className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Status
                      </label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as ComplaintStatus)}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="submitted">Submitted</option>
                        <option value="assigned">Assigned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="escalated">Escalated</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Department
                      </label>
                      <select
                        value={editDept}
                        onChange={(e) => setEditDept(e.target.value as DepartmentCode)}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {departments.map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.code}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Priority
                      </label>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as ComplaintPriority)}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Critical">Critical</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Official Remarks
                    </label>
                    <textarea
                      rows={2}
                      value={editRemarks}
                      onChange={(e) => setEditRemarks(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {selectedComplaint.status !== 'resolved' &&
                      selectedComplaint.escalationLevel < 2 && (
                        <button
                          type="button"
                          onClick={handleSimulateEscalation}
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Simulate SLA Expiry</span>
                        </button>
                      )}

                    <button
                      type="submit"
                      disabled={saving}
                      className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{saving ? 'Saving...' : 'Save Official Update'}</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500">
                Select a complaint row to inspect evidence, AI guidance, and SLA controls.
              </div>
            )}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
