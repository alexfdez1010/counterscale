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

const colors = ["#2455d6", "#4d7bf2", "#779bf8", "#a3bbfe", "#c5d5ff"];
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
                        stroke={colors[2]}
                        strokeWidth={2.5}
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
                    style={{ backgroundColor: colors[2] }}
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
    const groups = activeSites.slice(0, 4).map(({ siteId, views }) => ({
        label: siteId || "Unknown site",
        views,
    }));
    const otherSites = activeSites.length - groups.length;
    if (otherSites > 0) {
        groups.push({
            label: `${otherSites} other ${otherSites === 1 ? "site" : "sites"}`,
            views: activeSites
                .slice(4)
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
