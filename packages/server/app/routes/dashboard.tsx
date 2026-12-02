import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "~/components/ui/select";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { ArrowLeft } from "lucide-react";

import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import {
    isRouteErrorResponse,
    Link,
    redirect,
    useLoaderData,
    useNavigation,
    useRouteError,
    useSearchParams,
} from "react-router";

import { ReferrerCard } from "./resources.referrer";
import { PathsCard } from "./resources.paths";
import { BrowserCard } from "./resources.browser";
import { BrowserVersionCard } from "./resources.browserversion";
import { CountryCard } from "./resources.country";
import { DeviceCard } from "./resources.device";
import { UtmSourceCard } from "./resources.utm-source";
import { UtmMediumCard } from "./resources.utm-medium";
import { UtmCampaignCard } from "./resources.utm-campaign";
import { UtmTermCard } from "./resources.utm-term";
import { UtmContentCard } from "./resources.utm-content";

import {
    getFiltersFromSearchParams,
    getIntervalType,
    getUserTimezone,
} from "~/lib/utils";
import { SearchFilters } from "~/lib/types";
import SearchFilterBadges from "~/components/SearchFilterBadges";
import { SegmentedControl } from "~/components/ui/segmented-control";
import { TimeSeriesCard } from "./resources.timeseries";
import { StatsCard } from "./resources.stats";
import { requireAuth } from "~/lib/auth";
import { LEGACY_DASHBOARD_SITE_ID } from "~/analytics/schema";

const dashboardIntervals = [
    { value: "today", label: "Today", shortLabel: "Today" },
    { value: "yesterday", label: "Yesterday", shortLabel: "Yest" },
    { value: "1d", label: "24 hours", shortLabel: "24h" },
    { value: "7d", label: "7 days", shortLabel: "7d" },
    { value: "30d", label: "30 days", shortLabel: "30d" },
    { value: "90d", label: "90 days", shortLabel: "90d" },
] as const;

const overviewIntervals = new Set(["1d", "7d", "30d", "90d"]);

export const meta: MetaFunction = () => {
    return [
        { title: "Counterscale: Web Analytics" },
        { name: "description", content: "Counterscale: Web Analytics" },
    ];
};

const MAX_RETENTION_DAYS = 90;

export const loader = async ({ context, request }: LoaderFunctionArgs) => {
    await requireAuth(request, context.cloudflare.env);

    // NOTE: probably duped from getLoadContext / need to de-duplicate
    if (!context.cloudflare?.env?.CF_ACCOUNT_ID) {
        throw new Response("Missing credentials: CF_ACCOUNT_ID is not set.", {
            status: 501,
        });
    }
    if (!context.cloudflare?.env?.CF_BEARER_TOKEN) {
        throw new Response("Missing credentials: CF_BEARER_TOKEN is not set.", {
            status: 501,
        });
    }
    const { analyticsEngine } = context;

    const url = new URL(request.url);

    let interval;
    try {
        interval = url.searchParams.get("interval") || "7d";
    } catch {
        interval = "7d";
    }

    const siteId = url.searchParams.get("site");
    if (siteId === null || siteId === LEGACY_DASHBOARD_SITE_ID) {
        const period = url.searchParams.has("interval")
            ? `?interval=${encodeURIComponent(interval)}`
            : "";
        throw redirect(`/overview${period}`);
    }

    const actualSiteId = siteId === "@unknown" ? "" : siteId;

    const filters = getFiltersFromSearchParams(url.searchParams);

    // initiate requests to AE in parallel

    // sites by hits: This is to populate the "sites" dropdown. We query the full retention
    //                period (90 days) so that any site that has been active in the past 90 days
    //                will show up in the dropdown.
    const sitesByHits = analyticsEngine.getSitesOrderedByHits(
        `${MAX_RETENTION_DAYS}d`,
    );

    const intervalType = getIntervalType(interval);

    // await all requests to AE then return the results

    let out;
    try {
        out = {
            siteId: actualSiteId,
            sites: (await sitesByHits).map(
                ([site, _]: [string, number]) => site,
            ),
            intervalType,
            interval,
            filters,
        };
    } catch (err) {
        console.error(err);
        throw new Error("Failed to fetch data from Analytics Engine");
    }

    return out;
};

