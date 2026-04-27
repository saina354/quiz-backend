# ⚡ AI Quiz Platform — Backend

> Node.js + Express + MongoDB | Admin Panel Included

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Setup environment
```bash
cp .env.example .env
# Edit .env — add your MONGO_URI and LLM_API_KEY
```

### 3. Seed the database
```bash
npm run seed
# Creates: admin user + 9 categories + 5 sample users + sample quizzes
```

### 4. Start the server
```bash
npm run dev       # Development (nodemon)
npm start         # Production
```

Server runs at: **http://localhost:5000**

---

## 🔑 Default Credentials (after seed)

| Role  | Email                     | Password    |
|-------|---------------------------|-------------|
| Admin | admin@quizplatform.com    | Admin@1234  |
| User  | rahul@example.com         | Test@1234   |
| User  | priya@example.com         | Test@1234   |

---

## 🖥️ Admin Panel

Open `admin/index.html` in your browser (no server needed — pure HTML/JS).

Features:
- Dashboard with stats + charts
- User management (activate / deactivate / delete)
- Category management (add / edit / delete)
- All quiz results with grades
- Category-wise performance stats

---

## 📡 API Endpoints

### Auth
| Method | Route                       | Auth | Description        |
|--------|-----------------------------|------|--------------------|
| POST   | /api/auth/register          | No   | Register user      |
| POST   | /api/auth/login             | No   | Login              |
| GET    | /api/auth/me                | Yes  | Get profile        |
| PUT    | /api/auth/updateprofile     | Yes  | Update name        |
| PUT    | /api/auth/changepassword    | Yes  | Change password    |

### Quiz
| Method | Route                       | Auth | Description             |
|--------|-----------------------------|------|-------------------------|
| GET    | /api/quiz/categories        | No   | All categories          |
| GET    | /api/quiz/leaderboard       | No   | Top 10 users            |
| POST   | /api/quiz/generate          | Yes  | Generate 20 questions   |
| POST   | /api/quiz/submit            | Yes  | Submit + get score      |
| GET    | /api/quiz/history           | Yes  | Past quiz history       |
| GET    | /api/quiz/result/:id        | Yes  | Single result detail    |

### Admin
| Method | Route                          | Auth  | Description             |
|--------|--------------------------------|-------|-------------------------|
| GET    | /api/admin/dashboard           | Admin | Stats + charts data     |
| GET    | /api/admin/users               | Admin | All users (paginated)   |
| PUT    | /api/admin/users/:id/toggle    | Admin | Activate/deactivate     |
| DELETE | /api/admin/users/:id           | Admin | Delete user             |
| GET    | /api/admin/categories          | Admin | All categories          |
| POST   | /api/admin/categories          | Admin | Create category         |
| PUT    | /api/admin/categories/:id      | Admin | Update category         |
| DELETE | /api/admin/categories/:id      | Admin | Delete category         |
| GET    | /api/admin/results             | Admin | All results             |
| GET    | /api/admin/stats/category      | Admin | Category-wise stats     |

---

## 🤖 LLM Configuration

Edit `.env` — works with any OpenAI-compatible API:

```env
# Groq (free + fast)
LLM_BASE_URL=https://api.groq.com/openai/v1/chat/completions
LLM_MODEL=llama3-8b-8192

# OpenAI
LLM_BASE_URL=https://api.openai.com/v1/chat/completions
LLM_MODEL=gpt-3.5-turbo

# Gemini
LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
LLM_MODEL=gemini-1.5-flash

# Ollama (local)
LLM_BASE_URL=http://localhost:11434/v1/chat/completions
LLM_MODEL=llama3
```

---

## 🗂️ Project Structure

```
src/
├── app.js                  ← Express server entry point
├── seed.js                 ← Database seeder
├── config/
│   └── db.js               ← MongoDB connection
├── models/
│   ├── User.js             ← User schema
│   ├── Category.js         ← Category schema
│   ├── Quiz.js             ← Quiz + questions schema
│   └── Result.js           ← Result + answers schema
├── routes/
│   ├── auth.routes.js
│   ├── quiz.routes.js
│   └── admin.routes.js
├── controllers/
│   ├── auth.controller.js
│   ├── quiz.controller.js
│   └── admin.controller.js
├── middleware/
│   ├── auth.middleware.js  ← JWT protect + adminOnly
│   └── error.middleware.js ← Global error handler
├── services/
│   └── llm.service.js      ← LLM API — plug-in ready
└── utils/
    ├── asyncHandler.js
    └── errorResponse.js
admin/
└── index.html              ← Standalone admin panel
```

---

## 🌱 Seed Commands

```bash
npm run seed          # Seed fresh data
node src/seed.js --clear  # Clear all data
```
