import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Columns2,
  GitBranch,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react';
import type {
  CounterpartStyle,
  EntryMode,
  Message,
  ParsedExcerptLine,
  Scenario,
  Take,
  WorkspaceView,
} from './types';
import { SATURDAY_MOVE_SCENARIO } from './lib/scenarios';
import { fetchServerHealth, requestCounterpartReply } from './lib/apiClient';
import { CafeStage } from './components/CafeStage';
import {
  PastExcerptPanel,
  ScenePickerPanel,
  UpcomingRehearsalPanel,
} from './components/EntryDrawers';
import { ComparisonView } from './components/ComparisonView';
import { SwitchSidesView } from './components/SwitchSidesView';
import { TakeawayView } from './components/TakeawayView';

// Minimal typing for optional browser SpeechRecognition API
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function createInitialTake(scenario: Scenario): Take {
  return {
    id: `take-1-${Date.now()}`,
    label: 'Take 1',
    sharedPrefixCount: 1,
    createdAt: Date.now(),
    messages: [
      {
        id: `open-${Date.now()}`,
        role: 'counterpart',
        text: scenario.openingMessage,
        timestamp: Date.now(),
        isSimulated: false,
        source: 'user',
      },
    ],
  };
}

export default function App() {
  // Server capability state (checked silently on mount)
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [manualDemoMode, setManualDemoMode] = useState(false);

  // Entry & workspace state (all session-only in React memory)
  const [entryMode, setEntryMode] = useState<EntryMode>('scenes');
  const [showEntryPanel, setShowEntryPanel] = useState(false);
  const [scenario, setScenario] = useState<Scenario>(SATURDAY_MOVE_SCENARIO);
  const [counterpartStyle, setCounterpartStyle] = useState<CounterpartStyle>('talkative');
  const [takes, setTakes] = useState<Take[]>(() => [
    createInitialTake(SATURDAY_MOVE_SCENARIO),
  ]);
  const [activeTakeId, setActiveTakeId] = useState<string>(() => '');
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('rehearse');

  // UI preferences & collapsible sections
  const [briefOpen, setBriefOpen] = useState(true);
  const [lockedFactsOpen, setLockedFactsOpen] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [sessionClearedNotice, setSessionClearedNotice] = useState(false);

  // Active composer & reply state
  const [composerText, setComposerText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [switchTargetLine, setSwitchTargetLine] = useState<string>('');
  const [rewritingFromMessageId, setRewritingFromMessageId] = useState<string | null>(null);

  // Optional push-to-talk dictation state (never requests mic until clicked)
  const [isListening, setIsListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  // Use demo mode transparently when server has no Gemini API key OR user toggled offline demo
  const useDemoMode = geminiConfigured === false || manualDemoMode;

  // Resolve active take safely
  const activeTake = useMemo(() => {
    return takes.find((t) => t.id === activeTakeId) ?? takes[0];
  }, [takes, activeTakeId]);

  useEffect(() => {
    if (!activeTakeId && takes[0]) {
      setActiveTakeId(takes[0].id);
    }
  }, [takes, activeTakeId]);

  useEffect(() => {
    let active = true;
    fetchServerHealth().then((health) => {
      if (!active) return;
      setGeminiConfigured(health.geminiConfigured);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [activeTake?.messages.length, workspaceView, reduceMotion]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  // Load any new scenario cleanly
  function startScenario(newScenario: Scenario, customInitialTake?: Take) {
    const initialTake = customInitialTake ?? createInitialTake(newScenario);
    setScenario(newScenario);
    setTakes([initialTake]);
    setActiveTakeId(initialTake.id);
    setWorkspaceView('rehearse');
    setShowEntryPanel(false);
    setEntryMode(
      newScenario.sourceMode === 'upcoming'
        ? 'upcoming'
        : newScenario.sourceMode === 'past'
          ? 'past'
          : 'scenes'
    );
    setComposerText('');
    setRewritingFromMessageId(null);
    setApiError(null);
    setBriefOpen(true);
    setSessionClearedNotice(false);
  }

  function handleStartFromExcerpt(
    excerptScenario: Scenario,
    importedLines: ParsedExcerptLine[],
    revisitLineIndex: number
  ) {
    const frozenLines = importedLines.slice(0, revisitLineIndex);
    const revisitedLine = importedLines[revisitLineIndex];

    const frozenMessages: Message[] = frozenLines.map((line, i) => ({
      id: `imp-${i}-${Date.now()}`,
      role: line.speaker === 'you' ? 'player' : 'counterpart',
      text: line.text,
      timestamp: Date.now() - (frozenLines.length - i) * 1000,
      isImported: true,
      source: 'user',
    }));

    const take1Messages: Message[] = [...frozenMessages];
    if (revisitedLine) {
      take1Messages.push({
        id: `orig-line-${Date.now()}`,
        role: revisitedLine.speaker === 'you' ? 'player' : 'counterpart',
        text: revisitedLine.text,
        timestamp: Date.now(),
        isImported: true,
        source: 'user',
      });
    }

    const initialTake: Take = {
      id: `take-1-${Date.now()}`,
      label: 'Original',
      sharedPrefixCount: frozenMessages.length,
      createdAt: Date.now(),
      messages: take1Messages,
    };

    startScenario(excerptScenario, initialTake);
  }

  // Send player message inside the active take
  async function handleSendMessage(textOverride?: string) {
    const text = (textOverride ?? composerText).trim();
    if (!text || !activeTake || isSending) return;

    setApiError(null);
    setSessionClearedNotice(false);
    setMicNote(null);

    const playerMsg: Message = {
      id: `player-${Date.now()}`,
      role: 'player',
      text,
      timestamp: Date.now(),
      isSimulated: false,
      source: 'user',
    };

    const targetTakeId = activeTake.id;
    const historyBeforeReply = [...activeTake.messages, playerMsg];

    setTakes((prev) =>
      prev.map((t) =>
        t.id === targetTakeId ? { ...t, messages: historyBeforeReply } : t
      )
    );
    setComposerText('');
    setRewritingFromMessageId(null);
    setIsSending(true);

    try {
      const response = await requestCounterpartReply({
        scenario,
        history: activeTake.messages,
        playerMessage: text,
        style: counterpartStyle,
        useDemoMode,
      });

      const counterpartMsg: Message = {
        id: `cp-${Date.now()}`,
        role: 'counterpart',
        text: response.reply,
        timestamp: Date.now(),
        isSimulated: true,
        revealedConstraintIds: response.revealedConstraintIds,
        source: response.source,
      };

      setTakes((prev) =>
        prev.map((t) =>
          t.id === targetTakeId
            ? { ...t, messages: [...t.messages, counterpartMsg] }
            : t
        )
      );
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not generate a response right now.'
      );
    } finally {
      setIsSending(false);
    }
  }

  // Core mechanic: "Take two" — freeze shared history before a player message and create a sibling branch
  function handleTakeTwoFromMessage(
    sourceTake: Take,
    messageIndex: number,
    prefillText?: string
  ) {
    const frozenPrefix = sourceTake.messages.slice(0, messageIndex);
    const nextNumber = takes.length + 1;
    const newTake: Take = {
      id: `take-${nextNumber}-${Date.now()}`,
      label: `Take ${nextNumber}`,
      parentTakeId: sourceTake.id,
      sharedPrefixCount: frozenPrefix.length,
      messages: frozenPrefix.map((m) => ({ ...m })),
      createdAt: Date.now(),
    };

    setTakes((prev) => [...prev, newTake]);
    setActiveTakeId(newTake.id);
    setWorkspaceView('rehearse');
    setComposerText(prefillText ?? '');
    setRewritingFromMessageId(sourceTake.messages[messageIndex]?.id ?? null);
    setApiError(null);
    setTimeout(() => {
      composerRef.current?.focus();
    }, 60);
  }

  function handleStartTakeTwoFromTake(take: Take) {
    const firstPlayerIdx = take.messages.findIndex(
      (m, idx) => m.role === 'player' && idx >= take.sharedPrefixCount
    );
    const fallbackIdx = take.messages.findIndex((m) => m.role === 'player');
    const branchIdx =
      firstPlayerIdx >= 0
        ? firstPlayerIdx
        : fallbackIdx >= 0
          ? fallbackIdx
          : take.messages.length;
    handleTakeTwoFromMessage(take, branchIdx);
  }

  // Core signature mechanic: "Switch Sides"
  function handleOpenSwitchSides(line?: string) {
    if (!activeTake) return;
    const fallbackPlayerMsg = [...activeTake.messages]
      .reverse()
      .find((m) => m.role === 'player');
    const chosenLine = line ?? fallbackPlayerMsg?.text ?? '';
    if (!chosenLine) return;
    setSwitchTargetLine(chosenLine);
    setWorkspaceView('switch');
  }

  function handleReturnAndRewrite(originalLine: string) {
    if (!activeTake) return;
    const idx = activeTake.messages.findIndex(
      (m) => m.role === 'player' && m.text === originalLine
    );
    const targetIdx = idx >= 0 ? idx : Math.max(activeTake.messages.length - 1, 1);
    handleTakeTwoFromMessage(activeTake, targetIdx, originalLine);
  }

  function handleRehearseTakeawaySentence(sentence: string) {
    if (!activeTake) return;
    const firstPlayerIdx = activeTake.messages.findIndex((m) => m.role === 'player');
    const branchIdx = firstPlayerIdx >= 0 ? firstPlayerIdx : activeTake.messages.length;
    handleTakeTwoFromMessage(activeTake, branchIdx, sentence);
  }

  // End & Clear — wipes all session dialogue completely
  function handleEndAndClear() {
    recognitionRef.current?.stop();
    setIsListening(false);
    const freshTake = createInitialTake(SATURDAY_MOVE_SCENARIO);
    setScenario(SATURDAY_MOVE_SCENARIO);
    setTakes([freshTake]);
    setActiveTakeId(freshTake.id);
    setEntryMode('scenes');
    setShowEntryPanel(false);
    setWorkspaceView('rehearse');
    setComposerText('');
    setRewritingFromMessageId(null);
    setSwitchTargetLine('');
    setApiError(null);
    setMicNote(null);
    setConfirmClearOpen(false);
    setSessionClearedNotice(true);
    setTimeout(() => setSessionClearedNotice(false), 3800);
  }

  // Optional push-to-talk microphone input (editable transcript, never auto-sends)
  function handleToggleMic() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicNote(
        'Voice dictation is not supported in this browser. Type your line directly instead.'
      );
      return;
    }

    setMicNote(null);
    try {
      const recognition = new Ctor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      const baseText = composerText.trim();

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        const combined = [baseText, transcript.trim()].filter(Boolean).join(' ');
        setComposerText(combined);
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setMicNote('Microphone permission was declined. You can continue typing normally.');
        } else {
          setMicNote('Voice input stopped. Review or edit your text before sending.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setMicNote('Could not start microphone in this browser.');
    }
  }

  function handleEntryNavClick(mode: EntryMode) {
    if (entryMode === mode && showEntryPanel) {
      setShowEntryPanel(false);
    } else {
      setEntryMode(mode);
      setShowEntryPanel(true);
      setWorkspaceView('rehearse');
    }
  }

  const lastPlayerMsg = activeTake
    ? [...activeTake.messages].reverse().find((m) => m.role === 'player')
    : undefined;

  const hasSentInActiveTake = Boolean(
    activeTake &&
      activeTake.messages.some(
        (m, idx) => m.role === 'player' && idx >= activeTake.sharedPrefixCount
      )
  );

  // Show starter chips right before player replies in the active take (or right after clicking Take Two!)
  const showStarterChips =
    workspaceView === 'rehearse' &&
    !hasSentInActiveTake &&
    scenario.starterChips.length > 0;

  return (
    <div
      className={`min-h-screen bg-[#141210] text-[#F2ECE1] flex flex-col ${
        reduceMotion ? 'reduce-motion' : ''
      }`}
    >
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-[#F2ECE1]/10 bg-[#141210]/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setShowEntryPanel(false);
              setWorkspaceView('rehearse');
            }}
            className="font-display text-xl font-semibold tracking-tight text-[#F2ECE1] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] rounded"
          >
            Take Two
          </button>

          {/* Zone 2: Three Entry Points (concise single-line navigation links) */}
          <nav
            aria-label="Entry points"
            className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar"
          >
            {[
              { id: 'scenes' as EntryMode, label: 'Try a Scene' },
              { id: 'upcoming' as EntryMode, label: 'Upcoming' },
              { id: 'past' as EntryMode, label: 'Past Excerpt' },
            ].map((item) => {
              const active = entryMode === item.id && showEntryPanel;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleEntryNavClick(item.id)}
                  className={`text-sm transition-colors whitespace-nowrap shrink-0 py-1 border-b focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] rounded-sm ${
                    active
                      ? 'text-[#D99B52] border-[#D99B52] font-medium'
                      : 'text-[#B8AEA0] border-transparent hover:text-[#F2ECE1]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary privacy action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2ECE1]/18 bg-[#1E1A16] px-3.5 py-2 text-xs font-medium text-[#F2ECE1] hover:bg-[#2A241E] hover:border-[#F2ECE1]/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#D99B52]" aria-hidden="true" />
              End &amp; Clear
            </button>
          </div>
        </div>

        {/* Inline privacy confirm bar when End & Clear is clicked */}
        {confirmClearOpen && (
          <div className="border-t border-[#D99B52]/30 bg-[#1C1814]">
            <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[#E8DFD1]">
                Wipe all takes, messages, and notes from this browser session? This cannot be undone.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="rounded-md px-3 py-1.5 text-[#B8AEA0] hover:text-[#F2ECE1] transition-colors whitespace-nowrap"
                >
                  Keep practicing
                </button>
                <button
                  type="button"
                  onClick={handleEndAndClear}
                  className="rounded-md bg-[#D99B52] px-3.5 py-1.5 font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors whitespace-nowrap"
                >
                  Clear session now
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace */}
      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {/* Honest Framing Banner (quiet, unboxed editorial strip) */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-5 mb-6 border-b border-[#F2ECE1]/10 text-xs text-[#B8AEA0]">
          <p className="leading-relaxed max-w-3xl">
            Every branch is a plausible fictional rehearsal — Take Two cannot know another person’s real thoughts or predict how they will behave. Transcripts stay in browser memory only.
          </p>

          <div className="flex items-center gap-4 shrink-0">
            <span className="text-[#8C8275] whitespace-nowrap">
              {useDemoMode
                ? 'Offline demo mode · scripted locally'
                : geminiConfigured === true
                  ? 'Live rehearsal model'
                  : 'Checking rehearsal service…'}
            </span>

            {geminiConfigured && manualDemoMode && (
              <button
                type="button"
                onClick={() => setManualDemoMode(false)}
                className="text-[#D99B52] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Use live model
              </button>
            )}

            <button
              type="button"
              onClick={() => setReduceMotion((v) => !v)}
              aria-pressed={reduceMotion}
              className={`whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] rounded px-1 ${
                reduceMotion ? 'text-[#D99B52] font-medium' : 'text-[#8C8275] hover:text-[#F2ECE1]'
              }`}
            >
              {reduceMotion ? 'Motion reduced' : 'Reduce motion'}
            </button>
          </div>
        </div>

        {sessionClearedNotice && (
          <div className="mb-5 rounded-lg border border-[#7EA088]/30 bg-[#1A201B] px-4 py-2.5 text-xs text-[#D7E6DC]">
            Session cleared. All prior dialogue was wiped from browser memory.
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-[#C97D63]/45 bg-[#261A16] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#F2DFD8]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#C97D63] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">{apiError}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {!useDemoMode && (
                <button
                  type="button"
                  onClick={() => {
                    setManualDemoMode(true);
                    setApiError(null);
                  }}
                  className="text-[#D99B52] hover:underline underline-offset-4 whitespace-nowrap font-medium"
                >
                  Continue in offline demo mode
                </button>
              )}
              <button
                type="button"
                onClick={() => setApiError(null)}
                className="text-[#B8AEA0] hover:text-[#F2ECE1] whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Expandable Entry Point Panels */}
        {showEntryPanel && entryMode === 'scenes' && (
          <ScenePickerPanel
            activeScenarioId={scenario.id}
            counterpartStyle={counterpartStyle}
            onSelectScenario={(s) => startScenario(s)}
            onChangeStyle={setCounterpartStyle}
            onClose={() => setShowEntryPanel(false)}
          />
        )}

        {showEntryPanel && entryMode === 'upcoming' && (
          <UpcomingRehearsalPanel
            useDemoMode={useDemoMode}
            onStartCustomScenario={(s) => startScenario(s)}
            onApiError={(msg) => setApiError(msg)}
          />
        )}

        {showEntryPanel && entryMode === 'past' && (
          <PastExcerptPanel onStartFromExcerpt={handleStartFromExcerpt} />
        )}

        {/* Primary Two-Zone Rehearsal Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT STAGE: Late-Night Café Illustration, Brief, Locked Facts & Branch Switcher */}
          <aside className="lg:col-span-5 space-y-4">
            <CafeStage
              counterpartName={scenario.counterpartName}
              isSwitched={workspaceView === 'switch'}
              reduceMotion={reduceMotion}
              canSwitch={Boolean(lastPlayerMsg)}
              onToggleSide={() => {
                if (workspaceView === 'switch') {
                  setWorkspaceView('rehearse');
                } else {
                  handleOpenSwitchSides();
                }
              }}
            />

            {/* Private Player Brief (Collapsible Card — hidden during Switch Sides so only counterpart constraints show) */}
            {workspaceView !== 'switch' ? (
              <div className="rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setBriefOpen((v) => !v)}
                  aria-expanded={briefOpen}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#221E1A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D99B52]"
                >
                  <div>
                    <div className="text-sm font-medium text-[#F2ECE1]">
                      Private brief
                    </div>
                    <div className="text-xs text-[#8C8275]">
                      Only you see this · {scenario.title}
                    </div>
                  </div>
                  {briefOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#B8AEA0] shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#B8AEA0] shrink-0" aria-hidden="true" />
                  )}
                </button>

                {briefOpen && (
                  <div className="px-4 pb-4 pt-1 border-t border-[#F2ECE1]/8 space-y-3 text-sm">
                    <ul className="space-y-1.5 text-[#D7CFC3] text-[13px] leading-relaxed pt-2">
                      {scenario.playerBrief.facts.map((fact, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-[#D99B52] mt-0.5">
                            •
                          </span>
                          <span>{fact}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-2 border-t border-[#F2ECE1]/8 space-y-1.5 text-[13px]">
                      <div>
                        <span className="text-[#8C8275] mr-1.5">Availability:</span>
                        <span className="text-[#F2ECE1]">
                          {scenario.playerBrief.availability}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8C8275] mr-1.5">Goal:</span>
                        <span className="text-[#E8DFD1]">
                          {scenario.playerBrief.goal}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-[#7EA088]/25 bg-[#191E1A] p-4 text-xs text-[#B9C8BD] leading-relaxed">
                Your private brief is tucked away while you sit in {scenario.counterpartName}’s chair, so you hear your exact sentence using only their known constraints.
              </div>
            )}

            {/* Locked Facts Panel (Fact-Locking transparency) */}
            <div className="rounded-xl border border-[#F2ECE1]/10 bg-[#181512] overflow-hidden">
              <button
                type="button"
                onClick={() => setLockedFactsOpen((v) => !v)}
                aria-expanded={lockedFactsOpen}
                className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left text-xs text-[#B8AEA0] hover:text-[#F2ECE1] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#8C8275]" aria-hidden="true" />
                  Locked facts across branches ({scenario.lockedFacts.length})
                </span>
                {lockedFactsOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              {lockedFactsOpen && (
                <ul className="px-4 pb-3.5 pt-1 border-t border-[#F2ECE1]/8 space-y-1.5 text-xs text-[#B8AEA0] leading-relaxed">
                  {scenario.lockedFacts.map((fact, idx) => (
                    <li key={idx}>• {fact}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* Branch / Take Switcher */}
            {takes.length > 0 && (
              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#8C8275] px-1">
                  <span>Saved takes this session</span>
                  <span className="tabular-nums">{takes.length}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {takes.map((take) => {
                    const isActive = take.id === activeTake?.id && workspaceView === 'rehearse';
                    return (
                      <button
                        key={take.id}
                        type="button"
                        onClick={() => {
                          setActiveTakeId(take.id);
                          setWorkspaceView('rehearse');
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] ${
                          isActive
                            ? 'bg-[#29231D] text-[#D99B52] border-[#D99B52]/60'
                            : 'bg-[#1A1714] text-[#B8AEA0] border-[#F2ECE1]/12 hover:text-[#F2ECE1] hover:border-[#F2ECE1]/24'
                        }`}
                      >
                        <GitBranch className="w-3 h-3" aria-hidden="true" />
                        {take.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>

          {/* RIGHT ZONE: Active Conversation / Comparison / Switch Sides / Takeaway */}
          <div className="lg:col-span-7 min-w-0">
            {workspaceView === 'compare' && (
              <ComparisonView
                scenario={scenario}
                takes={takes}
                useDemoMode={useDemoMode}
                onBack={() => setWorkspaceView('rehearse')}
                onStartTakeTwoFromTake={handleStartTakeTwoFromTake}
                onApiError={(msg) => setApiError(msg)}
              />
            )}

            {workspaceView === 'switch' && (
              <SwitchSidesView
                scenario={scenario}
                exactPlayerLine={switchTargetLine || lastPlayerMsg?.text || ''}
                useDemoMode={useDemoMode}
                onReturnAndRewrite={handleReturnAndRewrite}
                onClose={() => setWorkspaceView('rehearse')}
                onApiError={(msg) => setApiError(msg)}
              />
            )}

            {workspaceView === 'takeaway' && (
              <TakeawayView
                scenario={scenario}
                takes={takes}
                useDemoMode={useDemoMode}
                onBack={() => setWorkspaceView('rehearse')}
                onRehearseLine={handleRehearseTakeawaySentence}
                onApiError={(msg) => setApiError(msg)}
              />
            )}

            {workspaceView === 'rehearse' && activeTake && (
              <div className="rounded-xl border border-[#F2ECE1]/12 bg-[#1A1714] flex flex-col min-h-[540px]">
                {/* Workspace Toolbar */}
                <div className="px-5 py-4 border-b border-[#F2ECE1]/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="font-display text-2xl text-[#F2ECE1] leading-tight">
                      {scenario.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#8C8275] mt-1">
                      <span>With {scenario.counterpartName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeTake.label}</span>
                      {scenario.sourceMode === 'past' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#D99B52]">Imported excerpt</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Workspace actions & Counterpart style toggle */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      role="group"
                      aria-label="Counterpart style"
                      className="inline-flex rounded-lg bg-[#141210] p-0.5 border border-[#F2ECE1]/10"
                    >
                      {(['rushed', 'talkative'] as CounterpartStyle[]).map(
                        (style) => (
                          <button
                            key={style}
                            type="button"
                            onClick={() => setCounterpartStyle(style)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                              counterpartStyle === style
                                ? 'bg-[#2C2620] text-[#F2ECE1]'
                                : 'text-[#8C8275] hover:text-[#F2ECE1]'
                            }`}
                          >
                            {style === 'rushed' ? 'Rushed' : 'Talkative'}
                          </button>
                        )
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setWorkspaceView('compare')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2ECE1]/14 bg-[#221E1A] px-3 py-1.5 text-xs font-medium text-[#F2ECE1] hover:bg-[#2D2722] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Columns2 className="w-3.5 h-3.5 text-[#D99B52]" aria-hidden="true" />
                      Compare
                    </button>

                    <button
                      type="button"
                      onClick={() => setWorkspaceView('takeaway')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2ECE1]/14 bg-[#221E1A] px-3 py-1.5 text-xs font-medium text-[#F2ECE1] hover:bg-[#2D2722] transition-colors whitespace-nowrap shrink-0"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#7EA088]" aria-hidden="true" />
                      Takeaway
                    </button>
                  </div>
                </div>

                {/* Conversation Thread */}
                <div className="flex-1 px-5 py-5 space-y-4 overflow-y-auto">
                  {activeTake.messages.map((msg, idx) => {
                    const isPlayer = msg.role === 'player';
                    const isBranchBoundary =
                      activeTake.parentTakeId &&
                      idx === activeTake.sharedPrefixCount &&
                      activeTake.sharedPrefixCount > 0;

                    return (
                      <div key={msg.id} className="space-y-4">
                        {isBranchBoundary && (
                          <div className="flex items-center gap-3 py-1 text-[11px] text-[#8C8275]">
                            <span className="h-px flex-1 bg-[#F2ECE1]/10" />
                            <span>
                              Shared history ends here · {activeTake.label} begins
                            </span>
                            <span className="h-px flex-1 bg-[#F2ECE1]/10" />
                          </div>
                        )}

                        <article
                          className={`animate-settle rounded-xl p-4 border ${
                            isPlayer
                              ? 'bg-[#231F1B] border-[#D99B52]/28 ml-4 sm:ml-10'
                              : 'bg-[#161310] border-[#F2ECE1]/10 mr-4 sm:mr-10'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2 text-xs">
                              <span
                                className={
                                  isPlayer
                                    ? 'font-medium text-[#D99B52]'
                                    : 'font-medium text-[#E8DFD1]'
                                }
                              >
                                {isPlayer ? 'You' : scenario.counterpartName}
                              </span>
                              {msg.isImported && (
                                <span className="text-[#8C8275]">· Imported</span>
                              )}
                              {msg.isSimulated && (
                                <span className="text-[#D99B52]/90">
                                  · Simulated
                                </span>
                              )}
                              {msg.source === 'demo' && !isPlayer && (
                                <span className="text-[#8C8275]">· Offline demo</span>
                              )}
                            </div>

                            {/* Action buttons on EVERY player message */}
                            {isPlayer && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleTakeTwoFromMessage(activeTake, idx)
                                  }
                                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#D99B52] bg-[#141210] hover:bg-[#D99B52]/15 border border-[#D99B52]/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
                                >
                                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                                  Take two
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenSwitchSides(msg.text)}
                                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#7EA088] bg-[#141210] hover:bg-[#7EA088]/15 border border-[#7EA088]/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7EA088]"
                                >
                                  <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                                  Switch sides
                                </button>
                              </div>
                            )}
                          </div>

                          <p
                            className={`leading-relaxed text-[#F2ECE1] ${
                              !isPlayer && idx === 0
                                ? 'font-display text-lg sm:text-[19px]'
                                : 'text-[15px]'
                            }`}
                          >
                            {msg.text}
                          </p>
                        </article>
                      </div>
                    );
                  })}

                  {isSending && (
                    <div className="rounded-xl bg-[#161310] border border-[#F2ECE1]/10 p-4 mr-10 text-sm text-[#8C8275]">
                      {scenario.counterpartName} is replying…
                    </div>
                  )}

                  {/* Branch notice when user just clicked Take Two */}
                  {rewritingFromMessageId && !hasSentInActiveTake && (
                    <div className="flex items-center gap-3 py-1 text-xs text-[#D99B52]">
                      <span className="h-px flex-1 bg-[#D99B52]/25" />
                      <span>
                        Testing a different wording in {activeTake.label} — your earlier take is preserved
                      </span>
                      <span className="h-px flex-1 bg-[#D99B52]/25" />
                    </div>
                  )}

                  <div ref={threadEndRef} />
                </div>

                {/* Starter Chips + Composer Footer */}
                <div className="border-t border-[#F2ECE1]/10 bg-[#171411] p-4 sm:p-5 space-y-3 rounded-b-xl">
                  {showStarterChips && (
                    <div className="space-y-2">
                      <div className="text-xs text-[#8C8275]">
                        {activeTake.parentTakeId
                          ? 'Try a different opening wording in one click:'
                          : 'Choose a starting line or write your own:'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {scenario.starterChips.map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            disabled={isSending}
                            onClick={() => void handleSendMessage(chip.text)}
                            className="text-left rounded-lg border border-[#F2ECE1]/12 bg-[#1E1A16] hover:border-[#D99B52]/55 hover:bg-[#27221D] p-3 transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
                          >
                            <div className="text-[11px] font-medium text-[#D99B52] mb-1">
                              {chip.label}
                            </div>
                            <p className="text-xs text-[#E8DFD1] leading-snug line-clamp-3">
                              “{chip.text}”
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {micNote && (
                    <p className="text-xs text-[#D99B52]">{micNote}</p>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSendMessage();
                    }}
                    className="flex flex-col gap-2"
                  >
                    <textarea
                      ref={composerRef}
                      value={composerText}
                      onChange={(e) => setComposerText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleSendMessage();
                        }
                      }}
                      rows={2}
                      placeholder={
                        isListening
                          ? 'Listening… your words appear here to edit before sending.'
                          : `Reply to ${scenario.counterpartName}… (Press Enter to send, Shift+Enter for new line)`
                      }
                      className="w-full resize-none rounded-lg border border-[#F2ECE1]/15 bg-[#141210] px-4 py-3 text-sm text-[#F2ECE1] placeholder:text-[#8C8275] focus:border-[#D99B52] focus:outline-none focus:ring-1 focus:ring-[#D99B52]"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleToggleMic}
                        aria-pressed={isListening}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] ${
                          isListening
                            ? 'border-[#C97D63] bg-[#C97D63]/15 text-[#F6D5C9]'
                            : 'border-[#F2ECE1]/12 bg-[#1E1A16] text-[#B8AEA0] hover:text-[#F2ECE1] hover:border-[#F2ECE1]/25'
                        }`}
                      >
                        {isListening ? (
                          <>
                            <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                            Stop dictation
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                            Push to talk
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-2">
                        {takes.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => setWorkspaceView('compare')}
                            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-[#B8AEA0] hover:text-[#F2ECE1] transition-colors whitespace-nowrap"
                          >
                            Compare {takes.length} takes
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={!composerText.trim() || isSending}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D99B52] px-4 py-2 text-xs font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2ECE1]"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          {isSending ? 'Sending…' : 'Send line'}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
