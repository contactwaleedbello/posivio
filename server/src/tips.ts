import type { Opportunity } from "./types.js";

const TYPE_TIPS: Record<string, string[]> = {
  grant: [
    "Read the funding guidelines carefully and mirror the funder's language and priorities.",
    "Prepare a clear theory of change and a realistic, itemized budget.",
    "Show measurable outcomes and how you will track impact.",
    "Submit well before the deadline to avoid technical issues.",
  ],
  fellowship: [
    "Tailor your personal statement to the program's specific mission and values.",
    "Secure strong recommendation letters from people who know your work well.",
    "Draw a clear line between the fellowship and your long-term goals.",
    "Start early — fellowships often require essays, references, and interviews.",
  ],
  internship: [
    "Say what you want to learn, and what you can help with from the first week.",
    "Name the team or subject you want to work on, and why.",
    "Check whether it pays, and who covers travel, housing and visas.",
    "Ask your university early for the letter that it needs to write.",
  ],
  seminar: [
    "Explain what you will contribute to and gain from the seminar.",
    "Check whether travel or attendance funding is available.",
    "Connect the seminar's theme to your current work.",
  ],
  event: [
    "Apply early and check for scholarships that cover travel and attendance.",
    "Prepare a short, compelling statement of why you want to attend.",
    "Follow up with organizers if the application requires a nomination.",
  ],
  other: [
    "Read all eligibility criteria carefully before applying.",
    "Prepare supporting documents (CV, references, proof of work) in advance.",
  ],
};

const THEME_TIPS: Record<string, string> = {
  climate: "Link your application to concrete climate action and measurable environmental outcomes.",
  education: "Show how your work improves learning outcomes or access to education.",
  health: "Emphasize health impact and how you measure it.",
  women: "Center women's leadership and gender-specific impact in your application.",
  entrepreneurship: "Quantify traction: customers, revenue, jobs created, and growth plan.",
  leadership: "Demonstrate a track record of leading others and a vision for the future.",
};

export function getTips(opp?: Opportunity, typeArg?: string, themesArg?: string[]): string[] {
  const type = opp?.type || typeArg || "other";
  const themes = opp?.theme || themesArg || [];

  const tips: string[] = [];

  // Specific tips stored on the opportunity (highest value).
  if (opp?.tips?.length) {
    tips.push(...opp.tips);
  }

  // Type-based guidance.
  const typeTips = TYPE_TIPS[type] || TYPE_TIPS.other;
  tips.push(...typeTips);

  // Theme-based guidance.
  for (const theme of themes) {
    const t = THEME_TIPS[theme.toLowerCase()];
    if (t && !tips.includes(t)) {
      tips.push(t);
    }
  }

  return [...new Set(tips)];
}
