import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, CircleDashed, MinusCircle } from 'lucide-react';
import type {
  ComparisonResult,
  EvidenceStatus,
  Scenario,
  Take,
} from '../types';
import { diffWords } from '../lib/diffUtils';
import { requestComparison } from '../lib/apiClient';

interface ComparisonViewProps {
  scenario: Scenario;
  takes: Take[];
  useDemoMode: boolean;
  onBack: () => void;
  onStartTakeTwoFromTake: (take: Take) => void;
  onApiError: (msg: string) => void;
}

function StatusBadge({ status }: { status: EvidenceStatus }) {
  if (status === 'met') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7EA088] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Met
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D99B52] whitespace-nowrap">
        <CircleDashed className="w-3.5 h-3.5" aria-hidden="true" />
        Partial
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8AEA0] whitespace-nowrap">
      <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
      Not yet
    </span>
  );
}

export function ComparisonView({
  scenario,
  takes,
  useDemoMode,
  onBack,
  onStartTakeTwoFromTake,
  onApiError,
}: ComparisonViewProps) {
  const [takeAId, setTakeAId] = useState<string>(takes[0]?.id ?? '');
  const [takeBId, setTakeBId] = useState<string>(
    takes[1]?.id ?? takes[0]?.id ?? ''
  );
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const takeA = takes.find((t) => t.id === takeAId) ?? takes[0];
  const takeB = takes.find((t) => t.id === takeBId) ?? takes[1] ?? takes[0];

  useEffect(() => {
    if (!takeA || !takeB || takes.length < 2) return;
    let active = true;
    setIsLoading(true);
    requestComparison({
      scenario,
      takeA,
      takeB,
      useDemoMode,
    })
      .then((res) => {
        if (active) setResult(res);
      })
      .catch((err) => {
        if (active) {
          onApiError(
            err instanceof Error ? err.message : 'Could not compare takes.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scenario, takeA?.id, takeB?.id, takes.length, useDemoMode]);

  if (takes.length < 2) {
    return (
      <section className="animate-settle rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] p-8 text-center">
        <h2 className="font-display text-2xl text-[#F2ECE1]">
          Compare two takes side by side
        </h2>
        <p className="text-sm text-[#B8AEA0] mt-2 max-w-md mx-auto leading-relaxed">
          Click <span className="text-[#D99B52]">Take two</span> on any of your lines to branch an alternate wording. Once you have two takes, they will line up here with changed phrasing highlighted.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-[#F2ECE1]/15 bg-[#24201C] px-4 py-2 text-sm text-[#F2ECE1] hover:bg-[#2F2A24] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to conversation
          </button>
          {takes[0] && (
            <button
              type="button"
              onClick={() => onStartTakeTwoFromTake(takes[0])}
              className="rounded-lg bg-[#D99B52] px-4 py-2 text-sm font-medium text-[#141210] hover:bg-[#E5B06E] transition-colors"
            >
              Start Take 2 now
            </button>
          )}
        </div>
      </section>
    );
  }

  // Locate shared prefix length & the first diverging player turn
  const sharedLength = Math.min(takeA.sharedPrefixCount, takeB.sharedPrefixCount);
  const maxShared = (() => {
    let idx = 0;
    while (
      idx < takeA.messages.length &&
      idx < takeB.messages.length &&
      takeA.messages[idx].role === takeB.messages[idx].role &&
      takeA.messages[idx].text === takeB.messages[idx].text
    ) {
      idx++;
    }
    return Math.max(sharedLength, idx);
  })();

  const sharedMessages = takeA.messages.slice(0, maxShared);
  const aBranchPlayer =
    takeA.messages.slice(maxShared).find((m) => m.role === 'player') ??
    takeA.messages.find((m) => m.role === 'player');
  const bBranchPlayer =
    takeB.messages.slice(maxShared).find((m) => m.role === 'player') ??
    takeB.messages.find((m) => m.role === 'player');

  const aBranchReply = takeA.messages
    .slice(maxShared)
    .find((m) => m.role === 'counterpart');
  const bBranchReply = takeB.messages
    .slice(maxShared)
    .find((m) => m.role === 'counterpart');

  const { aTokens, bTokens } = diffWords(
    aBranchPlayer?.text ?? '',
    bBranchPlayer?.text ?? ''
  );

  return (
    <section
      aria-label="Side-by-side comparison"
      className="animate-settle space-y-6"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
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
            Side-by-side comparison
          </h2>
          <p className="text-sm text-[#B8AEA0] mt-1">
            Comparing wording changes and observable facts across two takes of {scenario.title}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#B8AEA0]">
            <span>Left</span>
            <select
              value={takeAId}
              onChange={(e) => setTakeAId(e.target.value)}
              className="rounded-md border border-[#F2ECE1]/15 bg-[#1C1916] px-2.5 py-1.5 text-xs text-[#F2ECE1] focus:border-[#D99B52] focus:outline-none"
            >
              {takes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs text-[#B8AEA0]">
            <span>Right</span>
            <select
              value={takeBId}
              onChange={(e) => setTakeBId(e.target.value)}
              className="rounded-md border border-[#F2ECE1]/15 bg-[#1C1916] px-2.5 py-1.5 text-xs text-[#F2ECE1] focus:border-[#D99B52] focus:outline-none"
            >
              {takes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Shared opening context */}
      {sharedMessages.length > 0 && (
        <div className="rounded-xl border border-[#F2ECE1]/10 bg-[#181512] p-5">
          <div className="text-xs text-[#8C8275] mb-3">
            Shared history (frozen before branch point)
          </div>
          <div className="space-y-2.5">
            {sharedMessages.map((msg) => (
              <div key={msg.id} className="text-sm leading-relaxed">
                <span className="text-[#8C8275] mr-2">
                  {msg.role === 'player' ? 'You:' : `${scenario.counterpartName}:`}
                </span>
                <span className="text-[#D4CBC0]">{msg.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Aligned Side-by-Side Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {[
          { take: takeA, tokens: aTokens, reply: aBranchReply, sideLabel: 'Column A' },
          { take: takeB, tokens: bTokens, reply: bBranchReply, sideLabel: 'Column B' },
        ].map(({ take, tokens, reply }) => (
          <div
            key={take.id}
            className="flex flex-col rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] p-5"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F2ECE1]/10">
              <h3 className="font-display text-lg text-[#F2ECE1]">
                {take.label}
              </h3>
              <span className="text-xs text-[#D99B52]">Changed wording highlighted</span>
            </div>

            <div className="mt-4 space-y-4 flex-1">
              <div>
                <div className="text-xs text-[#8C8275] mb-1.5">You said</div>
                <p className="text-[15px] leading-relaxed text-[#F2ECE1] bg-[#141210] rounded-lg p-3.5 border border-[#F2ECE1]/10">
                  {tokens.map((tok, idx) =>
                    tok.changed ? (
                      <mark
                        key={idx}
                        className="bg-[#D99B52]/25 text-[#F6DFB8] rounded px-0.5 py-0.5 underline decoration-[#D99B52]/60 underline-offset-2"
                      >
                        {tok.text}
                      </mark>
                    ) : (
                      <span key={idx}>{tok.text}</span>
                    )
                  )}
                </p>
              </div>

              <div>
                <div className="text-xs text-[#8C8275] mb-1.5">
                  {scenario.counterpartName}’s simulated reply
                </div>
                <p className="text-sm leading-relaxed text-[#D7CFC3] bg-[#221E1A] rounded-lg p-3.5 border border-[#F2ECE1]/8">
                  {reply?.text ?? 'No counterpart reply recorded in this branch yet.'}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Evidence-Linked Comparison Table */}
      <div className="rounded-xl border border-[#F2ECE1]/12 bg-[#1C1916] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F2ECE1]/10 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg text-[#F2ECE1]">
              Evidence-linked comparison
            </h3>
            <p className="text-xs text-[#8C8275] mt-0.5">
              Observable wording checks — no empathy scores or mind-reading predictions.
            </p>
          </div>
          {isLoading && (
            <span className="text-xs text-[#D99B52]">Checking transcript evidence…</span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#F2ECE1]/10 bg-[#181512] text-xs text-[#B8AEA0]">
                <th className="py-3 px-5 font-medium w-[24%]">Observable check</th>
                <th className="py-3 px-5 font-medium w-[38%]">{takeA.label}</th>
                <th className="py-3 px-5 font-medium w-[38%]">{takeB.label}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECE1]/10 text-sm align-top">
              {(result?.checks ?? []).map((row) => (
                <tr key={row.checkId}>
                  <td className="py-4 px-5 font-medium text-[#F2ECE1]">
                    {row.label}
                  </td>
                  <td className="py-4 px-5 space-y-2">
                    <StatusBadge status={row.takeA.status} />
                    <p className="text-xs text-[#B8AEA0] leading-relaxed">
                      {row.takeA.note}
                    </p>
                    <blockquote className="text-xs text-[#E8DFD1]/85 italic bg-[#141210] rounded px-2.5 py-2 border border-[#F2ECE1]/8">
                      “{row.takeA.evidenceQuote}”
                    </blockquote>
                  </td>
                  <td className="py-4 px-5 space-y-2">
                    <StatusBadge status={row.takeB.status} />
                    <p className="text-xs text-[#B8AEA0] leading-relaxed">
                      {row.takeB.note}
                    </p>
                    <blockquote className="text-xs text-[#E8DFD1]/85 italic bg-[#141210] rounded px-2.5 py-2 border border-[#F2ECE1]/8">
                      “{row.takeB.evidenceQuote}”
                    </blockquote>
                  </td>
                </tr>
              ))}
              {!isLoading && !result && (
                <tr>
                  <td colSpan={3} className="py-6 px-5 text-xs text-[#8C8275] text-center">
                    Add another line or retry comparison to view evidence.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {result && (
          <div className="px-5 py-3 border-t border-[#F2ECE1]/10 bg-[#181512] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C8275]">
            <span>{result.summaryNote}</span>
            <span className="font-mono text-[11px] tabular-nums">
              {result.source === 'gemini' ? 'Live analysis' : 'Offline demo analysis'}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
