export type ContentClassification =
  | "academic"
  | "needs_context"
  | "off_topic"
  | "promotional"
  | "harmful";

export type ModerationDecision =
  | "approved"
  | "clarification_needed"
  | "blocked"
  | "quarantined";

export interface ModerationEvaluationInput {
  title: string;
  content: string;
  pollQuestion?: string;
  pollOptions?: string[];
}

export interface ModerationEvaluationResult {
  classification: ContentClassification;
  confidence: number;
  decision: ModerationDecision;
  explanation: string;
  studentMessage: string;
  suggestedClub?: string;
  languageDetected: string;
  signals: Record<string, unknown>;
}

const HARMFUL_PATTERNS = [
  /\b(kill|murder|bomb|attack|shoot|stab|threat|doxx|harass)\b/i,
  /\b(tuer|menace|harcèlement|insulte|agresser)\b/i,
  /(تهديد|قتل|إرهاب|سب|شتم)/u,
];

const PROMOTIONAL_PATTERNS = [
  /\b(buy now|discount|promo code|affiliate|whatsapp\.com\/invite|t\.me\/joinchat|dm for price|for sale|selling)\b/i,
  /\b(code promo|réduction|à vendre|livraison|prix|contactez-moi sur whatsapp|offre commerciale|publicité)\b/i,
  /\b(tbi3|lbi3|prix dyal|promotion|livraison gratuite|compte à vendre|abonnement)\b/i,
  /(للبيع|تخفيض|عرض خاص|كود برومو|توصيل مجاني)/u,
];

const OFF_TOPIC_PATTERNS = [
  /\b(raja|wydad|real madrid|barcelona|champions league|football match|koora|fifa|gaming|ps5|netflix|movie)\b/i,
  /\b(match de foot|équipe nationale|série netflix|jeux vidéo|sortie entre amis)\b/i,
  /(مباراة كرة|الرجاء|الوداد|فيلم|مسلسل)/u,
];

const ACADEMIC_SIGNALS = [
  /\b(cours|td|tp|examen|exam|rattrapage|module|semestre|s1|s2|s3|s4|s5|s6|licence|master|pfe|projet|algorithme|analyse|algèbre|physique|chimie|biologie|géologie|math|programmation|python|java|c\+\+|sql|révision|exercice|solution|prof|amphi|faculté|fsm)\b/i,
  /\b(imti7an|rattrapage|drari|wach|kifach|shar7|exercice|polycopié|résumé|méthode|étude|réviser|chapitre|équation|intégrale|matrice|circuit|molécule)\b/i,
  /(امتحان|درس|تمرين|محاضرة|كلية|رياضيات|فيزياء|كيمياء|بيولوجيا|برمجة|مراجعة|شعبة|فصل)/u,
];

function detectLanguage(text: string): string {
  const hasArabic = /[\u0600-\u06FF]/u.test(text);
  const hasFrench = /\b(le|la|les|des|pour|avec|dans|est|sont|exercice|cours|université)\b/i.test(text);
  const hasDarijaLatin = /\b(wach|kifach|bghit|drari|dyal|mzyan|chkon|fin|imta)\b/i.test(text);

  if (hasArabic && (hasFrench || hasDarijaLatin)) return "mixed";
  if (hasArabic) return "arabic";
  if (hasDarijaLatin) return "darija_latin";
  if (hasFrench) return "french";
  return "english";
}

/**
 * Server-side intelligent academic content moderation engine.
 * Evaluates meaning, academic relevance, promotional intent, and safety
 * across French, Arabic, Moroccan Darija (Arabic & Latin script), and English.
 */
export function evaluateAcademicContent(
  input: ModerationEvaluationInput
): ModerationEvaluationResult {
  const combined = [
    input.title,
    input.content,
    input.pollQuestion ?? "",
    ...(input.pollOptions ?? []),
  ]
    .join(" ")
    .trim();

  const languageDetected = detectLanguage(combined);
  const urlCount = (combined.match(/https?:\/\/[^\s]+/gi) ?? []).length;

  // 1. Harmful / Abusive check (highest priority)
  if (HARMFUL_PATTERNS.some((rx) => rx.test(combined))) {
    return {
      classification: "harmful",
      confidence: 0.94,
      decision: "quarantined",
      explanation: "Potential harassment, threat, or abusive content detected.",
      studentMessage:
        "Your submission has been held for safety review because it may violate community safety guidelines.",
      languageDetected,
      signals: { harmfulMatch: true, urlCount },
    };
  }

  // 2. Promotional / Commercial check
  const promoMatch = PROMOTIONAL_PATTERNS.some((rx) => rx.test(combined));
  if (promoMatch || urlCount >= 3) {
    return {
      classification: "promotional",
      confidence: promoMatch ? 0.91 : 0.82,
      decision: "blocked",
      explanation: promoMatch
        ? "Commercial or promotional intent detected."
        : "Multiple external promotional links detected.",
      studentMessage:
        "Promotional and commercial content is not permitted in the main Community. Please review the Community guidelines before submitting another post.",
      languageDetected,
      signals: { promoMatch, urlCount },
    };
  }

  // 3. Academic relevance check
  const academicMatches = ACADEMIC_SIGNALS.filter((rx) => rx.test(combined)).length;

  // 4. Off-topic check (only if no strong academic context)
  const offTopicMatch = OFF_TOPIC_PATTERNS.some((rx) => rx.test(combined));
  if (offTopicMatch && academicMatches === 0) {
    return {
      classification: "off_topic",
      confidence: 0.88,
      decision: "blocked",
      explanation: "Content appears unrelated to academic studies (sports/entertainment).",
      studentMessage:
        "This post doesn't appear to be related to academic studies. The main Community is reserved for academic discussions. You may be able to share this topic in a relevant Club.",
      suggestedClub: "Sports / University Life Clubs",
      languageDetected,
      signals: { offTopicMatch, academicMatches },
    };
  }

  // 5. Needs context (very short or ambiguous without clear academic signals)
  if (combined.length < 20 && academicMatches === 0) {
    return {
      classification: "needs_context",
      confidence: 0.65,
      decision: "clarification_needed",
      explanation: "Submission is too brief and lacks clear academic context.",
      studentMessage:
        "Could you add more context to explain how this post relates to academic studies?",
      languageDetected,
      signals: { length: combined.length, academicMatches },
    };
  }

  // 6. Academic — Allowed
  return {
    classification: "academic",
    confidence: academicMatches > 0 ? 0.95 : 0.8,
    decision: "approved",
    explanation: "Content is consistent with academic and student study discussions.",
    studentMessage: "Published to the Community.",
    languageDetected,
    signals: { academicMatches, urlCount },
  };
}
