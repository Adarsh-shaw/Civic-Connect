import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  Complaint,
  ComplaintCategory,
  Department,
  DepartmentCode,
  EscalationRecord,
  NotificationItem,
  PlatformAnalytics,
  SlaConfig,
  UserProfile,
} from '../src/types/civic.ts';
import { hashPassword } from './auth.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface DatabaseState {
  users: StoredUser[];
  departments: Department[];
  slaConfig: SlaConfig;
  complaints: Complaint[];
  escalations: EscalationRecord[];
  notifications: NotificationItem[];
  nextComplaintSeq: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'civic_connect_db.json');

export const CATEGORY_TO_DEPT: Record<ComplaintCategory, { code: DepartmentCode; name: string }> = {
  'Garbage Accumulation': { code: 'SANITATION', name: 'Sanitation & Solid Waste Department' },
  'Damaged Roads': { code: 'ROADS', name: 'Roads & Public Works Department' },
  'Blocked Drains': { code: 'DRAINAGE', name: 'Storm Water & Drainage Department' },
  'Streetlight Failures': { code: 'LIGHTING', name: 'Street Lighting & Electrical Department' },
  'Water Supply Problems': { code: 'WATER', name: 'Water Supply & Hydraulics Department' },
};

function hoursFromNow(hoursOffset: number): string {
  return new Date(Date.now() + hoursOffset * 3600 * 1000).toISOString();
}

