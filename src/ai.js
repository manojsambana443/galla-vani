'use strict';
// Optional AI helper. Only used when the rules in parser.js / engine.js did not
// understand a sentence AND an API key is set. It never touches money: it only
// rewrites what the shopkeeper said into one simple command, which then goes
// through the same rules, read-back and "yes to save" step as everything else.
//
// Set ONE of these (see .env.example):
//   GEMINI_API_KEY   (Google AI Studio)      optional GEMINI_MODEL
//   OPENAI_API_KEY   (OpenAI or compatible)  optional OPENAI_BASE_URL, OPENAI_MODEL
// With no key the app works exactly the same, just without this helper.

const TIMEOUT_MS = 10000;

function provider() {
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return null;
}

const COMMANDS = `Commands you may output (always in English words, digits for numbers):
- <name> took <amount> rupees on credit
- <name> took <quantity> <items> on credit           (when no price was said)
- <name> took <quantity> <items> on credit for <amount> rupees
- <name> paid <amount> rupees
- how much does <name> owe
- show <name> history
- remind <name>
- who owes the most
- daily summary
- add customer <name>
- cancel that                                         (remove the last entry)
- no it was <amount>                                  (correct the amount just said or saved)
- yes
- no
- <amount> rupees                                     (when the app asked for a price)
- <one option exactly as listed>                      (when the app asked which customer)
- UNKNOWN                                             (not about the credit book, or too unclear)`;

function buildPrompt(text, ctx) {
  const system = `You help a voice credit-book app for small Indian shops. The shopkeeper speaks Telugu, Hindi, English or a mix.
Turn what they said into exactly ONE command from the list. Reply with the command only, no quotes, no explanation.
${COMMANDS}
Rules:
- If the person is in the customer list, write their name exactly as the first name in that list entry (for example "Ramesh tailor", "Lakshmi").
- If it is a new person, write the name as spoken, without grammar endings like -ను, -కి, -ని, को.
- "took", "bought", "on credit", "అప్పు", "ఉద్దెర", "उधार" mean credit. "paid", "gave money", "కట్టాడు", "ఇచ్చాడు", "जमा", "दिए" mean paid.
- Items: keep the item words as spoken (Telugu stays Telugu). Never invent an amount that was not said.
- If unsure, output UNKNOWN.`;
  const user = `The app is waiting for: ${ctx.waiting}.
${ctx.options.length ? `Customer options just offered: ${ctx.options.join(' | ')}\n` : ''}Customer list: ${ctx.customers.join('; ')}
The shopkeeper said: "${text}"`;
  return { system, user };
}

async function post(url, headers, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data.error && (data.error.message || data.error.status)) || `HTTP ${res.status}`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

// Google retires model names over time. If it says a model is gone and names
// a replacement, remember that one and use it from then on.
let geminiModel = null;
const DEFAULT_GEMINI = 'gemini-3.8-flash';

async function callGemini(system, user) {
  const model = geminiModel || process.env.GEMINI_MODEL || DEFAULT_GEMINI;
  try {
    return await askGemini(model, system, user);
  } catch (err) {
    const next = (String(err.message).match(/use models\/([A-Za-z0-9._-]+)/) || [])[1];
    if (!next || next === model) throw err;
    geminiModel = next;
    return askGemini(next, system, user);
  }
}

async function askGemini(model, system, user) {
  const data = await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    { 'x-goog-api-key': process.env.GEMINI_API_KEY },
    { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { temperature: 0 } });
  const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  return parts.map((p) => p.text || '').join('');
}

async function callOpenAI(system, user) {
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const data = await post(`${base}/chat/completions`, { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] });
  return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
}

// Cleans the model's answer down to one safe line.
function clean(out) {
  const line = String(out || '').split('\n').map((x) => x.trim()).find(Boolean) || '';
  const cmd = line.replace(/^["'`*\-\s]+|["'`*\s]+$/g, '').slice(0, 200);
  if (!cmd || /^unknown$/i.test(cmd)) return null;
  return cmd;
}

// Can be replaced in tests.
let transport = async (system, user) => (provider() === 'gemini' ? callGemini(system, user) : callOpenAI(system, user));

async function rewrite(text, ctx) {
  if (!provider()) return { command: null, error: null };
  const { system, user } = buildPrompt(text, ctx);
  try {
    return { command: clean(await transport(system, user)), error: null };
  } catch (err) {
    return { command: null, error: String(err.message || err).slice(0, 200) };
  }
}

module.exports = { provider, rewrite, buildPrompt, clean, setTransport: (fn) => { transport = fn; } };
