/**
 * Environment variable validation.
 * Import this at app startup to fail fast on missing config.
 */

interface EnvVar {
  name: string;
  required: boolean;
  default?: string;
  description: string;
}

const ENV_SCHEMA: EnvVar[] = [
  // Database
  { name: "DATABASE_URL", required: false, default: "postgresql://postgres:postgres@localhost:5432/demoforge", description: "Postgres connection string" },

  // Redis
  { name: "REDIS_URL", required: false, default: "redis://localhost:6379", description: "Redis connection string for job queue" },

  // Supabase
  { name: "SUPABASE_URL", required: false, description: "Supabase project URL" },
  { name: "SUPABASE_ANON_KEY", required: false, description: "Supabase anonymous/public key" },
  { name: "SUPABASE_SERVICE_KEY", required: false, description: "Supabase service role key (server-only)" },

  // Public Supabase (frontend)
  { name: "NEXT_PUBLIC_SUPABASE_URL", required: false, description: "Supabase URL for frontend" },
  { name: "NEXT_PUBLIC_SUPABASE_ANON_KEY", required: false, description: "Supabase anon key for frontend" },
  { name: "NEXT_PUBLIC_API_URL", required: false, default: "http://localhost:3001", description: "API server URL for frontend" },

  // ElevenLabs
  { name: "ELEVENLABS_API_KEY", required: false, description: "ElevenLabs TTS API key" },

  // Storage
  { name: "STORAGE_PROVIDER", required: false, default: "supabase", description: "Storage provider: supabase or s3" },
  { name: "STORAGE_BUCKET", required: false, default: "demoforge-assets", description: "Storage bucket name" },
  { name: "S3_REGION", required: false, description: "S3 region (if using S3)" },
  { name: "S3_ACCESS_KEY", required: false, description: "S3 access key" },
  { name: "S3_SECRET_KEY", required: false, description: "S3 secret key" },
  { name: "S3_ENDPOINT", required: false, description: "S3 endpoint URL (for R2, Minio, etc.)" },

  // Demo target
  { name: "DEMO_APP_URL", required: false, description: "Target app URL for capture" },
  { name: "DEMO_APP_USERNAME", required: false, description: "Target app login username" },
  { name: "DEMO_APP_PASSWORD", required: false, description: "Target app login password" },

  // Server
  { name: "API_PORT", required: false, default: "3001", description: "API server port" },
  { name: "NODE_ENV", required: false, default: "development", description: "Node environment" },
];

export function validateEnv(context: "api" | "web" | "worker" = "api"): void {
  const missing: string[] = [];

  for (const v of ENV_SCHEMA) {
    if (v.required && !process.env[v.name]) {
      missing.push(`${v.name} — ${v.description}`);
    }
    // Apply defaults
    if (!process.env[v.name] && v.default) {
      process.env[v.name] = v.default;
    }
  }

  if (missing.length > 0) {
    console.error("Missing required environment variables:");
    missing.forEach((m) => console.error(`  ${m}`));
    process.exit(1);
  }

  // Warnings for recommended vars
  if (context === "api" || context === "worker") {
    if (!process.env.SUPABASE_URL) {
      console.warn("  warn: SUPABASE_URL not set — running in dev mode (no auth, in-memory storage)");
    }
  }
}

export function getEnv(name: string, fallback?: string): string {
  const value = process.env[name] || fallback;
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}
