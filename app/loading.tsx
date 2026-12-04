import { PageSkeleton } from "@/components/ui/page-skeleton";

/**
 * Default loading state for every route without its own: a calm skeleton in
 * the shape of a portal page (header, stat pills, card grid) instead of a
 * blocking full-screen spinner.
 */
export default function Loading() {
  return <PageSkeleton pills={4} cards={6} />;
}
