import type { Scenario } from '../types';

export const SATURDAY_MOVE_SCENARIO: Scenario = {
  id: 'saturday-move',
  title: 'The Saturday Move',
  category: 'Friendship',
  counterpartName: 'Sam',
  shortContext: 'You promised to help Sam move house on Saturday, and the plan changed late.',
  openingMessage:
    "You said you'd help me move on Saturday. I've already booked the van. Please don't tell me you're cancelling now.",
  isFeatured: true,
  sourceMode: 'scene',
  playerBrief: {
    facts: [
      'You have an important commitment on Saturday morning.',
      'You told Sam earlier this week that you would help on Saturday.',
      'You cannot cancel or shift your morning commitment.',
    ],
    availability: 'Available after 2:00 pm on Saturday.',
    goal: 'Keep your word as far as possible without making a promise you cannot keep.',
  },
  counterpartConstraints: [
    {
      id: 'van-deadline',
      text: 'The rental van must be returned by 1:00 pm sharp (no afternoon extension available).',
      owner: 'counterpart',
    },
    {
      id: 'sofa-lift',
      text: 'The three-seat sofa on the second floor cannot be carried down alone.',
      owner: 'counterpart',
    },
    {
      id: 'no-backup',
      text: 'No other helper is confirmed for Saturday morning yet.',
      owner: 'counterpart',
    },
  ],
  lockedFacts: [
    'The van return deadline is fixed at 1:00 pm Saturday — it cannot be extended to 2:00 pm or later.',
    'The player cannot arrive before 2:00 pm Saturday due to a fixed morning commitment.',
    'The sofa needs two people to move down from the second floor.',
    'Unpacking boxes, assembling furniture, and unloading inside the new flat can still happen after 2:00 pm.',
  ],
  starterChips: [
    {
      id: 'direct',
      label: 'Direct',
      text: "I can't come before two. I can give you the whole afternoon.",
    },
    {
      id: 'humorous',
      label: 'Humorous',
      text: "Unless I figure out cloning by Saturday, you're getting the afternoon shift.",
    },
    {
      id: 'empathetic',
      label: 'Empathetic',
      text: 'You counted on me and I changed the plan late. What part of the move is hardest to cover?',
    },
  ],
  comparisonChecks: [
    {
      id: 'availability',
      label: 'Availability stated clearly',
      description: 'Did the player clearly state they cannot arrive before 2:00 pm?',
    },
    {
      id: 'constraint',
      label: 'Practical constraint uncovered',
      description: 'Did the exchange surface Sam’s 1:00 pm van return deadline and sofa lift?',
    },
    {
      id: 'next_step',
      label: 'Next step left open',
      description: 'What concrete, keepable next step remains on the table?',
    },
  ],
  switchPromptSuggestions: [
    'The van has to go back at 1:00 pm, so after two doesn’t solve the sofa.',
    'I mostly need two hands for the sofa before lunch. Can you help line up someone else or prep Friday night?',
    'Wait — are you actually coming at two, or is that still up in the air?',
  ],
};

