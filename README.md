# VedaAI — AI Assessment Creator

> A production-ready full-stack system that lets teachers create assignments and generate AI-powered question papers in real time.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Data Flow](#2-data-flow)
3. [How Redis + BullMQ Works](#3-how-redis--bullmq-works)
4. [How WebSockets Update the Frontend](#4-how-websockets-update-the-frontend)
5. [Project Structure](#5-project-structure)
6. [Tech Stack](#6-tech-stack)
7. [Setup & Running Locally](#7-setup--running-locally)
8. [Docker Setup](#8-docker-setup)
9. [Environment Variables](#9-environment-variables)
10. [API Reference](#10-api-reference)
11. [AI Provider Configuration](#11-ai-provider-configuration)
12. [Features](#12-features)

---

1.<img width="1919" height="885" alt="image" src="https://github.com/user-attachments/assets/60b9d52c-d798-425f-8ad4-a98ad658a255" />
2. <img width="1919" height="894" alt="image" src="https://github.com/user-attachments/assets/e89b3a56-b7c8-4397-a781-3e366440996e" />
3. <img width="1918" height="859" alt="image" src="https://github.com/user-attachments/assets/58c8818f-c627-490e-bf58-58bfff9efab1" />
4. <img width="1918" height="852" alt="image" src="https://github.com/user-attachments/assets/eeb6f3b6-69ab-4e80-b64b-fded164de795" />
5. <img width="1919" height="908" alt="image" src="https://github.com/user-attachments/assets/dce3bef6-195c-4d15-ac15-dac686d28103" />




## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER                              │
│  Next.js 14 (App Router) + Zustand + TailwindCSS            │
│  WebSocket Client ←──────────────────────────────┐          │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP (REST)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   EXPRESS API SERVER                        │
│  POST /api/assignments  →  creates DB record + enqueues job │
│  GET  /api/papers/:id   →  returns cached/stored paper      │
│  POST /api/papers/:id/regenerate  →  re-enqueues job        │
└──────────────┬──────────────────────────────────────────────┘
               │ BullMQ job add
               ▼
┌─────────────────────────────────────────────────────────────┐
│                    REDIS                                    │
│  - BullMQ queue storage  (list: bull:question-generation)   │
│  - Job status cache      (key: job:status:<jobId>)          │
│  - Paper cache           (key: paper:<assignmentId>)        │
└──────────────┬──────────────────────────────────────────────┘
               │ BullMQ Worker poll
               ▼
┌─────────────────────────────────────────────────────────────┐
│                   BULLMQ WORKER                             │
│  1. Build structured AI prompt                              │
│  2. Call AI API (Anthropic / OpenAI / Mock)                 │
│  3. Parse + validate JSON response                          │
│  4. Save QuestionPaper to MongoDB                           │
│  5. Update Redis job state                                  │
│  6. Emit WebSocket event → Frontend                         │
└──────────────┬──────────────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────────────────┐
│                    MONGODB                                  │
│  collections: assignments, questionpapers                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Data Flow

### Assignment Creation → Paper Generation

```
Teacher fills form
        │
        ▼
[Frontend] POST /api/assignments  (multipart/form-data)
        │
        ▼
[Express] Validates input
        │  saves Assignment { status: "pending" }
        ▼
[BullMQ] addJob(assignmentId, data)
        │  returns jobId
        ▼
[Redis]  SET job:status:<jobId> = { status: "pending", progress: 0 }
        │
        ▼
[Express] → 201 { assignmentId, jobId }
        │
        ▼
[Frontend] navigates to /assignments/:id?jobId=<jobId>
           opens WebSocket subscription for assignmentId
        │
        ▼
[Worker] picks up job from queue
   step 1: emit job_started  (progress: 10%)  → WS → Frontend
   step 2: buildPrompt()
   step 3: generateWithAI()  → LLM API
   step 4: parseAIResponse() → validate schema
   step 5: savePaper()       → MongoDB + Redis cache
   step 6: emit job_completed (progress: 100%, paper data) → WS → Frontend
        │
        ▼
[Frontend Zustand] handleWSEvent() updates store
   - sets currentPaper
   - updates assignment status to "completed"
   - ProgressTracker UI auto-updates
        │
        ▼
[Paper rendered] exam-style layout with sections, questions, difficulty badges
```

---

## 3. How Redis + BullMQ Works

### BullMQ Queue

BullMQ uses Redis as its storage engine. When a job is added:

```
generationQueue.add(name, data, options)
    │
    └─▶ Redis LIST: bull:question-generation:wait
                    (LPUSH job payload)
```

The Worker constantly polls this list:
```
Worker poll loop:
    BRPOPLPUSH bull:question-generation:wait
               bull:question-generation:active
```

Job states in Redis:
- `wait`      → queued, not yet picked up
- `active`    → being processed by a worker
- `completed` → done, result stored
- `failed`    → errored (retried up to 3 times with exponential backoff)

### Redis Caching Strategy

| Key Pattern                  | TTL    | Purpose                          |
|------------------------------|--------|----------------------------------|
| `job:status:<jobId>`         | 1 hour | Real-time job progress polling   |
| `paper:<assignmentId>`       | 24 hrs | Avoid re-fetching from MongoDB   |
| `assignments:list`           | —      | (invalidated on write)           |

Cache-aside pattern for papers:
```
GET /api/papers/:assignmentId
    │
    ├─▶ Redis GET paper:<assignmentId>
    │       hit?  → return cached JSON  ✓ fast
    │       miss? → MongoDB findOne()
    │                   └─▶ Redis SET paper:<assignmentId>
    │                   └─▶ return result
```

---

## 4. How WebSockets Update the Frontend

### Server Side (ws library)

```typescript
// Each connected client can subscribe to one or more assignmentIds
subscribers: Map<assignmentId, Set<WebSocket>>

// Worker emits events via:
broadcastToAssignment(assignmentId, event: WSEvent)
```

### WebSocket Events

| Event           | Payload                                      | When                        |
|-----------------|----------------------------------------------|-----------------------------|
| `job_started`   | `{ progress: 10, message }`                  | Worker picks up job         |
| `job_progress`  | `{ progress: 25/60/80, message }`            | Each processing step        |
| `job_completed` | `{ progress: 100, data: QuestionPaper }`     | Paper saved to DB           |
| `job_failed`    | `{ error: string }`                          | Unrecoverable error         |

### Client Side (useWebSocket hook)

```typescript
// Connects on mount, auto-reconnects on disconnect
const ws = new WebSocket(`ws://localhost:4001?assignmentId=${id}`)

ws.onmessage = (event) => {
  const wsEvent: WSEvent = JSON.parse(event.data)
  // Dispatched to Zustand store:
  handleWSEvent(wsEvent)
}

// Zustand store updates:
handleWSEvent(event) {
  // 1. Update jobProgress[jobId]
  // 2. If completed → set currentPaper
  // 3. Update assignment status in list
  // All React components auto-re-render via subscriptions
}
```

### ProgressTracker Component

The `ProgressTracker` component reads from Zustand and renders:
- Animated progress bar (CSS transition on width)
- Step-by-step checklist with live status icons
- Auto-switches to paper view on completion (no page reload needed)

---

## 5. Project Structure

```
ai-assessment-creator/
│
├── shared/
│   └── types.ts                    # Shared TypeScript types (frontend + backend)
│
├── backend/
│   ├── src/
│   │   ├── index.ts                # Express server entry
│   │   ├── config/
│   │   │   ├── database.ts         # MongoDB connection
│   │   │   └── redis.ts            # Redis client + cache helpers
│   │   ├── models/
│   │   │   ├── assignment.model.ts # Assignment Mongoose schema
│   │   │   └── questionPaper.model.ts
│   │   ├── queues/
│   │   │   └── generation.queue.ts # BullMQ queue definition
│   │   ├── worker/
│   │   │   └── index.ts            # BullMQ worker (job processor)
│   │   ├── services/
│   │   │   ├── aiService.ts        # AI provider abstraction (Anthropic/OpenAI/Mock)
│   │   │   ├── promptBuilder.ts    # Structured prompt engineering
│   │   │   ├── responseParser.ts   # AI JSON → typed schema + validation
│   │   │   ├── assignment.service.ts
│   │   │   └── paper.service.ts
│   │   ├── controllers/
│   │   │   ├── assignment.controller.ts
│   │   │   └── paper.controller.ts
│   │   ├── routes/
│   │   │   ├── assignment.routes.ts
│   │   │   └── paper.routes.ts
│   │   └── websocket/
│   │       └── server.ts           # WS server + subscriber map
│   ├── Dockerfile
│   ├── Dockerfile.worker
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx          # Root layout
│   │   │   ├── globals.css         # Tailwind + custom CSS
│   │   │   ├── page.tsx            # Redirect to /assignments
│   │   │   ├── assignments/
│   │   │   │   ├── page.tsx        # Assignment list (dashboard)
│   │   │   │   ├── create/
│   │   │   │   │   └── page.tsx    # Multi-step create form
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx    # Detail + paper output
│   │   │   ├── groups/page.tsx
│   │   │   ├── toolkit/page.tsx
│   │   │   └── library/page.tsx
│   │   ├── components/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── TopBar.tsx
│   │   │   ├── AssignmentCard.tsx
│   │   │   ├── QuestionTypeRow.tsx
│   │   │   └── ProgressTracker.tsx
│   │   ├── store/
│   │   │   └── assessmentStore.ts  # Zustand store (all app state)
│   │   ├── lib/
│   │   │   └── api.ts              # Axios API client
│   │   └── hooks/
│   │       └── useWebSocket.ts     # WS hook with auto-reconnect
│   ├── Dockerfile
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

---

## 6. Tech Stack

| Layer       | Technology                                      |
|-------------|------------------------------------------------|
| Frontend    | Next.js 14 (App Router), TypeScript, TailwindCSS |
| State       | Zustand with devtools                           |
| Real-time   | WebSockets (ws library)                         |
| Backend     | Node.js + Express, TypeScript                   |
| Database    | MongoDB 7 + Mongoose                            |
| Cache/Queue | Redis 7 + BullMQ 5                              |
| AI          | Anthropic Claude / OpenAI GPT-4 / Mock          |
| Containers  | Docker + Docker Compose                         |

---

## 7. Setup & Running Locally

### Prerequisites

- Node.js 20+
- MongoDB running locally (`mongod`)
- Redis running locally (`redis-server`)
- An AI API key (or use `AI_PROVIDER=mock` for testing)

### Step 1 — Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### Step 2 — Configure environment

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env: set AI_PROVIDER, ANTHROPIC_API_KEY or OPENAI_API_KEY

# Frontend
cd ../frontend
cp .env.local.example .env.local
```

### Step 3 — Start services

Open **3 terminals**:

**Terminal 1 — Backend API**
```bash
cd backend
npm run dev
# → http://localhost:4000
# → ws://localhost:4001
```

**Terminal 2 — BullMQ Worker**
```bash
cd backend
npm run worker:dev
# → listens for jobs on Redis queue
```

**Terminal 3 — Frontend**
```bash
cd frontend
npm run dev
# → http://localhost:3000
```

### Step 4 — Open the app

Navigate to http://localhost:3000

---

## 8. Docker Setup

```bash
# Copy and configure environment
cp backend/.env.example .env

# Start everything (MongoDB, Redis, Backend, Worker, Frontend)
docker-compose up --build

# Stop
docker-compose down

# Stop + remove volumes
docker-compose down -v
```

Services:
- Frontend:  http://localhost:3000
- Backend:   http://localhost:4000
- WebSocket: ws://localhost:4001
- MongoDB:   localhost:27017
- Redis:     localhost:6379

---

## 9. Environment Variables

### Backend (`backend/.env`)

| Variable              | Default                              | Description                    |
|-----------------------|--------------------------------------|--------------------------------|
| `PORT`                | `4000`                               | API server port                |
| `WS_PORT`             | `4001`                               | WebSocket server port          |
| `MONGODB_URI`         | `mongodb://localhost:27017/vedaai`   | MongoDB connection string      |
| `REDIS_URL`           | `redis://localhost:6379`             | Redis connection URL           |
| `AI_PROVIDER`         | `mock`                               | `mock`, `anthropic`, `openai`  |
| `ANTHROPIC_API_KEY`   | —                                    | Required if `AI_PROVIDER=anthropic` |
| `OPENAI_API_KEY`      | —                                    | Required if `AI_PROVIDER=openai`    |
| `FRONTEND_URL`        | `http://localhost:3000`              | CORS origin                    |

### Frontend (`frontend/.env.local`)

| Variable                | Default                   | Description          |
|-------------------------|---------------------------|----------------------|
| `NEXT_PUBLIC_API_URL`   | `http://localhost:4000`   | Backend API base URL |
| `NEXT_PUBLIC_WS_URL`    | `ws://localhost:4001`     | WebSocket server URL |

---

## 10. API Reference

### Assignments

| Method | Endpoint                        | Description                       |
|--------|---------------------------------|-----------------------------------|
| GET    | `/api/assignments`              | List all assignments              |
| POST   | `/api/assignments`              | Create assignment + enqueue job   |
| GET    | `/api/assignments/:id`          | Get assignment + paper (if ready) |
| DELETE | `/api/assignments/:id`          | Delete assignment                 |
| GET    | `/api/assignments/job/:jobId/status` | Poll job status from Redis   |

### Papers

| Method | Endpoint                            | Description                      |
|--------|-------------------------------------|----------------------------------|
| GET    | `/api/papers`                       | List all generated papers        |
| GET    | `/api/papers/:assignmentId`         | Get paper (Redis cache-first)    |
| POST   | `/api/papers/:assignmentId/regenerate` | Re-queue generation job       |

### POST `/api/assignments` — Request Body

```
Content-Type: multipart/form-data

title                  string  required  max 200 chars
dueDate                string  required  ISO date string
additionalInstructions string  optional  max 2000 chars
questionTypes          JSON string  required  array of QuestionTypeConfig
file                   File    optional  PDF or TXT, max 10MB
```

### QuestionTypeConfig schema

```json
{
  "type": "mcq | short | long | diagram | numerical",
  "label": "Human-readable label",
  "numQuestions": 5,
  "marks": 2
}
```

---

## 11. AI Provider Configuration

### Using Mock (default — no API key needed)

```env
AI_PROVIDER=mock
```

Generates a realistic sample paper instantly. Great for UI development.

### Using Anthropic Claude

```env
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
```

Uses `claude-opus-4-5` model with structured JSON output.

### Using OpenAI GPT-4

```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
```

Uses `gpt-4-turbo-preview` with `response_format: { type: "json_object" }`.

### Prompt Engineering Strategy

The `promptBuilder.ts` converts form inputs into a structured prompt that:
1. Specifies exact question counts per section
2. Defines 30/50/20 easy/moderate/hard distribution
3. Injects uploaded file content as reference material
4. Requests strict JSON-only output (no markdown)

The `responseParser.ts` then:
1. Strips markdown fences if present
2. Parses JSON with error handling
3. Sanitizes every field (types, ranges, required values)
4. Validates all questions have text and non-negative marks
5. Reconstructs any missing fields with sensible defaults

This ensures raw AI output **never reaches the frontend**.

---

## 12. Features

### Core Features
- ✅ Multi-step assignment creation form with validation
- ✅ File upload (PDF / TXT) with drag-and-drop
- ✅ Dynamic question type configuration (add/remove rows)
- ✅ BullMQ background job processing
- ✅ Real-time progress tracking via WebSockets
- ✅ AI question paper generation (3 provider options)
- ✅ Structured prompt engineering + response parsing
- ✅ Exam-style question paper rendering
- ✅ Difficulty badges (Easy / Moderate / Hard)
- ✅ Answer key section
- ✅ Redis caching for papers
- ✅ Zustand state management

### Bonus Features
- ✅ Download as PDF (browser print)
- ✅ Regenerate paper with one click
- ✅ Context menu (View / Delete) on assignment cards
- ✅ Auto-reconnecting WebSocket client
- ✅ Loading skeletons
- ✅ Toast notifications
- ✅ Docker Compose full-stack orchestration
- ✅ Exponential backoff retry (BullMQ)
- ✅ Cache-aside pattern (Redis)
- ✅ Responsive design

---

## Approach & Design Decisions

**Why BullMQ over direct async calls?**
AI generation can take 5–30 seconds. Blocking an HTTP request that long is unreliable. BullMQ lets the API return immediately with a jobId, while the worker handles the heavy lifting independently. This also enables retry logic and concurrency control.

**Why WebSockets over polling?**
Polling would require the client to hit the server every 1–2 seconds. WebSockets push updates instantly when ready, with zero unnecessary requests. The subscriber map pattern means each client only receives events for their specific assignment.

**Why parse AI output instead of rendering raw?**
Raw LLM output is unpredictable — different runs may return different formats, include markdown, or omit fields. The parser enforces a strict schema so the frontend always receives clean, typed data regardless of the model used.

**Why Redis for both cache and queue?**
BullMQ requires Redis, so we leverage the same instance for caching. Paper cache (24h TTL) means repeat loads don't hit MongoDB. Job status cache (1h TTL) enables the frontend to recover job state after page refresh.
