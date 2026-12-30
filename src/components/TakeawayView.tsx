import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, RotateCcw, Square, Volume2 } from 'lucide-react';
import type { Scenario, Take, TakeawayResult } from '../types';
import { requestTakeaway } from '../lib/apiClient';

interface TakeawayViewProps {
  scenario: Scenario;
  takes: Take[];
  useDemoMode: boolean;
  onBack: () => void;
  onRehearseLine: (sentence: string) => void;
  onApiError: (msg: string) => void;
}

export function TakeawayView({
  scenario,
  takes,
  useDemoMode,
  onBack,
  onRehearseLine,
  onApiError,
}: TakeawayViewProps) {
  const [data, setData] = useState<TakeawayResult | null>(null);
  const [editableNext, setEditableNext] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  const hasPlayerTurns = takes.some((t) =>
    t.messages.some((m) => m.role === 'player')
  );

  useEffect(() => {
    setSpeechSupported(
      typeof window !== 'undefined' && 'speechSynthesis' in window
    );
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!hasPlayerTurns) return;
    let active = true;
    setIsLoading(true);
    requestTakeaway({ scenario, takes, useDemoMode })
      .then((res) => {
        if (!active) return;
        setData(res);
        setEditableNext(res.tryNext.sentence);
      })
      .catch((err) => {
        if (active) {
          onApiError(
            err instanceof Error
              ? err.message
              : 'Could not generate session takeaway.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scenario, takes, hasPlayerTurns, useDemoMode]);

  async function handleCopy() {
    if (!editableNext.trim()) return;
    try {
      await navigator.clipboard.writeText(editableNext.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some iframe policies — ignore silently
    }
  }

  function handleSpeak() {
    if (!speechSupported || !editableNext.trim()) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(editableNext.trim());
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  if (!hasPlayerTurns) {
    return (
      <section className="animate-settle rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] p-8 text-center">
        <h2 className="font-display text-2xl text-[#F2ECE1]">
          Session takeaway
        </h2>
        <p className="text-sm text-[#B8AEA0] mt-2 max-w-md mx-auto">
          Send at least one line in the rehearsal to generate three concrete notes: what to keep, what phrase to revisit, and one sentence to try next.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#D99B52] px-4 py-2 text-sm font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to conversation
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="End-of-session takeaway"
      className="animate-settle space-y-6"
    >
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-[#B8AEA0] hover:text-[#F2ECE1] mb-2 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to conversation
        </button>
        <h2 className="font-display text-2xl text-[#F2ECE1]">
          Three concrete takeaways
        </h2>
        <p className="text-sm text-[#B8AEA0] mt-1">
          Grounded only in your exact lines and stated goal for {scenario.title}. No scores, percentages, or claims about how another person would feel.
        </p>
      </div>

      {isLoading && (
        <div className="rounded-xl border border-[#F2ECE1]/10 bg-[#1C1916] p-8 text-sm text-[#B8AEA0]">
          Reviewing your exact lines…
        </div>
      )}

      {data && !isLoading && (
        <div className="space-y-4">
          {/* 1. Keep */}
          <article className="rounded-xl border border-[#7EA088]/30 bg-[#1C1916] p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl text-[#7EA088]">
                01. Keep
              </h3>
              <span className="text-xs text-[#8C8275]">
                Helped meet your stated goal
              </span>
            </div>
            <blockquote className="mt-3 font-display text-lg text-[#F2ECE1] bg-[#141210] rounded-lg p-4 border border-[#F2ECE1]/10 leading-relaxed">
              “{data.keep.quote}”
            </blockquote>
            <p className="mt-3 text-sm text-[#D7CFC3] leading-relaxed">
              {data.keep.reason}
            </p>
          </article>

          {/* 2. Revisit */}
          <article className="rounded-xl border border-[#D99B52]/30 bg-[#1C1916] p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl text-[#D99B52]">
                02. Revisit
              </h3>
              <span className="text-xs text-[#8C8275]">
                Left room for confusion
              </span>
            </div>
            <blockquote className="mt-3 font-display text-lg text-[#F2ECE1] bg-[#141210] rounded-lg p-4 border border-[#F2ECE1]/10 leading-relaxed">
              “{data.revisit.quote}”
            </blockquote>
            <p className="mt-3 text-sm text-[#D7CFC3] leading-relaxed">
              {data.revisit.reason}
            </p>
          </article>

          {/* 3. Try Next */}
          <article className="rounded-xl border border-[#F2ECE1]/15 bg-[#1C1916] p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl text-[#F2ECE1]">
                03. Try next
              </h3>
              <span className="text-xs text-[#8C8275]">
                Edit, copy, hear aloud, or rehearse
              </span>
            </div>
            <textarea
              value={editableNext}
              onChange={(e) => setEditableNext(e.target.value)}
              rows={3}
              aria-label="Alternative sentence to try next"
              className="mt-3 w-full rounded-lg border border-[#F2ECE1]/15 bg-[#141210] p-4 text-[15px] text-[#F2ECE1] leading-relaxed focus:border-[#D99B52] focus:outline-none focus:ring-1 focus:ring-[#D99B52]"
            />
            <p className="mt-2.5 text-sm text-[#B8AEA0] leading-relaxed">
              {data.tryNext.reason}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2ECE1]/15 bg-[#24201C] px-3.5 py-2 text-xs font-medium text-[#F2ECE1] hover:bg-[#312B25] transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#7EA088]" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy line
                  </>
                )}
              </button>

              {speechSupported && (
                <button
                  type="button"
                  onClick={handleSpeak}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2ECE1]/15 bg-[#24201C] px-3.5 py-2 text-xs font-medium text-[#F2ECE1] hover:bg-[#312B25] transition-colors whitespace-nowrap shrink-0"
                >
                  {isSpeaking ? (
                    <>
                      <Square className="w-3.5 h-3.5 text-[#D99B52]" aria-hidden="true" />
                      Stop voice
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#D99B52]" aria-hidden="true" />
                      Hear aloud
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => onRehearseLine(editableNext.trim())}
                disabled={!editableNext.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D99B52] px-4 py-2 text-xs font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 ml-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Rehearse this line
              </button>
            </div>
          </article>

          <div className="text-right text-xs font-mono text-[#8C8275] tabular-nums">
            {data.source === 'gemini' ? 'Live takeaway' : 'Offline demo takeaway'}
          </div>
        </div>
      )}
    </section>
  );
}
