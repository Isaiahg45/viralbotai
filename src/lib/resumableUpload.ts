import * as tus from "tus-js-client";
import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = "https://zmpfoirywurigvnyoink.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InptcGZvaXJ5d3VyaWd2bnlvaW5rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxMjcyMjgsImV4cCI6MjA3MjcwMzIyOH0.0HZ4gkGrZ-BwnJ6KZ5Izqn8RbnbHGpnIs_5Lnup19SY";

type UploadResumableParams = {
  file: File;
  bucket: string;
  objectPath: string;
  onProgress?: (percent: number) => void;
};

export async function uploadResumableToSupabase({
  file,
  bucket,
  objectPath,
  onProgress,
}: UploadResumableParams): Promise<void> {
  const directStorageHost = SUPABASE_URL.replace(
    ".supabase.co",
    ".storage.supabase.co",
  );

  const endpoint = `${directStorageHost}/storage/v1/upload/resumable`;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  // Storage supports JWT; fallback to anon key if user is logged out for any reason.
  const authToken = session?.access_token ?? SUPABASE_ANON_KEY;

  await new Promise<void>((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint,
      retryDelays: [0, 1000, 3000, 5000, 10000, 20000],
      chunkSize: 6 * 1024 * 1024,
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      headers: {
        authorization: `Bearer ${authToken}`,
        apikey: SUPABASE_ANON_KEY,
        "x-upsert": "false",
      },
      metadata: {
        bucketName: bucket,
        objectName: objectPath,
        contentType: file.type || "application/octet-stream",
        cacheControl: "3600",
      },
      onProgress(bytesUploaded, bytesTotal) {
        if (!onProgress) return;
        const pct = Math.round((bytesUploaded / bytesTotal) * 100);
        onProgress(pct);
      },
      onError(error) {
        reject(error);
      },
      onSuccess() {
        onProgress?.(100);
        resolve();
      },
    });

    upload
      .findPreviousUploads()
      .then((previousUploads) => {
        if (previousUploads.length > 0) {
          upload.resumeFromPreviousUpload(previousUploads[0]!);
        }
        upload.start();
      })
      .catch(reject);
  });
}
