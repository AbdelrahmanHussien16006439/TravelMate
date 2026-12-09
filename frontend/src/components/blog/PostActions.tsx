"use client";

// Below a post: authors get an "Edit post" link, everyone else can report it.
import { ButtonLink } from "@/components/ui";
import { ReportButton } from "@/components/reports";
import { useAuth } from "@/lib/auth/AuthProvider";

export function PostActions({ postId, authorId }: { postId: string; authorId: string }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user?.id === authorId) {
    return <ButtonLink href={`/blog/${postId}/edit`} variant="secondary">Edit post</ButtonLink>;
  }
  return <ReportButton targetType="post" targetId={postId} />;
}
