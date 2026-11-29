import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ComplaintCategory,
  ComplaintPriority,
  GeminiTriageAnalysis,
} from '../src/types/civic.ts';
import { CATEGORY_TO_DEPT, getDb } from './db.ts';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withTransientRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }
  throw lastErr;
}

function buildFallbackTriage(
  description: string,
  hintCategory?: ComplaintCategory,
  notice?: string
): GeminiTriageAnalysis {
  const text = description.toLowerCase();
  let category: ComplaintCategory = hintCategory || 'Garbage Accumulation';
  let priority: ComplaintPriority = 'Medium';
  let priorityReason = 'Standard civic service request requiring scheduled departmental inspection.';
  let suggestedAction = 'Assign a field inspector to verify site conditions and initiate remediation.';

  if (
    text.includes('water') ||
    text.includes('pipe') ||
    text.includes('leak') ||
    text.includes('burst') ||
    text.includes('pressure')
  ) {
    category = 'Water Supply Problems';
    priority = text.includes('burst') || text.includes('gushing') || text.includes('flood') ? 'Critical' : 'High';
    priorityReason = 'Potable water loss or supply contamination directly impacts public health and infrastructure.';
    suggestedAction = 'Dispatch hydraulics maintenance unit to inspect main valve and restore normal pressure.';
  } else if (
    text.includes('pothole') ||
    text.includes('road') ||
    text.includes('asphalt') ||
    text.includes('pavement') ||
    text.includes('bridge')
  ) {
    category = 'Damaged Roads';
    priority = text.includes('accident') || text.includes('deep') || text.includes('highway') ? 'High' : 'Medium';
    priorityReason = 'Damaged carriageway creates vehicle and pedestrian safety risks.';
    suggestedAction = 'Install temporary hazard markers and schedule asphalt cold-mix repair crew.';
  } else if (
    text.includes('drain') ||
    text.includes('sewer') ||
    text.includes('clog') ||
    text.includes('flood') ||
    text.includes('waterlog')
  ) {
    category = 'Blocked Drains';
    priority = 'High';
    priorityReason = 'Blocked stormwater drainage causes localized flooding and sanitation hazards.';
    suggestedAction = 'Dispatch desilting jetting vehicle to clear inlet grate and downstream line.';
  } else if (
    text.includes('light') ||
    text.includes('lamp') ||
    text.includes('dark') ||
    text.includes('pole') ||
    text.includes('electric')
  ) {
    category = 'Streetlight Failures';
    priority = text.includes('school') || text.includes('station') || text.includes('highway') ? 'High' : 'Medium';
    priorityReason = 'Non-functional street lighting reduces nighttime pedestrian and traffic visibility.';
    suggestedAction = 'Dispatch electrical maintenance van to inspect feeder fuse and luminaire driver.';
  } else if (
    text.includes('garbage') ||
    text.includes('trash') ||
    text.includes('waste') ||
    text.includes('bin') ||
    text.includes('dump')
  ) {
    category = 'Garbage Accumulation';
    priority = text.includes('days') || text.includes('school') || text.includes('hospital') ? 'High' : 'Medium';
    priorityReason = 'Uncollected municipal waste creates hygiene, odor, and vector hazards in residential zones.';
    suggestedAction = 'Assign a sanitation inspection and compactor clearance team.';
  }

  const dept = CATEGORY_TO_DEPT[category];
  const db = getDb();
  const slaHours = db.slaConfig[priority];
  const trimmed = description.trim();
  const summary =
    trimmed.length > 110
      ? `${trimmed.slice(0, 107).trim()}...`
      : trimmed || `${category} reported by citizen for municipal action.`;

  return {
    category,
    departmentCode: dept.code,
    departmentName: dept.name,
    priority,
    priorityReason,
    summary,
    suggestedAction,
    estimatedSlaHours: slaHours,
    confidence: 86,
    mode: 'demo-fallback',
    notice: notice || 'Gemini API key unavailable — local triage fallback active.',
    reviewedByOfficial: false,
  };
}

