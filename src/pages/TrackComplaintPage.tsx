import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, MapPin, Search, ShieldAlert, UserCheck } from 'lucide-react';
import { EvidenceImage } from '../components/EvidenceImage.tsx';
import { type AppPage, TopNav } from '../components/TopNav.tsx';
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
import type { Complaint, EscalationRecord, UserProfile } from '../types/civic.ts';

interface TrackComplaintPageProps {
  user: UserProfile | null;
  initialCode?: string;
  onNavigate: (page: AppPage) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

const SAMPLE_CODES = [
  'CC-2026-1001',
  'CC-2026-1002',
  'CC-2026-1003',
  'CC-2026-1004',
  'CC-2026-1006',
];

export function TrackComplaintPage({
  user,
  initialCode,
  onNavigate,
  onOpenAuth,
  onLogout,
}: TrackComplaintPageProps) {
  const [searchCode, setSearchCode] = useState(initialCode || 'CC-2026-1002');
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [escalations, setEscalations] = useState<EscalationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const loadComplaint = async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await civicApi.trackComplaint(trimmed);
      setComplaint(res.complaint);
      setEscalations(res.escalations);
    } catch (err) {
      setComplaint(null);
      setEscalations([]);
      setError(err instanceof Error ? err.message : 'Unable to locate complaint.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const codeToLoad = initialCode || 'CC-2026-1002';
    setSearchCode(codeToLoad);
    loadComplaint(codeToLoad);
  }, [initialCode]);

