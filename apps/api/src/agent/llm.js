import { ChatOpenAI } from "@langchain/openai";
import { Assessment, FALLBACK_ASSESSMENT } from "@fraud/shared";
import { config } from "../config.js";
import { fakeAssess } from "./fake-llm.js";

// The only place that talks to a language model.
// Real mode: OpenRouter through LangChain's ChatOpenAI (OpenRouter speaks the OpenAI API),
// asking for JSON that matches the Assessment schema, with a second free model as fallback.
// Fake mode (USE_FAKE_LLM=true): a deterministic stand-in, so tests and demos run offline.

function chat(model) {
  return new ChatOpenAI({
    model,
    apiKey: config.OPENROUTER_API_KEY,
    temperature: 0,
    maxRetries: 1,
    timeout: 90_000,
    configuration: {
      baseURL: config.OPENROUTER_BASE_URL,
      defaultHeaders: { "X-Title": "Fraud Desk (synthetic data)" },
    },
  });
}

let structured;
function structuredModel() {
  if (!structured) {
    // jsonSchema = the provider's response_format, which the free models we use support
    const opts = { method: "jsonSchema", name: "assessment" };
    const primary = chat(config.LLM_MODEL).withStructuredOutput(Assessment, opts);
    structured = config.LLM_FALLBACK_MODEL
      ? primary.withFallbacks([chat(config.LLM_FALLBACK_MODEL).withStructuredOutput(Assessment, opts)])
      : primary;
  }
  return structured;
}

export function modelName() {
  return config.USE_FAKE_LLM ? "fake-llm" : config.LLM_MODEL;
}

// messages: [{ role: "system" | "user", content }]; hints: facts the fake model uses (the real one ignores them)
// Returns { assessment, attempts, valid, model }. Never throws for a bad answer: after
// one retry it returns the safe fallback (unknown, insufficient, escalate).
export async function assess(messages, hints = {}) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const raw = config.USE_FAKE_LLM
        ? await fakeAssess(messages, hints)
        : await structuredModel().invoke(messages);
      const parsed = Assessment.safeParse(raw);
      if (parsed.success)
        return { assessment: parsed.data, attempts: attempt, valid: true, model: modelName() };
      lastError = new Error(
        `schema: ${parsed.error.issues.map((i) => i.path.join(".") + " " + i.message).join("; ")}`,
      );
    } catch (err) {
      lastError = err;
    }
  }
  return {
    assessment: { ...FALLBACK_ASSESSMENT },
    attempts: 2,
    valid: false,
    model: modelName(),
    error: lastError?.message?.slice(0, 300),
  };
}
