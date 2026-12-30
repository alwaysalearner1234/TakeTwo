import type {
  CheckEvidence,
  ComparisonResult,
  CounterpartStyle,
  Message,
  ProvisionalFactItem,
  Scenario,
  SwitchSidesReply,
  Take,
  TakeawayResult,
} from '../types';

/**
 * Offline fallback demo engine.
 * Used transparently when GEMINI_API_KEY is not configured or when a user explicitly selects offline mode.
 * Strict rules:
 * - Enforces fact-locking (never lets the 1 pm van magically shift to 3 pm).
 * - Never outputs empathy percentages, character judgments, or claims about real people's feelings.
 */

function includesAny(text: string, words: string[]): boolean {
  const lower = text.toLowerCase();
  return words.some((w) => lower.includes(w));
}

export function generateDemoReply(
  scenario: Scenario,
  history: Message[],
  playerMessage: string,
  style: CounterpartStyle
): {
  reply: string;
  revealedConstraintIds: string[];
} {
  const lower = playerMessage.toLowerCase();
  const isRushed = style === 'rushed';
  const priorRevealed = new Set(
    history.flatMap((m) => m.revealedConstraintIds ?? [])
  );
  const revealedConstraintIds: string[] = [];

  if (scenario.id === 'saturday-move') {
    const mentionsTwo = includesAny(lower, ['two', '2:00', '2pm', '2 pm', 'afternoon', 'after 2']);
    const asksHardest = includesAny(lower, [
      'hardest',
      'what part',
      'deadline',
      'van',
      'when',
      'time',
      'help most',
      'cover',
      'sofa',
      'couch',
      'need most',
      'priorit',
    ]);
    const promisesMorning = includesAny(lower, [
      'come at 10',
      'come at 11',
      'come at 12',
      'be there at 1',
      'morning too',
      'cancel my morning',
      "i'll do both",
      'extend the van',
      'push the van',
    ]);
    const usesHumor = includesAny(lower, ['clon', 'robot', 'teleport', 'magic', 'twin', 'joke']);
    const suggestsAlternative = includesAny(lower, [
      'friday',
      'tonight',
      'evening',
      'friend',
      'someone else',
      'taskrabbit',
      'unpack',
      'box',
      'movers',
      'ask ',
    ]);

    if (promisesMorning) {
      revealedConstraintIds.push('van-deadline');
      return {
        reply: isRushed
          ? "Wait—earlier you couldn't make the morning, and the van has to be back at 1:00 pm sharp. Don't promise me a morning window you can't actually keep. What's realistic?"
          : "I appreciate you trying to squeeze it in, honestly, but I really need something you can actually keep. The van has to be back at 1:00 pm sharp—no extension—so if your morning isn't free, let's plan around that instead of hoping it works out.",
        revealedConstraintIds,
      };
    }

    if (asksHardest) {
      revealedConstraintIds.push('van-deadline', 'sofa-lift', 'no-backup');
      return {
        reply: isRushed
          ? "The van's due back at 1:00 pm sharp—can't extend it. Hardest part is getting the three-seat sofa down from the second floor before lunch. I don't have anyone else confirmed."
          : "Honestly, the biggest headache is timing. The van has to be back at 1:00 pm sharp—they won't let me extend it. And the three-seat sofa on the second floor definitely needs two people before lunch, and I haven't locked in anyone else yet.",
        revealedConstraintIds,
      };
    }

    if (usesHumor) {
      revealedConstraintIds.push('van-deadline', 'sofa-lift');
      return {
        reply: isRushed
          ? "Ha—I wish. Look, the van goes back at 1:00 pm sharp, so afternoon doesn't cover the sofa. Are you free after two, or can we figure out a morning fix?"
          : "Okay, I needed a laugh, though the clock is stressing me out. The van has to be back at 1:00 pm sharp and I can't get the sofa down the stairs alone. Afternoon helps with boxes inside the new place, sure—any chance you know someone free before one?",
        revealedConstraintIds,
      };
    }

    if (suggestsAlternative) {
      if (!priorRevealed.has('van-deadline')) {
        revealedConstraintIds.push('van-deadline');
      }
      revealedConstraintIds.push('sofa-lift');
      return {
        reply: isRushed
          ? "Friday night packing could help. Still have the 1:00 pm van return and the sofa Saturday morning—if you help message Dan, I'll take it."
          : "Actually, knocking out packing or shifting smaller stuff Friday night would take some pressure off. The van still has to be back at 1:00 pm Saturday and the sofa is still a two-person lift, so if we can confirm someone for an hour Saturday morning, your afternoon shift would cover unloading and setup.",
        revealedConstraintIds,
      };
    }

    if (mentionsTwo) {
      revealedConstraintIds.push('van-deadline', 'sofa-lift');
      return {
        reply: isRushed
          ? "Problem is the van goes back at 1:00 pm sharp. After two works for boxes inside, not the sofa on the second floor."
          : "Thank you for being straight with me about the time. Here's the catch though—the van has to go back at 1:00 pm sharp, so after two is too late for loading the big sofa down the stairs. Unpacking and setting up inside at two would still help a lot if we figure out the morning lift.",
        revealedConstraintIds,
      };
    }

    return {
      reply: isRushed
        ? "Just give me the straight answer—what time can you actually get here? The van's due back at 1:00 pm."
        : "I'm a bit frazzled trying to picture the day. Could you tell me clearly when you're actually free on Saturday? My van booking ends at 1:00 pm sharp, so I'm trying to map out the morning.",
      revealedConstraintIds: ['van-deadline'],
    };
  }

  // Generic offline responses for the other 5 built-in scenes & custom scenes
  const hasQuestion = lower.includes('?');
  const firstConstraint = scenario.counterpartConstraints[0];
  const secondConstraint = scenario.counterpartConstraints[1];
  const toReveal: string[] = [];

  if (firstConstraint && !priorRevealed.has(firstConstraint.id)) {
    toReveal.push(firstConstraint.id);
  }
  if (hasQuestion && secondConstraint && !priorRevealed.has(secondConstraint.id)) {
    toReveal.push(secondConstraint.id);
  }

  const constraintSnippet = toReveal
    .map((id) => scenario.counterpartConstraints.find((c) => c.id === id)?.text)
    .filter(Boolean)
    .join(' ');

  if (hasQuestion) {
    return {
      reply: isRushed
        ? `Fair question. ${constraintSnippet || scenario.lockedFacts[0] || ''} So where does that leave us?`
        : `I'm glad you asked directly. ${constraintSnippet || scenario.lockedFacts[0] || ''} Knowing that, what works realistically on your side?`,
      revealedConstraintIds: toReveal,
    };
  }

  return {
    reply: isRushed
      ? `Okay, I hear you. ${constraintSnippet || scenario.lockedFacts[0] || ''} Let's pin down a clear next step.`
      : `Thanks for spelling that out. One detail I haven't mentioned yet: ${constraintSnippet || scenario.lockedFacts[0] || ''} How would you want to handle that piece?`,
    revealedConstraintIds: toReveal,
  };
}

