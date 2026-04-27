const axios = require('axios');

/**
 * LLM Service — plug-in ready
 * Works with any OpenAI-compatible API:
 *   OpenAI  → LLM_BASE_URL=https://api.openai.com/v1/chat/completions, LLM_MODEL=gpt-3.5-turbo
 *   Groq    → LLM_BASE_URL=https://api.groq.com/openai/v1/chat/completions, LLM_MODEL=llama3-8b-8192
 *   Gemini  → LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions, LLM_MODEL=gemini-1.5-flash
 *   Ollama  → LLM_BASE_URL=http://localhost:11434/v1/chat/completions, LLM_MODEL=llama3
 */
const generateQuestions = async (prompt, categoryName) => {
  const systemPrompt = `You are an expert quiz question generator for competitive exams and academics.
Generate exactly 20 multiple choice questions based on the user's topic and category.
Return ONLY a valid JSON array. No extra text. No markdown. No code blocks.

Required format:
[
  {
    "question": "Clear, concise question text?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Option A",
    "explanation": "Brief explanation of why this answer is correct."
  }
]

Rules:
- Exactly 20 questions
- Exactly 4 options per question
- correctAnswer must exactly match one of the 4 options (word for word)
- Questions should be relevant to the category: ${categoryName}
- Mix easy, medium, and hard difficulty
- No duplicate questions
- Explanations should be 1-2 sentences max`;

  const startTime = Date.now();

  const response = await axios.post(
    process.env.LLM_BASE_URL,
    {
      model: process.env.LLM_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.LLM_API_KEY}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000, // 60s timeout
    }
  );

  const generationTime = Date.now() - startTime;
  const raw = response.data.choices[0].message.content;

  // Strip any accidental markdown fences
  const cleaned = raw
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim();

  let questions;
  try {
    questions = JSON.parse(cleaned);
  } catch {
    // Try to extract JSON array if wrapped in text
    const match = cleaned.match(/\[[\s\S]*\]/);
    if (match) {
      questions = JSON.parse(match[0]);
    } else {
      throw new Error('LLM returned invalid JSON — check your LLM_BASE_URL and LLM_MODEL');
    }
  }

  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('LLM returned empty questions array');
  }

  // Add sequential IDs
  const numbered = questions.slice(0, 20).map((q, i) => ({
    id: i + 1,
    question: q.question,
    options: q.options,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation || '',
  }));

  return { questions: numbered, generationTime };
};

module.exports = { generateQuestions };
