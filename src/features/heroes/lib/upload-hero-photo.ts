import type { SupabaseClient } from '@supabase/supabase-js';
import { compressImage } from '@/lib/compress-image';

const BUCKET = 'hero-photos';
// The public /herois page (and its screen-saver mode) shows the photo up to
// ~500px tall: 1600px on the longest side keeps it sharp on big screens.
const MAX_DIMENSION = 1600;
// Paths are unique and never overwritten, so browsers may cache the photo for
// as long as the signed URL lives (24h, see the API's SignedUrlCache).
const CACHE_MAX_AGE_SECONDS = 24 * 60 * 60;

function sanitizeFilename(name: string): string {
  return name.replace(/\s+/g, '_').replace(/[^\w.-]/g, '_');
}

export async function uploadHeroPhoto(
  file: File,
  userId: string,
  supabase: SupabaseClient
): Promise<string> {
  const photo = await compressImage(file, { maxDimension: MAX_DIMENSION });
  const folder = crypto.randomUUID();
  const safeName = sanitizeFilename(photo.name);
  const path = `heroes/${userId}/${folder}/${safeName}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, photo, { cacheControl: String(CACHE_MAX_AGE_SECONDS) });
  if (error) throw new Error(`Falha ao enviar a foto: ${error.message}`);
  return path;
}
