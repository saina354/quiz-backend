/**
 * seed.js — Database Seeder
 * Run:  node src/seed.js          → seeds the database
 * Run:  node src/seed.js --clear  → clears all data
 */

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const colors   = require('colors');
require('dotenv').config();

const User     = require('./models/User');
const Category = require('./models/Category');
const Quiz     = require('./models/Quiz');
const Result   = require('./models/Result');

// ─── Seed Data ───────────────────────────────────────────

const categories = [
  {
    name: 'Programming',
    description: 'Test your coding skills — React, JavaScript, Python, DSA, Node.js and more.',
    icon: '💻',
    color: '#3B82F6',
    topics: ['React', 'JavaScript', 'Python', 'Node.js', 'DSA', 'TypeScript', 'CSS', 'SQL'],
    order: 1,
    isActive: true,
  },
  {
    name: 'NEET',
    description: 'Biology, Chemistry and Physics questions for NEET aspirants.',
    icon: '🧬',
    color: '#10B981',
    topics: ['Biology', 'Zoology', 'Botany', 'Chemistry', 'Physics', 'Organic Chemistry'],
    order: 2,
    isActive: true,
  },
  {
    name: 'Class 1 to 10',
    description: 'School-level questions for students from Class 1 to Class 10.',
    icon: '📚',
    color: '#F59E0B',
    topics: ['Maths', 'Science', 'English', 'Hindi', 'Social Studies', 'GK'],
    order: 3,
    isActive: true,
  },
  {
    name: 'Inter (11-12)',
    description: 'Higher secondary level questions covering PCM, PCB, Commerce and Arts.',
    icon: '🎓',
    color: '#8B5CF6',
    topics: ['Physics', 'Chemistry', 'Maths', 'Biology', 'Accountancy', 'Economics', 'History'],
    order: 4,
    isActive: true,
  },
  {
    name: 'BPSC',
    description: 'Bihar Public Service Commission — General Studies, History, Geography and more.',
    icon: '🏛️',
    color: '#EF4444',
    topics: ['Bihar History', 'General Studies', 'Geography', 'Polity', 'Economy', 'Current Affairs'],
    order: 5,
    isActive: true,
  },
  {
    name: 'JPSC',
    description: 'Jharkhand Public Service Commission — State-specific and general topics.',
    icon: '🏔️',
    color: '#06B6D4',
    topics: ['Jharkhand History', 'Jharkhand GK', 'General Studies', 'Polity', 'Economy'],
    order: 6,
    isActive: true,
  },
  {
    name: 'Railway / UPSC',
    description: 'Railway RRB, NTPC, Group D and UPSC Civil Services preparation.',
    icon: '🚂',
    color: '#F97316',
    topics: ['General Knowledge', 'Current Affairs', 'Reasoning', 'Maths', 'History', 'Geography', 'Polity'],
    order: 7,
    isActive: true,
  },
  {
    name: 'Electrician',
    description: 'ITI Electrician trade — wiring, circuits, electrical theory and safety.',
    icon: '⚡',
    color: '#EAB308',
    topics: ['Electrical Theory', 'AC/DC Circuits', 'Wiring', 'Safety', 'Motors', 'Transformers'],
    order: 8,
    isActive: true,
  },
  {
    name: 'Engineering',
    description: 'GATE and university-level engineering — Mechanical, Civil, CS, Electronics.',
    icon: '⚙️',
    color: '#6366F1',
    topics: ['GATE', 'Mechanical Engineering', 'Civil Engineering', 'Computer Science', 'Electronics', 'Electrical'],
    order: 9,
    isActive: true,
  },
];

const adminUser = {
  name: process.env.ADMIN_NAME || 'Admin',
  email: process.env.ADMIN_EMAIL || 'admin@quizplatform.com',
  password: process.env.ADMIN_PASSWORD || 'Admin@1234',
  role: 'admin',
  isActive: true,
};

const sampleUsers = [
  { name: 'Rahul Kumar',  email: 'rahul@example.com',  password: 'Test@1234', role: 'user' },
  { name: 'Priya Sharma', email: 'priya@example.com',  password: 'Test@1234', role: 'user' },
  { name: 'Amit Singh',   email: 'amit@example.com',   password: 'Test@1234', role: 'user' },
  { name: 'Neha Gupta',   email: 'neha@example.com',   password: 'Test@1234', role: 'user' },
  { name: 'Vikram Patel', email: 'vikram@example.com', password: 'Test@1234', role: 'user' },
];

