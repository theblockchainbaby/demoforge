import { FastifyRequest, FastifyReply } from "fastify";
import { createClient } from "@supabase/supabase-js";

/**
 * Auth middleware for Fastify.
 *
 * In production (SUPABASE_URL set): validates JWT from Authorization header.
 * In development (no SUPABASE_URL): uses a mock user ID.
 */

const MOCK_USER_ID = "00000000-0000-0000-0000-000000000000";

export interface AuthUser {
  id: string;
  email?: string;
}

export async function authenticate(
  req: FastifyRequest,
  reply: FastifyReply
): Promise<AuthUser> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  // Dev mode — no auth required
  if (!supabaseUrl || !supabaseKey) {
    return { id: MOCK_USER_ID, email: "dev@demoforge.local" };
  }

  // Production — validate JWT
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    reply.code(401).send({ error: "Missing authorization header" });
    throw new Error("Unauthorized");
  }

  const token = authHeader.slice(7);
  const supabase = createClient(supabaseUrl, supabaseKey);

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    reply.code(401).send({ error: "Invalid or expired token" });
    throw new Error("Unauthorized");
  }

  return { id: user.id, email: user.email };
}

/**
 * Decorator to add user to request.
 * Usage in routes: const user = await authenticate(req, reply);
 */
export function requireAuth() {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    (req as any).user = await authenticate(req, reply);
  };
}
