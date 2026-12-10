export const SOCIAL_MEDIA_TYPES = ["image", "video"];

export const SOCIAL_UPLOAD_LIMITS = {
  image: { maxSize: 8 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  video: { maxSize: 100 * 1024 * 1024, types: ["video/mp4", "video/webm", "video/quicktime"] },
};

export const isSocialPostId = (value) =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export function buildSocialPosts(rows = []) {
  return (Array.isArray(rows) ? rows : [])
    .filter((row) => row && row.media_url && SOCIAL_MEDIA_TYPES.includes(row.media_type))
    .map((row) => ({
      id: row.id,
      media_url: row.media_url,
      media_type: row.media_type,
      position: Number(row.position),
      updated_at: row.updated_at,
    }))
    .filter((row) => Number.isInteger(row.position) && row.position > 0)
    .sort((a, b) => a.position - b.position);
}