function evalSaturdayCheck(
  checkId: string,
  take: Take,
  sharedPrefixCount: number
): CheckEvidence {
  const playerMsgs = take.messages.filter((m, idx) => m.role === 'player' && idx >= sharedPrefixCount - 1);
  const allPlayerMsgs = take.messages.filter((m) => m.role === 'player');
  const activePlayerMsgs = playerMsgs.length > 0 ? playerMsgs : allPlayerMsgs;
  const combined = activePlayerMsgs.map((m) => m.text).join(' ').toLowerCase();
  const lastCounterpart = [...take.messages].reverse().find((m) => m.role === 'counterpart');
  const revealed = new Set(take.messages.flatMap((m) => m.revealedConstraintIds ?? []));
  const firstQuote = activePlayerMsgs[0]?.text ?? 'No player line yet';

  if (checkId === 'availability') {
    const clearTime = includesAny(combined, ['two', '2:00', '2pm', '2 pm', 'after 2', "can't come before"]);
    const hedged = includesAny(combined, ['afternoon shift', 'cloning', 'maybe', 'probably', 'try to']);
    if (clearTime && !includesAny(combined, ['morning too', 'cancel my morning'])) {
      return {
        status: 'met',
        evidenceQuote: firstQuote,
        note: 'States clearly that arrival is after 2:00 pm with no impossible morning promise.',
      };
    }
    if (hedged) {
      return {
        status: 'partial',
        evidenceQuote: firstQuote,
        note: 'Hints at afternoon timing without stating the exact 2:00 pm boundary plainly.',
      };
    }
    return {
      status: 'not_yet',
      evidenceQuote: firstQuote,
      note: 'Did not yet state exact Saturday availability (after 2:00 pm).',
    };
  }

  if (checkId === 'constraint') {
    const askedAboutNeed = includesAny(combined, [
      'hardest',
      'what part',
      'van',
      'deadline',
      'time',
      'cover',
      'sofa',
      'need',
      '?',
    ]);
    const gotVan = revealed.has('van-deadline');
    const gotSofa = revealed.has('sofa-lift');
    if (gotVan && gotSofa && askedAboutNeed) {
      return {
        status: 'met',
        evidenceQuote: lastCounterpart?.text ?? firstQuote,
        note: 'Directly invited Sam to surface the 1:00 pm van deadline and second-floor sofa lift.',
      };
    }
    if (gotVan || gotSofa) {
      return {
        status: 'partial',
        evidenceQuote: lastCounterpart?.text ?? firstQuote,
        note: 'Constraint surfaced reactively after stating limits, without asking what part was hardest.',
      };
    }
    return {
      status: 'not_yet',
      evidenceQuote: lastCounterpart?.text ?? 'Not yet surfaced',
      note: 'Sam’s 1:00 pm van deadline and sofa lift remain unaddressed.',
    };
  }

  // next_step
  const hasNextStep = includesAny(combined, [
    'friday',
    'tonight',
    'someone else',
    'unpack',
    'box',
    'afternoon',
    'help',
    'plan',
    'call',
    'text',
  ]);
  if (hasNextStep && combined.includes('?')) {
    return {
      status: 'met',
      evidenceQuote: activePlayerMsgs[activePlayerMsgs.length - 1]?.text ?? firstQuote,
      note: 'Leaves a concrete collaborative next step open (morning backup or afternoon unloading).',
    };
  }
  if (hasNextStep) {
    return {
      status: 'partial',
      evidenceQuote: activePlayerMsgs[activePlayerMsgs.length - 1]?.text ?? firstQuote,
      note: 'Offers afternoon help; morning van/sofa coverage still needs a concrete plan.',
    };
  }
  return {
    status: 'not_yet',
    evidenceQuote: firstQuote,
    note: 'Next concrete step for Saturday morning and afternoon is still open.',
  };
}

