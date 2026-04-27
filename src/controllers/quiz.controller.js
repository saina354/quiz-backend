const Quiz = require('../models/Quiz');
const Result = require('../models/Result');
const Category = require('../models/Category');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const { generateQuestions } = require('../services/llm.service');

// @route  GET /api/quiz/categories
// @access Public
exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort('order');
  res.status(200).json({ success: true, count: categories.length, data: categories });
});

// @route  POST /api/quiz/generate
// @access Private
exports.generateQuiz = asyncHandler(async (req, res, next) => {
  const { categoryId, prompt } = req.body;

  if (!categoryId || !prompt) {
    return next(new ErrorResponse('categoryId and prompt are required', 400));
  }

  const category = await Category.findById(categoryId);
  if (!category) return next(new ErrorResponse('Category not found', 404));
  if (!category.isActive) return next(new ErrorResponse('Category is not active', 400));

  // Call LLM
  let result;
  try {
    result = await generateQuestions(prompt, category.name);
  } catch (err) {
    return next(new ErrorResponse(`Question generation failed: ${err.message}`, 500));
  }

  const { questions, generationTime } = result;

  // Save quiz to DB
  const quiz = await Quiz.create({
    userId: req.user.id,
    category: category._id,
    categoryName: category.name,
    prompt,
    questions,
    totalQuestions: questions.length,
    generationTime,
  });

  // Increment category quiz count
  await Category.findByIdAndUpdate(categoryId, { $inc: { totalQuizzes: 1 } });

  // Return questions WITHOUT correctAnswer & explanation (revealed only on submit)
  const safeQuestions = questions.map(({ correctAnswer, explanation, ...q }) => q);

  res.status(201).json({
    success: true,
    data: {
      quizId: quiz._id,
      categoryName: category.name,
      categoryIcon: category.icon,
      prompt,
      questions: safeQuestions,
      totalQuestions: questions.length,
      generationTime,
    },
  });
});

// @route  POST /api/quiz/submit
// @access Private
exports.submitQuiz = asyncHandler(async (req, res, next) => {
  const { quizId, answers, timeTaken } = req.body;

  if (!quizId || !answers) {
    return next(new ErrorResponse('quizId and answers are required', 400));
  }

  const quiz = await Quiz.findById(quizId);
  if (!quiz) return next(new ErrorResponse('Quiz not found', 404));
  if (quiz.userId.toString() !== req.user.id.toString()) {
    return next(new ErrorResponse('Not authorized', 403));
  }
  if (quiz.status === 'completed') {
    return next(new ErrorResponse('Quiz already submitted', 400));
  }

  // Calculate score
  let score = 0;
  const review = quiz.questions.map((q) => {
    const userAnswer = answers.find((a) => a.questionId === q.id);
    const selected = userAnswer?.selectedOption || '';
    const isCorrect = selected === q.correctAnswer;
    if (isCorrect) score++;

    return {
      questionId: q.id,
      question: q.question,
      options: q.options,
      selectedOption: selected,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const total = quiz.questions.length;
  const percentage = Math.round((score / total) * 100);

  // Update quiz status
  quiz.status = 'completed';
  quiz.timeTaken = timeTaken || 0;
  await quiz.save();

  // Save result
  const resultDoc = await Result.create({
    userId: req.user.id,
    quizId: quiz._id,
    category: quiz.category,
    categoryName: quiz.categoryName,
    prompt: quiz.prompt,
    score,
    total,
    percentage,
    timeTaken: timeTaken || 0,
    answers: review,
  });

  // Update user stats
  await User.findByIdAndUpdate(req.user.id, {
    $inc: { totalQuizzes: 1, totalScore: percentage },
  });

  res.status(200).json({
    success: true,
    data: {
      resultId: resultDoc._id,
      score,
      total,
      percentage,
      grade: resultDoc.grade,
      timeTaken: timeTaken || 0,
      review,
    },
  });
});

// @route  GET /api/quiz/result/:resultId
// @access Private
exports.getResult = asyncHandler(async (req, res, next) => {
  const result = await Result.findById(req.params.resultId);
  if (!result) return next(new ErrorResponse('Result not found', 404));
  if (result.userId.toString() !== req.user.id.toString() && req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized', 403));
  }
  res.status(200).json({ success: true, data: result });
});

// @route  GET /api/quiz/history
// @access Private
exports.getHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const total = await Result.countDocuments({ userId: req.user.id });
  const results = await Result.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .select('-answers');

  res.status(200).json({
    success: true,
    count: results.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: results,
  });
});

// @route  GET /api/quiz/leaderboard
// @access Public
exports.getLeaderboard = asyncHandler(async (req, res) => {
  const leaderboard = await User.find({ role: 'user', isActive: true, totalQuizzes: { $gt: 0 } })
    .select('name totalQuizzes totalScore')
    .sort({ totalScore: -1 })
    .limit(10);

  const formatted = leaderboard.map((u, i) => ({
    rank: i + 1,
    name: u.name,
    totalQuizzes: u.totalQuizzes,
    avgScore: u.totalQuizzes > 0 ? Math.round(u.totalScore / u.totalQuizzes) : 0,
  }));

  res.status(200).json({ success: true, data: formatted });
});