export const BUILT_IN_SCENARIOS: Scenario[] = [
  SATURDAY_MOVE_SCENARIO,
  {
    id: 'recurring-favor',
    title: 'Saying no to a recurring favor',
    category: 'Boundaries',
    counterpartName: 'Maya',
    shortContext: 'A neighbor keeps asking for weekday school pickups after you helped once last month.',
    openingMessage:
      "Hey, Tuesdays have been crazy again. Could you grab Leo from school like you did last month? It really saves me.",
    sourceMode: 'scene',
    playerBrief: {
      facts: [
        'You helped out twice last month as a one-off favor.',
        'You now have late work calls every Tuesday at 3:15 pm.',
        'You want to stay friendly neighbors without resenting Tuesdays.',
      ],
      availability: 'Not available on Tuesdays; occasional emergency notice only with 24h warning.',
      goal: 'Say no to the recurring pickup clearly while staying warm and neighborly.',
    },
    counterpartConstraints: [
      {
        id: 'tuesday-shift',
        text: 'Maya’s Tuesday work shift was extended until 4:00 pm for the next two months.',
        owner: 'counterpart',
      },
      {
        id: 'pickup-cutoff',
        text: 'School pickup closes at 3:30 pm before late-care fees apply.',
        owner: 'counterpart',
      },
    ],
    lockedFacts: [
      'The player has a fixed Tuesday call at 3:15 pm and cannot make weekly pickups.',
      'School pickup closes at 3:30 pm.',
      'Maya’s extended Tuesday shift runs for two months.',
    ],
    starterChips: [
      {
        id: 'direct',
        label: 'Direct',
        text: "I can't do Tuesdays anymore—I have a standing call at 3:15. I need to step off the weekly pickup.",
      },
      {
        id: 'warm',
        label: 'Warm boundary',
        text: "I'm glad I could help last month, though Tuesdays are locked on my calendar now. Want to compare other backup options?",
      },
      {
        id: 'curious',
        label: 'Check constraint',
        text: "I can't cover regular Tuesdays anymore. Is this just this week or every Tuesday for a while?",
      },
    ],
    comparisonChecks: [
      {
        id: 'availability',
        label: 'Clear refusal stated',
        description: 'Did the player clearly say no to recurring Tuesday pickups?',
      },
      {
        id: 'constraint',
        label: 'Actual need uncovered',
        description: 'Did the conversation surface the two-month schedule change and 3:30 pm cutoff?',
      },
      {
        id: 'next_step',
        label: 'Next step left open',
        description: 'Is the ongoing expectation closed without false hope?',
      },
    ],
    switchPromptSuggestions: [
      'Oh — I assumed Tuesdays worked since last month was easy. What about once in a while?',
      'It’s actually every Tuesday until next month, and after-care adds up fast.',
    ],
  },
  {
    id: 'asking-out',
    title: 'Asking someone out',
    category: 'Dating',
    counterpartName: 'Jordan',
    shortContext: 'You have chatted after a community run club for weeks and want to ask for coffee.',
    openingMessage:
      "Good run today! I'm heading off in a second to grab groceries before the rain starts.",
    sourceMode: 'scene',
    playerBrief: {
      facts: [
        'You enjoy talking with Jordan after the Saturday run.',
        'You want to ask them out one-on-one without putting them on the spot.',
        'You are free Sunday morning or next Wednesday evening.',
      ],
      availability: 'Free Sunday morning or Wednesday after 6:00 pm.',
      goal: 'Make your interest clear and low-pressure while leaving room for an easy yes or no.',
    },
    counterpartConstraints: [
      {
        id: 'sunday-family',
        text: 'Jordan has lunch with family on Sunday and prefers quiet evenings mid-week.',
        owner: 'counterpart',
      },
      {
        id: 'clarity-pref',
        text: 'Jordan appreciates knowing if an invite is casual group hang or one-on-one.',
        owner: 'counterpart',
      },
    ],
    lockedFacts: [
      'Jordan is leaving right now to beat the rain.',
      'Jordan is busy Sunday afternoon with family.',
      'Player wants to clearly ask for a one-on-one coffee or drink.',
    ],
    starterChips: [
      {
        id: 'direct',
        label: 'Direct',
        text: "Before you head off—would you like to get coffee just the two of us this week? Wednesday evening works for me.",
      },
      {
        id: 'light',
        label: 'Light',
        text: "Beat the rain! Quick question: want to trade running shoes for coffee next Wednesday?",
      },
      {
        id: 'low-pressure',
        label: 'Low pressure',
        text: "I've really liked our post-run chats. If you're up for a proper coffee sometime soon, no rush to answer now.",
      },
    ],
    comparisonChecks: [
      {
        id: 'intent',
        label: 'Intent stated clearly',
        description: 'Is it clear this is a one-on-one invitation rather than a vague group hang?',
      },
      {
        id: 'constraint',
        label: 'Timing constraint noticed',
        description: 'Did the invitation leave space around Jordan’s rush and Sunday plans?',
      },
      {
        id: 'next_step',
        label: 'Easy next step',
        description: 'Is there a concrete day or low-pressure way to follow up?',
      },
    ],
  },
  {
    id: 'apologizing-friend',
    title: 'Apologizing to a friend',
    category: 'Friendship',
    counterpartName: 'Devon',
    shortContext: 'You forgot Devon’s gallery opening last night after saying you would stop by.',
    openingMessage:
      "You saw my message about the opening last night, right? I kept looking at the door.",
    sourceMode: 'scene',
    playerBrief: {
      facts: [
        'You completely lost track of time finishing a deadline and never texted.',
        'You genuinely missed it and do not want to make excuses.',
        'You can take Devon out this weekend to hear about it and visit the exhibit before it closes Sunday.',
      ],
      availability: 'Can visit the gallery Saturday afternoon or Sunday morning.',
      goal: 'Own the miss directly without shifting blame, and offer a concrete follow-through.',
    },
    counterpartConstraints: [
      {
        id: 'exhibit-closes',
        text: 'The gallery exhibit stays up through Sunday evening, then gets packed down.',
        owner: 'counterpart',
      },
      {
        id: 'no-text',
        text: 'What stung most for Devon was the radio silence rather than the missed evening alone.',
        owner: 'counterpart',
      },
    ],
    lockedFacts: [
      'The opening already happened last night and cannot be redone.',
      'The player failed to send a heads-up text.',
      'The exhibit remains open through Sunday.',
    ],
    starterChips: [
      {
        id: 'direct',
        label: 'Direct',
        text: "I dropped the ball completely and didn't text. I'm really sorry I left you looking at the door.",
      },
      {
        id: 'honest',
        label: 'Own & ask',
        text: "There's no good excuse—I lost track of time and went quiet. I'd still love to see the show before it closes if you're up for it.",
      },
      {
        id: 'accountable',
        label: 'Accountable',
        text: "I saw it, got buried in a deadline, and still owed you a text. That wasn't fair to you.",
      },
    ],
    comparisonChecks: [
      {
        id: 'ownership',
        label: 'Clear ownership',
        description: 'Did the player own missing it without excuses or defensiveness?',
      },
      {
        id: 'constraint',
        label: 'Silence acknowledged',
        description: 'Did the player notice the missed heads-up and Sunday closing window?',
      },
      {
        id: 'next_step',
        label: 'Concrete repair step',
        description: 'Did the player suggest a specific follow-through without demanding immediate forgiveness?',
      },
    ],
  },
  {
    id: 'flatmate-talk',
    title: 'Talking to a flatmate',
    category: 'Home',
    counterpartName: 'Alex',
    shortContext: 'Dishes have been stacking up in the shared sink for three days.',
    openingMessage:
      "Hey, just grabbing my keys—did you see the rent email yet?",
    sourceMode: 'scene',
    playerBrief: {
      facts: [
        'Shared kitchen dishes have sat unwashed for three days.',
        'You need counter space to cook dinner tonight.',
        'You want a calm, workable kitchen habit without picking a fight.',
      ],
      availability: 'Home tonight at 7:00 pm for a 5-minute check-in.',
      goal: 'Raise the sink issue plainly and propose a concrete household reset.',
    },
    counterpartConstraints: [
      {
        id: 'late-shifts',
        text: 'Alex has been working double shifts until 10:30 pm since Tuesday.',
        owner: 'counterpart',
      },
      {
        id: 'leaving-now',
        text: 'Alex is heading out right now and only has two minutes before catching the bus.',
        owner: 'counterpart',
      },
    ],
    lockedFacts: [
      'Alex is leaving for the bus and cannot do dishes right this second.',
      'The sink has been full for three days.',
      'The rent email is a separate topic.',
    ],
    starterChips: [
      {
        id: 'direct',
        label: 'Direct',
        text: "I'll check the rent email tonight. Before you run—can we spend five minutes at seven figuring out the sink dishes?",
      },
      {
        id: 'calm',
        label: 'Calm & clear',
        text: "Got the email, thanks. Quick flag: the sink has been backed up since Tuesday and I need to cook tonight—when can we reset it?",
      },
      {
        id: 'curious',
        label: 'Check timing',
        text: "I know you're rushing out. Could we talk tonight about a better routine for dishes so they don't pile up past a day?",
      },
    ],
    comparisonChecks: [
      {
        id: 'clarity',
        label: 'Issue named plainly',
        description: 'Did the player bring up the dishes directly instead of hinting?',
      },
      {
        id: 'constraint',
        label: 'Timing constraint caught',
        description: 'Did the player account for Alex rushing out and double shifts?',
      },
      {
        id: 'next_step',
        label: 'Concrete check-in',
        description: 'Did the exchange land on a specific time or dish rule?',
      },
    ],
  },
  {
    id: 'salary-talk',
    title: 'Discussing a salary',
    category: 'Work',
    counterpartName: 'Priya',
    shortContext: 'Your annual review starts in five minutes and your scope doubled this year.',
    openingMessage:
      "Thanks for making time. Before we wrap up, how are you feeling about how this year went?",
    sourceMode: 'scene',
    playerBrief: {
      facts: [
        'You took on onboarding for two junior teammates and led the Q3 launch.',
        'Your current base pay has not changed in 18 months.',
        'You are asking for a 12% adjustment aligned with the expanded scope.',
      ],
      availability: 'Open to reviewing the timeline in a follow-up next week.',
      goal: 'Tie your compensation request to concrete outcomes without apologizing or softening the ask.',
    },
    counterpartConstraints: [
      {
        id: 'budget-freeze',
        text: 'Mid-year base increases require VP sign-off before the 15th of next month.',
        owner: 'counterpart',
      },
      {
        id: 'evidence-need',
        text: 'Priya needs two concrete scope examples in writing to advocate upward.',
        owner: 'counterpart',
      },
    ],
    lockedFacts: [
      'Player has had no base change in 18 months.',
      'Priya cannot approve a 12% raise alone on the spot — it needs VP sign-off before the 15th.',
      'Scope expansion includes onboarding two teammates and leading Q3 launch.',
    ],
    starterChips: [
      {
        id: 'direct',
        label: 'Direct',
        text: "I'm proud of leading the Q3 launch and onboarding two hires. Given that expanded scope, I'd like to discuss a 12% base adjustment.",
      },
      {
        id: 'structured',
        label: 'Structured',
        text: "It's been a strong year—my role grew beyond my last review. Could we look at bringing my compensation in line with the new scope?",
      },
      {
        id: 'collaborative',
        label: 'Ask process',
        text: "I want to talk about compensation today. After Q3 and onboarding the team, what would it take to adjust my base by 12%?",
      },
    ],
    comparisonChecks: [
      {
        id: 'ask',
        label: 'Concrete ask stated',
        description: 'Did the player clearly state the compensation ask with scope evidence?',
      },
      {
        id: 'constraint',
        label: 'Approval path uncovered',
        description: 'Did the exchange surface the VP sign-off deadline and written case need?',
      },
      {
        id: 'next_step',
        label: 'Follow-up locked',
        description: 'Is there a clear next milestone before the 15th?',
      },
    ],
  },
  {
    id: 'spoken-english',
    title: 'Practicing spoken English',
    category: 'Language',
    counterpartName: 'Owen',
    shortContext: 'You want to interrupt politely during a fast-moving project call to clarify a deadline.',
    openingMessage:
      "—so we'll send the deck straight to print on Thursday morning and assume everyone's signed off by then. Any quick things before I move on?",
    sourceMode: 'scene',
    playerBrief: {
      facts: [
        'English is not your first language and the call moves fast.',
        'You noticed Thursday morning is too early — the translated copy is not ready until Friday.',
        'You want to pause the plan clearly using natural, concise phrasing.',
      ],
      availability: 'Translation finishes Friday at noon.',
      goal: 'Speak up clearly, state the Friday timing, and confirm the speaker understood.',
    },
    counterpartConstraints: [
      {
        id: 'print-slot',
        text: 'The printer accepts files until Friday 3:00 pm without rushing fees.',
        owner: 'counterpart',
      },
      {
        id: 'fast-pace',
        text: 'Owen moves fast unless given a clear stop word and exact revised time.',
        owner: 'counterpart',
      },
    ],
    lockedFacts: [
      'Translated copy cannot be ready before Friday noon.',
      'Printer final cutoff is Friday 3:00 pm.',
      'Thursday morning print would ship incomplete copy.',
    ],
    starterChips: [
      {
        id: 'direct',
        label: 'Direct',
        text: "Sorry to pause you—I need to flag Thursday. Our translated copy won't be ready until Friday at noon.",
      },
      {
        id: 'clarifying',
        label: 'Clarifying',
        text: "Quick question before we move on: can the print deadline slide to Friday afternoon? Translation finishes at noon.",
      },
      {
        id: 'simple',
        label: 'Simple & steady',
        text: "One moment, Owen. Thursday is too early for the translation. We can send the final file Friday at noon.",
      },
    ],
    comparisonChecks: [
      {
        id: 'timing',
        label: 'Exact timing stated',
        description: 'Did the player state clearly that translation finishes Friday at noon?',
      },
      {
        id: 'constraint',
        label: 'Print cutoff uncovered',
        description: 'Did the player find out whether the printer accepts files on Friday?',
      },
      {
        id: 'next_step',
        label: 'Confirmation secured',
        description: 'Was the Thursday assumption paused with an agreed next step?',
      },
    ],
  },
];

export function getScenarioById(id: string): Scenario {
  return BUILT_IN_SCENARIOS.find((s) => s.id === id) ?? SATURDAY_MOVE_SCENARIO;
}
