const MODEL = "gemini-1.5-flash";

const FILLER_WORDS = ["um", "uh", "like", "you know", "actually", "basically", "literally"];
const HEDGING_WORDS = ["maybe", "probably", "i think", "i guess", "kind of", "sort of", "not sure"];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function countPattern(text, pattern) {
  const matches = text.match(pattern);
  return matches ? matches.length : 0;
}

function detectStarCoverage(lowerAnswer) {
  return {
    situation: /\b(situation|context|background|when|project)\b/.test(lowerAnswer),
    task: /\b(task|goal|objective|responsibility|needed to)\b/.test(lowerAnswer),
    action: /\b(action|did|implemented|built|created|solved|improved)\b/.test(lowerAnswer),
    result: /\b(result|impact|improved|reduced|increased|saved|outcome|metric|%)\b/.test(lowerAnswer)
  };
}

function inferAnswerFormat(starCoverage) {
  const starParts = Object.values(starCoverage).filter(Boolean).length;
  if (starParts >= 3) return "STAR";
  if (starParts === 2) return "Partial STAR";
  return "Unstructured";
}

function getRelevanceLabel(relevanceScore) {
  if (relevanceScore >= 70) return "related";
  if (relevanceScore >= 45) return "partly related";
  return "not related";
}

function buildFallbackFeedback({ question = "", answer = "", profession = "", level = "" }) {
  const trimmed = String(answer || "").trim();
  const lowerAnswer = trimmed.toLowerCase();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  if (!trimmed) {
    return {
      summary: "Your answer is empty, so the score is low.",
      score: 5,
      strengths: ["You are practicing consistently, which is a strong habit."],
      improvements: [
        "Use 4 parts: Situation, Task, Action, Result.",
        "Keep your answer around 60 to 120 words.",
        "Add one real example from your work or project."
      ],
      missingPoints: ["No clear point", "No example", "No result"],
      followUpQuestion: "",
      sampleImprovedAnswer:
        "In this situation, my goal was clear. I took specific actions, and the result was measurable. I learned one key lesson and reused it in my next task.",
      coaching: {
        clarityScore: 15,
        structureScore: 10,
        confidenceScore: 20,
        relevanceScore: 15,
        fillerWordCount: 0,
        answerFormat: "Unstructured",
        starCoverage: { situation: false, task: false, action: false, result: false },
        readability: "Needs improvement"
      },
      nextStepPlan: [
        "Answer in STAR format.",
        "Add one measurable result.",
        "Keep your language simple and direct."
      ]
    };
  }

  const strengths = [];
  const improvements = [];
  const missingPoints = [];

  const fillerPattern = new RegExp(`\\b(${FILLER_WORDS.join("|")})\\b`, "g");
  const fillerWordCount = countPattern(lowerAnswer, fillerPattern);

  const hedgingPattern = new RegExp(`\\b(${HEDGING_WORDS.join("|")})\\b`, "g");
  const hedgingCount = countPattern(lowerAnswer, hedgingPattern);

  const sentenceCount = Math.max(1, trimmed.split(/[.!?]+/).filter((s) => s.trim()).length);
  const avgWordsPerSentence = wordCount / sentenceCount;

  const starCoverage = detectStarCoverage(lowerAnswer);
  const answerFormat = inferAnswerFormat(starCoverage);

  const questionTokens = String(question || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 4);
  const overlap = questionTokens.filter((w) => lowerAnswer.includes(w)).length;
  const relevanceScore = questionTokens.length
    ? clamp(Math.round((overlap / questionTokens.length) * 100), 20, 100)
    : 70;
  const relevanceLabel = getRelevanceLabel(relevanceScore);
  const isRelated = relevanceScore >= 45;

  const structureScore = clamp(Object.values(starCoverage).filter(Boolean).length * 25, 10, 100);
  const clarityBase = 65 + (wordCount >= 45 ? 10 : -8) + (avgWordsPerSentence <= 22 ? 6 : -5) - fillerWordCount * 3;
  const clarityScore = clamp(Math.round(clarityBase), 20, 100);
  const confidenceScore = clamp(75 - hedgingCount * 8 - fillerWordCount * 4 + (wordCount >= 50 ? 8 : 0), 20, 100);

  if (wordCount >= 45) strengths.push("You gave enough detail to evaluate your thinking.");
  else {
    improvements.push("Add 1 to 2 more lines so your answer feels complete.");
    missingPoints.push("Low detail");
  }

  if (structureScore >= 75) strengths.push("Your answer has a strong STAR-like structure.");
  else {
    improvements.push("Use STAR order clearly: Situation, Task, Action, Result.");
    missingPoints.push("Weak structure");
  }

  if (fillerWordCount <= 1) strengths.push("Your language is clean with very few filler words.");
  else {
    improvements.push(`Reduce filler words like 'um' and 'like' (found ${fillerWordCount}).`);
    missingPoints.push("Too many fillers");
  }

  if (confidenceScore >= 70) strengths.push("Your tone sounds reasonably confident.");
  else {
    improvements.push("Use confident words like 'I did' and 'I decided'.");
    missingPoints.push("Low confidence tone");
  }

  if (relevanceScore >= 70) strengths.push("Your answer is clearly related to the question.");
  else if (relevanceScore >= 45) strengths.push("Your answer is partly related to the question.");
  else {
    improvements.push("Start by directly answering the exact question in the first line.");
    missingPoints.push("Not question-related");
  }

  let score = clamp(
    Math.round(0.3 * clarityScore + 0.3 * structureScore + 0.2 * confidenceScore + 0.2 * relevanceScore),
    10,
    95
  );

  if (relevanceLabel === "not related") score = Math.min(score, 35);
  if (wordCount < 20) score = Math.min(score, 45);
  if (wordCount < 10) score = Math.min(score, 25);

  let summary = "";
  if (relevanceLabel === "not related") {
    summary = "Your answer is not related to the question. Please answer the exact question first, then add details.";
  } else if (relevanceLabel === "partly related") {
    summary = "Your answer is partly related. Keep it focused on the exact question and it will sound more professional.";
  } else if (score >= 80) {
    summary = `Strong answer. It is clear, related, and professional for a ${level || ""} ${profession || "role"} interview.`;
  } else if (score >= 60) {
    summary = "Fair answer. It is related, but structure and clarity need improvement.";
  } else {
    summary = "Weak answer. You need clearer structure and a direct point.";
  }

  const sampleImprovedAnswer =
    "In my last project, we had a deadline risk. My task was to stabilize delivery. I split work into priorities, fixed blockers first, and synced with the team daily. As a result, we shipped on time and reduced defects by 20%.";

  return {
    summary,
    score,
    strengths: strengths.slice(0, 4),
    improvements: improvements.slice(0, 4),
    missingPoints: [...new Set(missingPoints)].slice(0, 4),
    followUpQuestion: "",
    sampleImprovedAnswer,
    coaching: {
      clarityScore,
      structureScore,
      confidenceScore,
      relevanceScore,
      relevanceLabel,
      fillerWordCount,
      answerFormat,
      starCoverage,
      readability: avgWordsPerSentence <= 22 ? "Easy to follow" : "A bit dense"
    },
    isRelated,
    nextStepPlan: [
      "Start with one direct sentence that answers the question.",
      "Use STAR in short and simple lines.",
      "End with one measurable result."
    ]
  };
}

