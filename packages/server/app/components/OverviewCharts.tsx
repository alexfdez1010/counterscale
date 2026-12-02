import { useId, useState } from "react";
import { Link } from "react-router";
import {
    Area,
    AreaChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import type { OverviewData, TrafficChannel } from "~/analytics/overview";
import { DataBarList } from "~/components/DataBarList";
import { EmptyState } from "~/components/ui/empty-state";
import { cn } from "~/lib/utils";

const colors = ["#2455d6", "#4d7bf2", "#779bf8", "#a3bbfe", "#c5d5ff"];
const visitorsColor = "#597ed4";
const count = new Intl.NumberFormat("en");
const compact = new Intl.NumberFormat("en", { notation: "compact" });
const percent = new Intl.NumberFormat("en", {
    style: "percent",
    maximumFractionDigits: 1,
});

export type TrafficPoint = {
    date: string;
    views: number;
    visitors: number;
    bounces?: number;
};

function TrafficTooltip({
    active,
    payload,
    label,
    hourly,
}: {
    active?: boolean;
    payload?: Array<{
        dataKey?: string;
        value?: number;
        payload?: TrafficPoint;
    }>;
    label?: string;
    hourly: boolean;
}) {
    if (!active || !payload?.length || !label) return null;

    const point = payload[0]?.payload;
    const tooltipDate = new Intl.DateTimeFormat("en", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        ...(hourly ? { hour: "numeric", minute: "numeric" } : {}),
    });

    const views = point?.views ?? 0;
    const visitors = point?.visitors ?? 0;
    const bounces = point?.bounces;
    const bouncePct =
        visitors > 0 && bounces !== undefined
            ? Math.round((bounces / visitors) * 100)
            : null;
    const depth = visitors > 0 ? (views / visitors).toFixed(2) : null;

    return (
        <div className="min-w-[170px] rounded-xl border border-[#e1e9f8] bg-card px-3 py-2.5 text-xs shadow-[0_6px_20px_rgba(20,41,86,0.14)]">
            <div className="mb-1.5 font-semibold text-foreground">
                {tooltipDate.format(new Date(label))}
            </div>
            <div className="grid gap-1">
                <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: colors[0] }}
                        />
                        Pageviews
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                        {count.format(views)}
                    </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: visitorsColor }}
                        />
                        Visitors
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                        {count.format(visitors)}
                    </span>
                </div>
                {depth !== null && (
                    <div className="flex items-center justify-between gap-4 pt-0.5 text-muted-foreground">
                        <span>Views per visitor</span>
                        <span className="font-medium text-foreground tabular-nums">
                            {depth}
                        </span>
                    </div>
                )}
                {bouncePct !== null && (
                    <div className="flex items-center justify-between gap-4 text-muted-foreground">
                        <span>Bounce rate</span>
                        <span className="font-medium text-foreground tabular-nums">
                            {bouncePct}%
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}

export function TrafficChart({
    data,
    hourly,
    showViews = true,
    showVisitors = true,
}: {
    data: TrafficPoint[];
    hourly: boolean;
    showViews?: boolean;
    showVisitors?: boolean;
}) {
    const gradientId = useId();
    const axisDate = new Intl.DateTimeFormat("en", {
        timeZone: "UTC",
        ...(hourly ? { hour: "numeric" } : { month: "short", day: "numeric" }),
    });

    return (
        <div className="h-[268px] min-w-0 sm:h-[292px]">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    accessibilityLayer
                    data={data}
                    margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
                >
                    <defs>
                        <linearGradient
                            id={gradientId}
                            x1="0"
                            x2="0"
                            y1="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor={colors[0]}
                                stopOpacity={0.2}
                            />
                            <stop
                                offset="100%"
                                stopColor={colors[0]}
                                stopOpacity={0.01}
                            />
                        </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="#e9eef8" />
                    <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tickMargin={12}
                        minTickGap={26}
                        tick={{ fill: "#52617a", fontSize: 11 }}
                        tickFormatter={(date: string) =>
                            axisDate.format(new Date(date))
                        }
                    />
                    <YAxis
                        width={42}
                        axisLine={false}
                        tickLine={false}
                        tickMargin={8}
                        allowDecimals={false}
                        tickCount={5}
                        tick={{ fill: "#52617a", fontSize: 11 }}
                        tickFormatter={(value: number) => compact.format(value)}
                    />
                    <Tooltip content={<TrafficTooltip hourly={hourly} />} />
                    {showViews && (
                        <Area
                            type="monotone"
                            dataKey="views"
                            name="Pageviews"
                            stroke={colors[0]}
                            strokeWidth={2.5}
                            fill={`url(#${gradientId})`}
                            activeDot={{
                                r: 4,
                                fill: colors[0],
                                stroke: "#ffffff",
                                strokeWidth: 2,
                            }}
                            isAnimationActive={false}
                        />
                    )}
                    {showVisitors && (
                        <Area
                            type="monotone"
                            dataKey="visitors"
                            name="Visitors"
                            stroke={visitorsColor}
                            strokeWidth={2.25}
                            strokeDasharray="5 3"
                            fill="none"
                            activeDot={{
                                r: 4,
                                fill: visitorsColor,
                                stroke: "#ffffff",
                                strokeWidth: 2,
                            }}
                            isAnimationActive={false}
                        />
                    )}
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

export function TrafficLegend({
    showViews = true,
    showVisitors = true,
    onToggleViews,
    onToggleVisitors,
}: {
    showViews?: boolean;
    showVisitors?: boolean;
    onToggleViews?: () => void;
    onToggleVisitors?: () => void;
}) {
    if (!onToggleViews || !onToggleVisitors) {
        return (
            <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5">
                    <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: colors[0] }}
                    />
                    Pageviews
                </span>
                <span className="flex items-center gap-1.5">
                    <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: visitorsColor }}
                    />
                    Visitors
                </span>
            </div>
        );
    }

    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <button
                type="button"
                aria-pressed={showViews}
                onClick={onToggleViews}
                className={cn(
                    "inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors",
                    showViews
                        ? "bg-accent text-accent-foreground"
                        : "bg-muted/70 text-muted-foreground opacity-65 hover:opacity-100",
                )}
            >
                <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: colors[0] }}
                />
                Pageviews
            </button>
            <button
                type="button"
                aria-pressed={showVisitors}
                onClick={onToggleVisitors}
                className={cn(
                    "inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors",
                    showVisitors
                        ? "bg-accent text-accent-foreground"
                        : "bg-muted/70 text-muted-foreground opacity-65 hover:opacity-100",
                )}
            >
                <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: visitorsColor }}
                />
                Visitors
            </button>
        </div>
    );
}

