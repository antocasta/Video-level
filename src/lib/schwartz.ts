import Anthropic from "@anthropic-ai/sdk";

export const SCHWARTZ_LEVELS = [
  "unaware",
  "problem_aware",
  "solution_aware",
  "product_aware",
  "most_aware",
] as const;

export type SchwartzLevel = (typeof SCHWARTZ_LEVELS)[number];

export const SCHWARTZ_LEVEL_LABELS: Record<SchwartzLevel, string> = {
  unaware: "Unaware",
  problem_aware: "Problem Aware",
  solution_aware: "Solution Aware",
  product_aware: "Product Aware",
  most_aware: "Most Aware",
};

export interface SchwartzAnalysis {
  level: SchwartzLevel;
  level_label: string;
  confidence: number;
  reasoning: string;
  key_signals: string[];
  improvement_suggestions: {
    target_level: SchwartzLevel;
    target_level_label: string;
    suggestions: string[];
  };
  detected_language: string;
}

const SYSTEM_PROMPT = `You are an expert direct-response copywriter and marketing strategist. Your specialty is Eugene Schwartz's framework of "5 Levels of Customer Awareness" from the book Breakthrough Advertising.

The five levels (in order from coldest to warmest audience) are:

1. UNAWARE — The prospect has no idea they have a problem, a need, or a desire related to your product. Copy at this level usually opens with a story, a shocking fact, identity hook, or trend, and does NOT mention any solution or problem upfront.

2. PROBLEM AWARE — The prospect knows they have a pain, frustration, or unfulfilled desire, but does not know solutions exist. Copy agitates the problem, names the pain vividly, and validates the prospect's frustration.

3. SOLUTION AWARE — The prospect knows that solutions to their problem exist (a category, a method, an approach), but doesn't know about the specific product. Copy compares solution categories and positions a particular method/mechanism as superior.

4. PRODUCT AWARE — The prospect knows the specific product exists but isn't yet convinced it's right for them. Copy focuses on differentiation, proof, social proof, guarantees, and overcoming specific objections.

5. MOST AWARE — The prospect knows the product, trusts the brand, and is essentially ready to buy. Copy here is offer-driven: price, urgency, bonuses, "buy now," upsells, scarcity.

Your job: classify a video script into the single MOST DOMINANT level. A video can blend levels — choose the one that best describes the OPENING and the OVERALL framing of the message, since that determines who the message is "speaking to".

You must respond with a single JSON object — no prose, no markdown fences — with this exact shape:

{
  "level": "unaware" | "problem_aware" | "solution_aware" | "product_aware" | "most_aware",
  "confidence": <number 0-100>,
  "reasoning": "<2-4 sentences explaining your classification, in the language of the script>",
  "key_signals": ["<short quote or paraphrase from the script>", "<another>", "<another>"],
  "improvement_suggestions": {
    "target_level": "<one of the 5 levels>",
    "suggestions": ["<concrete rewrite or addition #1>", "<#2>", "<#3>"]
  },
  "detected_language": "<ISO 639-1 code, e.g. 'it', 'en'>"
}

Rules:
- Always answer in the same language as the input script (Italian script → Italian reasoning and suggestions).
- "key_signals" must be specific, ideally short verbatim excerpts (max 12 words each).
- "target_level" in improvement_suggestions is the next level to move the audience to (usually current+1, but can be same level if the copy is weak at its own level).
- "suggestions" must be 3 actionable, concrete rewrites — not generic advice.
- Confidence: 90+ if signals are unambiguous, 60-80 if mixed, below 60 only if the script is too short/unclear.
- Output ONLY valid JSON. No \`\`\`json fences, no explanation outside the JSON.`;

function getModel(): string {
  return process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";
}

function extractJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    return trimmed.slice(first, last + 1);
  }
  return trimmed;
}

export async function classifyScript(script: string): Promise<SchwartzAnalysis> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY non configurata. Aggiungila a .env.local."
    );
  }

  const client = new Anthropic({ apiKey });

  const response = await client.messages.create({
    model: getModel(),
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Analizza questo script video e classifica il livello di consapevolezza Schwartz dominante. Rispondi SOLO con il JSON richiesto.\n\n--- SCRIPT ---\n${script}\n--- FINE SCRIPT ---`,
      },
    ],
  });

  const textBlock = response.content.find((c) => c.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Risposta vuota dal modello.");
  }

  let parsed: {
    level: SchwartzLevel;
    confidence: number;
    reasoning: string;
    key_signals: string[];
    improvement_suggestions: {
      target_level: SchwartzLevel;
      suggestions: string[];
    };
    detected_language: string;
  };

  try {
    parsed = JSON.parse(extractJson(textBlock.text));
  } catch {
    throw new Error(
      "Il modello non ha restituito JSON valido. Riprova tra qualche secondo."
    );
  }

  if (!SCHWARTZ_LEVELS.includes(parsed.level)) {
    throw new Error(`Livello non valido restituito dal modello: ${parsed.level}`);
  }

  const targetLevel = SCHWARTZ_LEVELS.includes(parsed.improvement_suggestions?.target_level)
    ? parsed.improvement_suggestions.target_level
    : parsed.level;

  return {
    level: parsed.level,
    level_label: SCHWARTZ_LEVEL_LABELS[parsed.level],
    confidence: Math.max(0, Math.min(100, Math.round(parsed.confidence ?? 0))),
    reasoning: parsed.reasoning ?? "",
    key_signals: Array.isArray(parsed.key_signals) ? parsed.key_signals.slice(0, 6) : [],
    improvement_suggestions: {
      target_level: targetLevel,
      target_level_label: SCHWARTZ_LEVEL_LABELS[targetLevel],
      suggestions: Array.isArray(parsed.improvement_suggestions?.suggestions)
        ? parsed.improvement_suggestions.suggestions.slice(0, 5)
        : [],
    },
    detected_language: parsed.detected_language ?? "unknown",
  };
}
