import type {
  ComparisonResult,
  CounterpartStyle,
  Message,
  ProvisionalFactItem,
  Scenario,
  SwitchSidesReply,
  Take,
  TakeawayResult,
} from '../types';
import {
  generateDemoComparison,
  generateDemoProvisionalBrief,
  generateDemoReply,
  generateDemoSwitchInsight,
  generateDemoTakeaway,
} from './demoEngine';

export interface ServerHealth {
  ok: boolean;
  geminiConfigured: boolean;
}

export async function fetchServerHealth(): Promise<ServerHealth> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, geminiConfigured: false };
    return (await res.json()) as ServerHealth;
  } catch {
    return { ok: false, geminiConfigured: false };
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`;
    const err = new Error(errMsg) as Error & { code?: string; status?: number };
    err.code = data?.code;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export async function requestCounterpartReply(params: {
  scenario: Scenario;
  history: Message[];
  playerMessage: string;
  style: CounterpartStyle;
  useDemoMode: boolean;
}): Promise<{
  reply: string;
  revealedConstraintIds: string[];
  source: 'gemini' | 'demo';
}> {
  if (params.useDemoMode) {
    await new Promise((r) => setTimeout(r, 220));
    const demo = generateDemoReply(
      params.scenario,
      params.history,
      params.playerMessage,
      params.style
    );
    return { ...demo, source: 'demo' };
  }

  const res = await postJson<{
    reply: string;
    revealedConstraintIds: string[];
  }>('/api/rehearse/reply', {
    scenario: params.scenario,
    history: params.history.map((m) => ({ role: m.role, text: m.text })),
    playerMessage: params.playerMessage,
    style: params.style,
  });

  return {
    reply: res.reply,
    revealedConstraintIds: res.revealedConstraintIds ?? [],
    source: 'gemini',
  };
}

export async function requestProvisionalBrief(params: {
  situationText: string;
  useDemoMode: boolean;
}): Promise<{
  title: string;
  counterpartName: string;
  openingMessage: string;
  goal: string;
  suppliedFacts: ProvisionalFactItem[];
  inventedDetails: ProvisionalFactItem[];
  counterpartConstraints: string[];
  starterChips: { id: string; label: string; text: string }[];
  comparisonChecks: { id: string; label: string; description: string }[];
  source: 'gemini' | 'demo';
}> {
  if (params.useDemoMode) {
    await new Promise((r) => setTimeout(r, 250));
    return {
      ...generateDemoProvisionalBrief(params.situationText),
      source: 'demo',
    };
  }

  const res = await postJson<{
    title: string;
    counterpartName: string;
    openingMessage: string;
    goal: string;
    suppliedFacts: string[];
    inventedDetails: string[];
    counterpartConstraints: string[];
    starterChips: { label: string; text: string }[];
    comparisonChecks: { id: string; label: string; description: string }[];
  }>('/api/rehearse/brief', { situationText: params.situationText });

  return {
    title: res.title,
    counterpartName: res.counterpartName,
    openingMessage: res.openingMessage,
    goal: res.goal,
    suppliedFacts: (res.suppliedFacts ?? []).map((text, i) => ({
      id: `sup-${i}-${Date.now()}`,
      text,
      kind: 'supplied',
    })),
    inventedDetails: (res.inventedDetails ?? []).map((text, i) => ({
      id: `inv-${i}-${Date.now()}`,
      text,
      kind: 'invented',
    })),
    counterpartConstraints: res.counterpartConstraints ?? [],
    starterChips: (res.starterChips ?? []).slice(0, 3).map((c, i) => ({
      id: `chip-${i}`,
      label: c.label,
      text: c.text,
    })),
    comparisonChecks: (res.comparisonChecks ?? []).slice(0, 3),
    source: 'gemini',
  };
}

export async function requestComparison(params: {
  scenario: Scenario;
  takeA: Take;
  takeB: Take;
  useDemoMode: boolean;
}): Promise<ComparisonResult> {
  if (params.useDemoMode) {
    await new Promise((r) => setTimeout(r, 200));
    return generateDemoComparison(params.scenario, params.takeA, params.takeB);
  }

  const res = await postJson<Omit<ComparisonResult, 'source'>>(
    '/api/rehearse/compare',
    {
      scenario: params.scenario,
      takeA: {
        label: params.takeA.label,
        messages: params.takeA.messages.map((m) => ({
          role: m.role,
          text: m.text,
        })),
      },
      takeB: {
        label: params.takeB.label,
        messages: params.takeB.messages.map((m) => ({
          role: m.role,
          text: m.text,
        })),
      },
    }
  );

  return { ...res, source: 'gemini' };
}

export async function requestSwitchSidesInsight(params: {
  scenario: Scenario;
  playerExactLine: string;
  userAsCounterpartReply: string;
  useDemoMode: boolean;
}): Promise<SwitchSidesReply> {
  if (params.useDemoMode) {
    await new Promise((r) => setTimeout(r, 200));
    return generateDemoSwitchInsight(
      params.scenario,
      params.playerExactLine,
      params.userAsCounterpartReply
    );
  }

  const res = await postJson<{
    observation: string;
    missingInfo: string[];
  }>('/api/rehearse/switch-insight', {
    scenario: params.scenario,
    playerExactLine: params.playerExactLine,
    userAsCounterpartReply: params.userAsCounterpartReply,
  });

  return {
    id: `switch-${Date.now()}`,
    counterpartReplyText: params.userAsCounterpartReply,
    observation: res.observation,
    missingInfo: res.missingInfo ?? [],
    source: 'gemini',
  };
}

export async function requestTakeaway(params: {
  scenario: Scenario;
  takes: Take[];
  useDemoMode: boolean;
}): Promise<TakeawayResult> {
  if (params.useDemoMode) {
    await new Promise((r) => setTimeout(r, 220));
    return generateDemoTakeaway(params.scenario, params.takes);
  }

  const res = await postJson<Omit<TakeawayResult, 'source'>>(
    '/api/rehearse/takeaway',
    {
      scenario: params.scenario,
      takes: params.takes.map((t) => ({
        label: t.label,
        messages: t.messages.map((m) => ({ role: m.role, text: m.text })),
      })),
    }
  );

  return { ...res, source: 'gemini' };
}