export default function Dashboard() {
    const [, setSearchParams] = useSearchParams();

    const data = useLoaderData<typeof loader>();
    const navigation = useNavigation();
    const loading = navigation.state === "loading";

    function changeSite(site: string) {
        // intentionally not updating prev params; don't want search
        // filters (e.g. referrer, path) to persist

        // TODO: might revisit if this is considered unexpected behavior
        setSearchParams({
            site,
            interval: data.interval,
        });
    }

    function changeInterval(interval: string) {
        setSearchParams((prev) => {
            prev.set("interval", interval);
            return prev;
        });
    }

    const handleFilterChange = (filters: SearchFilters) => {
        setSearchParams((prev) => {
            for (const key in filters) {
                if (Object.hasOwnProperty.call(filters, key)) {
                    prev.set(
                        key,
                        filters[key as keyof SearchFilters] as string,
                    );
                }
            }
            return prev;
        });
    };

    const handleFilterDelete = (key: string) => {
        setSearchParams((prev) => {
            prev.delete(key);
            return prev;
        });
    };

    const handleClearAllFilters = () => {
        setSearchParams({
            site: data.siteId || "@unknown",
            interval: data.interval || "7d",
        });
    };

    const userTimezone = getUserTimezone();
    const overviewBackInterval = overviewIntervals.has(data.interval)
        ? data.interval
        : "7d";

    return (
        <div className="space-y-5 sm:space-y-6">
            <header className="space-y-4">
                <div>
                    <Link
                        to={`/overview?interval=${encodeURIComponent(overviewBackInterval)}`}
                        className="mb-2 inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary hover:underline"
                    >
                        <ArrowLeft size={15} aria-hidden="true" />
                        Overview
                    </Link>
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="page-title">
                                {data.siteId || "Unknown site"}
                            </h1>
                            <div className="w-full sm:w-56">
                                <Select
                                    value={data.siteId || "@unknown"}
                                    onValueChange={(site) => changeSite(site)}
                                >
                                    <SelectTrigger
                                        aria-label="Site"
                                        className="h-9 bg-card font-medium"
                                    >
                                        <SelectValue>
                                            {data.siteId || "Unknown site"}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {/* SelectItem explodes if given an empty string for `value` so coerce to @unknown */}
                                        {data.sites.map((siteId: string) => (
                                            <SelectItem
                                                key={`k-${siteId}`}
                                                value={siteId || "@unknown"}
                                            >
                                                {siteId || "(unknown)"}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <SegmentedControl
                            ariaLabel="Date range"
                            options={dashboardIntervals}
                            value={data.interval || "7d"}
                            onChange={(nextInterval) =>
                                changeInterval(nextInterval)
                            }
                        />
                    </div>
                </div>

                <SearchFilterBadges
                    filters={data.filters}
                    onFilterDelete={handleFilterDelete}
                    onClearAll={handleClearAllFilters}
                />
            </header>

            <div
                className="space-y-6 transition-opacity sm:space-y-7"
                style={{ opacity: loading ? 0.6 : 1 }}
            >
                <StatsCard
                    siteId={data.siteId}
                    interval={data.interval}
                    filters={data.filters}
                    timezone={userTimezone}
                />

                <TimeSeriesCard
                    siteId={data.siteId}
                    interval={data.interval}
                    filters={data.filters}
                    timezone={userTimezone}
                />

                <section aria-label="Content and sources" className="space-y-3">
                    <h2 className="eyebrow-label">Content and sources</h2>
                    <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2 lg:gap-6">
                        <PathsCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />
                        <ReferrerCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />
                    </div>
                </section>

                <section
                    aria-label="Audience and technology"
                    className="space-y-3"
                >
                    <h2 className="eyebrow-label">Audience and technology</h2>
                    <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3 lg:gap-6">
                        {data.filters && data.filters.browserName ? (
                            <BrowserVersionCard
                                siteId={data.siteId}
                                interval={data.interval}
                                filters={data.filters}
                                onFilterChange={handleFilterChange}
                                timezone={userTimezone}
                            />
                        ) : (
                            <BrowserCard
                                siteId={data.siteId}
                                interval={data.interval}
                                filters={data.filters}
                                onFilterChange={handleFilterChange}
                                timezone={userTimezone}
                            />
                        )}

                        <CountryCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />

                        <DeviceCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />
                    </div>
                </section>

                <section
                    aria-label="Campaign attribution"
                    className="space-y-3"
                >
                    <h2 className="eyebrow-label">Campaign attribution</h2>
                    <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3 lg:gap-6">
                        <UtmSourceCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />

                        <UtmMediumCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />

                        <UtmCampaignCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />
                    </div>
                    <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:gap-6">
                        <UtmTermCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />

                        <UtmContentCard
                            siteId={data.siteId}
                            interval={data.interval}
                            filters={data.filters}
                            onFilterChange={handleFilterChange}
                            timezone={userTimezone}
                        />
                    </div>
                </section>
            </div>
        </div>
    );
}

export function ErrorBoundary() {
    const error = useRouteError();
    const [searchParams] = useSearchParams();

    const siteId = searchParams.get("site");
    const interval = searchParams.get("interval") || "7d";

    let errorInfo = {
        title: "Dashboard Error",
        message: "An unexpected error occurred while loading the dashboard.",
        suggestion:
            "Please try refreshing the page or contact support if the issue persists.",
        actionable: true,
        showRetry: true,
        showContext: true,
    };

    if (isRouteErrorResponse(error)) {
        switch (error.status) {
            case 501:
                if (error.data?.includes("CF_ACCOUNT_ID")) {
                    errorInfo = {
                        title: "Configuration Error",
                        message: "Missing Cloudflare Account ID configuration.",
                        suggestion:
                            "Please ensure CF_ACCOUNT_ID is properly configured in your environment variables.",
                        actionable: false,
                        showRetry: false,
                        showContext: false,
                    };
                } else if (error.data?.includes("CF_BEARER_TOKEN")) {
                    errorInfo = {
                        title: "Configuration Error",
                        message:
                            "Missing Cloudflare Bearer Token configuration.",
                        suggestion:
                            "Please ensure CF_BEARER_TOKEN is properly configured in your environment variables.",
                        actionable: false,
                        showRetry: false,
                        showContext: false,
                    };
                } else {
                    errorInfo = {
                        title: `Configuration Error (${error.status})`,
                        message:
                            error.data || "Server configuration is incomplete.",
                        suggestion:
                            "Please check your Cloudflare Analytics Engine configuration.",
                        actionable: false,
                        showRetry: false,
                        showContext: false,
                    };
                }
                break;
            case 500:
                errorInfo = {
                    title: "Server Error",
                    message: "The server encountered an internal error.",
                    suggestion:
                        "This is likely a temporary issue. Please try again in a few moments.",
                    actionable: true,
                    showRetry: true,
                    showContext: true,
                };
                break;
            default:
                errorInfo = {
                    title: `Error ${error.status}`,
                    message:
                        error.data ||
                        error.statusText ||
                        "An HTTP error occurred.",
                    suggestion:
                        "Please try refreshing the page or contact support if the issue persists.",
                    actionable: true,
                    showRetry: true,
                    showContext: true,
                };
        }
    } else if (error instanceof Error) {
        if (error.message?.includes("Analytics Engine")) {
            errorInfo = {
                title: "Analytics Engine Error",
                message: "Failed to connect to Cloudflare Analytics Engine.",
                suggestion:
                    "This could be due to network issues or Analytics Engine being temporarily unavailable. Please try again in a few moments.",
                actionable: true,
                showRetry: true,
                showContext: true,
            };
        } else if (error.message?.includes("Authentication")) {
            errorInfo = {
                title: "Authentication Error",
                message: error.message,
                suggestion:
                    "Please check your credentials and try logging in again.",
                actionable: true,
                showRetry: false,
                showContext: false,
            };
        } else if (error.message?.includes("Invalid interval")) {
            errorInfo = {
                title: "Invalid Time Range",
                message: "The selected time interval is not supported.",
                suggestion:
                    "Please select a different time range from the dropdown.",
                actionable: true,
                showRetry: false,
                showContext: true,
            };
        } else {
            errorInfo = {
                title: "Application Error",
                message:
                    error.message ||
                    "An unexpected application error occurred.",
                suggestion:
                    "Please try refreshing the page or contact support if the issue persists.",
                actionable: true,
                showRetry: true,
                showContext: true,
            };
        }
    }

    const handleRetry = () => {
        window.location.reload();
    };

    const handleGoHome = () => {
        window.location.href = "/dashboard";
    };

    console.error("Dashboard Error:", error);

    return (
        <div className="flex items-center justify-center min-h-[400px] p-4">
            <Card className="max-w-2xl w-full">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <span className="text-2xl">⚠️</span>
                        {errorInfo.title}
                    </CardTitle>
                    <CardDescription className="text-base">
                        {errorInfo.message}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="bg-muted p-4 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                            <strong>Suggestion:</strong> {errorInfo.suggestion}
                        </p>
                    </div>

                    {errorInfo.showContext && (siteId || interval !== "7d") && (
                        <div className="bg-muted p-4 rounded-lg">
                            <p className="text-sm text-muted-foreground mb-2">
                                <strong>Context when error occurred:</strong>
                            </p>
                            <ul className="text-sm text-muted-foreground space-y-1">
                                {siteId && (
                                    <li>
                                        • Site:{" "}
                                        <code className="bg-background px-1 rounded">
                                            {siteId}
                                        </code>
                                    </li>
                                )}
                                <li>
                                    • Time Range:{" "}
                                    <code className="bg-background px-1 rounded">
                                        {interval}
                                    </code>
                                </li>
                            </ul>
                        </div>
                    )}

                    {errorInfo.actionable && (
                        <CardFooter className="flex gap-2 px-0 pb-0">
                            {errorInfo.showRetry && (
                                <Button
                                    onClick={handleRetry}
                                    className="flex-1"
                                >
                                    Try Again
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                onClick={handleGoHome}
                                className="flex-1"
                            >
                                Back to Dashboard
                            </Button>
                        </CardFooter>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
