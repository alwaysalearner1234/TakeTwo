export type EntryMode = 'scenes' | 'upcoming' | 'past';
export type CounterpartStyle = 'rushed' | 'talkative';
export type WorkspaceView = 'rehearse' | 'compare' | 'switch' | 'takeaway';

export interface StarterChip {
  id: string;
  label: string;
  text: string;
}

export interface ComparisonCheck {
  id: string;
  label: string;
  description: string;
}

export interface LockedConstraint {
  id: string;
  text: string;
  owner: 'counterpart' | 'player' | 'shared';
}

export interface ProvisionalFactItem {
  id: string;
  text: string;
  kind: 'supplied' | 'invented';
}

export interface Scenario {
  id: string;
  title: string;
  category: string;
  counterpartName: string;
  shortContext: string;
  openingMessage: string;
  isFeatured?: boolean;
  sourceMode: 'scene' | 'upcoming' | 'past';
  playerBrief: {
    facts: string[];
    availability: string;
    goal: string;
  };
  counterpartConstraints: LockedConstraint[];
  lockedFacts: string[];
  starterChips: StarterChip[];
  comparisonChecks: ComparisonCheck[];
  switchPromptSuggestions?: string[];
}

export interface Message {
  id: string;
  role: 'player' | 'counterpart';
  text: string;
  timestamp: number;
  isSimulated?: boolean;
  isImported?: boolean;
  revealedConstraintIds?: string[];
  source?: 'gemini' | 'demo' | 'user';
}

export interface Take {
  id: string;
  label: string;
  parentTakeId?: string;
  sharedPrefixCount: number;
  messages: Message[];
  createdAt: number;
}

export type EvidenceStatus = 'met' | 'partial' | 'not_yet';

export interface CheckEvidence {
  status: EvidenceStatus;
  evidenceQuote: string;
  note: string;
}

export interface ComparisonResult {
  checks: {
    checkId: string;
    label: string;
    takeA: CheckEvidence;
    takeB: CheckEvidence;
  }[];
  summaryNote: string;
  source: 'gemini' | 'demo';
}

export interface TakeawayResult {
  keep: {
    quote: string;
    reason: string;
  };
  revisit: {
    quote: string;
    reason: string;
  };
  tryNext: {
    sentence: string;
    reason: string;
  };
  source: 'gemini' | 'demo';
}

export interface SwitchSidesReply {
  id: string;
  counterpartReplyText: string;
  observation: string;
  missingInfo: string[];
  source: 'gemini' | 'demo';
}

export interface ParsedExcerptLine {
  id: string;
  speaker: 'you' | 'other';
  label: string;
  text: string;
}
