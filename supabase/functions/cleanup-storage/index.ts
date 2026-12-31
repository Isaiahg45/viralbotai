// One-off cleanup function (Option B):
// - Delete orphan files in `video-uploads` bucket
// - Delete original upload files for processed_videos older than 30 days
// - Null out original_video_path on those rows
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { requireServiceOrAdmin, statusOf } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BUCKET = "video-uploads";

function stripPath(url: string | null): string | null {
  if (!url) return null;
  // Handle both full URLs and bare paths
  const m = url.match(/\/object\/(?:public|sign)\/video-uploads\/(.+?)(?:\?|$)/);
  if (m) return decodeURIComponent(m[1]);
  // Already a bare path
  return url.replace(/^\/+/, "");
}

async function listAll(supabase: any, prefix = "", acc: string[] = []): Promise<string[]> {
  // Recursively list everything in the bucket
  const { data, error } = await supabase.storage.from(BUCKET).list(prefix, {
    limit: 1000,
    offset: 0,
    sortBy: { column: "name", order: "asc" },
  });
  if (error) throw error;
  for (const item of data ?? []) {
    const path = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.id === null || item.metadata === null) {
      // folder
      await listAll(supabase, path, acc);
    } else {
      acc.push(path);
    }
  }
  return acc;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    await requireServiceOrAdmin(req);
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Fetch all processed_videos rows
    const { data: rows, error: rowsErr } = await supabase
      .from("processed_videos")
      .select("id, original_video_path, processed_video_path, created_at");
    if (rowsErr) throw rowsErr;

    const originalRefs = new Set<string>();
    const processedRefs = new Set<string>();
    const oldOriginalsToNull: string[] = [];
    const oldOriginalPaths = new Set<string>();

    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;

    for (const r of rows ?? []) {
      const orig = stripPath(r.original_video_path);
      const proc = stripPath(r.processed_video_path);
      if (orig) originalRefs.add(orig);
      if (proc) processedRefs.add(proc);
      if (r.original_video_path && new Date(r.created_at).getTime() < cutoff) {
        oldOriginalsToNull.push(r.id);
        if (orig) oldOriginalPaths.add(orig);
      }
    }

    const allRefs = new Set<string>([...originalRefs, ...processedRefs]);

    // List all files in the bucket
    const allFiles = await listAll(supabase);

    // Compute deletion sets
    const orphans = allFiles.filter((f) => !allRefs.has(f));
    const oldOriginalsToDelete = allFiles.filter(
      (f) => oldOriginalPaths.has(f) && !processedRefs.has(f),
    );

    const toDelete = Array.from(new Set([...orphans, ...oldOriginalsToDelete]));

    // Batch deletes (200 at a time)
    let deleted = 0;
    const errors: any[] = [];
    for (let i = 0; i < toDelete.length; i += 200) {
      const batch = toDelete.slice(i, i + 200);
      const { error } = await supabase.storage.from(BUCKET).remove(batch);
      if (error) errors.push({ batch: i, error: error.message });
      else deleted += batch.length;
    }

    // Null out original_video_path on old rows
    let nulled = 0;
    if (oldOriginalsToNull.length > 0) {
      for (let i = 0; i < oldOriginalsToNull.length; i += 500) {
        const ids = oldOriginalsToNull.slice(i, i + 500);
        const { error } = await supabase
          .from("processed_videos")
          .update({ original_video_path: null })
          .in("id", ids);
        if (error) errors.push({ update_batch: i, error: error.message });
        else nulled += ids.length;
      }
    }

    return new Response(
      JSON.stringify({
        total_files_before: allFiles.length,
        orphans: orphans.length,
        old_originals_to_delete: oldOriginalsToDelete.length,
        files_deleted: deleted,
        rows_nulled: nulled,
        errors,
      }, null, 2),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: statusOf(e),
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
