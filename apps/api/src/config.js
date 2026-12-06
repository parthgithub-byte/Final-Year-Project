import { z } from "zod";

// Every setting comes from the environment and is checked once at startup,
// so a typo in .env fails loudly instead of half-working.
const Env = z.object({
  NODE_ENV: z.string().default("development"),
  PORT: z.coerce.number().default(4000),
  MONGO_URI: z.string().default("mongodb://127.0.0.1:27017/fraud_rag"),
  JWT_SECRET: z.string().min(8).default("dev-only-secret-change-me"),
  OPENROUTER_API_KEY: z.string().default(""),
  OPENROUTER_BASE_URL: z.string().default("https://openrouter.ai/api/v1"),
  LLM_MODEL: z.string().default("nvidia/nemotron-3.5-super-vl:free"),
  LLM_FALLBACK_MODEL: z.string().default(""),
  USE_FAKE_LLM: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  EMBEDDING_MODEL: z.string().default("Xenova/all-MiniLM-L6-v2"),
  EMBEDDINGS: z.enum(["local", "hash"]).default("local"), // hash = offline test embeddings
  AGENT_MAX_STEPS: z.coerce.number().int().positive().default(6),
  RISK_THRESHOLD: z.coerce.number().min(0).max(1).default(0.7),
});

export const config = Env.parse(process.env);
