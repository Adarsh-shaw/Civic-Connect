import type { ComplaintPriority, ComplaintStatus } from '../types/civic.ts';

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getSlaRemainingInfo(deadlineIso: string, status: ComplaintStatus, resolvedAt?: string) {
  if (status === 'resolved') {
    return {
      isOverdue: false,
      isApproaching: false,
      label: resolvedAt ? `Resolved ${formatDateTime(resolvedAt)}` : 'Resolved within SLA',
      shortLabel: 'Resolved',
    };
  }

  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const totalMinutes = Math.floor(absMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (diffMs <= 0) {
    return {
      isOverdue: true,
      isApproaching: false,
      label: `Overdue by ${hours}h ${minutes}m`,
      shortLabel: `-${hours}h ${minutes}m`,
    };
  }

  return {
    isOverdue: false,
    isApproaching: hours < 6,
    label: `${hours}h ${minutes}m remaining`,
    shortLabel: `${hours}h ${minutes}m`,
  };
}

export const STATUS_META: Record<
  ComplaintStatus,
  { label: string; textClass: string; bgClass: string }
> = {
  submitted: {
    label: 'Submitted',
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-100',
  },
  assigned: {
    label: 'Assigned',
    textClass: 'text-cyan-800',
    bgClass: 'bg-cyan-50',
  },
  in_progress: {
    label: 'In Progress',
    textClass: 'text-blue-800',
    bgClass: 'bg-blue-50',
  },
  resolved: {
    label: 'Resolved',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50',
  },
  escalated: {
    label: 'Escalated',
    textClass: 'text-red-800',
    bgClass: 'bg-red-50',
  },
};

export const PRIORITY_META: Record<
  ComplaintPriority,
  { label: string; textClass: string }
> = {
  Critical: { label: 'Critical', textClass: 'text-red-700 font-semibold' },
  High: { label: 'High', textClass: 'text-amber-700 font-semibold' },
  Medium: { label: 'Medium', textClass: 'text-cyan-800 font-medium' },
  Low: { label: 'Low', textClass: 'text-slate-600 font-medium' },
};

export function getEscalationLabel(level: 0 | 1 | 2): string {
  if (level === 0) return 'Level 0 — Department Field Officer';
  if (level === 1) return 'Level 1 — Department Head Escalation';
  return 'Level 2 — Municipal Commissioner Escalation';
}
