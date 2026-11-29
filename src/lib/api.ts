import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  Department,
  DepartmentCode,
  EscalationRecord,
  GeminiTriageAnalysis,
  NotificationItem,
  PlatformAnalytics,
  SlaConfig,
  UserProfile,
  UserRole,
} from '../types/civic.ts';

// Keep auth token strictly in memory (never in localStorage or sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || 'Unexpected server response.' };
  }

  if (!res.ok) {
    const errObj = data as { error?: string };
    throw new Error(errObj.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const civicApi = {
  health() {
    return apiRequest<{
      ok: boolean;
      geminiConfigured: boolean;
      cloudinary: { configured: boolean; cloudName: string };
    }>('/api/health');
  },

  login(email: string, password: string) {
    return apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register(payload: {
    name: string;
    email: string;
    password: string;
    ward?: string;
    phone?: string;
  }) {
    return apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getPublicAnalytics() {
    return apiRequest<{
      analytics: PlatformAnalytics;
      slaConfig: SlaConfig;
      departments: Department[];
    }>('/api/analytics');
  },

  getPublicComplaints() {
    return apiRequest<{ complaints: Complaint[] }>('/api/complaints/public');
  },

  trackComplaint(code: string) {
    return apiRequest<{ complaint: Complaint; escalations: EscalationRecord[] }>(
      `/api/complaints/track/${encodeURIComponent(code)}`
    );
  },

  getComplaints() {
    return apiRequest<{ complaints: Complaint[] }>('/api/complaints');
  },

  uploadImage(dataUrl: string) {
    return apiRequest<{
      imageUrl: string;
      storageMode: 'cloudinary' | 'local-demo';
      cloudinaryPublicId?: string;
      notice?: string;
    }>('/api/upload', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
  },

  analyzeComplaint(payload: {
    description: string;
    categoryHint?: ComplaintCategory;
    address?: string;
    imageDataUrl?: string;
  }) {
    return apiRequest<{ analysis: GeminiTriageAnalysis }>('/api/ai/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createComplaint(payload: {
    category: ComplaintCategory;
    title?: string;
    description: string;
    imageUrl?: string;
    imageStorageMode?: 'cloudinary' | 'local-demo' | 'sample-asset';
    cloudinaryPublicId?: string;
    address: string;
    ward: string;
    latitude: number;
    longitude: number;
    priority: ComplaintPriority;
    aiAnalysis?: GeminiTriageAnalysis;
  }) {
    return apiRequest<{ complaint: Complaint }>('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateComplaint(
    id: string,
    payload: {
      status?: ComplaintStatus;
      departmentCode?: DepartmentCode;
      officialRemarks?: string;
      priority?: ComplaintPriority;
      assignedOfficerName?: string;
      markAiReviewed?: boolean;
    }
  ) {
    return apiRequest<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  runEscalationSweep() {
    return apiRequest<{
      checkedAt: string;
      escalatedCount: number;
      triggeredEscalations: EscalationRecord[];
      escalations: EscalationRecord[];
      complaints: Complaint[];
    }>('/api/escalations/sweep', { method: 'POST' });
  },

  simulateEscalation(id: string) {
    return apiRequest<{
      complaint: Complaint;
      sweep: { escalatedCount: number; triggeredEscalations: EscalationRecord[] };
    }>(`/api/escalations/simulate/${encodeURIComponent(id)}`, { method: 'POST' });
  },

  getNotifications() {
    return apiRequest<{ notifications: NotificationItem[] }>('/api/notifications');
  },

  markAllNotificationsRead() {
    return apiRequest<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' });
  },

  getAdminOverview() {
    return apiRequest<{
      users: UserProfile[];
      departments: Department[];
      slaConfig: SlaConfig;
      escalations: EscalationRecord[];
      analytics: PlatformAnalytics;
    }>('/api/admin/overview');
  },

  updateSlaConfig(config: Partial<SlaConfig>) {
    return apiRequest<{ slaConfig: SlaConfig }>('/api/admin/sla', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },

  createUser(payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    departmentCode?: DepartmentCode;
    ward?: string;
  }) {
    return apiRequest<{ user: UserProfile }>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  chatWithAssistant(payload: {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
  }) {
    return apiRequest<{
      reply: string;
      mode: 'gemini-live' | 'demo-fallback';
      notice?: string;
    }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
