import type { LoaderFunctionArgs } from "react-router";
import {
    getDateTimeRange,
    getFiltersFromSearchParams,
    paramsFromUrl,
} from "~/lib/utils";
import { useEffect } from "react";
import { useFetcher } from "react-router";
import { Activity, Eye, Layers, Users } from "lucide-react";
import { DeltaBadge } from "~/components/ui/badge";
import { MetricCard } from "~/components/ui/metric-card";
import { SearchFilters } from "~/lib/types";
import { requireAuth } from "~/lib/auth";

export async function loader({ context, request }: LoaderFunctionArgs) {
    await requireAuth(request, context.cloudflare.env);
    const { analyticsEngine } = context;
    const { interval, site } = paramsFromUrl(request.url);
    const url = new URL(request.url);
    const tz = url.searchParams.get("timezone") || "UTC";
    const filters = getFiltersFromSearchParams(url.searchParams);

    // intentionally parallelize queries by deferring await
    const [earliestEvents, counts, previousCounts] = await Promise.all([
        analyticsEngine.getEarliestEvents(site),
        analyticsEngine.getCounts(site, interval, tz, filters),
        typeof analyticsEngine.getPreviousCounts === "function"
            ? analyticsEngine.getPreviousCounts(site, interval, tz, filters)
            : Promise.resolve(null),
    ]);

    const { earliestEvent, earliestBounce } = earliestEvents;
    const { startDate } = getDateTimeRange(interval, tz);

    // FOR BACKWARDS COMPAT, ONLY SHOW BOUNCE RATE IF WE HAVE DATE FOR THE ENTIRE QUERY PERIOD
    // -----------------------------------------------------------------------------
    // Bounce rate is a later-introduced metric that may not have been recorded for
    // the full duration of the queried Counterscale dataset (not possible to backfill
    // data we dont have!)

    // So, cannot reliably show "bounce rate" if bounce data was unavailable for a portion
    // of the query period.

    // To figure out if we can give an answer or not, we inspect the earliest bounce/earliest event
    // data recorded, and determine if our dataset is "complete" for the given query interval.

    const hasSufficientBounceData =
        earliestBounce !== null &&
        earliestEvent !== null &&
        (earliestEvent.getTime() == earliestBounce.getTime() || // earliest event recorded a bounce -- any query is fine
            earliestBounce < startDate); // earliest bounce occurred before start of query period -- this query is fine

    const bounceRate =
        counts.visitors > 0
            ? Math.max(0, Math.min(1, counts.bounces / counts.visitors))
            : undefined;

    const previous = previousCounts
        ? {
              views: previousCounts.views,
              visitors: previousCounts.visitors,
              bounceRate:
                  previousCounts.visitors > 0
                      ? Math.max(
                            0,
                            Math.min(
                                1,
                                previousCounts.bounces /
                                    previousCounts.visitors,
                            ),
                        )
                      : undefined,
          }
        : undefined;

    return {
        views: counts.views,
        visitors: counts.visitors,
        bounceRate: bounceRate,
        hasSufficientBounceData,
        ...(previous ? { previous } : {}),
    };
}

export const StatsCard = ({
    siteId,
    interval,
    filters,
    timezone,
}: {
    siteId: string;
    interval: string;
    filters: SearchFilters;
    timezone: string;
}) => {
    const dataFetcher = useFetcher<typeof loader>();

    const { views, visitors, bounceRate, hasSufficientBounceData, previous } =
        dataFetcher.data || {};
    const isInitialLoad =
        dataFetcher.data === undefined && dataFetcher.state !== "idle";
    const countFormatter = Intl.NumberFormat("en", { notation: "compact" });
    const exactFormatter = Intl.NumberFormat("en");

    useEffect(() => {
        const params = {
            site: siteId,
            interval,
            timezone,
            ...filters,
        };

        dataFetcher.submit(params, {
            method: "get",
            action: `/resources/stats`,
        });
        // NOTE: dataFetcher is intentionally omitted from the useEffect dependency array
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [siteId, interval, filters, timezone]);

    const depth =
        views !== undefined && visitors !== undefined && visitors > 0
            ? views / visitors
            : undefined;
    const prevDepth =
        previous && previous.visitors > 0
            ? previous.views / previous.visitors
            : undefined;

    const bounceDisplay =
        bounceRate === undefined && visitors === undefined
            ? "–"
            : hasSufficientBounceData
              ? bounceRate !== undefined
                  ? `${Math.round(bounceRate * 100)}%`
                  : "-"
              : "n/a";

    const engagedPct =
        hasSufficientBounceData && bounceRate !== undefined
            ? `${Math.max(0, 100 - Math.round(bounceRate * 100))}% multi-page`
            : "Bounce tracking";

    return (
        <section
            aria-label="Site metrics"
            className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-5"
        >
            <MetricCard
                label="Visitors"
                primary
                loading={isInitialLoad}
                icon={<Users size={15} />}
                value={
                    visitors === undefined
                        ? "–"
                        : countFormatter.format(visitors)
                }
                exactTitle={
                    visitors !== undefined
                        ? exactFormatter.format(visitors)
                        : undefined
                }
                badge={
                    visitors !== undefined ? (
                        <DeltaBadge
                            current={visitors}
                            previous={previous?.visitors}
                        />
                    ) : undefined
                }
                secondary={
                    visitors !== undefined
                        ? `${exactFormatter.format(visitors)} total`
                        : "Loading"
                }
            />

            <MetricCard
                label="Pageviews"
                loading={isInitialLoad}
                icon={<Eye size={15} />}
                value={views === undefined ? "–" : countFormatter.format(views)}
                exactTitle={
                    views !== undefined
                        ? exactFormatter.format(views)
                        : undefined
                }
                badge={
                    views !== undefined ? (
                        <DeltaBadge current={views} previous={previous?.views} />
                    ) : undefined
                }
                secondary={
                    views !== undefined
                        ? `${exactFormatter.format(views)} total`
                        : "Loading"
                }
            />

            <MetricCard
                label="Views per visitor"
                loading={isInitialLoad}
                icon={<Layers size={15} />}
                value={depth !== undefined ? depth.toFixed(2) : "–"}
                badge={
                    depth !== undefined ? (
                        <DeltaBadge current={depth} previous={prevDepth} />
                    ) : undefined
                }
                secondary={
                    depth !== undefined
                        ? "Pages viewed per visit"
                        : "No visits recorded"
                }
            />

            <MetricCard
                label="Bounce rate"
                loading={isInitialLoad}
                icon={<Activity size={15} />}
                value={bounceDisplay}
                badge={
                    hasSufficientBounceData && bounceRate !== undefined ? (
                        <DeltaBadge
                            current={bounceRate}
                            previous={previous?.bounceRate}
                            mode="points"
                            invertSentiment
                        />
                    ) : undefined
                }
                secondary={engagedPct}
            />
        </section>
    );
};
