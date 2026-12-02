import type { LoaderFunctionArgs } from "react-router";
import {
    cn,
    getDateTimeRange,
    getFiltersFromSearchParams,
    getIntervalType,
    paramsFromUrl,
} from "~/lib/utils";
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { ActivityRhythmChart } from "~/components/ActivityRhythmChart";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import TimeSeriesChart from "~/components/TimeSeriesChart";
import { SearchFilters } from "~/lib/types";
import { requireAuth } from "~/lib/auth";
import type { ViewsGroupedByInterval } from "~/analytics/query";

export async function loader({ context, request }: LoaderFunctionArgs) {
    await requireAuth(request, context.cloudflare.env);

    const { analyticsEngine } = context;
    const { interval, site } = paramsFromUrl(request.url);
    const url = new URL(request.url);
    const tz = url.searchParams.get("timezone") || "UTC";
    const filters = getFiltersFromSearchParams(url.searchParams);

    const intervalType = getIntervalType(interval);
    const { startDate, endDate } = getDateTimeRange(interval, tz);

    const viewsGroupedByInterval: ViewsGroupedByInterval =
        await analyticsEngine.getViewsGroupedByInterval(
            site,
            intervalType,
            startDate,
            endDate,
            tz,
            filters,
        );

    const chartData: {
        date: string;
        views: number;
        visitors: number;
        bounceRate: number;
    }[] = [];
    viewsGroupedByInterval.forEach((row) => {
        const { views, visitors, bounces } = row[1];

        chartData.push({
            date: row[0],
            views,
            visitors,
            bounceRate: Math.min(
                100,
                Math.max(
                    0,
                    Math.floor((visitors > 0 ? bounces / visitors : 0) * 100),
                ),
            ),
        });
    });

    return {
        chartData: chartData,
        intervalType: intervalType,
    };
}

export const TimeSeriesCard = ({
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
    const { chartData, intervalType } = dataFetcher.data || {};
    const [showViews, setShowViews] = useState(true);
    const [showVisitors, setShowVisitors] = useState(true);
    const [showBounceRate, setShowBounceRate] = useState(false);

    useEffect(() => {
        const params = {
            site: siteId,
            interval,
            timezone,
            ...filters,
        };

        dataFetcher.submit(params, {
            method: "get",
            action: `/resources/timeseries`,
        });
        // NOTE: dataFetcher is intentionally omitted from the useEffect dependency array
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [siteId, interval, filters, timezone]);

    const isLoading =
        dataFetcher.data === undefined && dataFetcher.state !== "idle";
    const hasTraffic = Boolean(
        chartData && chartData.some((point) => point.views > 0),
    );
    const isHourly =
        (intervalType ?? getIntervalType(interval)).toUpperCase() === "HOUR";

    const seriesControls = [
        {
            label: "Pageviews",
            active: showViews,
            color: "#2455d6",
            toggle: () => {
                if (showViews && !showVisitors && !showBounceRate) return;
                setShowViews((v) => !v);
            },
        },
        {
            label: "Visitors",
            active: showVisitors,
            color: "#597ed4",
            toggle: () => {
                if (showVisitors && !showViews && !showBounceRate) return;
                setShowVisitors((v) => !v);
            },
        },
        {
            label: "Bounce rate",
            active: showBounceRate,
            color: "#64748b",
            toggle: () => {
                if (showBounceRate && !showViews && !showVisitors) return;
                setShowBounceRate((v) => !v);
            },
        },
    ];

    return (
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12 lg:gap-6">
            <Card className="flex h-full min-w-0 flex-col justify-between gap-4 p-4 sm:p-5 lg:col-span-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 className="section-title">Traffic over time</h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {isHourly ? "Hourly" : "Daily"}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {seriesControls.map((series) => (
                            <button
                                key={series.label}
                                type="button"
                                aria-pressed={series.active}
                                onClick={series.toggle}
                                className={cn(
                                    "inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors",
                                    series.active
                                        ? "bg-accent text-accent-foreground"
                                        : "bg-muted/70 text-muted-foreground opacity-65 hover:opacity-100",
                                )}
                            >
                                <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: series.color }}
                                />
                                {series.label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="h-[268px] min-w-0 sm:h-[292px]">
                    {isLoading ? (
                        <div className="flex h-full items-end gap-2 pt-6">
                            <Skeleton className="h-full w-full" />
                        </div>
                    ) : chartData && hasTraffic ? (
                        <TimeSeriesChart
                            data={chartData}
                            intervalType={intervalType}
                            showViews={showViews}
                            showVisitors={showVisitors}
                            showBounceRate={showBounceRate}
                        />
                    ) : chartData ? (
                        <EmptyState
                            message="No traffic in this period"
                            className="h-full"
                        />
                    ) : null}
                </div>
            </Card>

            <div className="lg:col-span-4">
                <ActivityRhythmChart
                    data={chartData || []}
                    hourly={isHourly}
                    useUtc={false}
                    loading={isLoading}
                />
            </div>
        </div>
    );
};
