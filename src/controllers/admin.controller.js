const User = require('../models/User');
const Quiz = require('../models/Quiz');
const Result = require('../models/Result');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');

// ─── DASHBOARD ───────────────────────────────────────────

// @route  GET /api/admin/dashboard
// @access Admin
exports.getDashboard = asyncHandler(async (req, res) => {
  const [totalUsers, totalQuizzes, totalResults, totalCategories] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Quiz.countDocuments(),
    Result.countDocuments(),
    Category.countDocuments({ isActive: true }),
  ]);

  // Users registered last 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const newUsers = await User.countDocuments({
    role: 'user',
    createdAt: { $gte: sevenDaysAgo },
  });

  // Average score
  const avgResult = await Result.aggregate([
    { $group: { _id: null, avgScore: { $avg: '$percentage' } } },
  ]);
  const avgScore = avgResult.length > 0 ? Math.round(avgResult[0].avgScore) : 0;

  // Quizzes per category
  const quizPerCategory = await Result.aggregate([
    { $group: { _id: '$categoryName', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 9 },
  ]);

  // Recent activity (last 5 results)
  const recentActivity = await Result.find()
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .limit(5)
    .select('userId categoryName percentage grade createdAt');

  res.status(200).json({
    success: true,
    data: {
      stats: { totalUsers, totalQuizzes, totalResults, totalCategories, newUsers, avgScore },
      quizPerCategory,
      recentActivity,
    },
  });
});

// ─── USER MANAGEMENT ─────────────────────────────────────

// @route  GET /api/admin/users
// @access Admin
exports.getAllUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const search = req.query.search || '';

  const query = search
    ? { role: 'user', $or: [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }] }
    : { role: 'user' };

  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(query),
  ]);

  res.status(200).json({ success: true, count: users.length, total, page, pages: Math.ceil(total / limit), data: users });
});

// @route  GET /api/admin/users/:id
// @access Admin
exports.getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new ErrorResponse('User not found', 404));
  res.status(200).json({ success: true, data: user });
});

// @route  PUT /api/admin/users/:id/toggle
// @access Admin
exports.toggleUserStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new ErrorResponse('User not found', 404));
  if (user.role === 'admin') return next(new ErrorResponse('Cannot deactivate admin', 403));

  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}`, data: user });
});

// @route  DELETE /api/admin/users/:id
// @access Admin
exports.deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new ErrorResponse('User not found', 404));
  if (user.role === 'admin') return next(new ErrorResponse('Cannot delete admin', 403));

  await Result.deleteMany({ userId: user._id });
  await Quiz.deleteMany({ userId: user._id });
  await user.deleteOne();

  res.status(200).json({ success: true, message: 'User and all their data deleted' });
});

// ─── CATEGORY MANAGEMENT ─────────────────────────────────

// @route  GET /api/admin/categories
// @access Admin
exports.getAllCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort('order');
  res.status(200).json({ success: true, count: categories.length, data: categories });
});

// @route  POST /api/admin/categories
// @access Admin
exports.createCategory = asyncHandler(async (req, res, next) => {
  const { name, description, icon, color, topics, order } = req.body;
  const existing = await Category.findOne({ name });
  if (existing) return next(new ErrorResponse('Category already exists', 400));

  const category = await Category.create({ name, description, icon, color, topics, order });
  res.status(201).json({ success: true, data: category });
});

// @route  PUT /api/admin/categories/:id
// @access Admin
exports.updateCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!category) return next(new ErrorResponse('Category not found', 404));
  res.status(200).json({ success: true, data: category });
});

// @route  DELETE /api/admin/categories/:id
// @access Admin
exports.deleteCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) return next(new ErrorResponse('Category not found', 404));
  await category.deleteOne();
  res.status(200).json({ success: true, message: 'Category deleted' });
});

// ─── QUIZ / RESULT MANAGEMENT ────────────────────────────

// @route  GET /api/admin/results
// @access Admin
exports.getAllResults = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const [results, total] = await Promise.all([
    Result.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-answers'),
    Result.countDocuments(),
  ]);

  res.status(200).json({ success: true, count: results.length, total, page, pages: Math.ceil(total / limit), data: results });
});

// @route  GET /api/admin/stats/category
// @access Admin
exports.getCategoryStats = asyncHandler(async (req, res) => {
  const stats = await Result.aggregate([
    {
      $group: {
        _id: '$categoryName',
        totalAttempts: { $sum: 1 },
        avgScore: { $avg: '$percentage' },
        maxScore: { $max: '$percentage' },
        minScore: { $min: '$percentage' },
      },
    },
    { $sort: { totalAttempts: -1 } },
  ]);
  res.status(200).json({ success: true, data: stats });
});
