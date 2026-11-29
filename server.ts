import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  DepartmentCode,
  UserRole,
} from './src/types/civic.ts';
import {
  type AuthenticatedRequest,
  hashPassword,
  requireAuth,
  signSessionToken,
  verifyPassword,
} from './server/auth.ts';
import {
  getCloudinaryStatus,
  resolveSafeUploadPath,
  uploadComplaintImage,
} from './server/cloudinaryService.ts';
import {
  CATEGORY_TO_DEPT,
  computeAnalytics,
  getDb,
  sanitizeUser,
  saveDb,
} from './server/db.ts';
import { analyzeComplaintWithGemini, chatWithCivicAssistant } from './server/geminiService.ts';
import { runAutomaticEscalationSweep, simulateComplaintDeadlineExpiry } from './server/slaEngine.ts';

dotenv.config();

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '15mb' }));

// Run initial SLA sweep on boot and every 30 seconds
runAutomaticEscalationSweep();
setInterval(() => {
  try {
    runAutomaticEscalationSweep();
  } catch (err) {
    console.error('SLA sweep error:', err);
  }
}, 30000);

// Health & integration status (never returns raw secrets)
app.get('/api/health', (_req, res) => {
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  res.json({
    ok: true,
    geminiConfigured,
    cloudinary: getCloudinaryStatus(),
    timestamp: new Date().toISOString(),
  });
});

// Safe local upload static serving (fallback when Cloudinary keys are absent)
app.get('/api/uploads/:filename', (req, res) => {
  const safePath = resolveSafeUploadPath(req.params.filename);
  if (!safePath || !fs.existsSync(safePath)) {
    res.status(404).json({ error: 'Uploaded image not found.' });
    return;
  }
  res.sendFile(safePath);
});

// Authentication: Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const safeUser = sanitizeUser(user);
  const token = signSessionToken(safeUser);
  res.json({ token, user: safeUser });
});

