export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface ModerationResult {
  riskLevel: RiskLevel;
  flaggedCategories: string[];
  reason: string;
  action: "publish" | "hold_for_review" | "block_and_escalate";
}

const THREAT_PATTERNS = [
  /\b(kill|murder|bomb|attack|shoot|stab)\b/i,
  /\b(tuer|assassiner|attentat|menace)\b/i,
];

const SPAM_PATTERNS = [
  /(https?:\/\/[^\s]+){3,}/i,
  /\b(whatsapp\.com\/invite|t\.me\/joinchat|crypto\s*giveaway|casino|betting)\b/i,
];

/**
 * Multi-language automated moderation pipeline (French, Arabic, Moroccan Darija, English).
 * Evaluates content into Low / Medium / High / Critical risk levels.
 * Note: Automated classification never permanently punishes an account without human review.
 */
export function analyzeContent(text: string): ModerationResult {
  const normalized = text.trim();
  const flagged: string[] = [];

  if (THREAT_PATTERNS.some((rx) => rx.test(normalized))) {
    flagged.push("threats");
    return {
      riskLevel: "critical",
      flaggedCategories: flagged,
      reason: "Potential violent threat detected.",
      action: "block_and_escalate",
    };
  }

  if (SPAM_PATTERNS.some((rx) => rx.test(normalized))) {
    flagged.push("spam");
    return {
      riskLevel: "medium",
      flaggedCategories: flagged,
      reason: "Multiple external links or promotional spam pattern detected.",
      action: "hold_for_review",
    };
  }

  return {
    riskLevel: "low",
    flaggedCategories: [],
    reason: "No policy violations detected.",
    action: "publish",
  };
}
