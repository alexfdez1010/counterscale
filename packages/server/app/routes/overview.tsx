import { useState } from "react";
import {
    Link,
    useLoaderData,
    useNavigation,
    useRevalidator,
    type LoaderFunctionArgs,
    type MetaFunction,
} from "react-router";
import {
    getOverviewPeriod,
    overviewPeriods,
    type OverviewData,
    type OverviewPeriod,
} from "~/analytics/overview";
import AudienceCard from "~/components/AudienceCard";
import {
    SiteShareChart,
    SiteTrend,
    TrafficChart,
    TrafficLegend,
    TrafficSources,
} from "~/components/OverviewCharts";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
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
const siteName = (id: string) => id || "Unknown site";

export default function Overview() {
    const { interval, sites, trend, pages, sources, audience } =
        useLoaderData<typeof loader>();
    const navigation = useNavigation();
    const [search, setSearch] = useState("");
    const pending =
        navigation.state === "loading" &&
        navigation.location?.pathname === "/overview";
    const selectedInterval = pending
        ? getOverviewPeriod(
              new URLSearchParams(navigation.location?.search).get("interval"),
          ).value
        : interval;
    const totals = sites.reduce(
        (sum, site) => ({
            views: sum.views + site.views,
            visitors: sum.visitors + site.visitors,
            active: sum.active + Number(site.views > 0),
        }),
        { views: 0, visitors: 0, active: 0 },
    );
    const visibleSites = sites.filter((site) =>
        siteName(site.siteId)
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
    );
    const metrics = [
        { title: "Pageviews", value: totals.views, primary: true },
        {
            title: "Visitors",
            value: totals.visitors,
            hint: "Sum of daily visitor counts across sites",
        },
        {
            title: "Active sites",
            value: totals.active,
            hint: `of ${number.format(sites.length)} tracked`,
        },
    ];

    return (
        <div className="space-y-5 sm:space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="page-title">Overview</h1>
                <nav
                    aria-label="Date range"
                    className="inline-flex items-center gap-0.5 rounded-xl bg-[#e8eef9] p-1"
                >
                    {overviewPeriods.map(({ value, label, shortLabel }) => (
                        <Link
                            key={value}
                            to={`?interval=${value}`}
                            preventScrollReset
                            aria-label={label}
                            aria-current={
                                value === selectedInterval ? "true" : undefined
                            }
                            className="inline-flex min-h-9 min-w-12 items-center justify-center rounded-lg px-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary aria-[current=true]:bg-white aria-[current=true]:text-primary aria-[current=true]:shadow-sm sm:min-w-[66px]"
                        >
                            <span className="sm:hidden">{shortLabel}</span>
                            <span className="hidden sm:inline">{label}</span>
                        </Link>
                    ))}
                </nav>
            </header>

            <div
                className={`space-y-5 transition-opacity sm:space-y-6 ${pending ? "opacity-[.55]" : ""}`}
                aria-busy={pending}
            >
                <dl className="grid grid-cols-3 gap-x-1.5 rounded-2xl bg-card px-3 py-4 shadow-[0_1px_3px_#1c38700d] sm:gap-7 sm:px-6 sm:py-5">
                    {metrics.map(({ title, value, hint, primary }) => (
                        <div key={title} className="min-w-0">
                            <dt className="text-xs font-semibold text-muted-foreground sm:text-sm">
                                {title}
                            </dt>
                            <dd title={title === "Visitors" ? hint : undefined}>
                                <span
                                    className={`mt-1.5 inline-block max-w-full break-words text-[clamp(1.15rem,4.4vw,1.6rem)] font-semibold leading-tight tracking-tight tabular-nums sm:mt-2 sm:text-[2.4rem] ${primary ? "text-primary" : ""}`}
                                >
                                    {number.format(value)}
                                </span>
                                {title === "Active sites" && (
                                    <span className="block text-[10px] leading-tight text-muted-foreground sm:ml-2 sm:inline sm:text-xs">
                                        {hint}
                                    </span>
                                )}
                            </dd>
                        </div>
                    ))}
                </dl>

                <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
                    <Card className="flex min-w-0 flex-col gap-5 p-4 sm:p-5 lg:order-1 lg:col-span-8">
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
                            <TrafficLegend />
                        </div>
                        {totals.views > 0 ? (
                            <TrafficChart
                                data={trend}
                                hourly={interval === "1d"}
                            />
                        ) : (
                            <p className="grid min-h-48 place-items-center text-center text-sm text-muted-foreground">
                                No traffic in this period
                            </p>
                        )}
                    </Card>
                    <div className="grid min-w-0 gap-5 self-start lg:order-3 lg:col-span-8 lg:gap-6">
                        <Card className="min-w-0 p-4 sm:p-5">
                            <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-2">
                                <h2 className="section-title">Sites</h2>
                                {sites.length > 4 && (
                                    <input
                                        type="search"
                                        aria-label="Search sites"
                                        placeholder="Search sites"
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.currentTarget.value)
                                        }
                                        className="min-h-9 w-36 max-w-full rounded-lg bg-muted px-3 text-sm text-foreground placeholder:text-muted-foreground"
                                    />
                                )}
                            </div>
                            {visibleSites.length > 0 ? (
                                <table className="w-full table-fixed text-left text-xs sm:text-sm">
                                    <thead className="text-xs font-medium text-muted-foreground">
                                        <tr>
                                            <th
                                                scope="col"
                                                className="pb-2 font-medium"
                                            >
                                                Site
                                            </th>
                                            <th
                                                scope="col"
                                                className="hidden w-28 pb-2 text-left font-medium sm:table-cell"
                                            >
                                                Pageview trend
                                            </th>
                                            <th
                                                scope="col"
                                                className="w-[70px] pb-2 pr-2 text-right font-medium sm:w-24"
                                            >
                                                Pageviews
                                            </th>
                                            <th
                                                scope="col"
                                                className="w-[64px] pb-2 pr-2 text-right font-medium sm:w-24"
                                            >
                                                Visitors
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleSites.map((site) => (
                                            <tr
                                                key={site.siteId}
                                                className="hover:bg-muted/70"
                                            >
                                                <th
                                                    scope="row"
                                                    className="font-medium"
                                                >
                                                    <Link
                                                        to={`/dashboard?${new URLSearchParams({ site: site.siteId || "@unknown", interval })}`}
                                                        className="inline-flex min-h-11 max-w-full flex-col justify-center gap-1 rounded-md py-1.5 text-primary hover:underline"
                                                    >
                                                        <span className="min-w-0 break-words">
                                                            {siteName(
                                                                site.siteId,
                                                            )}
                                                        </span>
                                                    </Link>
                                                    <div className="mb-2 sm:hidden">
                                                        <SiteTrend
                                                            views={site.trend}
                                                        />
                                                    </div>
                                                </th>
                                                <td className="hidden sm:table-cell">
                                                    <SiteTrend
                                                        views={site.trend}
                                                    />
                                                </td>
                                                <td className="break-all pr-2 text-right font-semibold tabular-nums">
                                                    {number.format(site.views)}
                                                </td>
                                                <td className="break-all pr-2 text-right tabular-nums text-muted-foreground">
                                                    {number.format(
                                                        site.visitors,
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="py-5 text-sm text-muted-foreground">
                                    {sites.length
                                        ? "No sites match your search"
                                        : "No sites have recorded traffic yet"}
                                </p>
                            )}
                        </Card>
                        <div className="grid items-start gap-5 md:grid-cols-2 lg:gap-6">
                            <AudienceCard audience={audience} />
                            <Card className="min-w-0 p-4 sm:p-5">
                                <h2 className="section-title">
                                    Traffic sources
                                </h2>
                                <p className="mb-4 mt-0.5 text-xs text-muted-foreground">
                                    Visitors by campaign source or referring
                                    site
                                </p>
                                <TrafficSources sources={sources} />
                            </Card>
                        </div>
                    </div>
                    <Card className="min-w-0 p-4 sm:p-5 lg:order-2 lg:col-span-4">
                        <h2 className="section-title mb-4">
                            Pageviews by site
                        </h2>
                        {totals.views > 0 ? (
                            <SiteShareChart
                                sites={sites}
                                total={totals.views}
                            />
                        ) : (
                            <p className="grid min-h-48 place-items-center text-center text-sm text-muted-foreground">
                                No pageviews to compare
                            </p>
                        )}
                    </Card>
                    <Card className="min-w-0 self-start p-4 sm:p-5 lg:order-4 lg:col-span-4">
                        <h2 className="section-title mb-4 flex min-h-9 items-center">
                            Top pages
                        </h2>
                        {pages.length > 0 ? (
                            <table className="w-full table-fixed text-left text-xs sm:text-sm">
                                <thead className="text-xs text-muted-foreground">
                                    <tr>
                                        <th
                                            scope="col"
                                            className="pb-2 font-medium"
                                        >
                                            Page
                                        </th>
                                        <th
                                            scope="col"
                                            className="w-[72px] pb-2 text-right font-medium sm:w-24"
                                        >
                                            Pageviews
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pages.map((page) => (
                                        <tr
                                            key={JSON.stringify([
                                                page.siteId,
                                                page.path,
                                            ])}
                                        >
                                            <th
                                                scope="row"
                                                className="min-w-0 py-1.5 pr-2 text-left font-medium"
                                            >
                                                <span
                                                    className="block truncate"
                                                    title={page.path}
                                                >
                                                    {page.path || "/"}
                                                </span>
                                                <span
                                                    className="block truncate text-xs text-muted-foreground"
                                                    title={siteName(
                                                        page.siteId,
                                                    )}
                                                >
                                                    {siteName(page.siteId)}
                                                </span>
                                            </th>
                                            <td className="break-all text-right font-semibold tabular-nums">
                                                {number.format(page.views)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="py-5 text-sm text-muted-foreground">
                                No pages viewed in this period
                            </p>
                        )}
                    </Card>
                </div>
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
                The analytics data could not be loaded.
            </p>
            <Button
                onClick={() => revalidator.revalidate()}
                disabled={revalidator.state !== "idle"}
            >
                {revalidator.state === "idle" ? "Try again" : "Loading…"}
            </Button>
        </Card>
    );
}
