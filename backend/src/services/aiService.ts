import dotenv from 'dotenv';
dotenv.config();

const AI_PROVIDER = process.env.AI_PROVIDER || 'mock';

// ─── Anthropic Provider ───────────────────────────────────────────────────────
async function callAnthropic(prompt: string): Promise<string> {
  const Anthropic = await import('@anthropic-ai/sdk');
  const client = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });
  const message = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  });
  const content = message.content[0];
  if (content.type !== 'text') throw new Error('Unexpected response type from Anthropic');
  return content.text;
}

// ─── OpenAI Provider ─────────────────────────────────────────────────────────
async function callOpenAI(prompt: string): Promise<string> {
  const OpenAI = await import('openai');
  const client = new OpenAI.default({ apiKey: process.env.OPENAI_API_KEY });
  const completion = await client.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 4096,
    temperature: 0.7,
    response_format: { type: 'json_object' },
  });
  return completion.choices[0]?.message?.content || '';
}

// ─── Google Gemini Provider (FREE — no credit card needed) ────────────────────
async function callGemini(prompt: string): Promise<string> {
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ 
    model: 'gemini-2.0-flash',
    generationConfig: { maxOutputTokens: 4096, temperature: 0.7 }
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

// ─── Groq Provider (FREE — ultra fast) ────────────────────────────────────────
async function callGroq(prompt: string): Promise<string> {
  const Groq = await import('groq-sdk');
  const client = new (Groq.default as any)({ apiKey: process.env.GROQ_API_KEY });
  const completion = await client.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 4096,
    temperature: 0.7,
  });
  return completion.choices[0]?.message?.content || '';
}

// ─── OpenRouter Provider (FREE models available) ──────────────────────────────
async function callOpenRouter(prompt: string): Promise<string> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost:3000',
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4096,
    }),
  });
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content || '';
}

// ─── Mock Provider (offline testing — no API key needed) ─────────────────────
function generateMockResponse(prompt: string): string {
  const titleMatch = prompt.match(/Title: (.+)/);
  const title = titleMatch ? titleMatch[1].trim() : 'General Knowledge';
  const marksMatch = prompt.match(/Total Marks: (\d+)/);
  const totalMarks = marksMatch ? parseInt(marksMatch[1]) : 20;

  const mock = {
    assignmentTitle: title,
    subject: title,
    className: '10th',
    timeAllowed: '3 Hours',
    maximumMarks: totalMarks,
    sections: [
      {
        title: 'Section A',
        instruction: 'Attempt all questions. Each question carries 1 mark.',
        type: 'mcq',
        totalMarks: Math.floor(totalMarks * 0.3),
        questions: Array.from({ length: 5 }, (_, i) => ({
          id: `A${i + 1}`,
          text: `Which of the following best describes concept ${i + 1} related to ${title}?`,
          difficulty: i < 2 ? 'easy' : i < 4 ? 'moderate' : 'hard',
          marks: 1, type: 'mcq',
          options: ['A. The transfer of energy between systems', 'B. A measurement of physical change', 'C. The application of forces in equilibrium', 'D. None of the above'],
          answer: 'A. The transfer of energy between systems',
        })),
      },
      {
        title: 'Section B',
        instruction: 'Answer any 5 questions. Each question carries 2 marks.',
        type: 'short',
        totalMarks: Math.floor(totalMarks * 0.4),
        questions: Array.from({ length: 5 }, (_, i) => ({
          id: `B${i + 1}`,
          text: `Explain the significance of concept ${i + 1} in ${title} with a real-world example.`,
          difficulty: i < 2 ? 'easy' : i < 4 ? 'moderate' : 'hard',
          marks: 2, type: 'short',
          answer: `Concept ${i + 1} is significant because it provides the theoretical foundation for understanding ${title}. A real-world example includes its application in everyday engineering and scientific contexts where these principles directly apply.`,
        })),
      },
      {
        title: 'Section C',
        instruction: 'Answer all questions. Each question carries 5 marks.',
        type: 'long',
        totalMarks: Math.floor(totalMarks * 0.3),
        questions: [{
          id: 'C1',
          text: `Write a detailed essay on the major themes and applications of ${title}. Include: (a) Key theoretical foundations, (b) Practical applications, (c) Future implications and challenges.`,
          difficulty: 'hard', marks: 5, type: 'long',
          answer: 'A comprehensive answer addresses all three components with specific examples, demonstrates understanding of underlying theory, and provides critical evaluation of real-world applications.',
        }],
      },
    ],
  };
  return JSON.stringify(mock);
}

// ─── Main AI Service ──────────────────────────────────────────────────────────
export async function generateWithAI(prompt: string): Promise<string> {
  console.log(`🤖 AI Provider: ${AI_PROVIDER}`);
  switch (AI_PROVIDER) {
    case 'anthropic':   return await callAnthropic(prompt);
    case 'openai':      return await callOpenAI(prompt);
    case 'gemini':      return await callGemini(prompt);
    case 'groq':        return await callGroq(prompt);
    case 'openrouter':  return await callOpenRouter(prompt);
    case 'mock':
    default:
      await new Promise(r => setTimeout(r, 2000));
      return generateMockResponse(prompt);
  }
}
