const express = require("express");
const router = express.Router();

// Simple email login (NO JWT)
router.post("/login", (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  res.json({
    success: true,
    email,
    message: "Login successful"
  });
});

module.exports = router;