// Authentication: Citizen Registration
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, ward, phone } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    ward?: string;
    phone?: string;
  };
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    res.status(400).json({ error: 'Name, valid email, and a password of at least 6 characters are required.' });
    return;
  }
  const db = getDb();
  const exists = db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const newUser = {
    id: `user-${crypto.randomUUID().slice(0, 8)}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: hashPassword(password),
    role: 'citizen' as UserRole,
    ward: ward?.trim() || 'Ward 14 — Indiranagar East',
    phone: phone?.trim() || '',
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  db.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: newUser.id,
    title: 'Welcome to Civic Connect',
    message: 'Your citizen account is active. You can report issues, track SLAs, and monitor escalations.',
    type: 'system',
    read: false,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);

  const safeUser = sanitizeUser(newUser);
  const token = signSessionToken(safeUser);
  res.status(201).json({ token, user: safeUser });
});

// Public Summary Analytics & Track Lookup
app.get('/api/analytics', (_req, res) => {
  runAutomaticEscalationSweep();
  const db = getDb();
  res.json({
    analytics: computeAnalytics(db),
    slaConfig: db.slaConfig,
    departments: db.departments,
  });
});

app.get('/api/complaints/public', (_req, res) => {
  runAutomaticEscalationSweep();
  const db = getDb();
  res.json({ complaints: db.complaints });
});

app.get('/api/complaints/track/:code', (req, res) => {
  runAutomaticEscalationSweep();
  const db = getDb();
  const query = req.params.code.trim().toUpperCase();
  const complaint = db.complaints.find(
    (c) => c.complaintCode.toUpperCase() === query || c.id.toUpperCase() === query
  );
  if (!complaint) {
    res.status(404).json({ error: `No complaint found with tracking ID "${req.params.code}".` });
    return;
  }
  const escalations = db.escalations.filter((e) => e.complaintId === complaint.id);
  res.json({ complaint, escalations });
});

// Upload photograph (Cloudinary or local demo fallback)
app.post('/api/upload', requireAuth(), async (req: AuthenticatedRequest, res) => {
  try {
    const { dataUrl } = req.body as { dataUrl?: string };
    if (!dataUrl) {
      res.status(400).json({ error: 'Image dataUrl is required.' });
      return;
    }
    const result = await uploadComplaintImage(dataUrl);
    res.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upload failed.';
    res.status(400).json({ error: msg });
  }
});

// Gemini AI Triage Analysis
app.post('/api/ai/analyze', requireAuth(), async (req: AuthenticatedRequest, res) => {
  const { description, categoryHint, address, imageDataUrl } = req.body as {
    description?: string;
    categoryHint?: ComplaintCategory;
    address?: string;
    imageDataUrl?: string;
  };
  if (!description || description.trim().length < 10) {
    res.status(400).json({ error: 'Please provide a complaint description (at least 10 characters) for AI triage.' });
    return;
  }

  let imageBase64: string | undefined;
  let imageMimeType: string | undefined;
  if (imageDataUrl && imageDataUrl.startsWith('data:image/')) {
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(imageDataUrl);
    if (match) {
      imageMimeType = match[1];
      imageBase64 = match[2];
    }
  }

  const analysis = await analyzeComplaintWithGemini({
    description: description.trim(),
    categoryHint,
    address,
    imageBase64,
    imageMimeType,
  });

  res.json({ analysis });
});

// Gemini AI Citizen Assistant Chat
app.post('/api/ai/chat', async (req, res) => {
  const { message, history } = req.body as {
    message?: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  };
  if (!message || !message.trim()) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }
  const result = await chatWithCivicAssistant({ message: message.trim(), history });
  res.json(result);
});

// Citizen: List own complaints or Official/Admin: List all complaints
app.get('/api/complaints', requireAuth(), (req: AuthenticatedRequest, res) => {
  runAutomaticEscalationSweep();
  const db = getDb();
  const { role, userId } = req.auth!;

  if (role === 'citizen') {
    const mine = db.complaints.filter((c) => c.citizenId === userId);
    res.json({ complaints: mine });
    return;
  }

  res.json({ complaints: db.complaints });
});

// Create Complaint (Citizen, Official, or Admin)
app.post('/api/complaints', requireAuth(), (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.auth!.userId);
  if (!user) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }

  const body = req.body as {
    category?: ComplaintCategory;
    title?: string;
    description?: string;
    imageUrl?: string;
    imageStorageMode?: 'cloudinary' | 'local-demo' | 'sample-asset';
    cloudinaryPublicId?: string;
    address?: string;
    ward?: string;
    latitude?: number;
    longitude?: number;
    priority?: ComplaintPriority;
    aiAnalysis?: Complaint['aiAnalysis'];
  };

  if (!body.category || !body.description?.trim() || !body.address?.trim()) {
    res.status(400).json({ error: 'Category, description, and location address are required.' });
    return;
  }

  const deptMeta = CATEGORY_TO_DEPT[body.category];
  if (!deptMeta) {
    res.status(400).json({ error: 'Invalid complaint category.' });
    return;
  }

  const dept = db.departments.find((d) => d.code === deptMeta.code);
  const priority: ComplaintPriority = body.priority || body.aiAnalysis?.priority || 'Medium';
  const slaHours = db.slaConfig[priority] || 48;
  const now = Date.now();
  const submittedAt = new Date(now).toISOString();
  const deadlineAt = new Date(now + slaHours * 3600 * 1000).toISOString();
  const seq = db.nextComplaintSeq++;
  const complaintCode = `CC-2026-${seq}`;

  const defaultOfficer =
    db.users.find((u) => u.role === 'official' && u.departmentCode === deptMeta.code)?.name ||
    dept?.headOfficer ||
    'Department Duty Officer';

  const fallbackSampleByCat: Record<ComplaintCategory, string> = {
    'Garbage Accumulation': '/src/assets/images/evidence_garbage_accumulation_1795930132206.jpg',
    'Damaged Roads': '/src/assets/images/evidence_damaged_road_1795930133786.jpg',
    'Blocked Drains': '/src/assets/images/evidence_blocked_drain_1795930132943.jpg',
    'Streetlight Failures': '/src/assets/images/evidence_streetlight_failure_1795930133998.jpg',
    'Water Supply Problems': '/src/assets/images/evidence_water_supply_1795930134298.jpg',
  };

  const complaint: Complaint = {
    id: `cmp-${seq}`,
    complaintCode,
    citizenId: user.id,
    citizenName: user.name,
    category: body.category,
    title:
      body.title?.trim() ||
      body.aiAnalysis?.summary ||
      `${body.category} reported in ${body.ward || user.ward || 'Ward 14'}`,
    description: body.description.trim(),
    imageUrl: body.imageUrl?.trim() || fallbackSampleByCat[body.category],
    imageStorageMode: body.imageStorageMode || 'sample-asset',
    cloudinaryPublicId: body.cloudinaryPublicId,
    location: {
      address: body.address.trim(),
      ward: body.ward?.trim() || user.ward || 'Ward 14 — Indiranagar East',
      latitude: Number(body.latitude) || 12.9716,
      longitude: Number(body.longitude) || 77.5946,
    },
    departmentCode: deptMeta.code,
    departmentName: deptMeta.name,
    assignedOfficerName: defaultOfficer,
    priority,
    status: 'assigned',
    escalationLevel: 0,
    officialRemarks: `Auto-routed to ${deptMeta.name}. Awaiting field officer review.`,
    slaHours,
    submittedAt,
    deadlineAt,
    aiAnalysis: body.aiAnalysis || {
      category: body.category,
      departmentCode: deptMeta.code,
      departmentName: deptMeta.name,
      priority,
      priorityReason: 'Assigned according to municipal SLA priority schedule.',
      summary: body.description.trim().slice(0, 120),
      suggestedAction: `Dispatch ${deptMeta.name} inspection unit.`,
      estimatedSlaHours: slaHours,
      confidence: 88,
      mode: 'demo-fallback',
      reviewedByOfficial: false,
    },
    timeline: [
      {
        id: `tl-${seq}-1`,
        timestamp: submittedAt,
        actorName: user.name,
        actorRole: user.role,
        action: 'Complaint Submitted',
        note: `Submitted with GPS (${(Number(body.latitude) || 12.9716).toFixed(4)}, ${(Number(body.longitude) || 77.5946).toFixed(4)}) and photographic evidence.`,
        statusAfter: 'submitted',
      },
      {
        id: `tl-${seq}-2`,
        timestamp: new Date(now + 1000).toISOString(),
        actorName: 'Civic Connect SLA Router',
        actorRole: 'system',
        action: `Assigned to ${deptMeta.name}`,
        note: `Priority: ${priority}. ${slaHours}h SLA deadline set for ${new Date(deadlineAt).toLocaleString()}.`,
        statusAfter: 'assigned',
      },
    ],
  };

  db.complaints.unshift(complaint);
  db.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    complaintCode,
    title: `Grievance ${complaintCode} Registered`,
    message: `Assigned to ${deptMeta.name} with a ${slaHours}h resolution SLA.`,
    type: 'assignment',
    read: false,
    createdAt: submittedAt,
  });

  saveDb(db);
  res.status(201).json({ complaint });
});

// Official / Admin: Update complaint status, department assignment, remarks, review AI
app.patch(
  '/api/complaints/:id',
  requireAuth(['official', 'admin']),
  (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const actor = db.users.find((u) => u.id === req.auth!.userId);
    const complaint = db.complaints.find(
      (c) => c.id === req.params.id || c.complaintCode === req.params.id
    );
    if (!complaint || !actor) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const { status, departmentCode, officialRemarks, priority, assignedOfficerName, markAiReviewed } =
      req.body as {
        status?: ComplaintStatus;
        departmentCode?: DepartmentCode;
        officialRemarks?: string;
        priority?: ComplaintPriority;
        assignedOfficerName?: string;
        markAiReviewed?: boolean;
      };

    const nowIso = new Date().toISOString();
    const changes: string[] = [];

    if (departmentCode && departmentCode !== complaint.departmentCode) {
      const dept = db.departments.find((d) => d.code === departmentCode);
      if (dept) {
        complaint.departmentCode = dept.code;
        complaint.departmentName = dept.name;
        complaint.assignedOfficerName = assignedOfficerName || dept.headOfficer;
        changes.push(`Reassigned to ${dept.name}`);
      }
    }

    if (assignedOfficerName && assignedOfficerName !== complaint.assignedOfficerName) {
      complaint.assignedOfficerName = assignedOfficerName.trim();
      changes.push(`Officer assigned: ${complaint.assignedOfficerName}`);
    }

    if (priority && priority !== complaint.priority) {
      complaint.priority = priority;
      changes.push(`Priority set to ${priority}`);
    }

    if (status && status !== complaint.status) {
      complaint.status = status;
      if (status === 'resolved') {
        complaint.resolvedAt = nowIso;
      } else {
        complaint.resolvedAt = undefined;
      }
      changes.push(`Status changed to ${status.replace('_', ' ')}`);
    }

    if (typeof officialRemarks === 'string' && officialRemarks.trim()) {
      complaint.officialRemarks = officialRemarks.trim();
    }

    if (markAiReviewed) {
      complaint.aiAnalysis.reviewedByOfficial = true;
    }

    complaint.timeline.push({
      id: `tl-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: nowIso,
      actorName: actor.name,
      actorRole: actor.role,
      action: changes.length ? changes.join(' · ') : 'Official Remark Added',
      note: officialRemarks?.trim() || 'Reviewed and updated by municipal authority.',
      statusAfter: complaint.status,
    });

    db.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: complaint.citizenId,
      complaintCode: complaint.complaintCode,
      title: `Update on ${complaint.complaintCode}`,
      message: `${changes.length ? changes.join(', ') : 'Official remark posted'}: "${complaint.officialRemarks}"`,
      type: 'status',
      read: false,
      createdAt: nowIso,
    });

    saveDb(db);
    res.json({ complaint });
  }
);

