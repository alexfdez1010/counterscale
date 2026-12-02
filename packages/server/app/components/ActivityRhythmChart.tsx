import { useMemo } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { Clock } from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/utils";

const count = new Intl.NumberFormat("en");
const compact = new Intl.NumberFormat("en", { notation: "compact" });

const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hourBlocks = ["00-04", "04-08", "08-12", "12-16", "16-20", "20-24"];

function parseBucketDate(raw: string, useUtc: boolean): Date {
    if (useUtc) {
        return new Date(raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`);
    }
    if (raw.includes("T") || raw.endsWith("Z")) {
        return new Date(raw);
    }
    return new Date(`${raw.replace(" ", "T")}Z`);
}

interface RhythmDatum {
    label: string;
    views: number;
    visitors: number;
    isPeak: boolean;
}

function RhythmTooltip({
    active,
    payload,
    label,
    hourly,
}: {
    active?: boolean;
    payload?: Array<{ payload?: RhythmDatum }>;
    label?: string;
    hourly: boolean;
}) {
    if (!active || !payload?.length || !payload[0]?.payload) return null;
    const datum = payload[0].payload;
    return (
        <div className="rounded-xl border border-[#e1e9f8] bg-card px-3 py-2 text-xs shadow-[0_6px_20px_rgba(20,41,86,0.12)]">
            <div className="mb-1 font-semibold text-foreground">
                {hourly ? `${label} UTC` : `${label} average`}
            </div>
            <div className="flex items-center justify-between gap-4 text-muted-foreground">
                <span>Pageviews</span>
                <span className="font-semibold text-foreground tabular-nums">
                    {count.format(datum.views)}
                </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-muted-foreground">
                <span>Visitors</span>
                <span className="font-semibold text-foreground tabular-nums">
                    {count.format(datum.visitors)}
                </span>
            </div>
        </div>
    );
}

export function ActivityRhythmChart({
    data,
    hourly,
    useUtc = false,
    loading = false,
    className,
}: {
    data: Array<{ date: string; views: number; visitors: number }>;
    hourly: boolean;
    useUtc?: boolean;
    loading?: boolean;
    className?: string;
}) {
    const summary = useMemo(() => {
        if (!data.length) {
            return {
                bars: [] as RhythmDatum[],
                totalViews: 0,
                peakLabel: "–",
                averageViews: 0,
                activeSummary: "–",
            };
        }

        if (hourly) {
            const buckets = hourBlocks.map((label) => ({
                label,
                views: 0,
                visitors: 0,
            }));
            let activeHours = 0;

            for (const item of data) {
                const parsed = parseBucketDate(item.date, useUtc);
                const hour = useUtc
                    ? parsed.getUTCHours()
                    : parsed.getHours();
                const idx = Math.min(5, Math.max(0, Math.floor(hour / 4)));
                buckets[idx].views += item.views;
                buckets[idx].visitors += item.visitors;
                if (item.views > 0) activeHours += 1;
            }

            const totalViews = buckets.reduce((sum, b) => sum + b.views, 0);
            const maxViews = Math.max(0, ...buckets.map((b) => b.views));
            const peakBucket = buckets.find((b) => b.views === maxViews);

            return {
                bars: buckets.map((b) => ({
                    ...b,
                    isPeak: maxViews > 0 && b.views === maxViews,
                })),
                totalViews,
                peakLabel:
                    maxViews > 0 && peakBucket ? `${peakBucket.label}h` : "–",
                averageViews: Math.round(totalViews / buckets.length),
                activeSummary: `${activeHours}/${data.length} hrs`,
            };
        }

        const buckets = weekdayLabels.map((label) => ({
            label,
            views: 0,
            visitors: 0,
            occurrences: 0,
            hadTraffic: false,
        }));

        for (const item of data) {
            const parsed = parseBucketDate(item.date, useUtc);
            const jsDay = useUtc ? parsed.getUTCDay() : parsed.getDay();
            const weekdayIndex = (jsDay + 6) % 7;
            const entry = buckets[weekdayIndex];
            entry.views += item.views;
            entry.visitors += item.visitors;
            entry.occurrences += 1;
            if (item.views > 0) entry.hadTraffic = true;
        }

        const averaged = buckets.map((b) => ({
            label: b.label,
            views: b.occurrences > 0 ? Math.round(b.views / b.occurrences) : 0,
            visitors:
                b.occurrences > 0 ? Math.round(b.visitors / b.occurrences) : 0,
            hadTraffic: b.hadTraffic,
        }));

        const totalViews = data.reduce((sum, item) => sum + item.views, 0);
        const maxViews = Math.max(0, ...averaged.map((b) => b.views));
        const peakBucket = averaged.find((b) => b.views === maxViews);
        const activeWeekdays = averaged.filter((b) => b.hadTraffic).length;

        return {
            bars: averaged.map((b) => ({
                label: b.label,
                views: b.views,
                visitors: b.visitors,
                isPeak: maxViews > 0 && b.views === maxViews,
            })),
            totalViews,
            peakLabel: maxViews > 0 && peakBucket ? peakBucket.label : "–",
            averageViews: Math.round(totalViews / Math.max(1, data.length)),
            activeSummary: `${activeWeekdays}/7 days`,
        };
    }, [data, hourly, useUtc]);

    return (
        <Card className={cn("flex h-full flex-col p-4 sm:p-5", className)}>
            <div className="mb-4 flex min-h-9 items-center justify-between gap-2">
                <div>
                    <h2 className="section-title">
                        {hourly
                            ? "Activity by time of day"
                            : "Activity by weekday"}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        {hourly ? "4-hour blocks" : "Average pageviews per day"}
                    </p>
                </div>
                <Badge variant="accent">
                    {hourly ? "4h" : "Daily avg"}
                </Badge>
            </div>

            {loading ? (
                <div className="flex flex-1 flex-col justify-end gap-3 min-h-[176px]">
                    <Skeleton className="h-36 w-full" />
                </div>
            ) : summary.totalViews > 0 ? (
                <div className="flex-1 min-h-[176px] min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            accessibilityLayer
                            data={summary.bars}
                            margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
                        >
                            <CartesianGrid
                                vertical={false}
                                stroke="#e9eef8"
                            />
                            <XAxis
                                dataKey="label"
                                axisLine={false}
                                tickLine={false}
                                tickMargin={8}
                                tick={{ fill: "#52617a", fontSize: 11 }}
                            />
                            <YAxis
                                width={38}
                                axisLine={false}
                                tickLine={false}
                                tickMargin={4}
                                allowDecimals={false}
                                tickCount={5}
                                tick={{ fill: "#52617a", fontSize: 11 }}
                                tickFormatter={(value: number) =>
                                    compact.format(value)
                                }
                            />
                            <Tooltip
                                cursor={{ fill: "rgba(36, 85, 214, 0.06)" }}
                                content={<RhythmTooltip hourly={hourly} />}
                            />
                            <Bar
                                dataKey="views"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={32}
                                isAnimationActive={false}
                            >
                                {summary.bars.map((entry) => (
                                    <Cell
                                        key={entry.label}
                                        fill={
                                            entry.isPeak
                                                ? "#2455d6"
                                                : "#93b4f8"
                                        }
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <EmptyState
                    icon={<Clock size={17} />}
                    message="No activity recorded yet"
                />
            )}

            <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-muted/65 p-3">
                <div className="min-w-0">
                    <dt className="text-[11px] font-medium text-muted-foreground">
                        Peak
                    </dt>
                    <dd className="mt-0.5 truncate text-sm font-semibold text-foreground tabular-nums">
                        {loading ? "–" : summary.peakLabel}
                    </dd>
                </div>
                <div className="min-w-0">
                    <dt className="text-[11px] font-medium text-muted-foreground">
                        Average
                    </dt>
                    <dd className="mt-0.5 truncate text-sm font-semibold text-foreground tabular-nums">
                        {loading ? "–" : compact.format(summary.averageViews)}
                    </dd>
                </div>
                <div className="min-w-0">
                    <dt className="text-[11px] font-medium text-muted-foreground">
                        Active
                    </dt>
                    <dd className="mt-0.5 truncate text-sm font-semibold text-foreground tabular-nums">
                        {loading ? "–" : summary.activeSummary}
                    </dd>
                </div>
            </dl>
        </Card>
    );
}
