# Take Two

A quiet, private browser rehearsal studio for difficult conversations. Rewind a single sentence to test another wording, compare outcomes side by side, and switch seats to hear your own words from the other chair.

No login, account, or microphone permission required.

![Take Two opening screen — The Saturday Move](./docs/screenshots/01-opening-scene.png)

---

## Narrated Demo Video (with Voiceover)

Watch the full 82-second walkthrough of **The Saturday Move** — covering the opening scene, scene picker, fact-locked branching, side-by-side comparison, Switch Sides voice replay, and session takeaway:

[![Take Two animated preview — click to watch the full video with voiceover](./docs/demo/take-two-preview.gif)](./docs/demo/take-two-demo.mp4)

> **Watch with sound:** Open [`docs/demo/take-two-demo.mp4`](./docs/demo/take-two-demo.mp4) (H.264 + AAC voiceover, 1280×720, ~2.2 MB).

---

## Screenshots

### 1. Opening Scene — *The Saturday Move*
Opens immediately inside a quiet late-night café scene with two facing chairs, Sam’s message already waiting, your collapsible private brief, three one-click starter lines (*Direct*, *Humorous*, *Empathetic*), free text, and optional push-to-talk dictation with an editable transcript.

![The Saturday Move opening screen](./docs/screenshots/01-opening-scene.png)

### 2. Try a Scene — Six Built-In Scenarios & Counterpart Style
Choose from *Saying no to a recurring favor*, *Asking someone out*, *Apologizing to a friend*, *Talking to a flatmate*, *Discussing a salary*, and *Practicing spoken English*, and toggle counterpart style between **Rushed** and **Talkative**.

![Scene picker with six built-in scenarios](./docs/screenshots/02-scene-picker.png)

### 3. Live Rehearsal & Fact-Locked Dialogue
Every branch locks established real-world constraints in place across takes — for example, Sam’s rental van return deadline at 1:00 pm sharp and the second-floor sofa cannot magically shift because you joked or promised the impossible.

![Take 1 live reply surfacing the 1:00 pm van deadline](./docs/screenshots/03-take-one-reply.png)

### 4. Take Two & Side-by-Side Comparison
Click **Take two** on any of your messages to freeze the shared history up to that point and branch a sibling wording. Compare both takes in aligned columns with changed words highlighted and an **evidence-linked comparison table** checking observable details only — never empathy percentages or personality labels.

![Side-by-side comparison with highlighted edits and evidence table](./docs/screenshots/04-side-by-side-compare.png)

### 5. Switch Sides
Shift perspective across the table into the counterpart’s chair (with a **Reduce motion** toggle). Your private brief tucks away so you see only their established constraints, hear your **exact written line verbatim** (with optional neutral Web Speech API voice playback), reply from their seat, and return to rewrite one sentence.

![Switch Sides view showing Sam's constraints and verbatim line replay](./docs/screenshots/05-switch-sides.png)

### 6. End-of-Session Takeaway
Finish with exactly three concrete notes grounded in your verbatim lines: **Keep**, **Revisit**, and an editable **Try next** sentence you can copy, hear aloud, or send straight into a new Take Two branch.

![End-of-session three-item takeaway](./docs/screenshots/06-session-takeaway.png)

---

## Core Entry Points

1. **Try a Scene** — Start straight inside *The Saturday Move* or pick any of the six built-in scenarios with a **Rushed** / **Talkative** style switch.
2. **Upcoming** — Describe an upcoming conversation in 1–2 sentences to generate a provisional editable brief that strictly separates **supplied facts** from **invented details** before you start.
3. **Past Excerpt** — Paste a short anonymized excerpt, pick a line to revisit, and branch from there with newly generated replies visibly labeled as **Simulated**.

---

## Privacy, Fact-Locking & Guardrails

- **Honest framing:** Every branch is labeled as a plausible fictional rehearsal — Take Two cannot know another person’s real thoughts or predict their behavior.
- **Fact-locking:** Established constraints remain fixed across sibling branches, and impossible promises are pushed back on rather than rewarded.
- **Session-only memory:** Transcripts live solely in browser React state. Click **End & Clear** in the header at any time to wipe all takes, drafts, and notes.
- **No fake scoring:** Zero empathy percentages, character judgments, or mind-reading claims.
- **Offline Demo Mode:** If no `GEMINI_API_KEY` is configured on the server, the app transparently runs an offline scripted demo covering *The Saturday Move*, branching, comparison, Switch Sides, and takeaways.

---

## Running Locally

### Prerequisites
- Node.js 20+ (or 22+)
- Optional: a Gemini API key in `.env` (`GEMINI_API_KEY`) for live rehearsals. Without it, Take Two runs cleanly in offline demo mode.

### Setup

```bash
npm install
cp .env.example .env
# Optional: add your GEMINI_API_KEY to .env
npm run dev
```

Open `http://localhost:3000`.

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite full-stack server on port `3000` |
| `npm run build` | Builds the production frontend bundle into `dist/` |
| `npm run start` | Runs `server.ts` with `tsx` |
| `npm run lint` | Runs `tsc --noEmit` |

### Environment Variables

See `.env.example`:

- `GEMINI_API_KEY` — Server-side API key used by `/api/rehearse/*` routes (never sent to the browser).
- `APP_URL` — Optional hosted app URL.

---

## Project Structure

```text
├── server.ts                        # Express server + Gemini Interactions API routes
├── src/
│   ├── App.tsx                      # Main café workspace, header, branching & session state
│   ├── types.ts                     # Shared TypeScript interfaces
│   ├── components/
│   │   ├── CafeStage.tsx            # Late-night café SVG stage & chair perspective shift
│   │   ├── EntryDrawers.tsx         # Scene picker, upcoming brief & past excerpt importer
│   │   ├── ComparisonView.tsx       # Word-diff side-by-side comparison & evidence table
│   │   ├── SwitchSidesView.tsx      # Opposite-chair verbatim replay & reply flow
│   │   └── TakeawayView.tsx         # 3-item takeaway (Keep / Revisit / Try next)
│   └── lib/
│       ├── scenarios.ts             # The Saturday Move + 6 built-in scenarios
│       ├── demoEngine.ts            # Transparent offline demo mode engine
│       ├── diffUtils.ts             # Word-level diff & excerpt parser
│       └── apiClient.ts             # Typed client wrapper for /api/rehearse/*
└── docs/
    ├── screenshots/                 # 6 high-resolution live app screenshots
    └── demo/
        ├── take-two-demo.mp4        # Full narrated walkthrough video (H.264 + AAC)
        ├── take-two-preview.gif     # Lightweight looping preview for GitHub README
        └── take-two-poster.png      # Opening title card / video poster frame
```