// Official / Admin: Trigger SLA sweep or simulate deadline expiry for demo
app.post(
  '/api/escalations/sweep',
  requireAuth(['official', 'admin']),
  (_req, res) => {
    const result = runAutomaticEscalationSweep();
    const db = getDb();
    res.json({ ...result, escalations: db.escalations, complaints: db.complaints });
  }
);

app.post(
  '/api/escalations/simulate/:id',
  requireAuth(['official', 'admin']),
  (req, res) => {
    try {
      const result = simulateComplaintDeadlineExpiry(req.params.id);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Simulation failed.';
      res.status(400).json({ error: msg });
    }
  }
);

app.get('/api/escalations', requireAuth(['official', 'admin']), (_req, res) => {
  runAutomaticEscalationSweep();
  const db = getDb();
  res.json({ escalations: db.escalations });
});

// Notifications for authenticated user
app.get('/api/notifications', requireAuth(), (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const items = db.notifications.filter((n) => n.userId === req.auth!.userId);
  res.json({ notifications: items });
});

app.post('/api/notifications/read-all', requireAuth(), (req: AuthenticatedRequest, res) => {
  const db = getDb();
  for (const item of db.notifications) {
    if (item.userId === req.auth!.userId) {
      item.read = true;
    }
  }
  saveDb(db);
  res.json({ ok: true });
});

