const express = require("express");
const router = express.Router();
const { getQuestions } = require("../services/questionService");
const { getDetailedFeedback } = require("../services/feedbackService");

router.post("/start", (req, res) => {
  const { profession, level } = req.body;

  try {
    const questions = getQuestions(profession, level);
    res.json({ questions });
  } catch (error) {
    console.error("Question generation failed:", error.message);
    res.status(400).json({
      questions: []
    });
  }
});

router.post("/feedback", async (req, res) => {
  try {
    const { question, answer, profession, level } = req.body;

    const feedback = await getDetailedFeedback({
      question,
      answer,
      profession,
      level
    });

    res.json(feedback);
  } catch (error) {
    console.error("Feedback generation failed:", error.message);
    res.status(500).json({
      summary: "Unable to generate feedback right now.",
      score: 0,
      strengths: [],
      improvements: ["Try again in a moment."],
      missingPoints: [],
      followUpQuestion: "",
      sampleImprovedAnswer: "",
      coaching: {
        clarityScore: 0,
        structureScore: 0,
        confidenceScore: 0,
        relevanceScore: 0,
        fillerWordCount: 0,
        answerFormat: "Unstructured",
        starCoverage: {
          situation: false,
          task: false,
          action: false,
          result: false
        },
        readability: ""
      },
      nextStepPlan: []
    });
  }
});

module.exports = router;
