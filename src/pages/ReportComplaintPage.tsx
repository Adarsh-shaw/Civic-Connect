import { useState } from 'react';
import { CheckCircle2, ImagePlus, Sparkles, Upload } from 'lucide-react';
import { EvidenceImage } from '../components/EvidenceImage.tsx';
import { type AppPage, TopNav } from '../components/TopNav.tsx';
import { WARD_PRESETS, WardMapPicker } from '../components/WardMapPicker.tsx';
import { WorkspaceShell } from '../components/WorkspaceShell.tsx';
import { civicApi } from '../lib/api.ts';
import type {
  ComplaintCategory,
  ComplaintPriority,
  GeminiTriageAnalysis,
  UserProfile,
} from '../types/civic.ts';

interface ReportComplaintPageProps {
  user: UserProfile | null;
  onNavigate: (page: AppPage) => void;
  onComplaintCreated: (complaintCode: string) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

const CATEGORIES: ComplaintCategory[] = [
  'Garbage Accumulation',
  'Damaged Roads',
  'Blocked Drains',
  'Streetlight Failures',
  'Water Supply Problems',
];

const SAMPLE_PHOTOS: Record<ComplaintCategory, string> = {
  'Garbage Accumulation': '/src/assets/images/evidence_garbage_accumulation_1795930132206.jpg',
  'Damaged Roads': '/src/assets/images/evidence_damaged_road_1795930133786.jpg',
  'Blocked Drains': '/src/assets/images/evidence_blocked_drain_1795930132943.jpg',
  'Streetlight Failures': '/src/assets/images/evidence_streetlight_failure_1795930133998.jpg',
  'Water Supply Problems': '/src/assets/images/evidence_water_supply_1795930134298.jpg',
};

export function ReportComplaintPage({
  user,
  onNavigate,
  onComplaintCreated,
  onOpenAuth,
  onLogout,
}: ReportComplaintPageProps) {
  const [category, setCategory] = useState<ComplaintCategory>('Garbage Accumulation');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState(WARD_PRESETS[0].address);
  const [ward, setWard] = useState(WARD_PRESETS[0].ward);
  const [latitude, setLatitude] = useState(WARD_PRESETS[0].latitude);
  const [longitude, setLongitude] = useState(WARD_PRESETS[0].longitude);
  const [priority, setPriority] = useState<ComplaintPriority>('High');

  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string>(SAMPLE_PHOTOS['Garbage Accumulation']);
  const [storageMode, setStorageMode] = useState<'cloudinary' | 'local-demo' | 'sample-asset'>(
    'sample-asset'
  );
  const [cloudinaryPublicId, setCloudinaryPublicId] = useState<string | undefined>();
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<GeminiTriageAnalysis | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadNotice(null);

    if (!user) {
      onOpenAuth();
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setPreviewDataUrl(dataUrl);
      setUploading(true);
      try {
        const res = await civicApi.uploadImage(dataUrl);
        setUploadedUrl(res.imageUrl);
        setStorageMode(res.storageMode);
        setCloudinaryPublicId(res.cloudinaryPublicId);
        if (res.notice) setUploadNotice(res.notice);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Image upload failed.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRunAiAnalysis = async () => {
    setError(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    if (description.trim().length < 10) {
      setError('Enter at least 10 characters in the description before running Gemini AI triage.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await civicApi.analyzeComplaint({
        description,
        categoryHint: category,
        address,
        imageDataUrl: previewDataUrl || undefined,
      });
      setAiAnalysis(res.analysis);
      setCategory(res.analysis.category);
      setPriority(res.analysis.priority);
      if (!title.trim()) {
        setTitle(res.analysis.summary);
      }
      if (storageMode === 'sample-asset') {
        setUploadedUrl(SAMPLE_PHOTOS[res.analysis.category]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gemini AI triage failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    if (description.trim().length < 10) {
      setError('Please describe the civic issue in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await civicApi.createComplaint({
        category,
        title: title.trim() || undefined,
        description: description.trim(),
        imageUrl: uploadedUrl,
        imageStorageMode: storageMode,
        cloudinaryPublicId,
        address: address.trim(),
        ward,
        latitude,
        longitude,
        priority,
        aiAnalysis: aiAnalysis || undefined,
      });
      onComplaintCreated(res.complaint.complaintCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  const pageBody = (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0B1F3A]">
            Report Municipal Grievance
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Attach GPS location and photographic evidence, then run Gemini AI triage to route your complaint.
          </p>
        </div>
        {!user && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 text-xs font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg cursor-pointer"
          >
            Sign In to Submit Complaint
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Submission Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              1. Municipal Issue Category
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    if (storageMode === 'sample-asset') {
                      setUploadedUrl(SAMPLE_PHOTOS[cat]);
                    }
                  }}
                  className={`px-3.5 py-2.5 text-xs font-semibold text-left rounded-lg border transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-cyan-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="complaint-desc" className="text-xs font-semibold text-slate-700">
                2. Problem Description
              </label>
              <button
                type="button"
                onClick={() =>
                  setDescription(
                    'Garbage has been lying outside our apartment gate on 12th Main Road for four days, attracting stray animals and blocking the pedestrian curb.'
                  )
                }
                className="text-xs text-cyan-700 hover:text-cyan-900 font-medium cursor-pointer"
              >
                Fill Example Description
              </button>
            </div>
            <textarea
              id="complaint-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the location hazard, duration, and public impact..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Optional short headline (auto-filled by AI)"
                className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
              />
              <button
                type="button"
                onClick={handleRunAiAnalysis}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{analyzing ? 'Analyzing with Gemini...' : 'Analyze with Gemini AI'}</span>
              </button>
            </div>
          </div>

          {/* Location & GPS */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700">
              3. Street Address &amp; GPS Coordinates
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Landmark, street, building"
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
              />
              <select
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-cyan-600"
              >
                {WARD_PRESETS.map((p) => (
                  <option key={p.ward} value={p.ward}>
                    {p.ward}
                  </option>
                ))}
              </select>
            </div>

            <WardMapPicker
              latitude={latitude}
              longitude={longitude}
              ward={ward}
              interactive
              onSelectCoordinates={(coords) => {
                setLatitude(coords.latitude);
                setLongitude(coords.longitude);
                if (coords.ward) setWard(coords.ward);
                if (coords.addressHint) setAddress(coords.addressHint);
              }}
            />
          </div>

          {/* Photo Evidence Upload */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                4. Photographic Evidence (Cloudinary / Local Media)
              </label>
              <button
                type="button"
                onClick={() => {
                  setPreviewDataUrl(null);
                  setStorageMode('sample-asset');
                  setUploadedUrl(SAMPLE_PHOTOS[category]);
                  setUploadNotice('Attached category demonstration evidence photo.');
                }}
                className="text-xs text-cyan-700 hover:text-cyan-900 font-medium cursor-pointer"
              >
                Use Category Sample Photo
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 hover:border-cyan-600 rounded-xl bg-slate-50 cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-cyan-700 mb-1.5" />
                <span className="text-xs font-semibold text-slate-800">
                  {uploading ? 'Uploading...' : 'Upload JPEG / PNG / WebP'}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">Max 8 MB · Auto-optimized</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <EvidenceImage
                  src={previewDataUrl || uploadedUrl}
                  alt="Complaint photo preview"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {uploadNotice && (
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                <span>{uploadNotice}</span>
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
            <div className="text-xs text-slate-500">
              Priority: <span className="font-semibold text-slate-900">{priority}</span>
            </div>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Generating Complaint ID...' : 'Submit Grievance'}
            </button>
          </div>
        </div>

        {/* Right 5 Cols: Gemini AI Advisory Panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-base font-display font-bold text-[#0B1F3A]">
                  Gemini AI Triage Assessment
                </h2>
                <p className="text-xs text-slate-500">
                  Advisory classification reviewed by municipal officials
                </p>
              </div>
              <Sparkles className="w-5 h-5 text-cyan-700 shrink-0" />
            </div>

            {aiAnalysis ? (
              <div className="space-y-4 text-sm">
                {aiAnalysis.notice && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    {aiAnalysis.notice}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Detected Category</p>
                    <p className="font-semibold text-slate-900 mt-1">{aiAnalysis.category}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Suggested Priority</p>
                    <p className="font-semibold text-slate-900 mt-1">
                      {aiAnalysis.priority} ({aiAnalysis.estimatedSlaHours}h SLA)
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Recommended Department</p>
                  <p className="font-semibold text-cyan-800 mt-0.5">{aiAnalysis.departmentName}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Concise Summary</p>
                  <p className="text-slate-800 mt-0.5">{aiAnalysis.summary}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Priority Rationale</p>
                  <p className="text-slate-700 mt-0.5 text-xs leading-relaxed">
                    {aiAnalysis.priorityReason}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-cyan-50 border border-cyan-200 text-xs text-cyan-950">
                  <p className="font-semibold">Suggested Field Action</p>
                  <p className="mt-1">{aiAnalysis.suggestedAction}</p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span>
                    Engine: {aiAnalysis.mode === 'gemini-live' ? 'Google Gemini Live' : 'Demo Fallback'}
                  </span>
                  <span className="font-mono tabular-nums">
                    Confidence: {aiAnalysis.confidence}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700">
                  Enter a description and click &ldquo;Analyze with Gemini AI&rdquo;
                </p>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Gemini will suggest the municipal category, responsible department, priority rationale, and recommended field crew action.
                </p>
              </div>
            )}
          </div>

          <div className="bg-[#0B1F3A] text-white rounded-xl p-5 space-y-2.5 text-xs">
            <p className="font-semibold text-cyan-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Automatic SLA Guarantee</span>
            </p>
            <p className="text-slate-300 leading-relaxed">
              Upon submission, Civic Connect generates a unique ID, assigns the department, and starts a resolution deadline timer. Unresolved delays escalate automatically to the Department Head and Municipal Commissioner.
            </p>
          </div>
        </div>
      </form>
    </div>
  );

  if (user) {
    return (
      <WorkspaceShell
        user={user}
        currentPage="report"
        breadcrumb="Report Complaint"
        onNavigate={onNavigate}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
      >
        {pageBody}
      </WorkspaceShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <TopNav currentPage="report" user={user} onNavigate={onNavigate} onOpenAuth={onOpenAuth} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">{pageBody}</main>
    </div>
  );
}