// Admin: SLA Config, Users, Departments Management
app.get('/api/admin/overview', requireAuth(['admin']), (_req, res) => {
  runAutomaticEscalationSweep();
  const db = getDb();
  res.json({
    users: db.users.map(sanitizeUser),
    departments: db.departments,
    slaConfig: db.slaConfig,
    escalations: db.escalations,
    analytics: computeAnalytics(db),
  });
});

app.put('/api/admin/sla', requireAuth(['admin']), (req, res) => {
  const db = getDb();
  const { Critical, High, Medium, Low, escalationGraceHours } = req.body as Partial<typeof db.slaConfig>;
  if (Critical && Critical >= 1) db.slaConfig.Critical = Number(Critical);
  if (High && High >= 1) db.slaConfig.High = Number(High);
  if (Medium && Medium >= 1) db.slaConfig.Medium = Number(Medium);
  if (Low && Low >= 1) db.slaConfig.Low = Number(Low);
  if (escalationGraceHours && escalationGraceHours >= 1) {
    db.slaConfig.escalationGraceHours = Number(escalationGraceHours);
  }
  saveDb(db);
  res.json({ slaConfig: db.slaConfig });
});

app.post('/api/admin/users', requireAuth(['admin']), (req, res) => {
  const { name, email, password, role, departmentCode, ward } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
    departmentCode?: DepartmentCode;
    ward?: string;
  };
  if (!name?.trim() || !email?.trim() || !password || !role) {
    res.status(400).json({ error: 'Name, email, password, and role are required.' });
    return;
  }
  const db = getDb();
  if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    res.status(409).json({ error: 'Email already exists.' });
    return;
  }
  const created = {
    id: `user-${crypto.randomUUID().slice(0, 8)}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: hashPassword(password),
    role,
    departmentCode: role === 'official' ? departmentCode || 'SANITATION' : undefined,
    ward: ward?.trim() || 'Municipal HQ',
    createdAt: new Date().toISOString(),
  };
  db.users.push(created);
  saveDb(db);
  res.status(201).json({ user: sanitizeUser(created) });
});

// Vite / Static Asset Mounting
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Civic Connect server running on http://localhost:${PORT}`);
  });
}

startServer();