// ─── Connect & Seed ──────────────────────────────────────

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected'.cyan.underline);

    // ── Clear existing data ─────────────────────────────
    if (process.argv[2] === '--clear') {
      await Promise.all([
        User.deleteMany(),
        Category.deleteMany(),
        Quiz.deleteMany(),
        Result.deleteMany(),
      ]);
      console.log('✅ All data cleared!'.red.bold);
      process.exit(0);
    }

    // ── Clear before re-seeding ─────────────────────────
    await Promise.all([
      User.deleteMany(),
      Category.deleteMany(),
      Quiz.deleteMany(),
      Result.deleteMany(),
    ]);
    console.log('🗑  Cleared existing data'.yellow);

    // ── Seed Categories ──────────────────────────────────
    // FIX: insertMany() pre('save') hook nahi chalta
    // isliye slug yahan manually generate kar rahe hain
    const categoriesWithSlug = categories.map((cat) => ({
      ...cat,
      slug: cat.name
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, '')
        .replace(/\s+/g, '-'),
    }));
    const createdCategories = await Category.insertMany(categoriesWithSlug);
    console.log(`✅ ${createdCategories.length} categories seeded`.green);

    // ── Seed Admin ───────────────────────────────────────
    const admin = await User.create(adminUser);
    console.log(`✅ Admin user created → ${admin.email}`.green);

    // ── Seed Sample Users ────────────────────────────────
    // FIX: insertMany() bcrypt pre('save') hook nahi chalta
    // isliye User.create() loop use kar rahe hain — password hash hoga
    const createdUsers = [];
    for (const u of sampleUsers) {
      const created = await User.create(u);
      createdUsers.push(created);
    }
    console.log(`✅ ${createdUsers.length} sample users created`.green);

    // ── Seed Sample Quizzes & Results ────────────────────
    const programmingCat = createdCategories.find((c) => c.name === 'Programming');
    const neetCat        = createdCategories.find((c) => c.name === 'NEET');
    const railwayCat     = createdCategories.find((c) => c.name === 'Railway / UPSC');

    // Sample questions — no LLM needed for seed
    const sampleQuestions = (topic) =>
      Array.from({ length: 20 }, (_, i) => ({
        id: i + 1,
        question: `Sample ${topic} question ${i + 1}?`,
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 'Option A',
        explanation: 'Option A is correct because it is the sample answer.',
      }));

    const quizRecords   = [];
    const resultRecords = [];

    const quizData = [
      { user: createdUsers[0], cat: programmingCat, prompt: 'Give me 20 React hooks questions',      score: 16 },
      { user: createdUsers[1], cat: neetCat,        prompt: 'Give me 20 Biology questions for NEET', score: 14 },
      { user: createdUsers[2], cat: railwayCat,     prompt: 'Give me 20 GK questions for Railway',   score: 12 },
      { user: createdUsers[3], cat: programmingCat, prompt: 'Give me 20 JavaScript questions',        score: 18 },
      { user: createdUsers[4], cat: neetCat,        prompt: 'Give me 20 Chemistry questions',         score: 10 },
    ];

    for (const qd of quizData) {
      const questions = sampleQuestions(qd.cat.name);

      const quiz = await Quiz.create({
        userId:         qd.user._id,
        category:       qd.cat._id,
        categoryName:   qd.cat.name,
        prompt:         qd.prompt,
        questions,
        totalQuestions: 20,
        status:         'completed',
      });
      quizRecords.push(quiz);

      const percentage = Math.round((qd.score / 20) * 100);
      const answers = questions.map((q, i) => ({
        questionId:     q.id,
        question:       q.question,
        options:        q.options,
        selectedOption: i < qd.score ? q.correctAnswer : 'Option B',
        correctAnswer:  q.correctAnswer,
        isCorrect:      i < qd.score,
        explanation:    q.explanation,
      }));

      const result = await Result.create({
        userId:       qd.user._id,
        quizId:       quiz._id,
        category:     qd.cat._id,
        categoryName: qd.cat.name,
        prompt:       qd.prompt,
        score:        qd.score,
        total:        20,
        percentage,
        timeTaken:    Math.floor(Math.random() * 600) + 120,
        answers,
      });
      resultRecords.push(result);

      // Update user stats
      await User.findByIdAndUpdate(qd.user._id, {
        $inc: { totalQuizzes: 1, totalScore: percentage },
      });

      // Update category quiz count
      await Category.findByIdAndUpdate(qd.cat._id, {
        $inc: { totalQuizzes: 1 },
      });
    }

    console.log(`✅ ${quizRecords.length} sample quizzes seeded`.green);
    console.log(`✅ ${resultRecords.length} sample results seeded`.green);

    console.log('\n═══════════════════════════════════════'.cyan);
    console.log('  🎉 Database seeded successfully!'.green.bold);
    console.log('═══════════════════════════════════════'.cyan);
    console.log(`  Admin Email:    ${adminUser.email}`.yellow);
    console.log(`  Admin Password: ${adminUser.password}`.yellow);
    console.log('═══════════════════════════════════════\n'.cyan);

    process.exit(0);
  } catch (err) {
    console.error(`Seed Error: ${err.message}`.red.bold);
    console.error(err);
    process.exit(1);
  }
};

seedDB();