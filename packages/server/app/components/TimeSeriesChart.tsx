import { useId, useMemo } from "react";
import {
    Area,
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

const viewsColor = "#2455d6";
const visitorsColor = "#597ed4";
const bounceColor = "#64748b";

const count = new Intl.NumberFormat("en");
const compact = new Intl.NumberFormat("en", { notation: "compact" });

export interface TimeSeriesPoint {
    date: string;
    views: number;
    visitors: number;
    bounceRate: number;
}

interface TimeSeriesChartProps {
    data: TimeSeriesPoint[];
    intervalType?: string;
    showViews?: boolean;
    showVisitors?: boolean;
    showBounceRate?: boolean;
}

function dateStringToLocalDateObj(dateString: string): Date {
    const date = new Date(dateString);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date;
}

function ChartTooltip({
    active,
    payload,
    label,
}: {
    active?: boolean;
    payload?: Array<{ payload?: TimeSeriesPoint }>;
    label?: string;
}) {
    if (!active || !payload?.length || !label) return null;

    const point = payload[0]?.payload;
    if (!point) return null;

    const date = dateStringToLocalDateObj(label);
    const formattedDate = date.toLocaleString("en-us", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        timeZoneName: "short",
    });

    return (
        <div className="min-w-[170px] rounded-xl border border-[#e1e9f8] bg-card px-3 py-2.5 text-xs shadow-[0_6px_20px_rgba(20,41,86,0.14)]">
            <div className="mb-1.5 font-semibold text-foreground">
                {formattedDate}
            </div>
            <div className="grid gap-1">
                <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: viewsColor }}
                        />
                        Pageviews
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                        {count.format(point.views)}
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
                        {count.format(point.visitors)}
                    </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: bounceColor }}
                        />
                        Bounce rate
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                        {point.bounceRate}%
                    </span>
                </div>
            </div>
        </div>
    );
}

export default function TimeSeriesChart({
    data,
    intervalType = "DAY",
    showViews = true,
    showVisitors = true,
    showBounceRate = false,
}: TimeSeriesChartProps) {
    const gradientId = useId();
    const normalizedInterval = intervalType.toUpperCase();

    function xAxisDateFormatter(date: string): string {
        const dateObj = dateStringToLocalDateObj(date);
        if (normalizedInterval === "HOUR") {
            return dateObj.toLocaleTimeString("en-us", {
                hour: "numeric",
                minute: "numeric",
            });
        }
        return dateObj.toLocaleDateString("en-us", {
            weekday: "short",
            month: "short",
            day: "numeric",
        });
    }

    const yAxisCountTicks = useMemo(() => {
        if (!data.length) return [0, 1, 2, 3, 4];
        const MAX_TICKS_TO_SHOW = 4;
        const maxViews = Math.max(0, ...data.map((item) => item.views));
        if (maxViews <= 0) return [0, 1, 2, 3, 4];

        const magnitude = Math.floor(Math.log10(maxViews));
        const roundTo = Math.pow(10, Math.max(0, magnitude - 1));
        const numTicks = Math.min(MAX_TICKS_TO_SHOW, maxViews);
        const ticks: number[] = [];

        let increment = Math.max(1, Math.floor(maxViews / numTicks));
        increment = Math.ceil(increment / roundTo) * roundTo;

        for (let i = 1; i <= numTicks + 1; i++) {
            ticks.push(i * increment);
        }

        return ticks.length ? ticks : [0, 1];
    }, [data]);

    if (data.length === 0) {
        return null;
    }

    return (
        <ResponsiveContainer width="100%" height="100%" minWidth={100}>
            <ComposedChart
                accessibilityLayer
                width={500}
                height={400}
                data={data}
                margin={{
                    top: 10,
                    right: 12,
                    left: 0,
                    bottom: 0,
                }}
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
                            stopColor={viewsColor}
                            stopOpacity={0.2}
                        />
                        <stop
                            offset="100%"
                            stopColor={viewsColor}
                            stopOpacity={0.01}
                        />
                    </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#e9eef8" />
                <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    minTickGap={28}
                    tickFormatter={xAxisDateFormatter}
                    tick={{ fill: "#52617a", fontSize: 11 }}
                />

                <YAxis
                    yAxisId="count"
                    width={42}
                    axisLine={false}
                    dataKey="views"
                    domain={[0, Math.max(...yAxisCountTicks)]}
                    tickLine={false}
                    tickMargin={6}
                    ticks={yAxisCountTicks}
                    tickFormatter={(value: number) => compact.format(value)}
                    tick={{ fill: "#52617a", fontSize: 11 }}
                />
                <YAxis
                    yAxisId="bounceRate"
                    dataKey="bounceRate"
                    domain={[0, 100]}
                    hide={true}
                />

                <Tooltip content={<ChartTooltip />} />

                {showViews && (
                    <Area
                        yAxisId="count"
                        type="monotone"
                        dataKey="views"
                        stroke={viewsColor}
                        strokeWidth={2.5}
                        fill={`url(#${gradientId})`}
                        activeDot={{
                            r: 4,
                            fill: viewsColor,
                            stroke: "#ffffff",
                            strokeWidth: 2,
                        }}
                        isAnimationActive={false}
                    />
                )}
                {showVisitors && (
                    <Area
                        yAxisId="count"
                        type="monotone"
                        dataKey="visitors"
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
                {showBounceRate && (
                    <Line
                        yAxisId="bounceRate"
                        type="monotone"
                        dataKey="bounceRate"
                        stroke={bounceColor}
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                    />
                )}
            </ComposedChart>
        </ResponsiveContainer>
    );
}
