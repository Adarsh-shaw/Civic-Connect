import crypto from 'crypto';
import type { Complaint, EscalationRecord } from '../src/types/civic.ts';
import { getDb, saveDb } from './db.ts';

export interface EscalationSweepResult {
  checkedAt: string;
  escalatedCount: number;
  triggeredEscalations: EscalationRecord[];
}

export function runAutomaticEscalationSweep(): EscalationSweepResult {
  const db = getDb();
  const now = Date.now();
  const graceMs = db.slaConfig.escalationGraceHours * 3600 * 1000;
  const triggeredEscalations: EscalationRecord[] = [];
  let changed = false;

  for (const complaint of db.complaints) {
    if (complaint.status === 'resolved') continue;

    const deadlineMs = new Date(complaint.deadlineAt).getTime();
    if (now <= deadlineMs) continue;

    const dept = db.departments.find((d) => d.code === complaint.departmentCode);
    const adminUser = db.users.find((u) => u.role === 'admin');
    const nowIso = new Date(now).toISOString();

    // Level 0 -> Level 1 (Department Head)
    if (complaint.escalationLevel === 0) {
      const targetName = dept ? `${dept.headOfficer} (Department Head)` : 'Department Head';
      complaint.escalationLevel = 1;
      complaint.status = 'escalated';
      complaint.escalatedTo = targetName;

      const esc: EscalationRecord = {
        id: `esc-${crypto.randomUUID().slice(0, 8)}`,
        complaintId: complaint.id,
        complaintCode: complaint.complaintCode,
        fromLevel: 0,
        toLevel: 1,
        escalatedToRole: `Department Head — ${complaint.departmentName}`,
        escalatedToName: dept?.headOfficer ?? 'Department Head',
        reason: `SLA deadline (${complaint.slaHours}h) expired without resolution.`,
        triggeredAt: nowIso,
      };
      db.escalations.unshift(esc);
      triggeredEscalations.push(esc);

      complaint.timeline.push({
        id: `tl-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: nowIso,
        actorName: 'Automatic Escalation Engine',
        actorRole: 'system',
        action: 'Escalated to Level 1 (Department Head)',
        note: `SLA deadline expired. Auto-escalated to ${targetName}.`,
        statusAfter: 'escalated',
      });

      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: complaint.citizenId,
        complaintCode: complaint.complaintCode,
        title: 'Automatic Escalation Triggered (Level 1)',
        message: `${complaint.complaintCode} exceeded its ${complaint.slaHours}h SLA deadline and was escalated to ${targetName}.`,
        type: 'escalation',
        read: false,
        createdAt: nowIso,
      });

      if (adminUser) {
        db.notifications.unshift({
          id: `notif-${crypto.randomUUID().slice(0, 8)}`,
          userId: adminUser.id,
          complaintCode: complaint.complaintCode,
          title: `Level 1 SLA Breach: ${complaint.complaintCode}`,
          message: `${complaint.category} in ${complaint.location.ward} breached its ${complaint.slaHours}h SLA and moved to Department Head review.`,
          type: 'escalation',
          read: false,
          createdAt: nowIso,
        });
      }

      changed = true;
    } else if (complaint.escalationLevel === 1 && now > deadlineMs + graceMs) {
      // Level 1 -> Level 2 (Municipal Commissioner)
      const commissionerName = adminUser?.name ?? 'Municipal Commissioner';
      complaint.escalationLevel = 2;
      complaint.status = 'escalated';
      complaint.escalatedTo = commissionerName;

      const esc: EscalationRecord = {
        id: `esc-${crypto.randomUUID().slice(0, 8)}`,
        complaintId: complaint.id,
        complaintCode: complaint.complaintCode,
        fromLevel: 1,
        toLevel: 2,
        escalatedToRole: 'Municipal Commissioner',
        escalatedToName: commissionerName,
        reason: `Level 1 grace window (${db.slaConfig.escalationGraceHours}h) expired without resolution.`,
        triggeredAt: nowIso,
      };
      db.escalations.unshift(esc);
      triggeredEscalations.push(esc);

      complaint.timeline.push({
        id: `tl-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: nowIso,
        actorName: 'Automatic Escalation Engine',
        actorRole: 'system',
        action: 'Escalated to Level 2 (Municipal Commissioner)',
        note: `Level 1 grace window expired. Flagged for Commissioner intervention.`,
        statusAfter: 'escalated',
      });

      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: complaint.citizenId,
        complaintCode: complaint.complaintCode,
        title: 'Escalated to Municipal Commissioner (Level 2)',
        message: `${complaint.complaintCode} has been escalated to the Municipal Commissioner due to continued SLA breach.`,
        type: 'escalation',
        read: false,
        createdAt: nowIso,
      });

      if (adminUser) {
        db.notifications.unshift({
          id: `notif-${crypto.randomUUID().slice(0, 8)}`,
          userId: adminUser.id,
          complaintCode: complaint.complaintCode,
          title: `Level 2 Executive Escalation: ${complaint.complaintCode}`,
          message: `${complaint.category} (${complaint.priority}) breached Level 1 grace period and requires executive action.`,
          type: 'escalation',
          read: false,
          createdAt: nowIso,
        });
      }

      changed = true;
    }
  }

  if (changed) {
    saveDb(db);
  }

  return {
    checkedAt: new Date(now).toISOString(),
    escalatedCount: triggeredEscalations.length,
    triggeredEscalations,
  };
}

export function simulateComplaintDeadlineExpiry(complaintIdOrCode: string): {
  complaint: Complaint;
  sweep: EscalationSweepResult;
} {
  const db = getDb();
  const complaint = db.complaints.find(
    (c) => c.id === complaintIdOrCode || c.complaintCode === complaintIdOrCode
  );
  if (!complaint) {
    throw new Error('Complaint not found.');
  }
  if (complaint.status === 'resolved') {
    throw new Error('Cannot escalate a complaint that is already resolved.');
  }

  const now = Date.now();
  if (complaint.escalationLevel === 0) {
    // Expire initial deadline by 15 minutes
    complaint.deadlineAt = new Date(now - 15 * 60 * 1000).toISOString();
  } else if (complaint.escalationLevel === 1) {
    // Expire initial deadline + grace window by 15 minutes
    const totalMs = (db.slaConfig.escalationGraceHours * 3600 + 900) * 1000;
    complaint.deadlineAt = new Date(now - totalMs).toISOString();
  } else {
    throw new Error('Complaint is already at maximum Level 2 Commissioner escalation.');
  }

  saveDb(db);
  const sweep = runAutomaticEscalationSweep();
  const updated = db.complaints.find((c) => c.id === complaint.id)!;
  return { complaint: updated, sweep };
}
