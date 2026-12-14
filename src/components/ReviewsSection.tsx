import React, { useEffect, useState } from 'react';
import { ExternalLink, Star } from 'lucide-react';
import { BRANCHES, BranchId } from '../data/site';
import { safeJsonFetch } from '../lib/api';

interface GoogleReviewItem {
  authorName: string;
  authorUri?: string;
  rating: number;
  relativeTime: string;
  publishTime: string;
  text: string;
}

interface PlacesReviewsPayload {
  available: boolean;
  placeName?: string;
  rating?: number | null;
  userRatingCount?: number | null;
  googleMapsUrl: string;
  reviews?: GoogleReviewItem[];
}

interface ReviewsSectionProps {
  activeBranch: BranchId;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({ activeBranch }) => {
  const branch = BRANCHES[activeBranch];
  const [data, setData] = useState<PlacesReviewsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    safeJsonFetch<PlacesReviewsPayload>(`/api/places/reviews/${encodeURIComponent(branch.placeId)}`)
      .then((result) => {
        if (!active) return;
        if (result.ok && result.data) {
          setData(result.data);
        } else {
          setData({ available: false, googleMapsUrl: branch.googleMapsUrl });
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setData({ available: false, googleMapsUrl: branch.googleMapsUrl });
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [branch.placeId, branch.googleMapsUrl]);

  const googleUrl = data?.googleMapsUrl || branch.googleMapsUrl;
  const hasLiveReviews = Boolean(data?.available && data.reviews && data.reviews.length > 0);

  return (
    <section id="reviews" className="py-16 md:py-24 bg-[#0B0B0D] border-b border-[#C9A86A]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-2">
              Verified Google Reviews · {branch.shortName}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-[#F4F1EA] leading-none">
              Member Feedback On Google
            </h2>
          </div>

          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold bg-[#17181C] text-[#F4F1EA] border border-[#C9A86A]/50 rounded hover:border-[#C9A86A] transition-colors whitespace-nowrap self-start"
          >
            <span>Read all reviews on Google</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#C9A86A]" aria-hidden="true" />
          </a>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-44 rounded bg-[#17181C] border border-[#C9A86A]/15 animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Only render review cards when live Google Places API returns unmodified reviews */}
        {!loading && hasLiveReviews && data && (
          <>
            {(typeof data.rating === 'number' || typeof data.userRatingCount === 'number') && (
              <div className="mb-8 p-5 bg-[#17181C] border border-[#C9A86A]/20 rounded flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {typeof data.rating === 'number' && (
                    <span className="font-display text-4xl text-[#C9A86A] tabular-nums">
                      {data.rating.toFixed(1)}
                    </span>
                  )}
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < Math.round(data.rating || 5)
                              ? 'text-[#C9A86A] fill-[#C9A86A]'
                              : 'text-[#9A9AA0]/40'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="text-xs text-[#9A9AA0] tabular-nums">
                      {data.placeName || branch.name}
                      {typeof data.userRatingCount === 'number' &&
                        ` · ${data.userRatingCount} Google reviews`}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-[#9A9AA0]">Reviews powered by Google</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.reviews!.map((review, index) => (
                <article
                  key={`${review.authorName}-${index}`}
                  className="bg-[#17181C] border border-[#C9A86A]/20 rounded p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < review.rating
                                ? 'text-[#C9A86A] fill-[#C9A86A]'
                                : 'text-[#9A9AA0]/30'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="text-xs text-[#9A9AA0]">{review.relativeTime}</span>
                    </div>

                    <p className="text-sm text-[#F4F1EA]/90 leading-relaxed mb-5">
                      {review.text || 'Rated on Google Maps.'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#C9A86A]/15 flex items-center justify-between text-xs">
                    {review.authorUri ? (
                      <a
                        href={review.authorUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#F4F1EA] hover:text-[#C9A86A]"
                      >
                        {review.authorName}
                      </a>
                    ) : (
                      <span className="font-medium text-[#F4F1EA]">{review.authorName}</span>
                    )}
                    <span className="text-[#9A9AA0]">Google</span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