function createInitialState(): DatabaseState {
  const demoPassHash = hashPassword('CivicDemo@2026');

  const departments: Department[] = [
    {
      id: 'dept-sanitation',
      code: 'SANITATION',
      name: 'Sanitation & Solid Waste Department',
      headOfficer: 'Meera Deshmukh',
      contactEmail: 'sanitation.head@municipal.gov',
      defaultSlaHours: 24,
      activeStaffCount: 28,
    },
    {
      id: 'dept-roads',
      code: 'ROADS',
      name: 'Roads & Public Works Department',
      headOfficer: 'Vikramaditya Rao',
      contactEmail: 'roads.head@municipal.gov',
      defaultSlaHours: 48,
      activeStaffCount: 22,
    },
    {
      id: 'dept-drainage',
      code: 'DRAINAGE',
      name: 'Storm Water & Drainage Department',
      headOfficer: 'Suresh Nair',
      contactEmail: 'drainage.head@municipal.gov',
      defaultSlaHours: 24,
      activeStaffCount: 16,
    },
    {
      id: 'dept-lighting',
      code: 'LIGHTING',
      name: 'Street Lighting & Electrical Department',
      headOfficer: 'Kavita Iyer',
      contactEmail: 'lighting.head@municipal.gov',
      defaultSlaHours: 36,
      activeStaffCount: 14,
    },
    {
      id: 'dept-water',
      code: 'WATER',
      name: 'Water Supply & Hydraulics Department',
      headOfficer: 'Arjun Malhotra',
      contactEmail: 'water.head@municipal.gov',
      defaultSlaHours: 12,
      activeStaffCount: 24,
    },
  ];

  const users: StoredUser[] = [
    {
      id: 'user-citizen-1',
      name: 'Ananya Sharma',
      email: 'ananya.sharma@civic.demo',
      passwordHash: demoPassHash,
      role: 'citizen',
      ward: 'Ward 14 — Indiranagar East',
      phone: '+91 98450 21490',
      createdAt: hoursFromNow(-720),
    },
    {
      id: 'user-citizen-2',
      name: 'Rohan Verma',
      email: 'rohan.verma@civic.demo',
      passwordHash: demoPassHash,
      role: 'citizen',
      ward: 'Ward 08 — Central Market',
      phone: '+91 98112 77320',
      createdAt: hoursFromNow(-540),
    },
    {
      id: 'user-citizen-3',
      name: 'Priya Menon',
      email: 'priya.menon@civic.demo',
      passwordHash: demoPassHash,
      role: 'citizen',
      ward: 'Ward 22 — Lakeview Residency',
      phone: '+91 97401 55218',
      createdAt: hoursFromNow(-360),
    },
    {
      id: 'user-official-1',
      name: 'Rajesh Kumar',
      email: 'rajesh.kumar@municipal.gov',
      passwordHash: demoPassHash,
      role: 'official',
      departmentCode: 'SANITATION',
      ward: 'Zone 3 Municipal Office',
      phone: '+91 80 2297 4100',
      createdAt: hoursFromNow(-1400),
    },
    {
      id: 'user-official-2',
      name: 'Vikramaditya Rao',
      email: 'vikram.rao@municipal.gov',
      passwordHash: demoPassHash,
      role: 'official',
      departmentCode: 'ROADS',
      ward: 'Central Engineering Wing',
      phone: '+91 80 2297 4205',
      createdAt: hoursFromNow(-1400),
    },
    {
      id: 'user-admin-1',
      name: 'Dr. Siddharth Bose (Commissioner)',
      email: 'commissioner@municipal.gov',
      passwordHash: demoPassHash,
      role: 'admin',
      ward: 'Municipal Corporation HQ',
      phone: '+91 80 2297 0001',
      createdAt: hoursFromNow(-2160),
    },
  ];

  const slaConfig: SlaConfig = {
    Critical: 12,
    High: 24,
    Medium: 48,
    Low: 72,
    escalationGraceHours: 12,
  };

  const complaints: Complaint[] = [
    {
      id: 'cmp-1001',
      complaintCode: 'CC-2026-1001',
      citizenId: 'user-citizen-1',
      citizenName: 'Ananya Sharma',
      category: 'Garbage Accumulation',
      title: 'Overflowing residential waste bins uncollected for 4 days',
      description:
        'Garbage has been lying outside our apartment gate on 12th Main Road for four days. Stray animals are scattering waste onto the sidewalk and causing severe odor near the school bus stop.',
      imageUrl: '/src/assets/images/evidence_garbage_accumulation_1795930132206.jpg',
      imageStorageMode: 'sample-asset',
      location: {
        address: '12th Main Road, Near Oakridge Apartments, Indiranagar East',
        ward: 'Ward 14 — Indiranagar East',
        latitude: 12.9718,
        longitude: 77.6412,
      },
      departmentCode: 'SANITATION',
      departmentName: 'Sanitation & Solid Waste Department',
      assignedOfficerName: 'Rajesh Kumar',
      priority: 'High',
      status: 'assigned',
      escalationLevel: 0,
      officialRemarks: 'Compactor route #14 scheduled for morning clearance.',
      slaHours: 24,
      submittedAt: hoursFromNow(-18),
      deadlineAt: hoursFromNow(6),
      aiAnalysis: {
        category: 'Garbage Accumulation',
        departmentCode: 'SANITATION',
        departmentName: 'Sanitation & Solid Waste Department',
        priority: 'High',
        priorityReason: 'Multi-day waste buildup near a residential school pickup point poses sanitation and vector risks.',
        summary: 'Uncollected garbage accumulating outside a residential apartment complex for four days.',
        suggestedAction: 'Dispatch a sanitation collection vehicle and sanitize the bin perimeter.',
        estimatedSlaHours: 24,
        confidence: 97,
        mode: 'gemini-live',
        reviewedByOfficial: true,
      },
      timeline: [
        {
          id: 'tl-1001-1',
          timestamp: hoursFromNow(-18),
          actorName: 'Ananya Sharma',
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          note: 'Reported with GPS coordinates and street-level photographic evidence.',
          statusAfter: 'submitted',
        },
        {
          id: 'tl-1001-2',
          timestamp: hoursFromNow(-17.8),
          actorName: 'Civic Connect SLA Router',
          actorRole: 'system',
          action: 'AI Triaged & Assigned',
          note: 'Assigned to Sanitation & Solid Waste Department (24h SLA deadline set).',
          statusAfter: 'assigned',
        },
      ],
    },
    {
      id: 'cmp-1002',
      complaintCode: 'CC-2026-1002',
      citizenId: 'user-citizen-2',
      citizenName: 'Rohan Verma',
      category: 'Damaged Roads',
      title: 'Deep arterial pothole causing two-wheeler skids at Market Junction',
      description:
        'A 3-foot wide asphalt crater has formed right before the Central Market pedestrian crossing. Two motorcyclists lost balance yesterday evening because rainwater hides the depth.',
      imageUrl: '/src/assets/images/evidence_damaged_road_1795930133786.jpg',
      imageStorageMode: 'sample-asset',
      location: {
        address: '45 Central Market Avenue, Opposite Metro Pillar 18',
        ward: 'Ward 08 — Central Market',
        latitude: 12.9784,
        longitude: 77.5916,
      },
      departmentCode: 'ROADS',
      departmentName: 'Roads & Public Works Department',
      assignedOfficerName: 'Vikramaditya Rao',
      priority: 'Critical',
      status: 'escalated',
      escalationLevel: 2,
      escalatedTo: 'Dr. Siddharth Bose (Municipal Commissioner)',
      officialRemarks: 'Barricading requested; emergency cold-mix patching team mobilized.',
      slaHours: 12,
      submittedAt: hoursFromNow(-29),
      deadlineAt: hoursFromNow(-17),
      aiAnalysis: {
        category: 'Damaged Roads',
        departmentCode: 'ROADS',
        departmentName: 'Roads & Public Works Department',
        priority: 'Critical',
        priorityReason: 'Active accident hazard at a high-traffic arterial junction with reported rider falls.',
        summary: 'Deep arterial pothole at Central Market crossing creating immediate traffic safety risk.',
        suggestedAction: 'Place reflective safety cones immediately and dispatch emergency asphalt repair crew.',
        estimatedSlaHours: 12,
        confidence: 98,
        mode: 'gemini-live',
        reviewedByOfficial: true,
      },
      timeline: [
        {
          id: 'tl-1002-1',
          timestamp: hoursFromNow(-29),
          actorName: 'Rohan Verma',
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          note: 'Critical road hazard reported with location pin.',
          statusAfter: 'submitted',
        },
        {
          id: 'tl-1002-2',
          timestamp: hoursFromNow(-28.8),
          actorName: 'Civic Connect SLA Router',
          actorRole: 'system',
          action: 'Assigned to Roads & Public Works',
          note: 'Critical 12h SLA deadline generated.',
          statusAfter: 'assigned',
        },
        {
          id: 'tl-1002-3',
          timestamp: hoursFromNow(-16.9),
          actorName: 'Automatic Escalation Engine',
          actorRole: 'system',
          action: 'Escalated to Level 1 (Department Head)',
          note: 'Initial 12h SLA deadline expired without resolution.',
          statusAfter: 'escalated',
        },
        {
          id: 'tl-1002-4',
          timestamp: hoursFromNow(-4.8),
          actorName: 'Automatic Escalation Engine',
          actorRole: 'system',
          action: 'Escalated to Level 2 (Municipal Commissioner)',
          note: 'Level 1 grace period expired. Flagged for Commissioner intervention.',
          statusAfter: 'escalated',
        },
      ],
    },
    {
      id: 'cmp-1003',
      complaintCode: 'CC-2026-1003',
      citizenId: 'user-citizen-3',
      citizenName: 'Priya Menon',
      category: 'Blocked Drains',
      title: 'Clogged storm water drain flooding residential curb',
      description:
        'Stormwater grate outside Block C has been completely choked with fallen leaves and plastic silt, causing stagnant water across the driveway after every shower.',
      imageUrl: '/src/assets/images/evidence_blocked_drain_1795930132943.jpg',
      imageStorageMode: 'sample-asset',
      location: {
        address: 'Lakeview Residency Road, Block C Corner',
        ward: 'Ward 22 — Lakeview Residency',
        latitude: 12.9352,
        longitude: 77.6245,
      },
      departmentCode: 'DRAINAGE',
      departmentName: 'Storm Water & Drainage Department',
      assignedOfficerName: 'Suresh Nair',
      priority: 'High',
      status: 'in_progress',
      escalationLevel: 0,
      officialRemarks: 'Desilting jetting unit dispatched and currently clearing main culvert.',
      slaHours: 24,
      submittedAt: hoursFromNow(-10),
      deadlineAt: hoursFromNow(14),
      aiAnalysis: {
        category: 'Blocked Drains',
        departmentCode: 'DRAINAGE',
        departmentName: 'Storm Water & Drainage Department',
        priority: 'High',
        priorityReason: 'Standing water causes road flooding and mosquito breeding risk.',
        summary: 'Blocked storm drain grate causing persistent waterlogging along Lakeview Residency Road.',
        suggestedAction: 'Deploy vacuum desilting crew and clear debris trap.',
        estimatedSlaHours: 24,
        confidence: 95,
        mode: 'gemini-live',
        reviewedByOfficial: true,
      },
      timeline: [
        {
          id: 'tl-1003-1',
          timestamp: hoursFromNow(-10),
          actorName: 'Priya Menon',
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          note: 'Uploaded photo of flooded gutter and GPS coordinates.',
          statusAfter: 'submitted',
        },
        {
          id: 'tl-1003-2',
          timestamp: hoursFromNow(-9.5),
          actorName: 'Suresh Nair',
          actorRole: 'official',
          action: 'Status Updated to In Progress',
          note: 'Desilting jetting unit dispatched to Ward 22.',
          statusAfter: 'in_progress',
        },
      ],
    },
    {
      id: 'cmp-1004',
      complaintCode: 'CC-2026-1004',
      citizenId: 'user-citizen-1',
      citizenName: 'Ananya Sharma',
      category: 'Streetlight Failures',
      title: 'Four consecutive LED streetlights out on Station Walkway',
      description:
        'Poles SL-402 through SL-405 along the pedestrian walkway leading to the commuter rail station have been completely dark for three nights, creating an unsafe blind stretch.',
      imageUrl: '/src/assets/images/evidence_streetlight_failure_1795930133998.jpg',
      imageStorageMode: 'sample-asset',
      location: {
        address: 'Commuter Station North Walkway, Indiranagar',
        ward: 'Ward 14 — Indiranagar East',
        latitude: 12.9756,
        longitude: 77.6389,
      },
      departmentCode: 'LIGHTING',
      departmentName: 'Street Lighting & Electrical Department',
      assignedOfficerName: 'Kavita Iyer',
      priority: 'Medium',
      status: 'escalated',
      escalationLevel: 1,
      escalatedTo: 'Kavita Iyer (Department Head — Lighting)',
      officialRemarks: 'Feeder pillar fuse fault identified; awaiting aerial ladder van.',
      slaHours: 36,
      submittedAt: hoursFromNow(-41),
      deadlineAt: hoursFromNow(-5),
      aiAnalysis: {
        category: 'Streetlight Failures',
        departmentCode: 'LIGHTING',
        departmentName: 'Street Lighting & Electrical Department',
        priority: 'Medium',
        priorityReason: 'Pedestrian corridor outage affects commuter night safety.',
        summary: 'Four consecutive streetlights non-functional along commuter station walkway.',
        suggestedAction: 'Inspect feeder pillar relay and replace faulty LED drivers.',
        estimatedSlaHours: 36,
        confidence: 96,
        mode: 'gemini-live',
        reviewedByOfficial: true,
      },
      timeline: [
        {
          id: 'tl-1004-1',
          timestamp: hoursFromNow(-41),
          actorName: 'Ananya Sharma',
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          note: 'Reported evening outage with dusk photograph.',
          statusAfter: 'submitted',
        },
        {
          id: 'tl-1004-2',
          timestamp: hoursFromNow(-40.5),
          actorName: 'Civic Connect SLA Router',
          actorRole: 'system',
          action: 'Assigned to Street Lighting',
          note: '36h SLA deadline assigned.',
          statusAfter: 'assigned',
        },
        {
          id: 'tl-1004-3',
          timestamp: hoursFromNow(-4.9),
          actorName: 'Automatic Escalation Engine',
          actorRole: 'system',
          action: 'Escalated to Level 1 (Department Head)',
          note: '36h SLA deadline expired; escalated to Kavita Iyer.',
          statusAfter: 'escalated',
        },
      ],
    },
    {
      id: 'cmp-1005',
      complaintCode: 'CC-2026-1005',
      citizenId: 'user-citizen-2',
      citizenName: 'Rohan Verma',
      category: 'Water Supply Problems',
      title: 'Burst underground valve leaking potable water on 4th Cross',
      description:
        'Clean municipal water is continuously gushing out of a cracked street valve box at the 4th Cross corner, dropping pressure across nearby homes and wasting thousands of liters.',
      imageUrl: '/src/assets/images/evidence_water_supply_1795930134298.jpg',
      imageStorageMode: 'sample-asset',
      location: {
        address: '4th Cross & Elm Street Corner, Central Market',
        ward: 'Ward 08 — Central Market',
        latitude: 12.9795,
        longitude: 77.5944,
      },
      departmentCode: 'WATER',
      departmentName: 'Water Supply & Hydraulics Department',
      assignedOfficerName: 'Arjun Malhotra',
      priority: 'Critical',
      status: 'in_progress',
      escalationLevel: 0,
      officialRemarks: 'Mainline pressure temporarily isolated; valve gasket replacement underway.',
      slaHours: 12,
      submittedAt: hoursFromNow(-5),
      deadlineAt: hoursFromNow(7),
      aiAnalysis: {
        category: 'Water Supply Problems',
        departmentCode: 'WATER',
        departmentName: 'Water Supply & Hydraulics Department',
        priority: 'Critical',
        priorityReason: 'Active potable water main leak causes supply loss and road undermining.',
        summary: 'Cracked underground municipal water valve leaking continuously at 4th Cross.',
        suggestedAction: 'Isolate zone valve and dispatch emergency hydraulics repair crew.',
        estimatedSlaHours: 12,
        confidence: 99,
        mode: 'gemini-live',
        reviewedByOfficial: true,
      },
      timeline: [
        {
          id: 'tl-1005-1',
          timestamp: hoursFromNow(-5),
          actorName: 'Rohan Verma',
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          note: 'Urgent water main leak logged with valve box photo.',
          statusAfter: 'submitted',
        },
        {
          id: 'tl-1005-2',
          timestamp: hoursFromNow(-4.5),
          actorName: 'Arjun Malhotra',
          actorRole: 'official',
          action: 'Work In Progress',
          note: 'Crew on-site isolating pressure valve.',
          statusAfter: 'in_progress',
        },
      ],
    },
    {
      id: 'cmp-1006',
      complaintCode: 'CC-2026-1006',
      citizenId: 'user-citizen-1',
      citizenName: 'Ananya Sharma',
      category: 'Garbage Accumulation',
      title: 'Market lane night-waste pileup cleared & disinfected',
      description:
        'Commercial vegetable waste dumped overnight behind 8th Cross bus bay blocking pedestrian access.',
      imageUrl: '/src/assets/images/evidence_garbage_accumulation_1795930132206.jpg',
      imageStorageMode: 'sample-asset',
      location: {
        address: '8th Cross Bus Bay, Indiranagar East',
        ward: 'Ward 14 — Indiranagar East',
        latitude: 12.9702,
        longitude: 77.6431,
      },
      departmentCode: 'SANITATION',
      departmentName: 'Sanitation & Solid Waste Department',
      assignedOfficerName: 'Rajesh Kumar',
      priority: 'Medium',
      status: 'resolved',
      escalationLevel: 0,
      officialRemarks: 'Waste lifted by morning shift crew; area pressure-washed and limed.',
      slaHours: 48,
      submittedAt: hoursFromNow(-54),
      deadlineAt: hoursFromNow(-6),
      resolvedAt: hoursFromNow(-35),
      aiAnalysis: {
        category: 'Garbage Accumulation',
        departmentCode: 'SANITATION',
        departmentName: 'Sanitation & Solid Waste Department',
        priority: 'Medium',
        priorityReason: 'Commercial organic waste causes odor and footpath obstruction.',
        summary: 'Overnight organic waste pileup behind 8th Cross bus bay.',
        suggestedAction: 'Clear waste pile and schedule night-patrol warning for market vendors.',
        estimatedSlaHours: 48,
        confidence: 94,
        mode: 'gemini-live',
        reviewedByOfficial: true,
      },
      timeline: [
        {
          id: 'tl-1006-1',
          timestamp: hoursFromNow(-54),
          actorName: 'Ananya Sharma',
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          note: 'Submitted waste photo.',
          statusAfter: 'submitted',
        },
        {
          id: 'tl-1006-2',
          timestamp: hoursFromNow(-48),
          actorName: 'Rajesh Kumar',
          actorRole: 'official',
          action: 'Assigned & Dispatched',
          note: 'Zone 3 sanitation squad dispatched.',
          statusAfter: 'in_progress',
        },
        {
          id: 'tl-1006-3',
          timestamp: hoursFromNow(-35),
          actorName: 'Rajesh Kumar',
          actorRole: 'official',
          action: 'Resolved Within SLA',
          note: 'Cleared and sanitized in 19 hours.',
          statusAfter: 'resolved',
        },
      ],
    },
    {
      id: 'cmp-1007',
      complaintCode: 'CC-2026-1007',
      citizenId: 'user-citizen-3',
      citizenName: 'Priya Menon',
      category: 'Damaged Roads',
      title: 'Broken speed-breaker edge near Lakeview Primary School',
      description:
        'Exposed concrete rebar on damaged speed hump outside Lakeview Primary School north gate.',
      imageUrl: '/src/assets/images/evidence_damaged_road_1795930133786.jpg',
      imageStorageMode: 'sample-asset',
      location: {
        address: 'Lakeview Primary School Gate, Ward 22',
        ward: 'Ward 22 — Lakeview Residency',
        latitude: 12.9369,
        longitude: 77.6218,
      },
      departmentCode: 'ROADS',
      departmentName: 'Roads & Public Works Department',
      assignedOfficerName: 'Vikramaditya Rao',
      priority: 'High',
      status: 'resolved',
      escalationLevel: 0,
      officialRemarks: 'Damaged concrete removed, re-laid and painted with thermoplastic stripes.',
      slaHours: 24,
      submittedAt: hoursFromNow(-44),
      deadlineAt: hoursFromNow(-20),
      resolvedAt: hoursFromNow(-28),
      aiAnalysis: {
        category: 'Damaged Roads',
        departmentCode: 'ROADS',
        departmentName: 'Roads & Public Works Department',
        priority: 'High',
        priorityReason: 'School zone hazard with exposed rebar threatens tires and pedestrians.',
        summary: 'Damaged speed hump with exposed rebar outside Lakeview Primary School.',
        suggestedAction: 'Cut exposed rebar and resurface speed hump with reflective markings.',
        estimatedSlaHours: 24,
        confidence: 96,
        mode: 'gemini-live',
        reviewedByOfficial: true,
      },
      timeline: [
        {
          id: 'tl-1007-1',
          timestamp: hoursFromNow(-44),
          actorName: 'Priya Menon',
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          note: 'School zone road damage logged.',
          statusAfter: 'submitted',
        },
        {
          id: 'tl-1007-2',
          timestamp: hoursFromNow(-28),
          actorName: 'Vikramaditya Rao',
          actorRole: 'official',
          action: 'Resolved Within SLA',
          note: 'Resurfaced and repainted in 16 hours.',
          statusAfter: 'resolved',
        },
      ],
    },
    {
      id: 'cmp-1008',
      complaintCode: 'CC-2026-1008',
      citizenId: 'user-citizen-1',
      citizenName: 'Ananya Sharma',
      category: 'Water Supply Problems',
      title: 'Low municipal water pressure & turbid supply in Lane 5',
      description:
        'Morning water supply in Lane 5 has noticeably low pressure and slight sediment since yesterday evening maintenance.',
      imageUrl: '/src/assets/images/evidence_water_supply_1795930134298.jpg',
      imageStorageMode: 'sample-asset',
      location: {
        address: 'Lane 5, Indiranagar East',
        ward: 'Ward 14 — Indiranagar East',
        latitude: 12.9729,
        longitude: 77.6451,
      },
      departmentCode: 'WATER',
      departmentName: 'Water Supply & Hydraulics Department',
      assignedOfficerName: 'Pending Field Assignment',
      priority: 'Medium',
      status: 'submitted',
      escalationLevel: 0,
      officialRemarks: 'Awaiting initial department officer inspection.',
      slaHours: 48,
      submittedAt: hoursFromNow(-2),
      deadlineAt: hoursFromNow(46),
      aiAnalysis: {
        category: 'Water Supply Problems',
        departmentCode: 'WATER',
        departmentName: 'Water Supply & Hydraulics Department',
        priority: 'Medium',
        priorityReason: 'Post-maintenance sediment indicates line flushing is required.',
        summary: 'Low pressure and sediment reported in Lane 5 residential water supply.',
        suggestedAction: 'Flush distribution sub-main hydrant and sample turbidity.',
        estimatedSlaHours: 48,
        confidence: 92,
        mode: 'gemini-live',
        reviewedByOfficial: false,
      },
      timeline: [
        {
          id: 'tl-1008-1',
          timestamp: hoursFromNow(-2),
          actorName: 'Ananya Sharma',
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          note: 'Logged via Citizen Portal with GPS pin.',
          statusAfter: 'submitted',
        },
      ],
    },
  ];

  const escalations: EscalationRecord[] = [
    {
      id: 'esc-1',
      complaintId: 'cmp-1002',
      complaintCode: 'CC-2026-1002',
      fromLevel: 0,
      toLevel: 1,
      escalatedToRole: 'Department Head — Roads & Public Works',
      escalatedToName: 'Vikramaditya Rao',
      reason: 'Initial 12h Critical SLA deadline expired without resolution.',
      triggeredAt: hoursFromNow(-16.9),
    },
    {
      id: 'esc-2',
      complaintId: 'cmp-1002',
      complaintCode: 'CC-2026-1002',
      fromLevel: 1,
      toLevel: 2,
      escalatedToRole: 'Municipal Commissioner',
      escalatedToName: 'Dr. Siddharth Bose',
      reason: 'Level 1 grace period expired. Auto-escalated to City Commissioner.',
      triggeredAt: hoursFromNow(-4.8),
    },
    {
      id: 'esc-3',
      complaintId: 'cmp-1004',
      complaintCode: 'CC-2026-1004',
      fromLevel: 0,
      toLevel: 1,
      escalatedToRole: 'Department Head — Street Lighting',
      escalatedToName: 'Kavita Iyer',
      reason: 'Initial 36h Medium SLA deadline expired without resolution.',
      triggeredAt: hoursFromNow(-4.9),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      userId: 'user-citizen-1',
      complaintCode: 'CC-2026-1004',
      title: 'Complaint Escalated to Department Head',
      message: 'CC-2026-1004 exceeded its 36h SLA deadline and was automatically escalated to Kavita Iyer.',
      type: 'escalation',
      read: false,
      createdAt: hoursFromNow(-4.9),
    },
    {
      id: 'notif-2',
      userId: 'user-citizen-1',
      complaintCode: 'CC-2026-1001',
      title: 'Sanitation Crew Scheduled',
      message: 'CC-2026-1001 assigned to Rajesh Kumar. Compactor route #14 scheduled.',
      type: 'assignment',
      read: false,
      createdAt: hoursFromNow(-12),
    },
    {
      id: 'notif-3',
      userId: 'user-citizen-2',
      complaintCode: 'CC-2026-1002',
      title: 'Escalated to Municipal Commissioner',
      message: 'CC-2026-1002 escalated to Level 2 for urgent executive intervention.',
      type: 'escalation',
      read: false,
      createdAt: hoursFromNow(-4.8),
    },
    {
      id: 'notif-4',
      userId: 'user-admin-1',
      complaintCode: 'CC-2026-1002',
      title: 'Level 2 SLA Breach Alert',
      message: 'Critical pothole CC-2026-1002 breached Level 1 grace period and requires Commissioner review.',
      type: 'escalation',
      read: false,
      createdAt: hoursFromNow(-4.8),
    },
    {
      id: 'notif-5',
      userId: 'user-official-1',
      complaintCode: 'CC-2026-1001',
      title: 'SLA Deadline Approaching',
      message: 'CC-2026-1001 (Garbage Accumulation) has 6 hours remaining before automatic escalation.',
      type: 'status',
      read: false,
      createdAt: hoursFromNow(-1),
    },
  ];

  return {
    users,
    departments,
    slaConfig,
    complaints,
    escalations,
    notifications,
    nextComplaintSeq: 1009,
  };
}

