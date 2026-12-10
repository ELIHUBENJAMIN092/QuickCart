import { unstable_cache } from "next/cache";
import { buildSocialPosts } from "@/lib/socialPosts";
import { createSupabasePublicClient } from "@/lib/supabase/server";

// La API del admin invalida el tag "social-posts" cada vez que cambia la lista.
export const getSocialPosts = unstable_cache(
  async () => {
    try {
      const supabase = createSupabasePublicClient();
      const { data, error } = await supabase.from("social_posts").select("*").order("position");
      if (error) throw error;
      return buildSocialPosts(data);
    } catch {
      return [];
    }
  },
  ["social-posts"],
  { revalidate: 3600, tags: ["social-posts"] }
);
