export interface DiffToken {
  text: string;
  changed: boolean;
}

/**
 * Simple word-level LCS diff to clearly highlight changed phrasing
 * between two sibling takes in the Side-by-Side Comparison View.
 */
export function diffWords(baseText: string, compareText: string): {
  aTokens: DiffToken[];
  bTokens: DiffToken[];
} {
  const aWords = baseText.trim().split(/(\s+)/).filter(Boolean);
  const bWords = compareText.trim().split(/(\s+)/).filter(Boolean);

  const m = aWords.length;
  const n = bWords.length;

  // Build LCS table on normalized lowercase words (ignoring pure whitespace for equality)
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (aWords[i - 1].toLowerCase() === bWords[j - 1].toLowerCase()) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const aRev: DiffToken[] = [];
  const bRev: DiffToken[] = [];

  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && aWords[i - 1].toLowerCase() === bWords[j - 1].toLowerCase()) {
      aRev.push({ text: aWords[i - 1], changed: false });
      bRev.push({ text: bWords[j - 1], changed: false });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      bRev.push({ text: bWords[j - 1], changed: bWords[j - 1].trim().length > 0 });
      j--;
    } else if (i > 0) {
      aRev.push({ text: aWords[i - 1], changed: aWords[i - 1].trim().length > 0 });
      i--;
    }
  }

  return {
    aTokens: aRev.reverse(),
    bTokens: bRev.reverse(),
  };
}

/**
 * Parse a short pasted conversation excerpt into selectable lines.
 * Supports patterns like:
 *   Sam: Hey, can we talk?
 *   Me: Sure
 * Or plain paragraphs alternating speakers if no colon prefix exists.
 */
export function parseExcerpt(raw: string): {
  id: string;
  speaker: 'you' | 'other';
  label: string;
  text: string;
}[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, index) => {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx <= 24) {
      const prefix = line.slice(0, colonIdx).trim();
      const body = line.slice(colonIdx + 1).trim();
      const lowerPrefix = prefix.toLowerCase();
      const isYou =
        lowerPrefix === 'me' ||
        lowerPrefix === 'you' ||
        lowerPrefix === 'i' ||
        lowerPrefix === 'myself';
      return {
        id: `excerpt-${index}-${Date.now()}`,
        speaker: isYou ? 'you' : 'other',
        label: isYou ? 'You' : prefix,
        text: body || line,
      };
    }

    const isYou = index % 2 === 1;
    return {
      id: `excerpt-${index}-${Date.now()}`,
      speaker: isYou ? 'you' : 'other',
      label: isYou ? 'You' : 'Other person',
      text: line,
    };
  });
}
