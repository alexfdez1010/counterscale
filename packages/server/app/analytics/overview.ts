export const overviewPeriods = [
    { value: "1d", label: "24 hours", shortLabel: "24h", days: 1 },
    { value: "7d", label: "7 days", shortLabel: "7d", days: 7 },
    { value: "30d", label: "30 days", shortLabel: "30d", days: 30 },
    { value: "90d", label: "90 days", shortLabel: "90d", days: 90 },
] as const;

export type OverviewPeriod = (typeof overviewPeriods)[number];

export type AudienceDimension = "countries" | "devices" | "browsers";

export type BreakdownCount = { label: string; count: number };

export interface OverviewData {
    sites: {
        siteId: string;
        views: number;
        visitors: number;
        trend: number[];
    }[];
    trend: { date: string; views: number; visitors: number }[];
    pages: { siteId: string; path: string; views: number }[];
    sources: { source: string | null; visitors: number }[];
    audience: Record<AudienceDimension, BreakdownCount[]> & {
        countryPageviews: BreakdownCount[];
    };
}

export function getOverviewPeriod(value: string | null): OverviewPeriod {
    return (
        overviewPeriods.find((period) => period.value === value) ??
        overviewPeriods[1]
    );
}
