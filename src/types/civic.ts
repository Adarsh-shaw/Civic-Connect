export type UserRole = 'citizen' | 'official' | 'admin';

export type ComplaintCategory =
  | 'Garbage Accumulation'
  | 'Damaged Roads'
  | 'Blocked Drains'
  | 'Streetlight Failures'
  | 'Water Supply Problems';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type ComplaintStatus =
  | 'submitted'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'escalated';

export type DepartmentCode =
  | 'SANITATION'
  | 'ROADS'
  | 'DRAINAGE'
  | 'LIGHTING'
  | 'WATER';

export interface Department {
  id: string;
  code: DepartmentCode;
  name: string;
  headOfficer: string;
  contactEmail: string;
  defaultSlaHours: number;
  activeStaffCount: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  ward?: string;
  phone?: string;
  departmentCode?: DepartmentCode;
  createdAt: string;
}

export interface ComplaintLocation {
  address: string;
  ward: string;
  latitude: number;
  longitude: number;
}

export interface GeminiTriageAnalysis {
  category: ComplaintCategory;
  departmentCode: DepartmentCode;
  departmentName: string;
  priority: ComplaintPriority;
  priorityReason: string;
  summary: string;
  suggestedAction: string;
  estimatedSlaHours: number;
  confidence: number;
  mode: 'gemini-live' | 'demo-fallback';
  notice?: string;
  reviewedByOfficial?: boolean;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  note: string;
  statusAfter: ComplaintStatus;
}

export interface EscalationRecord {
  id: string;
  complaintId: string;
  complaintCode: string;
  fromLevel: number;
  toLevel: number;
  escalatedToRole: string;
  escalatedToName: string;
  reason: string;
  triggeredAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  complaintCode?: string;
  title: string;
  message: string;
  type: 'status' | 'assignment' | 'escalation' | 'system';
  read: boolean;
  createdAt: string;
}

export interface Complaint {
  id: string;
  complaintCode: string;
  citizenId: string;
  citizenName: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  imageUrl: string;
  imageStorageMode: 'cloudinary' | 'local-demo' | 'sample-asset';
  cloudinaryPublicId?: string;
  location: ComplaintLocation;
  departmentCode: DepartmentCode;
  departmentName: string;
  assignedOfficerName: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  escalationLevel: 0 | 1 | 2;
  escalatedTo?: string;
  officialRemarks: string;
  slaHours: number;
  submittedAt: string;
  deadlineAt: string;
  resolvedAt?: string;
  aiAnalysis: GeminiTriageAnalysis;
  timeline: TimelineEvent[];
}

export interface SlaConfig {
  Critical: number;
  High: number;
  Medium: number;
  Low: number;
  escalationGraceHours: number;
}

export interface PlatformAnalytics {
  totalCitizens: number;
  totalOfficials: number;
  totalComplaints: number;
  pendingCount: number;
  assignedCount: number;
  inProgressCount: number;
  resolvedCount: number;
  escalatedCount: number;
  overdueCount: number;
  avgResolutionHours: number;
  slaComplianceRate: number;
  byCategory: Array<{
    category: ComplaintCategory;
    total: number;
    resolved: number;
    escalated: number;
  }>;
  byDepartment: Array<{
    code: DepartmentCode;
    name: string;
    headOfficer: string;
    total: number;
    resolved: number;
    overdue: number;
    complianceRate: number;
  }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'gemini-live' | 'demo-fallback';
}
