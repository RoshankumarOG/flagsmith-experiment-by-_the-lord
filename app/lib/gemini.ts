import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error('GEMINI_API_KEY is missing in environment');
const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-pro';
const genAI = new GoogleGenerativeAI(apiKey);
export const geminiModel = genAI.getGenerativeModel({ model: modelName });

const SCHEMA = JSON.stringify({
  flag_name: 'snake_case_name',
  description: 'human readable description',
  variants: [{ value: 'A', percentage: 50 }, { value: 'B', percentage: 50 }],
  target_environment: 'production',
  success_metric: 'conversion_rate',
  react_snippet: "import flagsmith from 'flagsmith'; flagsmith.getValue('flag_name');",
  python_snippet: "flagsmith.get_value('flag_name')",
}, null, 2);

export async function generatePlan(goal: string) {
  const prompt = `You are a Flagsmith experiment planner. Given the plain-English goal below, respond with ONLY valid JSON (no markdown fences, no extra text) matching this exact shape:\n${SCHEMA}\n\nRules:\n- flag_name must be snake_case\n- variant percentages must sum to exactly 100\n- react_snippet and python_snippet must be real, copy-pasteable Flagsmith SDK code\n\nGoal: "${goal}"`;

  const result = await geminiModel.generateContent(prompt);
  const raw = result.response?.text() ?? '';
  const cleaned = raw.replace(/^```json\s*/m, '').replace(/```\s*$/m, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error('Gemini did not return valid JSON.\nRaw: ' + raw);
  }
}