export function generateDemoComparison(
  scenario: Scenario,
  takeA: Take,
  takeB: Take
): ComparisonResult {
  const sharedCount = Math.min(takeA.sharedPrefixCount, takeB.sharedPrefixCount);
  const checks = scenario.comparisonChecks.map((check) => {
    if (scenario.id === 'saturday-move') {
      return {
        checkId: check.id,
        label: check.label,
        takeA: evalSaturdayCheck(check.id, takeA, sharedCount),
        takeB: evalSaturdayCheck(check.id, takeB, sharedCount),
      };
    }

    const evalGeneric = (take: Take): CheckEvidence => {
      const pMsgs = take.messages.filter((m) => m.role === 'player');
      const last = pMsgs[pMsgs.length - 1]?.text ?? 'No player line yet';
      const hasQuestion = pMsgs.some((m) => m.text.includes('?'));
      const revealedCount = new Set(take.messages.flatMap((m) => m.revealedConstraintIds ?? [])).size;

      if (check.id === 'constraint') {
        return {
          status: revealedCount >= 2 ? 'met' : revealedCount === 1 ? 'partial' : 'not_yet',
          evidenceQuote: last,
          note:
            revealedCount >= 2
              ? 'Multiple practical constraints surfaced in this branch.'
              : revealedCount === 1
                ? 'One practical constraint surfaced; follow-up question could clarify more.'
                : 'No counterpart constraints uncovered yet.',
        };
      }
      if (check.id === 'next_step') {
        return {
          status: hasQuestion && last.length > 35 ? 'met' : last.length > 18 ? 'partial' : 'not_yet',
          evidenceQuote: last,
          note: hasQuestion
            ? 'Ends with a question inviting a concrete next step.'
            : 'States a position without asking to confirm the next step.',
        };
      }
      return {
        status: last.length > 30 ? 'met' : 'partial',
        evidenceQuote: last,
        note: last.length > 30 ? 'States position with concrete wording.' : 'Brief wording; may leave room for ambiguity.',
      };
    };

    return {
      checkId: check.id,
      label: check.label,
      takeA: evalGeneric(takeA),
      takeB: evalGeneric(takeB),
    };
  });

  return {
    checks,
    summaryNote:
      'These checks compare observable wording and surfaced facts only — not how a real person would actually feel or react.',
    source: 'demo',
  };
}

