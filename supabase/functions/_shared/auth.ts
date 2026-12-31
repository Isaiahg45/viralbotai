import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

/** Thrown when a caller may not do what they asked. Carries the HTTP status. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const adminClient = () =>
  createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

function bearerToken(req: Request): string {
  return (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
}

/** True only for our own server-to-server calls, which carry the service role key. */
export function isServiceCall(req: Request): boolean {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return !!key && bearerToken(req) === key;
}

/** The signed-in user, taken from their token and never from the request body. */
export async function requireUser(req: Request) {
  const token = bearerToken(req);
  if (!token) throw new HttpError(401, "Please sign in.");
  const { data, error } = await adminClient().auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, "Please sign in.");
  return data.user;
}

/** Only our own server, or a signed-in admin. */
export async function requireServiceOrAdmin(req: Request): Promise<void> {
  if (isServiceCall(req)) return;
  const user = await requireUser(req);
  const { data: isAdmin, error } = await adminClient().rpc("has_role", {
    _user_id: user.id,
    _role: "admin",
  });
  if (error || !isAdmin) throw new HttpError(403, "Admin access required.");
}

/** Only our own server, or the user who owns this processed_videos row. */
export async function requireVideoOwner(req: Request, videoId: unknown): Promise<void> {
  if (isServiceCall(req)) return;
  const user = await requireUser(req);
  const { data } = await adminClient()
    .from("processed_videos")
    .select("user_id")
    .eq("id", String(videoId ?? ""))
    .maybeSingle();
  if (!data || data.user_id !== user.id) throw new HttpError(404, "Video not found.");
}

/** Each AI request costs us money, so everyone gets a daily limit. */
export async function useDailyLimit(userId: string, action: string, limit: number): Promise<void> {
  const { data: allowed, error } = await adminClient().rpc("use_daily_limit", {
    p_user_id: userId,
    p_action: action,
    p_limit: limit,
  });
  if (error) throw new Error(error.message);
  if (!allowed) throw new HttpError(429, "You've reached today's limit. Please try again tomorrow.");
}

/** Storage paths start with the owner's user ID: "<user id>/<file>". */
export function assertOwnPath(userId: string, path: unknown): asserts path is string {
  if (
    typeof path !== "string" ||
    !path.startsWith(`${userId}/`) ||
    path.split("/").some((part) => part === ".." || part === "." || part === "")
  ) {
    throw new HttpError(403, "You can only use your own videos.");
  }
}

export const statusOf = (error: unknown, fallback = 500): number =>
  error instanceof HttpError ? error.status : fallback;
