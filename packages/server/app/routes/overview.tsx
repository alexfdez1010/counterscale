import { useEffect, useMemo, useState } from "react";
import {
    Link,
    useLoaderData,
    useNavigation,
    useRevalidator,
    type LoaderFunctionArgs,
    type MetaFunction,
} from "react-router";
import {
    Activity,
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Eye,
    FileText,
    Globe,
    Users,
} from "lucide-react";
import {
    getOverviewPeriod,
    overviewPeriods,
    type OverviewData,
    type OverviewPeriod,
} from "~/analytics/overview";
import { ActivityRhythmChart } from "~/components/ActivityRhythmChart";
import AudienceCard from "~/components/AudienceCard";
import {
    SiteShareChart,
    SiteTrend,
    TrafficChart,
    TrafficLegend,
    TrafficSources,
} from "~/components/OverviewCharts";
import PaginationButtons from "~/components/PaginationButtons";
import { Badge, DeltaBadge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/empty-state";
import { SearchInput } from "~/components/ui/input";
import { MetricCard } from "~/components/ui/metric-card";
import {
    SegmentedControl,
    SegmentedLinkControl,
} from "~/components/ui/segmented-control";
import { requireAuth } from "~/lib/auth";

export const meta: MetaFunction = () => [{ title: "Overview | Counterscale" }];

export async function loader({
    request,
    context,
}: LoaderFunctionArgs): Promise<
    OverviewData & { interval: OverviewPeriod["value"] }
> {
    const env = context.cloudflare.env;
    await requireAuth(request, env);
    if (!env.CF_ACCOUNT_ID || !env.CF_BEARER_TOKEN) {
        throw new Response("Analytics Engine credentials are missing", {
            status: 501,
        });
    }

    const period = getOverviewPeriod(
        new URL(request.url).searchParams.get("interval"),
    );
    return {
        interval: period.value,
        ...(await context.analyticsEngine.getOverview(period)),
    };
}

const number = new Intl.NumberFormat("en");
const compact = new Intl.NumberFormat("en", { notation: "compact" });
const siteName = (id: string) => id || "Unknown site";

type SortColumn = "views" | "visitors" | "bounce";
type SortDirection = "asc" | "desc";

const SITES_PER_PAGE = 8;

const shareMetrics = [
    { value: "views", label: "Views" },
    { value: "visitors", label: "Visitors" },
] as const;

export default function Overview() {
    const { interval, sites, previous, trend, pages, sources, audience } =
        useLoaderData<typeof loader>();
    const navigation = useNavigation();

    const [search, setSearch] = useState("");
    const [sitesPage, setSitesPage] = useState(1);
    const [sortBy, setSortBy] = useState<SortColumn>("views");
    const [sortDir, setSortDir] = useState<SortDirection>("desc");
    const [showViews, setShowViews] = useState(true);
    const [showVisitors, setShowVisitors] = useState(true);
    const [shareMetric, setShareMetric] = useState<"views" | "visitors">(
        "views",
    );
    const [sourcesExpanded, setSourcesExpanded] = useState(false);

    useEffect(() => {
        setSitesPage(1);
    }, [interval, search, sortBy, sortDir]);

    const pending =
        navigation.state === "loading" &&
        navigation.location?.pathname === "/overview";
    const selectedPeriod = getOverviewPeriod(
        pending
            ? new URLSearchParams(navigation.location?.search).get("interval")
            : interval,
    );
    const selectedInterval = selectedPeriod.value;

    const totals = useMemo(
        () =>
            sites.reduce(
                (sum, site) => ({
                    views: sum.views + site.views,
                    visitors: sum.visitors + site.visitors,
                    bounces: sum.bounces + (site.bounces ?? 0),
                    active: sum.active + Number(site.views > 0),
                }),
                { views: 0, visitors: 0, bounces: 0, active: 0 },
            ),
        [sites],
    );

    const bounceRate =
        totals.visitors > 0 ? totals.bounces / totals.visitors : undefined;
    const prevBounceRate =
        previous && previous.visitors > 0
            ? previous.bounces / previous.visitors
            : undefined;
    const viewsPerVisitor =
        totals.visitors > 0
            ? (totals.views / totals.visitors).toFixed(2)
            : "0.00";
    const bucketCount = Math.max(1, trend.length);
    const avgViewsPerBucket = Math.round(totals.views / bucketCount);

    const sortedSites = useMemo(() => {
        const filtered = sites.filter((site) =>
            siteName(site.siteId)
                .toLowerCase()
                .includes(search.trim().toLowerCase()),
        );
        return [...filtered].sort((a, b) => {
            const getBounce = (s: (typeof sites)[number]) =>
                s.visitors > 0 ? (s.bounces ?? 0) / s.visitors : -1;
            const diff =
                sortBy === "views"
                    ? a.views - b.views
                    : sortBy === "visitors"
                      ? a.visitors - b.visitors
                      : getBounce(a) - getBounce(b);
            if (diff !== 0) {
                return sortDir === "desc" ? -diff : diff;
            }
            return siteName(a.siteId).localeCompare(siteName(b.siteId), "en");
        });
    }, [sites, search, sortBy, sortDir]);

    const totalSitePages = Math.max(
        1,
        Math.ceil(sortedSites.length / SITES_PER_PAGE),
    );
    const currentSitesPage = Math.min(sitesPage, totalSitePages);
    const visibleSites = sortedSites.slice(
        (currentSitesPage - 1) * SITES_PER_PAGE,
        currentSitesPage * SITES_PER_PAGE,
    );

    const maxPageViews = Math.max(1, ...pages.map((p) => p.views));

    const toggleSort = (column: SortColumn) => {
        if (sortBy === column) {
            setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
        } else {
            setSortBy(column);
            setSortDir("desc");
        }
    };

    const SortIcon = ({ column }: { column: SortColumn }) => {
        if (sortBy !== column) {
            return (
                <ArrowUpDown
                    size={12}
                    aria-hidden="true"
                    className="opacity-45"
                />
            );
        }
        return sortDir === "desc" ? (
            <ArrowDown size={12} aria-hidden="true" className="text-primary" />
        ) : (
            <ArrowUp size={12} aria-hidden="true" className="text-primary" />
        );
    };

    return (
        <div className="space-y-5 sm:space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="page-title">Overview</h1>
                </div>
                <SegmentedLinkControl
                    ariaLabel="Date range"
                    options={overviewPeriods}
                    value={selectedInterval}
                    getHref={(value) => `?interval=${value}`}
                />
            </header>

            <div
                className={`space-y-5 transition-opacity sm:space-y-6 ${pending ? "opacity-[.55]" : ""}`}
                aria-busy={pending}
            >
                {/* Row 1: 4 Equal-Height KPI Cards */}
                <section
                    aria-label="Key metrics"
                    className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-5"
                >
                    <MetricCard
                        label="Pageviews"
                        primary
                        value={number.format(totals.views)}
                        icon={<Eye size={15} />}
                        badge={
                            <DeltaBadge
                                current={totals.views}
                                previous={previous?.views}
                            />
                        }
                        secondary={`${compact.format(avgViewsPerBucket)} / ${interval === "1d" ? "hr" : "day"} avg`}
                    />
                    <MetricCard
                        label="Visitors"
                        value={number.format(totals.visitors)}
                        icon={<Users size={15} />}
                        badge={
                            <DeltaBadge
                                current={totals.visitors}
                                previous={previous?.visitors}
                            />
                        }
                        secondary={`${viewsPerVisitor} views per visitor`}
                    />
                    <MetricCard
                        label="Bounce rate"
                        value={
                            bounceRate !== undefined
                                ? `${Math.round(bounceRate * 100)}%`
                                : "–"
                        }
                        icon={<Activity size={15} />}
                        badge={
                            bounceRate !== undefined ? (
                                <DeltaBadge
                                    current={bounceRate}
                                    previous={prevBounceRate}
                                    mode="points"
                                    invertSentiment
                                />
                            ) : undefined
                        }
                        secondary={
                            bounceRate !== undefined
                                ? `${Math.max(0, 100 - Math.round(bounceRate * 100))}% multi-page`
                                : "No sessions recorded"
                        }
                    />
                    <MetricCard
                        label="Active sites"
                        value={number.format(totals.active)}
                        icon={<Globe size={15} />}
                        secondary={`of ${number.format(sites.length)} tracked`}
                    />
                </section>

                {/* Row 2: Equal-Height Traffic Over Time + Traffic By Site */}
                <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12 lg:gap-6">
                    <Card className="flex h-full min-w-0 flex-col justify-between gap-4 p-4 sm:p-5 lg:col-span-8">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="section-title">
                                    Traffic over time
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    {interval === "1d" ? "Hourly" : "Daily"}{" "}
                                    (UTC)
                                </p>
                            </div>
                            <TrafficLegend
                                showViews={showViews}
                                showVisitors={showVisitors}
                                onToggleViews={() => {
                                    if (showViews && !showVisitors) return;
                                    setShowViews((v) => !v);
                                }}
                                onToggleVisitors={() => {
                                    if (showVisitors && !showViews) return;
                                    setShowVisitors((v) => !v);
                                }}
                            />
                        </div>
                        {totals.views > 0 ? (
                            <TrafficChart
                                data={trend}
                                hourly={interval === "1d"}
                                showViews={showViews}
                                showVisitors={showVisitors}
                            />
                        ) : (
                            <EmptyState message="No traffic in this period" />
                        )}
                    </Card>

                    <Card className="flex h-full min-w-0 flex-col p-4 sm:p-5 lg:col-span-4">
                        <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-2">
                            <h2 className="section-title">Traffic by site</h2>
                            <SegmentedControl
                                size="sm"
                                ariaLabel="Site share metric"
                                options={shareMetrics}
                                value={shareMetric}
                                onChange={setShareMetric}
                            />
                        </div>
                        <SiteShareChart
                            sites={sites}
                            total={
                                shareMetric === "visitors"
                                    ? totals.visitors
                                    : totals.views
                            }
                            metric={shareMetric}
                            interval={selectedInterval}
                        />
                    </Card>
                </section>

                {/* Row 3: Equal-Height Sites Table + Top Pages */}
                <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12 lg:gap-6">
                    <Card className="flex h-full min-w-0 flex-col p-4 sm:p-5 lg:col-span-8">
                        <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <h2 className="section-title">Sites</h2>
                                <Badge variant="secondary">
                                    {sortedSites.length}
                                </Badge>
                            </div>
                            {sites.length > 4 && (
                                <SearchInput
                                    aria-label="Search sites"
                                    placeholder="Search sites"
                                    value={search}
                                    onValueChange={setSearch}
                                    className="w-full sm:w-52"
                                />
                            )}
                        </div>

                        <div className="flex-1">
                            {visibleSites.length > 0 ? (
                                <table className="w-full table-fixed text-left text-xs sm:text-sm">
                                    <thead className="text-xs font-medium text-muted-foreground">
                                        <tr>
                                            <th
                                                scope="col"
                                                className="pb-2.5 font-medium"
                                            >
                                                Site
                                            </th>
                                            <th
                                                scope="col"
                                                className="hidden w-28 pb-2.5 text-left font-medium sm:table-cell"
                                            >
                                                Trend
                                            </th>
                                            <th
                                                scope="col"
                                                className="w-[82px] pb-2.5 text-right font-medium sm:w-28"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleSort("views")
                                                    }
                                                    className="inline-flex items-center justify-end gap-1 rounded hover:text-foreground"
                                                >
                                                    Pageviews
                                                    <SortIcon column="views" />
                                                </button>
                                            </th>
                                            <th
                                                scope="col"
                                                className="w-[70px] pb-2.5 text-right font-medium sm:w-24"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleSort("visitors")
                                                    }
                                                    className="inline-flex items-center justify-end gap-1 rounded hover:text-foreground"
                                                >
                                                    Visitors
                                                    <SortIcon column="visitors" />
                                                </button>
                                            </th>
                                            <th
                                                scope="col"
                                                className="hidden w-20 pb-2.5 text-right font-medium md:table-cell"
                                            >
                                                Views / vis
                                            </th>
                                            <th
                                                scope="col"
                                                className="hidden w-20 pb-2.5 text-right font-medium lg:table-cell"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleSort("bounce")
                                                    }
                                                    className="inline-flex items-center justify-end gap-1 rounded hover:text-foreground"
                                                >
                                                    Bounce
                                                    <SortIcon column="bounce" />
                                                </button>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleSites.map((site) => {
                                            const siteShare =
                                                totals.views > 0
                                                    ? Math.round(
                                                          (site.views /
                                                              totals.views) *
                                                              100,
                                                      )
                                                    : 0;
                                            const siteDepth =
                                                site.visitors > 0
                                                    ? (
                                                          site.views /
                                                          site.visitors
                                                      ).toFixed(1)
                                                    : "–";
                                            const siteBounce =
                                                site.visitors > 0
                                                    ? `${Math.round(((site.bounces ?? 0) / site.visitors) * 100)}%`
                                                    : "–";

                                            return (
                                                <tr
                                                    key={site.siteId}
                                                    className="group rounded-lg transition-colors hover:bg-muted/65"
                                                >
                                                    <th
                                                        scope="row"
                                                        className="rounded-l-lg py-2 pr-2 font-medium"
                                                    >
                                                        <Link
                                                            to={`/dashboard?${new URLSearchParams({ site: site.siteId || "@unknown", interval })}`}
                                                            className="inline-flex min-h-9 max-w-full flex-col justify-center gap-0.5 rounded-md text-primary hover:underline"
                                                        >
                                                            <span className="min-w-0 break-words font-semibold">
                                                                {siteName(
                                                                    site.siteId,
                                                                )}
                                                            </span>
                                                            {totals.views > 0 &&
                                                                site.views >
                                                                    0 && (
                                                                    <span className="text-[11px] font-normal text-muted-foreground tabular-nums">
                                                                        {
                                                                            siteShare
                                                                        }
                                                                        % share
                                                                    </span>
                                                                )}
                                                        </Link>
                                                        <div className="mt-1 sm:hidden">
                                                            <SiteTrend
                                                                views={
                                                                    site.trend
                                                                }
                                                            />
                                                        </div>
                                                    </th>
                                                    <td className="hidden py-2 sm:table-cell">
                                                        <SiteTrend
                                                            views={site.trend}
                                                        />
                                                    </td>
                                                    <td className="py-2 text-right font-semibold tabular-nums">
                                                        <div className="inline-flex flex-col items-end gap-0.5">
                                                            <span>
                                                                {number.format(
                                                                    site.views,
                                                                )}
                                                            </span>
                                                            {site.previousViews !==
                                                                undefined && (
                                                                <DeltaBadge
                                                                    current={
                                                                        site.views
                                                                    }
                                                                    previous={
                                                                        site.previousViews
                                                                    }
                                                                    className="px-1.5 py-0 text-[10px]"
                                                                />
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="py-2 text-right tabular-nums text-muted-foreground">
                                                        {number.format(
                                                            site.visitors,
                                                        )}
                                                    </td>
                                                    <td className="hidden py-2 text-right tabular-nums text-muted-foreground md:table-cell">
                                                        {siteDepth}
                                                    </td>
                                                    <td className="hidden rounded-r-lg py-2 text-right tabular-nums text-muted-foreground lg:table-cell">
                                                        {siteBounce}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            ) : (
                                <EmptyState
                                    icon={<Globe size={17} />}
                                    message={
                                        sites.length
                                            ? "No sites match your search"
                                            : "No sites have recorded traffic yet"
                                    }
                                />
                            )}
                        </div>

                        {sortedSites.length > SITES_PER_PAGE && (
                            <div className="mt-auto flex items-center justify-between pt-3">
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    Page {currentSitesPage} of {totalSitePages}
                                </span>
                                <PaginationButtons
                                    page={currentSitesPage}
                                    hasMore={currentSitesPage < totalSitePages}
                                    handlePagination={setSitesPage}
                                />
                            </div>
                        )}
                    </Card>

                    <Card className="flex h-full min-w-0 flex-col p-4 sm:p-5 lg:col-span-4">
                        <div className="mb-4 flex min-h-9 items-center justify-between gap-2">
                            <h2 className="section-title">Top pages</h2>
                            <span className="text-xs font-medium text-muted-foreground">
                                Pageviews
                            </span>
                        </div>
                        <div className="flex flex-1 flex-col">
                            {pages.length > 0 ? (
                                <ul className="grid gap-1.5">
                                    {pages.map((page) => {
                                        const barWidth = Math.max(
                                            6,
                                            Math.round(
                                                (page.views / maxPageViews) *
                                                    100,
                                            ),
                                        );
                                        return (
                                            <li
                                                key={JSON.stringify([
                                                    page.siteId,
                                                    page.path,
                                                ])}
                                            >
                                                <Link
                                                    to={`/dashboard?${new URLSearchParams(
                                                        {
                                                            site:
                                                                page.siteId ||
                                                                "@unknown",
                                                            interval,
                                                            path:
                                                                page.path ||
                                                                "/",
                                                        },
                                                    )}`}
                                                    className="relative flex items-center justify-between gap-3 overflow-hidden rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/70"
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className="pointer-events-none absolute inset-y-0 left-0 rounded-lg bg-[#e8effd]/70"
                                                        style={{
                                                            width: `${barWidth}%`,
                                                        }}
                                                    />
                                                    <div className="relative min-w-0">
                                                        <span
                                                            className="block truncate text-sm font-medium text-foreground"
                                                            title={
                                                                page.path || "/"
                                                            }
                                                        >
                                                            {page.path || "/"}
                                                        </span>
                                                        <span
                                                            className="block truncate text-xs text-muted-foreground"
                                                            title={siteName(
                                                                page.siteId,
                                                            )}
                                                        >
                                                            {siteName(
                                                                page.siteId,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="relative shrink-0 text-right tabular-nums">
                                                        <span className="block text-sm font-semibold text-foreground">
                                                            {number.format(
                                                                page.views,
                                                            )}
                                                        </span>
                                                        {page.visitors > 0 && (
                                                            <span className="block text-[11px] text-muted-foreground">
                                                                {compact.format(
                                                                    page.visitors,
                                                                )}{" "}
                                                                vis
                                                            </span>
                                                        )}
                                                    </div>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : (
                                <EmptyState
                                    icon={<FileText size={17} />}
                                    message="No pages viewed in this period"
                                />
                            )}
                        </div>
                    </Card>
                </section>

                {/* Row 4: 3 Equal-Height Insight Cards */}
                <section className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                    <AudienceCard audience={audience} />

                    <Card className="flex h-full min-w-0 flex-col p-4 sm:p-5">
                        <header className="mb-3 flex min-h-9 items-center justify-between gap-2">
                            <div>
                                <h2 className="section-title">
                                    Traffic sources
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Campaigns and referring domains
                                </p>
                            </div>
                            <span className="text-xs font-medium text-muted-foreground">
                                Visitors
                            </span>
                        </header>
                        <div className="flex flex-1 flex-col">
                            <TrafficSources
                                sources={sources}
                                expanded={sourcesExpanded}
                            />
                        </div>
                        {sources.length > 6 && (
                            <div className="mt-auto pt-3">
                                <button
                                    type="button"
                                    aria-expanded={sourcesExpanded}
                                    onClick={() =>
                                        setSourcesExpanded((prev) => !prev)
                                    }
                                    className="min-h-8 rounded-md text-xs font-semibold text-primary hover:underline"
                                >
                                    {sourcesExpanded
                                        ? "Show fewer"
                                        : `Show all ${sources.length}`}
                                </button>
                            </div>
                        )}
                    </Card>

                    <div className="md:col-span-2 lg:col-span-1">
                        <ActivityRhythmChart
                            data={trend}
                            hourly={interval === "1d"}
                            useUtc={true}
                        />
                    </div>
                </section>
            </div>
        </div>
    );
}

export function ErrorBoundary() {
    const revalidator = useRevalidator();
    return (
        <Card className="mx-auto max-w-lg p-6 sm:p-8">
            <h1 className="section-title">Overview unavailable</h1>
            <p className="mb-5 mt-2 text-sm text-muted-foreground">
                The analytics data could not be loaded
            </p>
            <Button
                onClick={() => revalidator.revalidate()}
                disabled={revalidator.state !== "idle"}
            >
                {revalidator.state === "idle" ? "Try again" : "Loading"}
            </Button>
        </Card>
    );
}
