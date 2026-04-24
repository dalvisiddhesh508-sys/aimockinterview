const questionEl = document.getElementById("question");
const answerEl = document.getElementById("answer");
const feedbackEl = document.getElementById("feedback");
const questionMetaEl = document.getElementById("questionMeta");
const progressFillEl = document.getElementById("progressFill");
const progressTextEl = document.getElementById("progressText");
const answerStatsEl = document.getElementById("answerStats");
const quickTipEl = document.getElementById("quickTip");

let questions = [];
let index = 0;
let isCurrentSubmitted = false;
const askedQuestionKeys = new Set();

function normalizeQuestion(item, i) {
  if (typeof item === "string") {
    return {
      id: `q-${i}`,
      text: item,
      format: "Technical",
      difficulty: "Medium",
      stage: `Level ${i + 1}`,
      isFollowUp: false
    };
  }

  return {
    id: item.id || `q-${i}`,
    text: item.text || "No question available",
    format: item.format || "Technical",
    difficulty: item.difficulty || "Medium",
    stage: item.stage || `Level ${i + 1}`,
    isFollowUp: Boolean(item.isFollowUp)
  };
}

function getQuestionKey(question) {
  if (!question) return "";
  return String(question.text || "").trim().toLowerCase();
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function scoreClass(score) {
  if (score >= 75) return "good";
  if (score >= 50) return "mid";
  return "low";
}

function metricBlock(label, score) {
  const safeScore = Number(score || 0);
  return `
    <div class="kpi-item">
      <div class="kpi-header"><span>${escapeHtml(label)}</span><span>${safeScore}/100</span></div>
      <div class="kpi-track"><div class="kpi-fill ${scoreClass(safeScore)}" style="width:${safeScore}%;"></div></div>
    </div>
  `;
}

function setFeedbackMessage(text) {
  feedbackEl.innerHTML = `<div class="feedback-shell"><p class="feedback-note">${escapeHtml(text)}</p></div>`;
}

function getSpeechRecognition() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function speakText(text) {
  if (!text || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function getStoredAnalytics() {
  try {
    return JSON.parse(localStorage.getItem("interviewAnalytics") || "{}");
  } catch (_) {
    return {};
  }
}

function saveAnalytics(data) {
  localStorage.setItem("interviewAnalytics", JSON.stringify(data));
}

function updateAnalytics(feedback, currentQuestion) {
  const stats = getStoredAnalytics();

  stats.totalAnswers = Number(stats.totalAnswers || 0) + 1;
  stats.totalScore = Number(stats.totalScore || 0) + Number(feedback?.score || 0);
  stats.avgScore = Math.round(stats.totalScore / stats.totalAnswers);

  const coaching = feedback?.coaching || {};
  const categories = ["clarityScore", "structureScore", "confidenceScore", "relevanceScore"];

  stats.categoryTotals = stats.categoryTotals || {};
  stats.categoryAverages = stats.categoryAverages || {};

  categories.forEach((key) => {
    stats.categoryTotals[key] = Number(stats.categoryTotals[key] || 0) + Number(coaching[key] || 0);
    stats.categoryAverages[key] = Math.round(stats.categoryTotals[key] / stats.totalAnswers);
  });

  const format = currentQuestion?.format || "Technical";
  stats.formatStats = stats.formatStats || {};
  const existing = stats.formatStats[format] || { count: 0, totalScore: 0 };
  existing.count += 1;
  existing.totalScore += Number(feedback?.score || 0);
  stats.formatStats[format] = existing;

  stats.lastUpdated = new Date().toISOString();
  saveAnalytics(stats);
}

function updateProgress() {
  if (!questions.length) return;
  const current = Math.min(index + 1, questions.length);
  const percent = Math.round((current / questions.length) * 100);

  if (progressFillEl) progressFillEl.style.width = `${percent}%`;
  if (progressTextEl) progressTextEl.innerText = `Question ${current} of ${questions.length} (${percent}%)`;
}

function updateAnswerStats() {
  if (!answerEl || !answerStatsEl) return;

  const text = String(answerEl.value || "").trim();
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const seconds = Math.max(0, Math.round((words / 130) * 60));
  answerStatsEl.innerText = `Words: ${words} | Approx. speaking time: ${seconds} sec`;
}

function getTipForQuestion(q) {
  if (!q) return "Use STAR: Situation, Task, Action, Result.";

  const byFormat = {
    Behavioral: "Share a real story. Keep it in STAR order.",
    Technical: "Start with a plain definition, then add one practical example.",
    Situational: "Explain your priority order and why.",
    "Role-Specific": "Show how your actions support team goals and outcomes.",
    Coding: "Explain your approach, edge cases, and time complexity.",
    "Case Study": "Break the problem into steps and mention tradeoffs.",
    "Adaptive Follow-up": "Answer directly and include one measurable result."
  };

  const byDifficulty = {
    Easy: "Keep it simple and direct.",
    Medium: "Add one concrete example.",
    Hard: "Include tradeoffs and risks.",
    Expert: "Discuss metrics, impact, and long-term decisions."
  };

  return `${byFormat[q.format] || byFormat.Technical} ${byDifficulty[q.difficulty] || ""}`.trim();
}

function showTip() {
  const q = questions[index];
  if (!quickTipEl) return;
  quickTipEl.innerText = `Tip: ${getTipForQuestion(q)}`;
}

window.showTip = showTip;

function replayQuestion() {
  const q = questions[index];
  if (!q) {
    finishInterview();
    return;
  }
  speakText(q.text);
}

window.replayQuestion = replayQuestion;

async function loadInterview() {
  const res = await fetch("/api/interview/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      profession: localStorage.getItem("profession"),
      level: localStorage.getItem("level")
    })
  });

  const data = await res.json();
  questions = Array.isArray(data.questions) ? data.questions.map(normalizeQuestion) : [];

  if (!questions.length) {
    questionEl.innerText = "No questions were generated. Please go back and try again.";
    return;
  }

  ask();
}

