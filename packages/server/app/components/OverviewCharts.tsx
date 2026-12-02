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
import type { BreakdownCount, OverviewData } from "~/analytics/overview";

const colors = ["#2455d6", "#4d7bf2", "#779bf8", "#a3bbfe", "#c5d5ff"];
const visitorsColor = "#597ed4";
const count = new Intl.NumberFormat("en");
const compact = new Intl.NumberFormat("en", { notation: "compact" });
const percent = new Intl.NumberFormat("en", { style: "percent" });

type TrafficPoint = { date: string; views: number; visitors: number };

export function TrafficChart({
    data,
    hourly,
}: {
    data: TrafficPoint[];
    hourly: boolean;
}) {
    const axisDate = new Intl.DateTimeFormat("en", {
        timeZone: "UTC",
        ...(hourly ? { hour: "numeric" } : { month: "short", day: "numeric" }),
    });
    const tooltipDate = new Intl.DateTimeFormat("en", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        ...(hourly ? { hour: "numeric", minute: "numeric" } : {}),
    });

    return (
        <div className="h-[240px] min-w-0 sm:h-[258px]">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    accessibilityLayer
                    data={data}
                    margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
                >
                    <defs>
                        <linearGradient
                            id="overview-pageviews"
                            x1="0"
                            x2="0"
                            y1="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor={colors[0]}
                                stopOpacity={0.17}
                            />
                            <stop
                                offset="100%"
                                stopColor={colors[0]}
                                stopOpacity={0.015}
                            />
                        </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="#e9eef8" />
                    <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tickMargin={12}
                        minTickGap={24}
                        tick={{ fill: "#52617a", fontSize: 11 }}
                        tickFormatter={(date: string) =>
                            axisDate.format(new Date(date))
                        }
                    />
                    <YAxis
                        width={40}
                        axisLine={false}
                        tickLine={false}
                        tickMargin={8}
                        allowDecimals={false}
                        tickCount={5}
                        tick={{ fill: "#52617a", fontSize: 11 }}
                        tickFormatter={(value: number) => compact.format(value)}
                    />
                    <Tooltip
                        labelFormatter={(date: string) =>
                            tooltipDate.format(new Date(date))
                        }
                        formatter={(value: number) => count.format(value)}
                        contentStyle={{
                            borderRadius: 12,
                            borderColor: "#e1e9f8",
                            boxShadow: "0 6px 20px #14295614",
                            fontSize: 12,
                        }}
                    />
                    <Area
                        type="monotone"
                        dataKey="views"
                        name="Pageviews"
                        stroke={colors[0]}
                        strokeWidth={2.5}
                        fill="url(#overview-pageviews)"
                        isAnimationActive={false}
                    />
                    <Area
                        type="monotone"
                        dataKey="visitors"
                        name="Visitors"
                        stroke={visitorsColor}
                        strokeWidth={2.5}
                        strokeDasharray="5 3"
                        fill="none"
                        isAnimationActive={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

export function TrafficLegend() {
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

export function SiteShareChart({
    sites,
    total,
}: {
    sites: { siteId: string; views: number }[];
    total: number;
}) {
    const activeSites = sites.filter((site) => site.views > 0);
    const listedCount =
        activeSites.length > colors.length ? colors.length - 1 : colors.length;
    const groups = activeSites
        .slice(0, listedCount)
        .map(({ siteId, views }) => ({
            label: siteId || "Unknown site",
            views,
        }));
    const otherSites = activeSites.length - groups.length;
    if (otherSites > 0) {
        groups.push({
            label: `${otherSites} other ${otherSites === 1 ? "site" : "sites"}`,
            views: activeSites
                .slice(listedCount)
                .reduce((sum, site) => sum + site.views, 0),
        });
    }

    return (
        <>
            <div className="mx-auto h-[146px] w-[146px]" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={groups}
                            dataKey="views"
                            nameKey="label"
                            innerRadius="70%"
                            outerRadius="98%"
                            startAngle={90}
                            endAngle={-270}
                            paddingAngle={groups.length > 1 ? 2 : 0}
                            stroke="none"
                            isAnimationActive={false}
                        >
                            {groups.map((group, index) => (
                                <Cell key={index} fill={colors[index]} />
                            ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <ul className="mt-4 grid gap-2 text-sm">
                {groups.map((group, index) => (
                    <li key={index} className="flex items-center gap-2.5">
                        <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: colors[index] }}
                        />
                        <span
                            className="min-w-0 flex-1 truncate text-muted-foreground"
                            title={group.label}
                        >
                            {group.label}
                        </span>
                        <span className="font-semibold tabular-nums">
                            {percent.format(group.views / total)}
                        </span>
                    </li>
                ))}
            </ul>
        </>
    );
}

export function SiteTrend({ views }: { views: number[] }) {
    const bucketSize = Math.ceil(views.length / 14) || 1;
    const bars = [];
    for (let index = 0; index < views.length; index += bucketSize) {
        bars.push(
            views
                .slice(index, index + bucketSize)
                .reduce((sum, value) => sum + value, 0),
        );
    }

    const peak = Math.max(1, ...bars);
    return (
        <div
            className="flex h-6 w-[84px] items-end gap-[2px] sm:w-24"
            aria-hidden="true"
        >
            {bars.map((views, index) => (
                <span
                    key={index}
                    className={
                        views === 0
                            ? "flex-1 rounded-[1px] bg-border"
                            : "flex-1 rounded-[1px] bg-[#6b8ee4]"
                    }
                    style={{ height: Math.max(2, (24 * views) / peak) }}
                />
            ))}
        </div>
    );
}

export function TrafficSources({
    sources,
}: {
    sources: OverviewData["sources"];
}) {
    return (
        <RankedBreakdown
            counts={sources.map(({ source, visitors }) => ({
                label: source ?? "Direct / unattributed",
                count: visitors,
            }))}
            otherLabel="Other sources"
        />
    );
}

export function RankedBreakdown({
    counts,
    otherLabel,
    emptyLabel = "No visitors in this period",
    expanded = false,
}: {
    counts: BreakdownCount[];
    otherLabel: string;
    emptyLabel?: string;
    expanded?: boolean;
}) {
    const total = counts.reduce((sum, row) => sum + row.count, 0);
    if (!total)
        return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;

    const rows = expanded ? counts : counts.slice(0, 5);
    const shown = rows.reduce((sum, row) => sum + row.count, 0);
    const bars =
        shown < total
            ? [...rows, { label: otherLabel, count: total - shown }]
            : rows;

    return (
        <ul className="grid gap-3.5">
            {bars.map(({ label, count: value }, index) => (
                <li key={`${index}:${label}`} className="grid gap-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate" title={label}>
                            {label}
                        </span>
                        <span className="shrink-0 font-medium tabular-nums">
                            {count.format(value)}
                        </span>
                    </div>
                    <div
                        className="h-1.5 overflow-hidden rounded-full bg-muted"
                        aria-hidden="true"
                    >
                        <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${(100 * value) / total}%` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}
