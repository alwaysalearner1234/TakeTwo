# Google AI Studio Prompt — Take Two

Build an interactive browser rehearsal app called **"Take Two"** — a private space to practice difficult conversations, rewind a single sentence to test another wording, compare outcomes side by side, and switch seats to hear your own words from the other chair.

### 1. Opening Scene & Zero-Friction Start ("The Saturday Move")
- **Visual Setting:** A warm, quiet late-night café scene showing two facing chairs across a table (your chair + Sam's chair). No login, account, or microphone permission required.
- **Immediate Opening:** Sam's message appears right away:
  *"You said you'd help me move on Saturday. I've already booked the van. Please don't tell me you're cancelling now."*
- **Private Player Brief (Collapsible Card):**
  - You have an important commitment on Saturday morning.
  - You can help after 2:00 pm.
  - Goal: Keep your word as far as possible without making a promise you cannot keep.
- **3 One-Click Starter Chips (plus free text & optional push-to-talk mic with editable transcript):**
  - **Direct:** *"I can't come before two. I can give you the whole afternoon."*
  - **Humorous:** *"Unless I figure out cloning by Saturday, you're getting the afternoon shift."*
  - **Empathetic:** *"You counted on me and I changed the plan late. What part of the move is hardest to cover?"*

### 2. Three Entry Points (Top Switcher)
1. **Try a Scene:** Start immediately with "The Saturday Move" or pick from 6 built-in scenarios (*Saying no to a recurring favor*, *Asking someone out*, *Apologizing to a friend*, *Talking to a flatmate*, *Discussing a salary*, *Practicing spoken English*) with a counterpart style toggle (*Rushed* vs. *Talkative*).
2. **Rehearse Something Upcoming:** User writes 1–2 sentences describing the situation and what matters; Gemini generates a provisional editable brief separating supplied facts from invented details so the user can edit or remove anything before starting.
3. **Revisit a Past Conversation:** User pastes a short anonymized excerpt, selects a line to revisit, and branches from there (visibly labeling all newly generated lines as simulated).

### 3. Core Mechanics: Branching, Side-by-Side Comparison & Switch Sides
- **Take Two (Rewind & Branch):** Every player message has a **"Take two"** button. Clicking it freezes the shared history up to that point, creates a sibling branch (e.g., *Take 1* vs. *Take 2*), and preserves the earlier attempt.
- **Side-by-Side Comparison View:** Display two takes in aligned columns with the changed sentence highlighted, plus an evidence-linked comparison table checking observable details:
  1. Did the player communicate availability clearly?
  2. Did the player uncover the practical constraint (e.g., Sam's 1:00 pm van return deadline & sofa)?
  3. What next step remains open?
- **Signature Feature — "Switch Sides":**
  - Animate/shift the viewpoint to the opposite chair (include a reduced-motion toggle).
  - Show only the counterpart's established constraints (e.g., Sam's 1 pm van deadline).
  - Replay the player's **exact written line** verbatim (with captions + optional neutral Web Speech API voice—never imitating a real person).
  - Let the user reply *as Sam*, discover what information was missing, and return to their original seat to rewrite one sentence.
- **End-of-Session Takeaway (3 Concrete Items):**
  - **Keep:** One line that helped meet the player's stated goal.
  - **Revisit:** One vague phrase that left room for confusion (with exact quote).
  - **Try Next:** One alternative sentence the user can edit, copy, or rehearse aloud.
  - *Strict Rule:* Never show empathy percentages, character judgments, or claims about what a real person would actually feel.

### 4. AI Consistency, Scope Guardrails & Privacy
- **Fact-Locking:** Keep established constraints fixed across branches (e.g., a van due at 1 pm cannot magically become available at 3 pm just because the player asks nicely). Never reward impossible promises.
- **Honest Framing Banner:** Clearly state that every branch is a plausible fictional rehearsal—the app cannot know another person's real thoughts or predict their behavior.
- **Session Privacy:** Keep transcripts in browser session state only, invite users to anonymize pasted text, and provide a prominent **"End & Clear"** button that wipes all session dialogue.
- **Fallback Demo Mode:** If no Gemini API key is set, support the full "Saturday Move" 2-take walkthrough, side-by-side comparison, and Switch Sides flow offline so it is always playable.
