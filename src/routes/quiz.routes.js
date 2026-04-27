const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const {
  getCategories,
  generateQuiz,
  submitQuiz,
  getResult,
  getHistory,
  getLeaderboard,
} = require('../controllers/quiz.controller');

router.get('/categories', getCategories);
router.get('/leaderboard', getLeaderboard);
router.post('/generate', protect, generateQuiz);
router.post('/submit', protect, submitQuiz);
router.get('/history', protect, getHistory);
router.get('/result/:resultId', protect, getResult);

module.exports = router;
