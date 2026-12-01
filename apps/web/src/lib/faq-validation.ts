import { stripControlChars } from "@afreqa/core";

const VALID_CATEGORIES = ["TICKETING", "VENUE", "POLICIES", "TRANSPORT", "GENERAL"] as const;
type FaqCategoryType = (typeof VALID_CATEGORIES)[number];

export function validateFaqPayload(body: Record<string, unknown>) {
  const question =
    typeof body.question === "string" ? stripControlChars(body.question).trim() : "";
  if (!question || question.length > 300) {
    return { ok: false as const, error: "Question is required (max 300 chars)." };
  }

  const answer = typeof body.answer === "string" ? stripControlChars(body.answer).trim() : "";
  if (!answer || answer.length > 2000) {
    return { ok: false as const, error: "Answer is required (max 2000 chars)." };
  }

  const rawCat = typeof body.category === "string" ? body.category.trim().toUpperCase() : "GENERAL";
  if (!VALID_CATEGORIES.includes(rawCat as FaqCategoryType)) {
    return { ok: false as const, error: "Invalid FAQ category." };
  }

  const isPublished = typeof body.isPublished === "boolean" ? body.isPublished : true;

  return {
    ok: true as const,
    data: {
      question,
      answer,
      category: rawCat as FaqCategoryType,
      isPublished,
    },
  };
}