function extractJson(raw = "") {
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (_) {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch (_) {
      return null;
    }
  }
}

async function getGeminiFeedback(context) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    "You are an interview coach.",
    "Return strict JSON only with these keys:",
    "summary (string), score (0-100 integer), strengths (array of strings), improvements (array of strings), missingPoints (array of strings), followUpQuestion (string), sampleImprovedAnswer (string),",
    "coaching (object with clarityScore, structureScore, confidenceScore, relevanceScore, fillerWordCount, answerFormat, starCoverage, readability),",
    "nextStepPlan (array of strings).",
    "Set followUpQuestion to an empty string.",
    "Keep language short, simple, and human.",
    "Clearly state if the answer is related, partly related, or not related to the question.",
    "Use professional but simple wording.",
    "Be honest in scoring. Do not inflate scores.",
    "If answer is not related to the question, keep score low.",
    "Use an encouraging tone.",
    "When you mention flaws, keep them short and kind (2-4 words each).",
    "Keep strengths/improvements/missingPoints/max 4 each and nextStepPlan max 3.",
    `Profession: ${context.profession || "N/A"}`,
    `Level: ${context.level || "N/A"}`,
    `Question: ${context.question || "N/A"}`,
    `Answer: ${context.answer || ""}`
  ].join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json"
          }
        }),
        signal: controller.signal
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("\n") || "";

    const parsed = extractJson(rawText);
    if (!parsed || typeof parsed !== "object") return null;

    const coaching = parsed.coaching && typeof parsed.coaching === "object" ? parsed.coaching : {};
    const star = coaching.starCoverage && typeof coaching.starCoverage === "object" ? coaching.starCoverage : {};

    return {
      summary: String(parsed.summary || ""),
      score: Number.isFinite(Number(parsed.score))
        ? clamp(Number(parsed.score), 0, 100)
        : 0,
      strengths: Array.isArray(parsed.strengths)
        ? parsed.strengths.map(String).slice(0, 4)
        : [],
      improvements: Array.isArray(parsed.improvements)
        ? parsed.improvements.map(String).slice(0, 4)
        : [],
      missingPoints: Array.isArray(parsed.missingPoints)
        ? parsed.missingPoints.map(String).slice(0, 4)
        : [],
      followUpQuestion: String(parsed.followUpQuestion || ""),
      sampleImprovedAnswer: String(parsed.sampleImprovedAnswer || ""),
      coaching: {
        clarityScore: clamp(Number(coaching.clarityScore) || 0, 0, 100),
        structureScore: clamp(Number(coaching.structureScore) || 0, 0, 100),
        confidenceScore: clamp(Number(coaching.confidenceScore) || 0, 0, 100),
        relevanceScore: clamp(Number(coaching.relevanceScore) || 0, 0, 100),
        relevanceLabel: String(coaching.relevanceLabel || getRelevanceLabel(Number(coaching.relevanceScore) || 0)),
        fillerWordCount: clamp(Number(coaching.fillerWordCount) || 0, 0, 100),
        answerFormat: String(coaching.answerFormat || "Unstructured"),
        starCoverage: {
          situation: Boolean(star.situation),
          task: Boolean(star.task),
          action: Boolean(star.action),
          result: Boolean(star.result)
        },
        readability: String(coaching.readability || "")
      },
      isRelated:
        typeof parsed.isRelated === "boolean"
          ? parsed.isRelated
          : (Number(coaching.relevanceScore) || 0) >= 45,
      nextStepPlan: Array.isArray(parsed.nextStepPlan)
        ? parsed.nextStepPlan.map(String).slice(0, 3)
        : []
    };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function getDetailedFeedback(context = {}) {
  const aiFeedback = await getGeminiFeedback(context);
  if (aiFeedback) return aiFeedback;

  return buildFallbackFeedback(context);
}

module.exports = { getDetailedFeedback };