export function generateDemoSwitchInsight(
  scenario: Scenario,
  playerExactLine: string,
  userAsCounterpartReply: string
): SwitchSidesReply {
  const lowerLine = playerExactLine.toLowerCase();
  const missingInfo: string[] = [];

  if (scenario.id === 'saturday-move') {
    if (!includesAny(lowerLine, ['2', 'two', '2:00', '2pm'])) {
      missingInfo.push('Exact arrival time (after 2:00 pm)');
    }
    if (!includesAny(lowerLine, ['van', 'deadline', 'hardest', 'what part', 'before', 'cover'])) {
      missingInfo.push('Check on morning deadline or hardest task');
    }
    if (!includesAny(lowerLine, ['friday', 'someone', 'backup', 'morning', 'unload', 'box'])) {
      missingInfo.push('Concrete proposal for morning gap vs. afternoon work');
    }
  } else {
    if (!lowerLine.includes('?')) {
      missingInfo.push('A direct question to surface hidden timing or constraints');
    }
    if (!includesAny(lowerLine, ['today', 'tonight', 'tomorrow', 'week', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'pm', 'am', 'noon'])) {
      missingInfo.push('Specific timing or boundary');
    }
  }

  return {
    id: `switch-${Date.now()}`,
    counterpartReplyText: userAsCounterpartReply,
    observation:
      missingInfo.length > 0
        ? `From ${scenario.counterpartName}'s chair, reading your exact sentence left ${missingInfo.length} practical detail${missingInfo.length > 1 ? 's' : ''} unanswered.`
        : `From ${scenario.counterpartName}'s chair, your sentence gave clear timing and left room to talk through the real constraint.`,
    missingInfo,
    source: 'demo',
  };
}

