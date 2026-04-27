const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  id: { type: Number, required: true },
  question: { type: String, required: true },
  options: {
    type: [String],
    validate: [arr => arr.length === 4, 'Exactly 4 options required'],
  },
  correctAnswer: { type: String, required: true },
  explanation: { type: String, default: '' },
});

const quizSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    categoryName: { type: String },
    prompt: {
      type: String,
      required: [true, 'Prompt is required'],
      maxlength: [500, 'Prompt cannot exceed 500 characters'],
    },
    questions: [questionSchema],
    totalQuestions: { type: Number, default: 20 },
    status: {
      type: String,
      enum: ['generated', 'attempted', 'completed'],
      default: 'generated',
    },
    timeTaken: { type: Number, default: 0 }, // seconds
    generationTime: { type: Number, default: 0 }, // ms
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Quiz', quizSchema);
