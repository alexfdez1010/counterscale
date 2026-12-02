export const overviewPeriods = [
    { value: "1d", label: "24 hours", shortLabel: "24h", days: 1 },
    { value: "7d", label: "7 days", shortLabel: "7d", days: 7 },
    { value: "30d", label: "30 days", shortLabel: "30d", days: 30 },
    { value: "90d", label: "90 days", shortLabel: "90d", days: 90 },
] as const;

export type OverviewPeriod = (typeof overviewPeriods)[number];

export type AudienceDimension = "countries" | "devices" | "browsers";

export type BreakdownCount = { label: string; count: number };

export type TrafficChannel = "direct" | "referral" | "campaign";

export interface OverviewSite {
    siteId: string;
    views: number;
    visitors: number;
    bounces: number;
    previousViews?: number;
    previousVisitors?: number;
    trend: number[];
}

export interface OverviewTrendPoint {
    date: string;
    views: number;
    visitors: number;
    bounces: number;
}

export interface OverviewPage {
    siteId: string;
    path: string;
    views: number;
    visitors: number;
}

export interface OverviewSource {
    source: string | null;
    channel: TrafficChannel;
    visitors: number;
    views: number;
}

export interface OverviewData {
    sites: OverviewSite[];
    previous?: {
        views: number;
        visitors: number;
        bounces: number;
    };
    trend: OverviewTrendPoint[];
    pages: OverviewPage[];
    sources: OverviewSource[];
    audience: Record<AudienceDimension, BreakdownCount[]> & {
        pageviews: Record<AudienceDimension, BreakdownCount[]>;
        countryPageviews: BreakdownCount[];
    };
}

export function getOverviewPeriod(value: string | null): OverviewPeriod {
    return (
        overviewPeriods.find((period) => period.value === value) ??
        overviewPeriods[1]
    );
}