export async function analyzeComplaintWithGemini(input: {
  description: string;
  categoryHint?: ComplaintCategory;
  address?: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<GeminiTriageAnalysis> {
  const ai = createGeminiClient();
  if (!ai) {
    return buildFallbackTriage(
      input.description,
      input.categoryHint,
      'Gemini API key not configured — running local demonstration triage mode.'
    );
  }

  const db = getDb();
  const promptText = `You are the Civic Connect Municipal Grievance Triage Engine.
Analyze this citizen complaint and classify it strictly into one of the five supported municipal categories:
1. "Garbage Accumulation" -> SANITATION ("Sanitation & Solid Waste Department")
2. "Damaged Roads" -> ROADS ("Roads & Public Works Department")
3. "Blocked Drains" -> DRAINAGE ("Storm Water & Drainage Department")
4. "Streetlight Failures" -> LIGHTING ("Street Lighting & Electrical Department")
5. "Water Supply Problems" -> WATER ("Water Supply & Hydraulics Department")

SLA Guidelines:
- Critical: ${db.slaConfig.Critical} hours (immediate safety hazard, burst water mains, accident-causing potholes, live electrical danger)
- High: ${db.slaConfig.High} hours (multi-day residential garbage, major drainage blockage, school/station outage)
- Medium: ${db.slaConfig.Medium} hours (localized pavement wear, single streetlight out, moderate debris)
- Low: ${db.slaConfig.Low} hours (minor cosmetic or routine maintenance)

Note: Your analysis is strictly advisory and must be reviewed by an authorized municipal official. Do NOT claim the complaint is resolved.

Citizen Description: "${input.description}"
Location Context: "${input.address || 'Not specified'}"
Citizen Selected Category Hint: "${input.categoryHint || 'None'}"`;

  const contentsParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (input.imageBase64 && input.imageMimeType) {
    contentsParts.push({
      inlineData: {
        mimeType: input.imageMimeType,
        data: input.imageBase64,
      },
    });
  }
  contentsParts.push({ text: promptText });

  try {
    const response = await withTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contentsParts.length === 1 ? promptText : { parts: contentsParts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                description:
                  'Must be exactly one of: Garbage Accumulation, Damaged Roads, Blocked Drains, Streetlight Failures, Water Supply Problems',
              },
              priority: {
                type: Type.STRING,
                description: 'Must be exactly one of: Low, Medium, High, Critical',
              },
              priorityReason: {
                type: Type.STRING,
                description: '1 concise sentence explaining why this priority was chosen.',
              },
              summary: {
                type: Type.STRING,
                description: 'Concise 1-sentence administrative summary of the civic problem.',
              },
              suggestedAction: {
                type: Type.STRING,
                description: 'Specific recommended operational action for the municipal field crew.',
              },
              confidence: {
                type: Type.INTEGER,
                description: 'Confidence score between 70 and 99.',
              },
            },
            required: ['category', 'priority', 'priorityReason', 'summary', 'suggestedAction', 'confidence'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      category?: string;
      priority?: string;
      priorityReason?: string;
      summary?: string;
      suggestedAction?: string;
      confidence?: number;
    };

    const validCategories: ComplaintCategory[] = [
      'Garbage Accumulation',
      'Damaged Roads',
      'Blocked Drains',
      'Streetlight Failures',
      'Water Supply Problems',
    ];
    const validPriorities: ComplaintPriority[] = ['Low', 'Medium', 'High', 'Critical'];

    const category = validCategories.includes(parsed.category as ComplaintCategory)
      ? (parsed.category as ComplaintCategory)
      : input.categoryHint || 'Garbage Accumulation';
    const priority = validPriorities.includes(parsed.priority as ComplaintPriority)
      ? (parsed.priority as ComplaintPriority)
      : 'High';

    const dept = CATEGORY_TO_DEPT[category];
    const estimatedSlaHours = db.slaConfig[priority];

    return {
      category,
      departmentCode: dept.code,
      departmentName: dept.name,
      priority,
      priorityReason:
        parsed.priorityReason || 'Priority derived from civic risk and service impact.',
      summary: parsed.summary || input.description.slice(0, 120),
      suggestedAction:
        parsed.suggestedAction || `Assign ${dept.name} inspection team to verify and resolve.`,
      estimatedSlaHours,
      confidence: Math.min(99, Math.max(70, Number(parsed.confidence) || 93)),
      mode: 'gemini-live',
      reviewedByOfficial: false,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unknown Gemini API error';
    return buildFallbackTriage(
      input.description,
      input.categoryHint,
      `Gemini API fallback engaged (${errMsg.slice(0, 120)}).`
    );
  }
}

export async function chatWithCivicAssistant(input: {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<{ reply: string; mode: 'gemini-live' | 'demo-fallback'; notice?: string }> {
  const db = getDb();

  // Build concise, privacy-safe application state snapshot for grounding
  const complaintDigest = db.complaints
    .slice(0, 20)
    .map(
      (c) =>
        `${c.complaintCode} | ${c.category} | Status: ${c.status} | Priority: ${c.priority} | Dept: ${c.departmentName} | Ward: ${c.location.ward} | Escalation Level: ${c.escalationLevel} | Deadline: ${c.deadlineAt} | Remarks: ${c.officialRemarks}`
    )
    .join('\n');

  const slaDigest = `Critical: ${db.slaConfig.Critical}h, High: ${db.slaConfig.High}h, Medium: ${db.slaConfig.Medium}h, Low: ${db.slaConfig.Low}h, Escalation Grace Period: ${db.slaConfig.escalationGraceHours}h`;

  const systemInstruction = `You are the Civic Connect Citizen Support Assistant ("Report. Track. Resolve. Escalate.").
Help citizens report municipal issues (Garbage Accumulation, Damaged Roads, Blocked Drains, Streetlight Failures, Water Supply Problems), explain the SLA & Automatic Escalation workflow, and answer status questions using ONLY the verified complaint records below.
Never invent complaint IDs or claim an unresolved issue is resolved. Keep answers clear, structured, helpful, and concise.

Current SLA Rules:
${slaDigest}

Escalation Hierarchy:
- Level 0: Assigned Department Field Officer
- Level 1: Department Head (triggered automatically when initial SLA deadline expires)
- Level 2: Municipal Commissioner (triggered automatically when Level 1 grace period expires)

Active Municipal Complaint Records (Privacy-Redacted):
${complaintDigest}`;

  const ai = createGeminiClient();
  if (!ai) {
    return buildFallbackChatResponse(input.message, 'Gemini API key unavailable — using local assistant fallback.');
  }

  try {
    const priorTurns = (input.history ?? [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Citizen' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const fullPrompt = priorTurns
      ? `Previous conversation:\n${priorTurns}\n\nCitizen: ${input.message}`
      : input.message;

    const response = await withTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: fullPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    const text = response.text?.trim();
    if (!text) {
      return buildFallbackChatResponse(input.message, 'Empty Gemini response — local fallback used.');
    }

    return { reply: text, mode: 'gemini-live' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gemini request failed';
    return buildFallbackChatResponse(input.message, `Gemini API fallback engaged (${msg.slice(0, 120)}).`);
  }
}

function buildFallbackChatResponse(
  message: string,
  notice: string
): { reply: string; mode: 'demo-fallback'; notice: string } {
  const db = getDb();
  const codeMatch = /CC-2026-\d+/i.exec(message);
  if (codeMatch) {
    const found = db.complaints.find(
      (c) => c.complaintCode.toUpperCase() === codeMatch[0].toUpperCase()
    );
    if (found) {
      return {
        reply: `${found.complaintCode} (${found.category}) is currently "${found.status.replace('_', ' ')}" under ${found.departmentName}. Priority: ${found.priority}, Escalation Level: ${found.escalationLevel}, Deadline: ${new Date(found.deadlineAt).toLocaleString()}. Latest official remark: "${found.officialRemarks}".`,
        mode: 'demo-fallback',
        notice,
      };
    }
    return {
      reply: `I could not find a complaint matching ${codeMatch[0].toUpperCase()}. Please verify the ID on the Track Complaint page.`,
      mode: 'demo-fallback',
      notice,
    };
  }

  const lower = message.toLowerCase();
  if (lower.includes('escalat') || lower.includes('sla') || lower.includes('deadline')) {
    return {
      reply: `Civic Connect enforces automatic SLA escalation: Critical issues have a ${db.slaConfig.Critical}h SLA, High ${db.slaConfig.High}h, Medium ${db.slaConfig.Medium}h, and Low ${db.slaConfig.Low}h. If an issue is not resolved by its deadline, it escalates automatically to Level 1 (Department Head), and after a ${db.slaConfig.escalationGraceHours}h grace period to Level 2 (Municipal Commissioner).`,
      mode: 'demo-fallback',
      notice,
    };
  }

  if (lower.includes('report') || lower.includes('submit') || lower.includes('how')) {
    return {
      reply: `To file a grievance: 1) Sign in to the Citizen Portal, 2) Open "Report Complaint", 3) Describe the problem and upload a clear photo with your GPS pin, 4) Run Gemini AI triage to auto-suggest the category, priority, and department, and 5) Submit to receive your unique tracking ID (CC-2026-XXXX).`,
      mode: 'demo-fallback',
      notice,
    };
  }

  return {
    reply: `I can help you check complaint status (for example, ask about "CC-2026-1002"), explain municipal SLA deadlines (${db.slaConfig.Critical}h–${db.slaConfig.Low}h), or guide you through reporting Garbage, Damaged Roads, Blocked Drains, Streetlights, or Water Supply issues.`,
    mode: 'demo-fallback',
    notice,
  };
}
