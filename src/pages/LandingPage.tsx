import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Clock,
  Cpu,
  Landmark,
  MapPin,
  Megaphone,
  Play,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { EvidenceImage } from '../components/EvidenceImage.tsx';
import { type AppPage, TopNav } from '../components/TopNav.tsx';
import { civicApi } from '../lib/api.ts';
import { formatDateTime, getSlaRemainingInfo, STATUS_META } from '../lib/format.ts';
import type { Complaint, PlatformAnalytics, SlaConfig, UserProfile } from '../types/civic.ts';

interface LandingPageProps {
  user: UserProfile | null;
  onNavigate: (page: AppPage) => void;
  onTrackCode: (code: string) => void;
  onOpenAuth: (tab?: 'login' | 'register') => void;
}

const WORKFLOW_STEPS = [
  {
    index: '01. Report',
    title: 'GPS & Photographic Submission',
    detail:
      'Citizens log garbage accumulation, damaged roads, blocked drains, streetlight outages, or water leaks with exact ward coordinates and Cloudinary-hosted photo evidence.',
  },
  {
    index: '02. Track',
    title: 'Gemini AI Triage & Real-Time ID',
    detail:
      'Every complaint receives a unique CC-2026 tracking ID. Gemini AI classifies the category, recommends the municipal department, and calculates priority and SLA hours.',
  },
  {
    index: '03. Resolve',
    title: 'Departmental Action & Audit Trail',
    detail:
      'Authorized municipal officials inspect photographs, verify AI recommendations, dispatch field crews, and record transparent status updates and official remarks.',
  },
  {
    index: '04. Escalate',
    title: 'Automatic Deadline Enforcement',
    detail:
      'If an SLA deadline expires without resolution, the system automatically escalates to the Department Head (Level 1) and Municipal Commissioner (Level 2).',
  },
];