  // Tick every 30s to keep SLA countdown live
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const content = (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-display font-bold text-[#0B1F3A]">
              Track Grievance &amp; SLA Status
            </h1>
            <p className="text-sm text-slate-600">
              Verify real-time department ownership, resolution countdown, and automatic escalation history.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadComplaint(searchCode);
            }}
            className="flex gap-2 w-full md:w-auto"
          >
            <div className="relative flex-1 md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="e.g. CC-2026-1002"
                aria-label="Complaint Tracking ID"
                className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {loading ? 'Searching...' : 'Lookup ID'}
            </button>
          </form>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Sample IDs:</span>
          {SAMPLE_CODES.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setSearchCode(code);
                loadComplaint(code);
              }}
              className={`px-2.5 py-1 font-mono rounded border transition-colors cursor-pointer ${
                complaint?.complaintCode === code
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-cyan-600'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          {error}
        </div>
      )}

      {complaint && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 8 Cols: Details & Timeline */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-bold text-slate-900">
                      {complaint.complaintCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{complaint.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className={PRIORITY_META[complaint.priority].textClass}>
                      {complaint.priority} Priority
                    </span>
                  </div>
                  <h2 className="text-xl font-display font-bold text-slate-900 mt-1.5">
                    {complaint.title}
                  </h2>
                </div>

                <div
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    STATUS_META[complaint.status].bgClass
                  } ${STATUS_META[complaint.status].textClass}`}
                >
                  {STATUS_META[complaint.status].label}
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{complaint.description}</p>

              {/* Key SLA & Escalation Metadata Grid */}
              {(() => {
                const sla = getSlaRemainingInfo(
                  complaint.deadlineAt,
                  complaint.status,
                  complaint.resolvedAt
                );
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <p className="text-slate-500">Submitted Date</p>
                      <p className="font-semibold text-slate-900 mt-1 tabular-nums">
                        {formatDateTime(complaint.submittedAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Resolution Deadline</p>
                      <p className="font-semibold text-slate-900 mt-1 tabular-nums">
                        {formatDateTime(complaint.deadlineAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Remaining Time</p>
                      <p
                        className={`font-mono font-semibold mt-1 tabular-nums flex items-center gap-1 ${
                          sla.isOverdue
                            ? 'text-red-700'
                            : sla.isApproaching
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{sla.label}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Escalation Level</p>
                      <p
                        className={`font-semibold mt-1 flex items-center gap-1 ${
                          complaint.escalationLevel > 0 ? 'text-red-700' : 'text-slate-900'
                        }`}
                      >
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>Level {complaint.escalationLevel}</span>
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Visual 4-Step Progress Bar */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-3">
                  Grievance Lifecycle Stage
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { key: 'submitted', label: '01. Reported', reached: true },
                    {
                      key: 'assigned',
                      label: '02. Assigned',
                      reached: ['assigned', 'in_progress', 'escalated', 'resolved'].includes(
                        complaint.status
                      ),
                    },
                    {
                      key: 'in_progress',
                      label: '03. Field Action',
                      reached: ['in_progress', 'escalated', 'resolved'].includes(complaint.status),
                    },
                    {
                      key: 'outcome',
                      label:
                        complaint.status === 'escalated' ? '04. Escalated' : '04. Resolved',
                      reached: ['escalated', 'resolved'].includes(complaint.status),
                      isEscalated: complaint.status === 'escalated',
                    },
                  ].map((stage) => (
                    <div key={stage.key} className="space-y-1.5">
                      <div
                        className={`h-2 rounded-full ${
                          stage.reached
                            ? stage.isEscalated
                              ? 'bg-red-600'
                              : 'bg-cyan-600'
                            : 'bg-slate-200'
                        }`}
                      />
                      <p
                        className={`text-xs font-medium ${
                          stage.reached
                            ? stage.isEscalated
                              ? 'text-red-700'
                              : 'text-slate-900'
                            : 'text-slate-400'
                        }`}
                      >
                        {stage.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Department & Official Remarks */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">Responsible Department</p>
                  <p className="text-base font-display font-semibold text-slate-900">
                    {complaint.departmentName}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">Assigned Officer</p>
                  <p className="text-sm font-medium text-slate-900 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-cyan-700" />
                    <span>{complaint.assignedOfficerName}</span>
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">Latest Official Remark: </span>
                {complaint.officialRemarks}
              </div>

              {complaint.escalationLevel > 0 && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900">
                  <p className="font-semibold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{getEscalationLabel(complaint.escalationLevel)}</span>
                  </p>
                  <p className="text-xs text-red-800 mt-1">
                    Escalated Authority: {complaint.escalatedTo || 'Senior Municipal Authority'}
                  </p>
                </div>
              )}

              {/* Gemini Advisory Summary */}
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-800">
                  Gemini AI Triage Summary ({complaint.aiAnalysis.confidence}% confidence ·{' '}
                  {complaint.aiAnalysis.reviewedByOfficial
                    ? 'Reviewed by Official'
                    : 'Pending Official Review'}
                  )
                </p>
                <p>Recommended Action: {complaint.aiAnalysis.suggestedAction}</p>
              </div>
            </div>

            {/* Chronological Audit Timeline */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-display font-bold text-[#0B1F3A] mb-4">
                Chronological Status &amp; Escalation Timeline
              </h3>
              <ol className="space-y-4">
                {complaint.timeline.map((ev) => (
                  <li key={ev.id} className="flex gap-3 text-sm">
                    <div className="mt-0.5 shrink-0">
                      {ev.statusAfter === 'escalated' ? (
                        <ShieldAlert className="w-4 h-4 text-red-600" />
                      ) : ev.statusAfter === 'resolved' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Clock className="w-4 h-4 text-cyan-700" />
                      )}
                    </div>
                    <div className="flex-1 pb-4 border-b border-slate-100 last:border-b-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{ev.action}</span>
                        <span className="text-xs font-mono text-slate-500 tabular-nums">
                          {formatDateTime(ev.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{ev.note}</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Actor: {ev.actorName} ({ev.actorRole})
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {escalations.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-200">
                  <p className="text-xs font-semibold text-red-800 mb-2">
                    Official SLA Escalation Log
                  </p>
                  <div className="space-y-2">
                    {escalations.map((esc) => (
                      <div
                        key={esc.id}
                        className="text-xs p-3 rounded-lg bg-red-50/70 border border-red-200 flex flex-wrap justify-between gap-2"
                      >
                        <div>
                          <span className="font-semibold text-red-900">
                            Level {esc.fromLevel} → Level {esc.toLevel}: {esc.escalatedToName}
                          </span>
                          <p className="text-red-800 mt-0.5">{esc.reason}</p>
                        </div>
                        <span className="font-mono text-red-700 tabular-nums">
                          {formatDateTime(esc.triggeredAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right 4 Cols: Evidence Photo & GPS Map */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">Photographic Evidence</span>
                <span className="text-slate-500">
                  {complaint.imageStorageMode === 'cloudinary'
                    ? 'Cloudinary CDN'
                    : complaint.imageStorageMode === 'local-demo'
                      ? 'Demo Storage'
                      : 'Sample Archive'}
                </span>
              </div>
              <div className="aspect-[4/3] bg-slate-100">
                <EvidenceImage
                  src={complaint.imageUrl}
                  alt={complaint.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-2">
              <WardMapPicker
                latitude={complaint.location.latitude}
                longitude={complaint.location.longitude}
                ward={complaint.location.ward}
                interactive={false}
              />
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">{complaint.location.ward}</p>
                  <p className="text-slate-600 mt-0.5">{complaint.location.address}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <WorkspaceShell
        user={user}
        currentPage="track"
        breadcrumb="Track Grievance"
        onNavigate={onNavigate}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
        primaryAction={{
          label: 'Report Issue',
          onClick: () => onNavigate('report'),
        }}
      >
        {content}
      </WorkspaceShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <TopNav currentPage="track" user={user} onNavigate={onNavigate} onOpenAuth={onOpenAuth} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">{content}</main>
    </div>
  );
}