function ask() {
  while (index < questions.length && askedQuestionKeys.has(getQuestionKey(questions[index]))) {
    index += 1;
  }

  const q = questions[index];
  if (!q) return;

  askedQuestionKeys.add(getQuestionKey(q));
  isCurrentSubmitted = false;
  questionEl.innerText = q.text;
  questionMetaEl.innerText = `Format: ${q.format} | Difficulty: ${q.difficulty} | ${q.stage}`;
  quickTipEl.innerText = `Tip: ${getTipForQuestion(q)}`;
  updateProgress();
  updateAnswerStats();
  speakText(q.text);
}

function startVoice() {
  const SpeechRecognition = getSpeechRecognition();

  if (!SpeechRecognition) {
    setFeedbackMessage("Voice input is not supported in this browser. Please type your answer.");
    return;
  }

  const rec = new SpeechRecognition();
  rec.lang = "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  rec.onresult = (e) => {
    answerEl.value = e.results?.[0]?.[0]?.transcript || "";
    updateAnswerStats();
  };

  rec.onerror = () => {
    setFeedbackMessage("Could not capture voice clearly. Please try again or type your answer.");
  };

  rec.start();
}

window.startVoice = startVoice;

function starCoverageText(starCoverage) {
  if (!starCoverage) return "STAR coverage not available.";

  const map = [
    ["Situation", starCoverage.situation],
    ["Task", starCoverage.task],
    ["Action", starCoverage.action],
    ["Result", starCoverage.result]
  ];

  return map.map(([label, done]) => `${label}: ${done ? "Yes" : "No"}`).join(" | ");
}

function renderFeedback(data, currentQuestion) {
  const score = Number(data?.score || 0);
  const friendlyFeedback = data?.summary?.trim() || "You are improving well. Keep going.";
  const tip =
    (Array.isArray(data?.improvements) && data.improvements[0]) ||
    (Array.isArray(data?.nextStepPlan) && data.nextStepPlan[0]) ||
    "Keep going. Answer in simple STAR format.";

  feedbackEl.innerHTML = `
    <div class="feedback-shell">
      <p class="feedback-summary">Nice work. Here is your feedback.</p>
      <span class="score-pill ${scoreClass(score)}">Score ${score}/100</span>
      <div class="feedback-card">
        <h4>Feedback</h4>
        <p>${escapeHtml(friendlyFeedback)}</p>
      </div>
      <div class="feedback-card">
        <h4>Tip</h4>
        <p>${escapeHtml(tip)}</p>
      </div>
    </div>
  `;

  const spokenFeedback = `Nice work. Your score is ${score}. Feedback: ${friendlyFeedback}. Tip: ${tip}`;
  updateAnalytics(data, currentQuestion);

  return spokenFeedback;
}

async function submitAnswer() {
  const currentQuestion = questions[index];
  const currentAnswer = String(answerEl.value || "").trim();

  if (!currentQuestion) return;
  if (isCurrentSubmitted) {
    setFeedbackMessage("Feedback already generated. Click Next for the next question.");
    return;
  }
  if (!currentAnswer) {
    setFeedbackMessage("Please enter your answer, then click Submit.");
    return;
  }

  setFeedbackMessage("Generating detailed feedback...");

  try {
    const res = await fetch("/api/interview/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: currentQuestion.text,
        answer: currentAnswer,
        profession: localStorage.getItem("profession"),
        level: localStorage.getItem("level")
      })
    });

    const data = await res.json();
    const spokenFeedback = renderFeedback(data, currentQuestion);
    speakText(spokenFeedback);
    isCurrentSubmitted = true;

  } catch (_) {
    setFeedbackMessage("Unable to generate feedback right now. Please try again with a more detailed answer.");
  }
}

window.submitAnswer = submitAnswer;

function finishInterview() {
  const sessions = Number(localStorage.getItem("sessions") || 0) + 1;
  localStorage.setItem("sessions", sessions);
  localStorage.setItem("lastInterviewAt", new Date().toISOString());
  alert("Interview completed");
  location.href = "dashboard.html";
}

function next() {
  if (!questions[index]) return;
  if (!isCurrentSubmitted) {
    setFeedbackMessage("Please click Submit first to get feedback for this answer.");
    return;
  }

  index += 1;
  answerEl.value = "";
  updateAnswerStats();

  if (index < questions.length) {
    ask();
  } else {
    finishInterview();
  }
}

window.next = next;

function goBack() {
  location.href = "dashboard.html";
}

window.goBack = goBack;

function exitInterview() {
  location.href = "dashboard.html";
}

window.exitInterview = exitInterview;

answerEl?.addEventListener("input", updateAnswerStats);
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "Enter") submitAnswer();
});

loadInterview();