export function SiteShareChart({
    sites,
    total,
    metric = "views",
    interval = "7d",
}: {
    sites: { siteId: string; views: number; visitors?: number }[];
    total?: number;
    metric?: "views" | "visitors";
    interval?: string;
}) {
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    const activeSites = sites
        .map((site) => ({
            siteId: site.siteId,
            value: metric === "visitors" ? (site.visitors ?? 0) : site.views,
        }))
        .filter((site) => site.value > 0)
        .sort((a, b) => b.value - a.value);

    const computedTotal =
        total ?? activeSites.reduce((sum, site) => sum + site.value, 0);

    if (!computedTotal || !activeSites.length) {
        return (
            <EmptyState
                message={
                    metric === "visitors"
                        ? "No visitors to compare"
                        : "No pageviews to compare"
                }
            />
        );
    }

    const listedCount =
        activeSites.length > colors.length ? colors.length - 1 : colors.length;
    const groups: Array<{
        siteId?: string;
        label: string;
        value: number;
    }> = activeSites.slice(0, listedCount).map(({ siteId, value }) => ({
        siteId,
        label: siteId || "Unknown site",
        value,
    }));

    const otherSites = activeSites.length - groups.length;
    if (otherSites > 0) {
        groups.push({
            label: `${otherSites} other ${otherSites === 1 ? "site" : "sites"}`,
            value: activeSites
                .slice(listedCount)
                .reduce((sum, site) => sum + site.value, 0),
        });
    }

    const focused =
        activeIndex !== null && groups[activeIndex]
            ? groups[activeIndex]
            : null;

    return (
        <div className="flex flex-1 flex-col justify-between gap-4">
            <div className="relative mx-auto h-[176px] w-[176px]">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={groups}
                            dataKey="value"
                            nameKey="label"
                            innerRadius="68%"
                            outerRadius="96%"
                            startAngle={90}
                            endAngle={-270}
                            paddingAngle={groups.length > 1 ? 2 : 0}
                            stroke="none"
                            isAnimationActive={false}
                            onMouseEnter={(_, index) => setActiveIndex(index)}
                            onMouseLeave={() => setActiveIndex(null)}
                        >
                            {groups.map((group, index) => (
                                <Cell
                                    key={group.label}
                                    fill={colors[index]}
                                    opacity={
                                        activeIndex === null ||
                                        activeIndex === index
                                            ? 1
                                            : 0.45
                                    }
                                />
                            ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                    <span className="max-w-full truncate text-[11px] font-medium text-muted-foreground">
                        {focused
                            ? focused.label
                            : metric === "visitors"
                              ? "Total visitors"
                              : "Total views"}
                    </span>
                    <span className="mt-0.5 text-xl font-semibold tracking-tight text-foreground tabular-nums">
                        {compact.format(focused ? focused.value : computedTotal)}
                    </span>
                    {focused && (
                        <span className="text-[11px] font-semibold text-primary tabular-nums">
                            {percent.format(focused.value / computedTotal)}
                        </span>
                    )}
                </div>
            </div>

            <ul className="grid gap-1.5 text-sm">
                {groups.map((group, index) => {
                    const share = percent.format(group.value / computedTotal);
                    const rowContent = (
                        <>
                            <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: colors[index] }}
                            />
                            <span
                                className="min-w-0 flex-1 truncate font-medium text-foreground"
                                title={group.label}
                            >
                                {group.label}
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                                {compact.format(group.value)}
                            </span>
                            <span className="w-12 shrink-0 text-right font-semibold text-foreground tabular-nums">
                                {share}
                            </span>
                        </>
                    );

                    return (
                        <li
                            key={group.label}
                            onMouseEnter={() => setActiveIndex(index)}
                            onMouseLeave={() => setActiveIndex(null)}
                        >
                            {group.siteId !== undefined ? (
                                <Link
                                    to={`/dashboard?${new URLSearchParams({ site: group.siteId || "@unknown", interval })}`}
                                    className="flex min-h-8 items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-muted/70"
                                >
                                    {rowContent}
                                </Link>
                            ) : (
                                <div className="flex min-h-8 items-center gap-2.5 rounded-lg px-2 py-1">
                                    {rowContent}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export function SiteTrend({ views }: { views: number[] }) {
    const gradientId = useId();
    const bucketSize = Math.ceil(views.length / 14) || 1;
    const points: number[] = [];
    for (let index = 0; index < views.length; index += bucketSize) {
        points.push(
            views
                .slice(index, index + bucketSize)
                .reduce((sum, value) => sum + value, 0),
        );
    }

    const peak = Math.max(0, ...points);
    const width = 96;
    const height = 28;
    const padY = 3;

    if (points.length === 0 || peak === 0) {
        return (
            <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-7 w-24 shrink-0"
                aria-hidden="true"
            >
                <line
                    x1={2}
                    y1={height - padY}
                    x2={width - 2}
                    y2={height - padY}
                    stroke="#dce5f5"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    const usableHeight = height - padY * 2;
    const stepX =
        points.length > 1 ? (width - 4) / (points.length - 1) : width - 4;
    const coords = points.map((value, idx) => ({
        x: 2 + idx * stepX,
        y: padY + usableHeight - (value / peak) * usableHeight,
    }));

    const linePath = coords
        .map(
            (pt, idx) =>
                `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`,
        )
        .join(" ");
    const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(height - 1).toFixed(1)} L${coords[0].x.toFixed(1)},${(height - 1).toFixed(1)} Z`;

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-7 w-24 shrink-0"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#2455d6" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#2455d6" stopOpacity={0.02} />
                </linearGradient>
            </defs>
            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path
                d={linePath}
                fill="none"
                stroke="#2455d6"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

const channelMeta: Record<
    TrafficChannel,
    { label: string; color: string }
> = {
    direct: { label: "Direct", color: "#2455d6" },
    referral: { label: "Referral", color: "#6086eb" },
    campaign: { label: "Campaign", color: "#9eb8fa" },
};

export function TrafficSources({
    sources,
    expanded = false,
}: {
    sources: OverviewData["sources"];
    expanded?: boolean;
}) {
    const channelTotals: Record<TrafficChannel, number> = {
        direct: 0,
        referral: 0,
        campaign: 0,
    };

    for (const item of sources) {
        const channel: TrafficChannel =
            item.channel ?? (item.source === null ? "direct" : "referral");
        channelTotals[channel] += item.visitors;
    }

    const totalVisitors =
        channelTotals.direct +
        channelTotals.referral +
        channelTotals.campaign;

    return (
        <div className="flex flex-1 flex-col gap-4">
            {totalVisitors > 0 && (
                <div className="rounded-xl bg-muted/65 p-3">
                    <div
                        className="flex h-2 w-full overflow-hidden rounded-full bg-background/70"
                        aria-hidden="true"
                    >
                        {(["direct", "referral", "campaign"] as const).map(
                            (channel) => {
                                const value = channelTotals[channel];
                                if (!value) return null;
                                return (
                                    <div
                                        key={channel}
                                        style={{
                                            width: `${(100 * value) / totalVisitors}%`,
                                            backgroundColor:
                                                channelMeta[channel].color,
                                        }}
                                    />
                                );
                            },
                        )}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                        {(["direct", "referral", "campaign"] as const).map(
                            (channel) => {
                                const value = channelTotals[channel];
                                if (!value) return null;
                                return (
                                    <span
                                        key={channel}
                                        className="inline-flex items-center gap-1.5 text-muted-foreground tabular-nums"
                                    >
                                        <span
                                            className="h-2 w-2 rounded-full"
                                            style={{
                                                backgroundColor:
                                                    channelMeta[channel].color,
                                            }}
                                        />
                                        <span>
                                            {channelMeta[channel].label}
                                        </span>
                                        <span className="font-semibold text-foreground">
                                            {Math.round(
                                                (100 * value) / totalVisitors,
                                            )}
                                            %
                                        </span>
                                    </span>
                                );
                            },
                        )}
                    </div>
                </div>
            )}

            <DataBarList
                counts={sources.map(({ source, visitors }) => ({
                    label: source ?? "Direct / unattributed",
                    count: visitors,
                }))}
                otherLabel="Other sources"
                expanded={expanded}
                maxRows={6}
            />
        </div>
    );
}
