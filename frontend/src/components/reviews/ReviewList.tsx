import { Badge, Card, EmptyState, ErrorState, Icon, Pagination } from "@/components/ui";
import { ApiError, serverApi } from "@/lib/api/server";
import { formatDate } from "@/lib/format";
import type { Paginated } from "@/types/api";

interface Review {
  id: string;
  author: { id: string; name: string };
  rating: number;
  text: string | null;
  createdAt: string;
}

interface ReviewPage extends Paginated<Review> {
  averageRating: number;
  ratingsCount: number;
}

/** searchParams: other query values on the page (e.g. checkIn/checkOut) that pagination links must keep. */
export async function ReviewList({
  hotelId,
  page = 1,
  searchParams = {},
}: {
  hotelId: string;
  page?: number;
  searchParams?: Record<string, string | undefined>;
}) {
  let result: ReviewPage;
  try {
    result = await serverApi.get<ReviewPage>(`/hotels/${hotelId}/reviews`, {
      query: { page },
      auth: false,
    });
  } catch (error) {
    const message = error instanceof ApiError ? error.messages.join(" ") : "Guest reviews could not be loaded.";
    return <ErrorState title="Guest reviews unavailable" message={message} />;
  }

  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="text-sm font-semibold text-muted">Guest rating</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold">
            <Icon name="star" className="h-5 w-5 text-accent" />
            {result.ratingsCount > 0 ? result.averageRating.toFixed(1) : "New"}
          </p>
        </div>
        <Badge tone="blue">{result.ratingsCount} rating{result.ratingsCount === 1 ? "" : "s"}</Badge>
      </Card>

      {result.data.length === 0 ? (
        <EmptyState title="No guest reviews yet" message="Reviews from completed stays will appear here." icon="star" />
      ) : (
        <div className="space-y-3">
          {result.data.map((review) => (
            <Card key={review.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{review.author.name}</p>
                  <p className="mt-1 text-xs text-muted">{formatDate(review.createdAt)}</p>
                </div>
                <Badge tone="yellow"><Icon name="star" className="h-3.5 w-3.5" />{review.rating} / 5</Badge>
              </div>
              {review.text && <p className="mt-4 whitespace-pre-line break-words leading-6 text-muted">{review.text}</p>}
            </Card>
          ))}
        </div>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath={`/hotels/${hotelId}`} searchParams={searchParams} />
    </div>
  );
}
