import { useState } from 'react';
import { ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import type {
  CounterpartStyle,
  ParsedExcerptLine,
  ProvisionalFactItem,
  Scenario,
} from '../types';
import { BUILT_IN_SCENARIOS } from '../lib/scenarios';
import { requestProvisionalBrief } from '../lib/apiClient';
import { parseExcerpt } from '../lib/diffUtils';

interface ScenePickerPanelProps {
  activeScenarioId: string;
  counterpartStyle: CounterpartStyle;
  onSelectScenario: (scenario: Scenario) => void;
  onChangeStyle: (style: CounterpartStyle) => void;
  onClose: () => void;
}

export function ScenePickerPanel({
  activeScenarioId,
  counterpartStyle,
  onSelectScenario,
  onChangeStyle,
  onClose,
}: ScenePickerPanelProps) {
  return (
    <section
      aria-label="Choose a rehearsal scene"
      className="animate-settle rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] p-6 mb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#F2ECE1]/10">
        <div>
          <h2 className="font-display text-xl text-[#F2ECE1]">
            Choose a scene
          </h2>
          <p className="text-sm text-[#B8AEA0] mt-1">
            Start with The Saturday Move or pick one of six everyday conversations.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#8C8275] whitespace-nowrap">
              Counterpart style
            </span>
            <div
              role="group"
              aria-label="Counterpart style"
              className="inline-flex rounded-lg bg-[#141210] p-1 border border-[#F2ECE1]/10"
            >
              {(['rushed', 'talkative'] as CounterpartStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => onChangeStyle(style)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] ${
                    counterpartStyle === style
                      ? 'bg-[#2C2620] text-[#F2ECE1]'
                      : 'text-[#B8AEA0] hover:text-[#F2ECE1]'
                  }`}
                >
                  {style === 'rushed' ? 'Rushed' : 'Talkative'}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#B8AEA0] hover:text-[#F2ECE1] px-2 py-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] rounded"
          >
            Close
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
        {BUILT_IN_SCENARIOS.map((scene) => {
          const isSelected = scene.id === activeScenarioId;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => onSelectScenario(scene)}
              className={`group text-left rounded-lg p-4 transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] ${
                isSelected
                  ? 'bg-[#26211C] border-[#D99B52]/55'
                  : 'bg-[#171411] border-[#F2ECE1]/10 hover:border-[#F2ECE1]/24 hover:bg-[#201C18]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#8C8275]">
                <span>
                  {scene.category} · With {scene.counterpartName}
                </span>
                {isSelected && (
                  <span className="inline-flex items-center gap-1 text-[#D99B52] font-medium">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Active
                  </span>
                )}
              </div>
              <h3 className="font-display text-base text-[#F2ECE1] mt-1.5 leading-snug">
                {scene.title}
              </h3>
              <p className="text-xs text-[#B8AEA0] mt-1.5 leading-relaxed line-clamp-2">
                {scene.shortContext}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface UpcomingRehearsalPanelProps {
  useDemoMode: boolean;
  onStartCustomScenario: (scenario: Scenario) => void;
  onApiError: (message: string) => void;
}

export function UpcomingRehearsalPanel({
  useDemoMode,
  onStartCustomScenario,
  onApiError,
}: UpcomingRehearsalPanelProps) {
  const [situationText, setSituationText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<{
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
  } | null>(null);
  const [newConstraint, setNewConstraint] = useState('');

  async function handleGenerateBrief(e: React.FormEvent) {
    e.preventDefault();
    if (!situationText.trim()) return;
    setIsGenerating(true);
    try {
      const result = await requestProvisionalBrief({
        situationText,
        useDemoMode,
      });
      setDraft(result);
    } catch (err) {
      onApiError(err instanceof Error ? err.message : 'Failed to build brief.');
    } finally {
      setIsGenerating(false);
    }
  }

  function updateFact(kind: 'supplied' | 'invented', id: string, text: string) {
    if (!draft) return;
    const key = kind === 'supplied' ? 'suppliedFacts' : 'inventedDetails';
    setDraft({
      ...draft,
      [key]: draft[key].map((item) => (item.id === id ? { ...item, text } : item)),
    });
  }

  function removeFact(kind: 'supplied' | 'invented', id: string) {
    if (!draft) return;
    const key = kind === 'supplied' ? 'suppliedFacts' : 'inventedDetails';
    setDraft({
      ...draft,
      [key]: draft[key].filter((item) => item.id !== id),
    });
  }

  function handleLaunch() {
    if (!draft) return;
    const lockedFacts = [
      ...draft.suppliedFacts.map((f) => f.text.trim()).filter(Boolean),
      ...draft.inventedDetails.map((f) => f.text.trim()).filter(Boolean),
    ];

    const customScenario: Scenario = {
      id: `upcoming-${Date.now()}`,
      title: draft.title || 'Upcoming Conversation',
      category: 'Upcoming',
      counterpartName: draft.counterpartName.trim() || 'Alex',
      shortContext: draft.suppliedFacts.map((f) => f.text).join(' ').slice(0, 180),
      openingMessage:
        draft.openingMessage.trim() || "Thanks for making time to talk. What's on your mind?",
      sourceMode: 'upcoming',
      playerBrief: {
        facts: draft.suppliedFacts.map((f) => f.text).filter(Boolean),
        availability: 'Keep your real boundaries fixed during the rehearsal.',
        goal: draft.goal.trim() || 'Communicate clearly and check the other side’s constraints.',
      },
      counterpartConstraints: draft.counterpartConstraints
        .map((c) => c.trim())
        .filter(Boolean)
        .map((text, idx) => ({
          id: `custom-c-${idx}`,
          text,
          owner: 'counterpart' as const,
        })),
      lockedFacts,
      starterChips: draft.starterChips,
      comparisonChecks: draft.comparisonChecks,
    };

    onStartCustomScenario(customScenario);
  }

  return (
    <section
      aria-label="Rehearse something upcoming"
      className="animate-settle rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] p-6 mb-6"
    >
      <div className="max-w-3xl">
        <h2 className="font-display text-2xl text-[#F2ECE1]">
          Rehearse something upcoming
        </h2>
        <p className="text-sm text-[#B8AEA0] mt-1.5 leading-relaxed">
          Describe the situation in one or two sentences and what matters most to you. Use placeholders instead of real names if you prefer.
        </p>

        <form onSubmit={handleGenerateBrief} className="mt-4 space-y-3">
          <textarea
            value={situationText}
            onChange={(e) => setSituationText(e.target.value)}
            rows={3}
            placeholder="Example: I need to tell my manager I can't take on the Friday client report this week because I'm already covering two launches, and I want to protect the launch deadline."
            className="w-full rounded-lg border border-[#F2ECE1]/15 bg-[#141210] px-4 py-3 text-sm text-[#F2ECE1] placeholder:text-[#8C8275] focus:border-[#D99B52] focus:outline-none focus:ring-1 focus:ring-[#D99B52]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#8C8275]">
              {useDemoMode
                ? 'Offline demo mode · builds a local provisional template you can edit'
                : 'Separates your supplied facts from any invented details before you start'}
            </span>
            <button
              type="submit"
              disabled={!situationText.trim() || isGenerating}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D99B52] px-4 py-2 text-sm font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2ECE1]"
            >
              {isGenerating ? 'Preparing brief…' : 'Generate editable brief'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>

      {draft && (
        <div className="mt-6 pt-6 border-t border-[#F2ECE1]/10 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs text-[#B8AEA0]">Scene title</span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full rounded-lg border border-[#F2ECE1]/14 bg-[#141210] px-3 py-2 text-sm text-[#F2ECE1] focus:border-[#D99B52] focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#B8AEA0]">Counterpart alias</span>
              <input
                type="text"
                value={draft.counterpartName}
                onChange={(e) =>
                  setDraft({ ...draft, counterpartName: e.target.value })
                }
                className="w-full rounded-lg border border-[#F2ECE1]/14 bg-[#141210] px-3 py-2 text-sm text-[#F2ECE1] focus:border-[#D99B52] focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs text-[#B8AEA0]">Your stated goal</span>
            <input
              type="text"
              value={draft.goal}
              onChange={(e) => setDraft({ ...draft, goal: e.target.value })}
              className="w-full rounded-lg border border-[#F2ECE1]/14 bg-[#141210] px-3 py-2 text-sm text-[#F2ECE1] focus:border-[#D99B52] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs text-[#B8AEA0]">
              Opening line from {draft.counterpartName || 'Counterpart'}
            </span>
            <input
              type="text"
              value={draft.openingMessage}
              onChange={(e) =>
                setDraft({ ...draft, openingMessage: e.target.value })
              }
              className="w-full rounded-lg border border-[#F2ECE1]/14 bg-[#141210] px-3 py-2 text-sm text-[#F2ECE1] focus:border-[#D99B52] focus:outline-none"
            />
          </label>

          {/* Clear separation between supplied facts and invented details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-medium text-[#7EA088]">
                  Supplied facts (from your note)
                </h3>
                <p className="text-xs text-[#8C8275]">
                  Edit or remove any line before entering the café.
                </p>
              </div>
              {draft.suppliedFacts.map((item) => (
                <div key={item.id} className="flex items-start gap-2">
                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) =>
                      updateFact('supplied', item.id, e.target.value)
                    }
                    className="flex-1 rounded-md border border-[#7EA088]/30 bg-[#141210] px-3 py-2 text-sm text-[#F2ECE1] focus:border-[#7EA088] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeFact('supplied', item.id)}
                    aria-label="Remove supplied fact"
                    className="p-2 text-[#8C8275] hover:text-[#F2ECE1] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-medium text-[#D99B52]">
                  Invented details (provisional assumptions)
                </h3>
                <p className="text-xs text-[#8C8275]">
                  These were added to fill out the scene — edit or delete anything inaccurate.
                </p>
              </div>
              {draft.inventedDetails.map((item) => (
                <div key={item.id} className="flex items-start gap-2">
                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) =>
                      updateFact('invented', item.id, e.target.value)
                    }
                    className="flex-1 rounded-md border border-[#D99B52]/30 bg-[#141210] px-3 py-2 text-sm text-[#F2ECE1] focus:border-[#D99B52] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeFact('invented', item.id)}
                    aria-label="Remove invented detail"
                    className="p-2 text-[#8C8275] hover:text-[#F2ECE1] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newConstraint}
                  onChange={(e) => setNewConstraint(e.target.value)}
                  placeholder="Add a fixed constraint to lock across branches…"
                  className="flex-1 rounded-md border border-[#F2ECE1]/14 bg-[#141210] px-3 py-2 text-xs text-[#F2ECE1] placeholder:text-[#8C8275] focus:border-[#D99B52] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newConstraint.trim()) return;
                    setDraft({
                      ...draft,
                      inventedDetails: [
                        ...draft.inventedDetails,
                        {
                          id: `inv-add-${Date.now()}`,
                          text: newConstraint.trim(),
                          kind: 'invented',
                        },
                      ],
                    });
                    setNewConstraint('');
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-[#F2ECE1]/15 bg-[#24201C] px-3 py-2 text-xs text-[#F2ECE1] hover:bg-[#2F2A24] whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#F2ECE1]/10">
            <span className="text-xs text-[#8C8275]">
              Source: {draft.source === 'gemini' ? 'Provisional draft generated from your note' : 'Offline demo template'}
            </span>
            <button
              type="button"
              onClick={handleLaunch}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D99B52] px-5 py-2.5 text-sm font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2ECE1]"
            >
              Start rehearsal
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

interface PastExcerptPanelProps {
  onStartFromExcerpt: (
    scenario: Scenario,
    importedLines: ParsedExcerptLine[],
    revisitLineIndex: number
  ) => void;
}

const SAMPLE_EXCERPT = `Jordan: Are we still on for splitting the cottage cost?
Me: Yeah I think so, probably fine.
Jordan: Wait—what does probably fine mean? I have to put down the deposit tonight.
Me: Let me get back to you later.`;

export function PastExcerptPanel({ onStartFromExcerpt }: PastExcerptPanelProps) {
  const [rawText, setRawText] = useState('');
  const [parsedLines, setParsedLines] = useState<ParsedExcerptLine[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  function handleParse() {
    const lines = parseExcerpt(rawText);
    setParsedLines(lines);
    const firstYouIdx = lines.findIndex((l) => l.speaker === 'you');
    setSelectedIndex(firstYouIdx >= 0 ? firstYouIdx : lines.length > 0 ? 0 : null);
  }

  function handleStart() {
    if (parsedLines.length === 0 || selectedIndex === null) return;
    const otherSpeaker =
      parsedLines.find((l) => l.speaker === 'other')?.label ?? 'Other person';
    const openingLine =
      parsedLines.find((l) => l.speaker === 'other')?.text ??
      parsedLines[0].text;

    const scenario: Scenario = {
      id: `past-${Date.now()}`,
      title: 'Revisiting a past exchange',
      category: 'Past excerpt',
      counterpartName: otherSpeaker,
      shortContext:
        'Imported anonymized excerpt. Every new reply after your chosen branch point is visibly labeled as simulated.',
      openingMessage: openingLine,
      sourceMode: 'past',
      playerBrief: {
        facts: [
          'Original pasted lines stay frozen as imported history.',
          'Any new counterpart lines generated from here are simulated fiction.',
        ],
        availability: 'Keep real-world facts consistent when rewriting your line.',
        goal: 'Test an alternate phrasing at the selected line and compare how it changes clarity.',
      },
      counterpartConstraints: [
        {
          id: 'excerpt-context',
          text: 'Keep all facts already stated in the pasted excerpt fixed.',
          owner: 'shared',
        },
      ],
      lockedFacts: parsedLines
        .slice(0, Math.max(selectedIndex, 1))
        .map((l) => `${l.label} said: "${l.text}"`),
      starterChips: [
        {
          id: 'clear',
          label: 'Direct',
          text: 'Let me give you a clear answer instead of leaving it vague.',
        },
        {
          id: 'question',
          label: 'Clarify',
          text: "Before we lock this in, what's the exact deadline or constraint you're working around?",
        },
        {
          id: 'reset',
          label: 'Reset',
          text: "I realized I wasn't clear earlier—here is what I can actually commit to.",
        },
      ],
      comparisonChecks: [
        {
          id: 'clarity',
          label: 'Vague phrase replaced',
          description: 'Did the revised line state your meaning more plainly than the original?',
        },
        {
          id: 'constraint',
          label: 'Practical constraint checked',
          description: 'Did the revision account for deadlines or facts mentioned in the excerpt?',
        },
        {
          id: 'next_step',
          label: 'Concrete next step',
          description: 'Does the new wording leave a clearer next step?',
        },
      ],
    };

    onStartFromExcerpt(scenario, parsedLines, selectedIndex);
  }

  return (
    <section
      aria-label="Revisit a past conversation"
      className="animate-settle rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] p-6 mb-6"
    >
      <div className="max-w-3xl">
        <h2 className="font-display text-2xl text-[#F2ECE1]">
          Revisit a past conversation
        </h2>
        <p className="text-sm text-[#B8AEA0] mt-1.5 leading-relaxed">
          Paste a short excerpt using anonymized names (like “Alex” or “Jordan”). Pick any line you want to revisit, and Take Two will branch from there — labeling all newly generated replies as <span className="text-[#D99B52]">Simulated</span>.
        </p>

        <div className="mt-4 space-y-3">
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={5}
            placeholder={`Jordan: Are we still on for splitting the cottage cost?\nMe: Yeah I think so, probably fine.\nJordan: Wait—I have to put down the deposit tonight.`}
            className="w-full rounded-lg border border-[#F2ECE1]/15 bg-[#141210] px-4 py-3 text-sm text-[#F2ECE1] placeholder:text-[#8C8275] focus:border-[#D99B52] focus:outline-none focus:ring-1 focus:ring-[#D99B52]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_EXCERPT)}
              className="text-xs text-[#B8AEA0] hover:text-[#D99B52] underline underline-offset-4 transition-colors"
            >
              Load anonymized example
            </button>
            <button
              type="button"
              onClick={handleParse}
              disabled={!rawText.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2A241E] border border-[#F2ECE1]/15 px-4 py-2 text-sm font-medium text-[#F2ECE1] hover:bg-[#362F28] transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Choose line to revisit
            </button>
          </div>
        </div>
      </div>

      {parsedLines.length > 0 && (
        <div className="mt-6 pt-6 border-t border-[#F2ECE1]/10 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium text-[#F2ECE1]">
              Select the line where you want to try a second take
            </h3>
            <span className="text-xs text-[#8C8275]">
              Everything before it stays frozen as imported text
            </span>
          </div>

          <div className="space-y-2">
            {parsedLines.map((line, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`w-full text-left rounded-lg px-4 py-3 border transition-colors flex items-start justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] ${
                    isSelected
                      ? 'bg-[#28221C] border-[#D99B52]/70'
                      : 'bg-[#141210] border-[#F2ECE1]/10 hover:border-[#F2ECE1]/25'
                  }`}
                >
                  <div>
                    <div className="text-xs text-[#8C8275]">
                      {line.label} · Imported line {idx + 1}
                    </div>
                    <p className="text-sm text-[#F2ECE1] mt-0.5">{line.text}</p>
                  </div>
                  {isSelected && (
                    <span className="text-xs font-medium text-[#D99B52] whitespace-nowrap shrink-0 pt-1">
                      Branch here
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-3">
            <button
              type="button"
              onClick={handleStart}
              disabled={selectedIndex === null}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D99B52] px-5 py-2.5 text-sm font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Open branch from line {selectedIndex !== null ? selectedIndex + 1 : ''}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