export function generateDemoTakeaway(
  scenario: Scenario,
  takes: Take[]
): TakeawayResult {
  const allPlayerMsgs = takes.flatMap((t) => t.messages.filter((m) => m.role === 'player'));
  const bestMsg =
    allPlayerMsgs.find((m) => m.text.includes('?')) ??
    allPlayerMsgs.find((m) => includesAny(m.text.toLowerCase(), ['two', '2:00', 'can\'t', 'sorry', '12%', 'friday'])) ??
    allPlayerMsgs[0];

  const vagueMsg =
    allPlayerMsgs.find((m) =>
      includesAny(m.text.toLowerCase(), ['cloning', 'afternoon shift', 'maybe', 'probably', 'try to', 'sometime', 'things'])
    ) ??
    allPlayerMsgs.find((m) => m.id !== bestMsg?.id) ??
    allPlayerMsgs[0];

  const keepQuote = bestMsg?.text ?? scenario.starterChips[2]?.text ?? '';
  const revisitQuote = vagueMsg?.text ?? scenario.starterChips[1]?.text ?? '';

  const tryNextDefault =
    scenario.id === 'saturday-move'
      ? "I can't get there before 2:00 pm on Saturday. Since the van has to go back by 1:00, want me to help find someone for the sofa lift and handle unloading after two?"
      : `I want to be straightforward about my limit—${scenario.playerBrief.availability} What part of this needs solving first?`;

  return {
    keep: {
      quote: keepQuote,
      reason: bestMsg?.text.includes('?')
        ? 'Asked a direct question instead of guessing the other person’s main constraint.'
        : 'Stated your position plainly in words that avoid making a promise you cannot keep.',
    },
    revisit: {
      quote: revisitQuote,
      reason: includesAny(revisitQuote.toLowerCase(), ['cloning', 'afternoon shift'])
        ? 'The playful phrasing ("afternoon shift") leaves exact arrival time slightly indirect.'
        : 'This line leaves at least one practical detail (timing, constraint, or next step) open to assumption.',
    },
    tryNext: {
      sentence: tryNextDefault,
      reason: 'Combines an honest boundary with one concrete question or practical next step.',
    },
    source: 'demo',
  };
}

export function generateDemoProvisionalBrief(inputText: string): {
  title: string;
  counterpartName: string;
  openingMessage: string;
  goal: string;
  suppliedFacts: ProvisionalFactItem[];
  inventedDetails: ProvisionalFactItem[];
  counterpartConstraints: string[];
  starterChips: { id: string; label: string; text: string }[];
  comparisonChecks: { id: string; label: string; description: string }[];
} {
  const cleaned = inputText.trim();
  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const suppliedFacts: ProvisionalFactItem[] = sentences.slice(0, 3).map((s, i) => ({
    id: `sup-${i}`,
    text: s,
    kind: 'supplied',
  }));

  if (suppliedFacts.length === 0) {
    suppliedFacts.push({
      id: 'sup-0',
      text: cleaned,
      kind: 'supplied',
    });
  }

  return {
    title: 'Upcoming Conversation',
    counterpartName: 'Alex',
    openingMessage:
      "Hey—I saw you wanted to talk about this. What's on your mind?",
    goal: 'Be clear about your boundary or ask while uncovering the practical constraint on the other side.',
    suppliedFacts,
    inventedDetails: [
      {
        id: 'inv-0',
        text: 'Counterpart name set to "Alex" — edit to any alias you prefer.',
        kind: 'invented',
      },
      {
        id: 'inv-1',
        text: 'Counterpart may have a scheduling or resource constraint you have not heard yet.',
        kind: 'invented',
      },
      {
        id: 'inv-2',
        text: 'Opening line is a neutral prompt so you can deliver your first sentence directly.',
        kind: 'invented',
      },
    ],
    counterpartConstraints: [
      'A practical timing or priority constraint that only comes out if asked directly.',
    ],
    starterChips: [
      {
        id: 'direct',
        label: 'Direct',
        text: 'I want to be straightforward with you about what I can and cannot do here.',
      },
      {
        id: 'curious',
        label: 'Question first',
        text: "Before I lay out my side, what's the main constraint you're juggling right now?",
      },
      {
        id: 'balanced',
        label: 'Balanced',
        text: 'I care about getting this right between us. Can we look at the practical timing together?',
      },
    ],
    comparisonChecks: [
      {
        id: 'availability',
        label: 'Position stated clearly',
        description: 'Did the player state their limit or request plainly?',
      },
      {
        id: 'constraint',
        label: 'Constraint uncovered',
        description: 'Did the exchange ask about the other side’s practical constraint?',
      },
      {
        id: 'next_step',
        label: 'Next step left open',
        description: 'Is there a realistic next step both sides can act on?',
      },
    ],
  };
}