export function LandingPage({ user, onNavigate, onTrackCode, onOpenAuth }: LandingPageProps) {
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [slaConfig, setSlaConfig] = useState<SlaConfig | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [trackInput, setTrackInput] = useState('');
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  useEffect(() => {
    civicApi
      .getPublicAnalytics()
      .then((res) => {
        setAnalytics(res.analytics);
        setSlaConfig(res.slaConfig);
      })
      .catch(() => {});

    civicApi
      .getPublicComplaints()
      .then((res) => {
        setComplaints(res.complaints.slice(0, 4));
      })
      .catch(() => {});
  }, []);

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    onTrackCode(trackInput.trim().toUpperCase());
  };

  const keyFeatures = [
    {
      title: 'Report with Proof',
      description: 'Upload photos and share location',
      icon: Camera,
      iconBg: 'bg-blue-100 text-blue-700',
      onClick: () => onNavigate('report'),
    },
    {
      title: 'AI-Powered Analysis',
      description: 'Smart categorization with Gemini',
      icon: Cpu,
      iconBg: 'bg-sky-100 text-sky-700',
      onClick: () => onNavigate('report'),
    },
    {
      title: 'Real-Time Tracking',
      description: 'Know the status anytime',
      icon: MapPin,
      iconBg: 'bg-cyan-100 text-cyan-700',
      onClick: () => onNavigate('track'),
    },
    {
      title: 'Automatic Escalation',
      description: 'No more pending issues',
      icon: ShieldCheck,
      iconBg: 'bg-emerald-100 text-emerald-700',
      onClick: () => onTrackCode('CC-2026-1002'),
    },
    {
      title: 'Transparent System',
      description: 'Builds trust & accountability',
      icon: BarChart3,
      iconBg: 'bg-indigo-100 text-indigo-700',
      onClick: () => onNavigate('assistant'),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <TopNav
        currentPage="landing"
        user={user}
        variant="navy"
        onNavigate={onNavigate}
        onOpenAuth={onOpenAuth}
      />

      <main className="flex-1">
        {/* Hero Section matching Smart City Skyline + Mobile Workflow Mockup */}
        <section className="relative overflow-hidden bg-slate-50">
          {/* Right-aligned City Skyline Background Image with clean fade */}
          <div className="absolute inset-0 pointer-events-none">
            <img
              src="/src/assets/images/hero_civic_infrastructure_1795930131651.jpg"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover object-right opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 lg:via-white/88 to-sky-900/20" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white/70 to-transparent" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-20 lg:pt-14 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left 7 Cols: Headline & Actions */}
              <div className="lg:col-span-7 space-y-5">
                <p className="inline-block px-3.5 py-1 text-xs font-semibold text-[#062147] bg-sky-100/90 rounded-full">
                  Smart City · Transparent Governance
                </p>

                <div className="space-y-1.5">
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#062147] leading-[1.08]">
                    Civic Connect
                  </h1>
                  <p className="text-2xl sm:text-3xl lg:text-[2.15rem] font-display font-bold tracking-tight text-[#0B1F3A] leading-tight">
                    Report. Track. Resolve.{' '}
                    <span className="text-[#0284C7]">Escalate.</span>
                  </p>
                </div>

                <p className="text-base sm:text-lg text-slate-700 max-w-xl leading-relaxed">
                  A smart municipal grievance platform to report civic issues, track progress in
                  real-time, and ensure timely resolution.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('report')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0267D3] hover:bg-[#0255B0] rounded-full shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Megaphone className="w-4 h-4" />
                    <span>Report a Complaint</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDemoModalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#062147] bg-white hover:bg-slate-50 border border-slate-300 rounded-full transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current text-[#0267D3]" />
                    <span>Watch Demo</span>
                  </button>
                </div>

                {/* Quick Complaint ID Lookup */}
                <form
                  onSubmit={handleQuickTrack}
                  className="flex flex-col sm:flex-row gap-2 max-w-md pt-3"
                >
                  <input
                    type="text"
                    value={trackInput}
                    onChange={(e) => setTrackInput(e.target.value)}
                    placeholder="Track Complaint ID (e.g. CC-2026-1002)"
                    aria-label="Enter Complaint ID to track"
                    className="flex-1 px-4 py-2.5 text-xs font-mono border border-slate-300 rounded-full bg-white/95 focus:outline-none focus:border-[#0284C7]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-[#062147] hover:bg-[#0B2D5C] rounded-full transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Track Status
                  </button>
                </form>
              </div>

              {/* Right 5 Cols: Interactive Smartphone App Workflow Card */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="w-full max-w-[300px] sm:max-w-[320px] bg-white rounded-[2rem] border-[6px] border-slate-900 shadow-2xl overflow-hidden lg:rotate-2 transition-transform">
                  {/* Phone Notch */}
                  <div className="bg-slate-900 h-5 flex items-center justify-center">
                    <div className="w-16 h-2.5 bg-slate-800 rounded-full" />
                  </div>

                  {/* Phone Screen Body */}
                  <div className="p-5 bg-gradient-to-b from-sky-50 to-white space-y-5">
                    <div className="text-center space-y-1.5 pt-1">
                      <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#062147] text-cyan-300 mx-auto">
                        <Landmark className="w-5 h-5" />
                      </div>
                      <p className="text-base font-display font-bold text-[#062147]">
                        Civic Connect
                      </p>
                      <p className="text-[11px] text-slate-500">Live Citizen Workflow</p>
                    </div>

                    <div className="space-y-3.5 relative">
                      <div
                        className="absolute left-5 top-5 bottom-5 w-0.5 bg-slate-200"
                        aria-hidden="true"
                      />

                      <button
                        type="button"
                        onClick={() => onNavigate('report')}
                        className="relative w-full flex items-center gap-3.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-red-400 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">Report Your Issue</p>
                          <p className="text-[11px] text-slate-500">GPS + Photo + Gemini AI</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onTrackCode('CC-2026-1001')}
                        className="relative w-full flex items-center gap-3.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-500 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#0267D3] text-white flex items-center justify-center shrink-0">
                          <Search className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">Track In Real-Time</p>
                          <p className="text-[11px] text-slate-500">Live SLA &amp; Dept Status</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onTrackCode('CC-2026-1006')}
                        className="relative w-full flex items-center gap-3.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">Get It Resolved</p>
                          <p className="text-[11px] text-slate-500">Auto-Escalates Delays</p>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtle Blue-to-White Curved Wave Divider */}
          <div className="relative h-10 sm:h-14 w-full overflow-hidden">
            <svg
              viewBox="0 0 1440 80"
              preserveAspectRatio="none"
              className="w-full h-full block"
              aria-hidden="true"
            >
              <path
                d="M0,48 C360,84 1020,0 1440,36 L1440,80 L0,80 Z"
                fill="#0267D3"
                fillOpacity="0.14"
              />
              <path d="M0,56 C420,90 1050,12 1440,48 L1440,80 L0,80 Z" fill="#FFFFFF" />
            </svg>
          </div>
        </section>

        {/* Key Features 5-Card Strip */}
        <section id="features" className="bg-white py-10 sm:py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-center text-[#062147] mb-8">
              Key Features
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {keyFeatures.map((feat) => {
                const Icon = feat.icon;
                return (
                  <button
                    key={feat.title}
                    type="button"
                    onClick={feat.onClick}
                    className="group bg-white border border-slate-200 hover:border-[#0284C7] rounded-xl p-5 text-center shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col items-center"
                  >
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center mb-3.5 ${feat.iconBg}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-display font-bold text-[#062147] group-hover:text-[#0267D3]">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      {feat.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Deep Navy Municipal Impact Stats Banner */}
        <section id="stats" className="bg-[#062147] text-white border-y border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/15">
              <div className="flex items-center justify-center sm:justify-start gap-4 py-4 sm:py-2 sm:px-6">
                <Users className="w-8 h-8 text-sky-300 shrink-0" />
                <div>
                  <p className="text-2xl sm:text-3xl font-display font-bold tabular-nums">
                    {analytics ? `${analytics.totalComplaints} Live` : '8 Live'}
                  </p>
                  <p className="text-xs text-slate-300">
                    Tracked Grievances ({analytics?.totalCitizens ?? 3} Citizens)
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-4 py-4 sm:py-2 sm:px-6">
                <CheckCircle2 className="w-8 h-8 text-sky-300 shrink-0" />
                <div>
                  <p className="text-2xl sm:text-3xl font-display font-bold tabular-nums">
                    {analytics ? `${analytics.slaComplianceRate}%` : '75%'}
                  </p>
                  <p className="text-xs text-slate-300">Active SLA Compliance</p>
                </div>
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-4 py-4 sm:py-2 sm:px-6">
                <Clock className="w-8 h-8 text-sky-300 shrink-0" />
                <div>
                  <p className="text-2xl sm:text-3xl font-display font-bold tabular-nums">
                    {analytics ? `${analytics.avgResolutionHours}h` : '17.5h'}
                  </p>
                  <p className="text-xs text-slate-300">Avg. Resolution Time</p>
                </div>
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-4 py-4 sm:py-2 sm:px-6">
                <Landmark className="w-8 h-8 text-sky-300 shrink-0" />
                <div>
                  <p className="text-2xl sm:text-3xl font-display font-bold tabular-nums">100%</p>
                  <p className="text-xs text-slate-300">Transparent Audit Trail</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works: Report -> Track -> Resolve -> Escalate */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#062147]">
              How Civic Connect Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Every submission follows a verifiable four-stage pipeline with automatic authority
              escalation when deadlines expire.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.index}
                className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-mono font-semibold text-[#0284C7]">{step.index}</p>
                  <h3 className="text-lg font-display font-semibold text-slate-900 mt-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Live Public Municipal Ledger */}
        <section className="bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#062147]">
                  Recent Municipal Grievances
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Click any record to inspect its live SLA countdown, photographic evidence, and
                  escalation history.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="text-sm font-semibold text-[#0267D3] hover:text-[#062147] cursor-pointer whitespace-nowrap"
              >
                Open Full Complaint Tracker →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {complaints.map((c) => {
                const statusInfo = STATUS_META[c.status];
                const sla = getSlaRemainingInfo(c.deadlineAt, c.status, c.resolvedAt);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onTrackCode(c.complaintCode)}
                    className="text-left border border-slate-200 hover:border-[#0284C7] rounded-xl bg-white overflow-hidden flex flex-col sm:flex-row transition-colors cursor-pointer"
                  >
                    <div className="sm:w-44 h-44 sm:h-auto shrink-0 bg-slate-100">
                      <EvidenceImage
                        src={c.imageUrl}
                        alt={c.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-900">
                            {c.complaintCode}
                          </span>
                          <span className={`font-semibold ${statusInfo.textClass}`}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <h3 className="text-base font-display font-semibold text-slate-900 mt-1.5 line-clamp-2">
                          {c.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1.5">
                          {c.category} · {c.priority} Priority · {c.departmentName}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                          <span className="truncate max-w-[180px]">{c.location.ward}</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                            sla.isOverdue
                              ? 'text-red-700 font-semibold'
                              : sla.isApproaching
                                ? 'text-amber-700 font-semibold'
                                : 'text-slate-600'
                          }`}
                        >
                          {c.escalationLevel > 0 ? (
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {c.escalationLevel > 0 ? `Esc. L${c.escalationLevel} · ` : ''}
                            {sla.label}
                          </span>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* About: SLA Matrix & Prototype vs Production Architecture */}
        <section
          id="about"
          className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-xl font-display font-bold text-[#062147]">
              Configurable SLA &amp; Escalation Rules
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Municipal administrators configure turnaround deadlines per severity level. Unresolved
              grievances trigger automatic multi-tier escalation.
            </p>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 font-medium">Priority</th>
                    <th className="py-2.5 font-medium">Initial SLA</th>
                    <th className="py-2.5 font-medium">Level 1 Target</th>
                    <th className="py-2.5 font-medium">Level 2 Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  <tr>
                    <td className="py-3 font-semibold text-red-700">Critical</td>
                    <td className="py-3 font-mono">{slaConfig?.Critical ?? 12}h</td>
                    <td className="py-3 text-slate-600">Department Head</td>
                    <td className="py-3 text-slate-600">
                      Commissioner (+{slaConfig?.escalationGraceHours ?? 12}h)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-amber-700">High</td>
                    <td className="py-3 font-mono">{slaConfig?.High ?? 24}h</td>
                    <td className="py-3 text-slate-600">Department Head</td>
                    <td className="py-3 text-slate-600">
                      Commissioner (+{slaConfig?.escalationGraceHours ?? 12}h)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-cyan-800">Medium</td>
                    <td className="py-3 font-mono">{slaConfig?.Medium ?? 48}h</td>
                    <td className="py-3 text-slate-600">Department Head</td>
                    <td className="py-3 text-slate-600">
                      Commissioner (+{slaConfig?.escalationGraceHours ?? 12}h)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 font-medium text-slate-700">Low</td>
                    <td className="py-3 font-mono">{slaConfig?.Low ?? 72}h</td>
                    <td className="py-3 text-slate-600">Department Head</td>
                    <td className="py-3 text-slate-600">
                      Commissioner (+{slaConfig?.escalationGraceHours ?? 12}h)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#062147] text-white rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-display font-bold">
                Prototype vs. Production Architecture
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Clear separation between this live full-stack web prototype and the target municipal
                mobile/enterprise rollout.
              </p>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-lg bg-white/10">
                  <p className="text-xs font-semibold text-sky-300">Current Web Prototype</p>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-200">
                    <li>· React 19 + TypeScript + Tailwind CSS</li>
                    <li>· Express REST API with RBAC auth</li>
                    <li>· Google Gemini AI triage &amp; chat</li>
                    <li>· Cloudinary CDN / local fallback</li>
                    <li>· Persistent datastore &amp; SLA sweep</li>
                  </ul>
                </div>
                <div className="p-4 rounded-lg bg-white/10">
                  <p className="text-xs font-semibold text-sky-300">Target Production Stack</p>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-200">
                    <li>· Android Native (Java + Android Studio)</li>
                    <li>· Java + Spring Boot microservices</li>
                    <li>· MySQL / PostgreSQL relational DB</li>
                    <li>· YOLOv8, TFLite &amp; OpenCV vision</li>
                    <li>· Firebase Cloud Messaging push alerts</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
              <span>Built for transparent urban governance</span>
              <span>Updated {formatDateTime(new Date().toISOString())}</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-[#062147]">Civic Connect</span>
            <span aria-hidden="true">·</span>
            <span>Report. Track. Resolve. Escalate.</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Report Issue
            </button>
            <button
              type="button"
              onClick={() => onNavigate('track')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Track ID
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="hover:text-slate-900 cursor-pointer"
            >
              AI Assistant
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Role Portals
            </button>
          </div>
        </div>
      </footer>

      {/* Interactive Workflow Demo Modal */}
      {demoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-modal-title"
        >
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#062147] text-white flex items-center justify-between">
              <div>
                <h2 id="demo-modal-title" className="text-lg font-display font-bold">
                  Civic Connect Live Interactive Walkthrough
                </h2>
                <p className="text-xs text-sky-200">
                  Explore each stage of Report → Track → Resolve → Escalate directly in the app
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer"
                aria-label="Close demo walkthrough"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDemoModalOpen(false);
                    onNavigate('report');
                  }}
                  className="p-4 text-left border border-slate-200 hover:border-[#0284C7] rounded-xl space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-mono font-semibold text-[#0267D3]">01. REPORT &amp; AI</p>
                  <p className="text-sm font-bold text-slate-900">Submit + Gemini AI Triage</p>
                  <p className="text-xs text-slate-600">
                    Test GPS map pinning, photo upload, and automatic category/department routing.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDemoModalOpen(false);
                    onTrackCode('CC-2026-1002');
                  }}
                  className="p-4 text-left border border-slate-200 hover:border-[#0284C7] rounded-xl space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-mono font-semibold text-red-700">02. TRACK &amp; ESCALATE</p>
                  <p className="text-sm font-bold text-slate-900">Inspect Level 2 Escalation</p>
                  <p className="text-xs text-slate-600">
                    Open CC-2026-1002 to view overdue SLA countdown and Commissioner escalation log.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDemoModalOpen(false);
                    onOpenAuth('login');
                  }}
                  className="p-4 text-left border border-slate-200 hover:border-[#0284C7] rounded-xl space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-mono font-semibold text-emerald-700">03. PORTALS</p>
                  <p className="text-sm font-bold text-slate-900">Official &amp; Admin Dashboards</p>
                  <p className="text-xs text-slate-600">
                    Sign in with 1 click to manage queues, configure SLA hours, and simulate expiry.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDemoModalOpen(false);
                    onNavigate('assistant');
                  }}
                  className="p-4 text-left border border-slate-200 hover:border-[#0284C7] rounded-xl space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-mono font-semibold text-[#0267D3]">04. AI SUPPORT</p>
                  <p className="text-sm font-bold text-slate-900">Citizen Support Chatbot</p>
                  <p className="text-xs text-slate-600">
                    Ask Gemini about live complaint IDs, SLA windows, and municipal escalation policy.
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
