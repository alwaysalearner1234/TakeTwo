import { useEffect, useState } from 'react';
import { ArrowLeftRight, Lock, Square, Volume2 } from 'lucide-react';
import type { Scenario, SwitchSidesReply } from '../types';
import { requestSwitchSidesInsight } from '../lib/apiClient';

interface SwitchSidesViewProps {
  scenario: Scenario;
  exactPlayerLine: string;
  useDemoMode: boolean;
  onReturnAndRewrite: (originalLine: string) => void;
  onClose: () => void;
  onApiError: (msg: string) => void;
}

export function SwitchSidesView({
  scenario,
  exactPlayerLine,
  useDemoMode,
  onReturnAndRewrite,
  onClose,
  onApiError,
}: SwitchSidesViewProps) {
  const [replyDraft, setReplyDraft] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [insight, setInsight] = useState<SwitchSidesReply | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  function handleToggleSpeak() {
    if (!speechSupported) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(exactPlayerLine);
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function handleSendAsCounterpart(textOverride?: string) {
    const text = (textOverride ?? replyDraft).trim();
    if (!text) return;
    setIsSubmitting(true);
    try {
      const res = await requestSwitchSidesInsight({
        scenario,
        playerExactLine: exactPlayerLine,
        userAsCounterpartReply: text,
        useDemoMode,
      });
      setInsight(res);
      setReplyDraft('');
    } catch (err) {
      onApiError(
        err instanceof Error
          ? err.message
          : 'Could not evaluate Switch Sides reply.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-label={`Switch sides: ${scenario.counterpartName}'s chair`}
      className="animate-settle space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono text-[#7EA088] tracking-wide">
            Seated in {scenario.counterpartName}’s chair
          </p>
          <h2 className="font-display text-2xl text-[#F2ECE1] mt-1">
            Hear your exact words from the other side
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-[#B8AEA0] hover:text-[#F2ECE1] px-3 py-1.5 rounded-md border border-[#F2ECE1]/12 hover:bg-[#24201C] transition-colors whitespace-nowrap shrink-0"
        >
          Back to your chair
        </button>
      </div>

      {/* ONLY Counterpart's Established Constraints */}
      <div className="rounded-xl border border-[#7EA088]/30 bg-[#1A1F1B] p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#7EA088]">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          What {scenario.counterpartName} knows right now (your private brief is hidden)
        </div>
        <ul className="mt-3 space-y-2 text-sm text-[#E5E0D6]">
          {scenario.counterpartConstraints.map((c) => (
            <li key={c.id} className="flex items-start gap-2.5 leading-relaxed">
              <span
                aria-hidden="true"
                className="text-[#7EA088] mt-1.5 w-1.5 h-1.5 rounded-full bg-[#7EA088] shrink-0"
              />
              <span>{c.text}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Exact Verbatim Replay of Player's Line */}
      <div className="rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <span className="text-xs text-[#8C8275]">
            Replaying your exact written line verbatim
          </span>
          {speechSupported ? (
            <button
              type="button"
              onClick={handleToggleSpeak}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#F2ECE1]/14 bg-[#26211C] px-3 py-1.5 text-xs font-medium text-[#F2ECE1] hover:bg-[#312B25] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
            >
              {isSpeaking ? (
                <>
                  <Square className="w-3.5 h-3.5 text-[#D99B52]" aria-hidden="true" />
                  Stop voice
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#D99B52]" aria-hidden="true" />
                  Play neutral voice
                </>
              )}
            </button>
          ) : (
            <span className="text-xs text-[#8C8275]">
              Caption replay only (speech output unavailable in this browser)
            </span>
          )}
        </div>

        <blockquote className="font-display text-xl md:text-2xl text-[#F2ECE1] leading-snug bg-[#141210] rounded-lg p-5 border border-[#F2ECE1]/10">
          “{exactPlayerLine}”
        </blockquote>

        <p className="text-xs text-[#8C8275] mt-3">
          Audio uses a neutral built-in computer voice — it never imitates a real person.
        </p>
      </div>

      {/* Reply AS the counterpart */}
      <div className="rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] p-6 space-y-4">
        <div>
          <h3 className="font-display text-lg text-[#F2ECE1]">
            Reply as {scenario.counterpartName}
          </h3>
          <p className="text-xs text-[#B8AEA0] mt-1">
            Knowing only the constraints above, what question or pushback would come up first?
          </p>
        </div>

        {scenario.switchPromptSuggestions && scenario.switchPromptSuggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {scenario.switchPromptSuggestions.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendAsCounterpart(prompt)}
                disabled={isSubmitting}
                className="text-left text-xs text-[#E8DFD1] bg-[#24201C] hover:bg-[#2F2923] border border-[#F2ECE1]/12 rounded-lg px-3 py-2 transition-colors disabled:opacity-50"
              >
                “{prompt}”
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendAsCounterpart();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={replyDraft}
            onChange={(e) => setReplyDraft(e.target.value)}
            placeholder={`Write a quick reply from ${scenario.counterpartName}'s chair…`}
            className="flex-1 rounded-lg border border-[#F2ECE1]/15 bg-[#141210] px-3.5 py-2.5 text-sm text-[#F2ECE1] placeholder:text-[#8C8275] focus:border-[#7EA088] focus:outline-none focus:ring-1 focus:ring-[#7EA088]"
          />
          <button
            type="submit"
            disabled={!replyDraft.trim() || isSubmitting}
            className="rounded-lg bg-[#7EA088] px-4 py-2.5 text-sm font-medium text-[#141210] hover:bg-[#93B49C] transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {isSubmitting ? 'Noting…' : `Reply as ${scenario.counterpartName}`}
          </button>
        </form>

        {insight && (
          <div className="rounded-lg border border-[#F2ECE1]/12 bg-[#141210] p-4 space-y-3 animate-settle">
            <div className="text-xs text-[#8C8275]">
              What you noticed as {scenario.counterpartName}
            </div>
            <p className="text-sm text-[#F2ECE1] italic">
              “{insight.counterpartReplyText}”
            </p>
            <p className="text-sm text-[#D7CFC3] leading-relaxed">
              {insight.observation}
            </p>
            {insight.missingInfo.length > 0 && (
              <div className="pt-1">
                <div className="text-xs text-[#D99B52] mb-1.5">
                  Missing or open practical details
                </div>
                <ul className="space-y-1 text-xs text-[#B8AEA0]">
                  {insight.missingInfo.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-[#F2ECE1]/10 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#8C8275]">
            Ready to test a clearer version from your own seat?
          </span>
          <button
            type="button"
            onClick={() => onReturnAndRewrite(exactPlayerLine)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D99B52] px-4 py-2 text-sm font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2ECE1]"
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            Return to your chair &amp; rewrite
          </button>
        </div>
      </div>
    </section>
  );
}
