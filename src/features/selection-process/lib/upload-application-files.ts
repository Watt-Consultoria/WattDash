import type { SupabaseClient } from '@supabase/supabase-js';
import { compressImage } from '@/lib/compress-image';

const BUCKET = 'selection-process-files';
const CACHE_MAX_AGE_SECONDS = 24 * 60 * 60;

export interface ApplicationFiles {
  resumePath: string;
  transcriptPath: string;
  photoPath: string;
}

function getExtension(file: File): string {
  return file.name.split('.').pop()?.toLowerCase() ?? 'bin';
}

export async function uploadApplicationFiles(
  resumeFile: File,
  transcriptFile: File,
  photoFile: File,
  supabase: SupabaseClient
): Promise<ApplicationFiles> {
  const folder = crypto.randomUUID();
  // The photo is shown on every application/candidate card: keep it small.
  const compressedPhoto = await compressImage(photoFile);

  const uploads = [
    { file: resumeFile, key: 'resume' as const },
    { file: transcriptFile, key: 'transcript' as const },
    { file: compressedPhoto, key: 'photo' as const }
  ];

  const paths: Record<string, string> = {};

  await Promise.all(
    uploads.map(async ({ file, key }) => {
      const ext = getExtension(file);
      const path = `${folder}/${key}.${ext}`;
      // Each path is unique and never overwritten, so browsers may cache it for
      // as long as the signed URL lives (24h, see the API's createSignedUrl).
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { cacheControl: String(CACHE_MAX_AGE_SECONDS) });
      if (error) throw new Error(`Falha ao enviar "${file.name}": ${error.message}`);
      paths[key] = path;
    })
  );

  return {
    resumePath: paths.resume,
    transcriptPath: paths.transcript,
    photoPath: paths.photo
  };
}