let cachedState: DatabaseState | null = null;

export function getDb(): DatabaseState {
  if (cachedState) return cachedState;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedState = JSON.parse(raw) as DatabaseState;
      return cachedState;
    } catch {
      // Re-seed if file is corrupted
    }
  }

  cachedState = createInitialState();
  saveDb(cachedState);
  return cachedState;
}

export function saveDb(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = path.resolve(DATA_DIR, `civic_connect_db.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
  cachedState = state;
}

export function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

export function computeAnalytics(db: DatabaseState): PlatformAnalytics {
  const now = Date.now();
  const totalCitizens = db.users.filter((u) => u.role === 'citizen').length;
  const totalOfficials = db.users.filter((u) => u.role === 'official').length;
  const totalComplaints = db.complaints.length;

  const pendingCount = db.complaints.filter((c) => c.status === 'submitted').length;
  const assignedCount = db.complaints.filter((c) => c.status === 'assigned').length;
  const inProgressCount = db.complaints.filter((c) => c.status === 'in_progress').length;
  const resolvedCount = db.complaints.filter((c) => c.status === 'resolved').length;
  const escalatedCount = db.complaints.filter((c) => c.status === 'escalated' || c.escalationLevel > 0).length;
  const overdueCount = db.complaints.filter(
    (c) => c.status !== 'resolved' && new Date(c.deadlineAt).getTime() < now
  ).length;

  const resolvedList = db.complaints.filter((c) => c.status === 'resolved' && c.resolvedAt);
  const avgResolutionHours = resolvedList.length
    ? Math.round(
        (resolvedList.reduce((acc, c) => {
          const ms = new Date(c.resolvedAt!).getTime() - new Date(c.submittedAt).getTime();
          return acc + ms / 3600000;
        }, 0) /
          resolvedList.length) *
          10
      ) / 10
    : 18.4;

  const onTimeOrActive = db.complaints.filter(
    (c) =>
      (c.status === 'resolved' && c.escalationLevel === 0) ||
      (c.status !== 'resolved' && new Date(c.deadlineAt).getTime() >= now)
  ).length;
  const slaComplianceRate = totalComplaints
    ? Math.round((onTimeOrActive / totalComplaints) * 100)
    : 100;

  const categories: ComplaintCategory[] = [
    'Garbage Accumulation',
    'Damaged Roads',
    'Blocked Drains',
    'Streetlight Failures',
    'Water Supply Problems',
  ];

  const byCategory = categories.map((category) => {
    const items = db.complaints.filter((c) => c.category === category);
    return {
      category,
      total: items.length,
      resolved: items.filter((c) => c.status === 'resolved').length,
      escalated: items.filter((c) => c.status === 'escalated' || c.escalationLevel > 0).length,
    };
  });

  const byDepartment = db.departments.map((dept) => {
    const items = db.complaints.filter((c) => c.departmentCode === dept.code);
    const resolved = items.filter((c) => c.status === 'resolved').length;
    const overdue = items.filter(
      (c) => c.status !== 'resolved' && new Date(c.deadlineAt).getTime() < now
    ).length;
    const compliant = items.filter(
      (c) =>
        (c.status === 'resolved' && c.escalationLevel === 0) ||
        (c.status !== 'resolved' && new Date(c.deadlineAt).getTime() >= now)
    ).length;

    return {
      code: dept.code,
      name: dept.name,
      headOfficer: dept.headOfficer,
      total: items.length,
      resolved,
      overdue,
      complianceRate: items.length ? Math.round((compliant / items.length) * 100) : 100,
    };
  });

  return {
    totalCitizens,
    totalOfficials,
    totalComplaints,
    pendingCount,
    assignedCount,
    inProgressCount,
    resolvedCount,
    escalatedCount,
    overdueCount,
    avgResolutionHours,
    slaComplianceRate,
    byCategory,
    byDepartment,
  };
}
