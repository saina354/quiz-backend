const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: Number,
  question: String,
  options: [String],
  selectedOption: String,
  correctAnswer: String,
  isCorrect: Boolean,
  explanation: String,
});

const resultSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    categoryName: String,
    prompt: String,
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    percentage: { type: Number, required: true },
    timeTaken: { type: Number, default: 0 }, // seconds
    answers: [answerSchema],
    grade: {
      type: String,
      enum: ['A+', 'A', 'B', 'C', 'D', 'F'],
      default: 'F',
    },
  },
  {
    timestamps: true,
  }
);

// Auto calculate grade before save
resultSchema.pre('save', function (next) {
  const p = this.percentage;
  if (p >= 90) this.grade = 'A+';
  else if (p >= 80) this.grade = 'A';
  else if (p >= 70) this.grade = 'B';
  else if (p >= 60) this.grade = 'C';
  else if (p >= 40) this.grade = 'D';
  else this.grade = 'F';
  next();
});

module.exports = mongoose.model('Result', resultSchema);
