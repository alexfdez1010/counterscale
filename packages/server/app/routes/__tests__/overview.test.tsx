// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import "vitest-dom/extend-expect";
import {
    cleanup,
    fireEvent,
    render,
    screen,
    within,
} from "@testing-library/react";
import { createRoutesStub } from "react-router";
import ResizeObserverPolyfill from "resize-observer-polyfill";
import Overview from "../overview";
import { DeltaBadge } from "~/components/ui/badge";
import type { OverviewData } from "~/analytics/overview";

vi.mock("recharts", async () => {
    const actual = await vi.importActual<typeof import("recharts")>("recharts");
    return {
        ...actual,
        ResponsiveContainer: ({ children }: { children: ReactNode }) => (
            <div>{children}</div>
        ),
    };
});

function makeOverviewLoaderData(overrides: Partial<OverviewData> = {}) {
    const base: OverviewData & { interval: "1d" | "7d" | "30d" | "90d" } = {
        interval: "7d",
        previous: {
            views: 1000,
            visitors: 400,
            bounces: 200,
        },
        sites: [
            {
                siteId: "alpha.dev",
                views: 900,
                visitors: 350,
                bounces: 105,
                previousViews: 750,
                previousVisitors: 300,
                trend: [80, 110, 130, 120, 140, 160, 160],
            },
            {
                siteId: "beta.dev",
                views: 300,
                visitors: 150,
                bounces: 95,
                previousViews: 250,
                previousVisitors: 100,
                trend: [40, 45, 50, 35, 45, 40, 45],
            },
        ],
        trend: [
            {
                date: "2026-01-27T00:00:00.000Z",
                views: 120,
                visitors: 50,
                bounces: 20,
            },
            {
                date: "2026-01-28T00:00:00.000Z",
                views: 155,
                visitors: 65,
                bounces: 25,
            },
            {
                date: "2026-01-29T00:00:00.000Z",
                views: 180,
                visitors: 75,
                bounces: 30,
            },
            {
                date: "2026-01-30T00:00:00.000Z",
                views: 155,
                visitors: 65,
                bounces: 25,
            },
            {
                date: "2026-01-31T00:00:00.000Z",
                views: 185,
                visitors: 75,
                bounces: 30,
            },
            {
                date: "2026-02-01T00:00:00.000Z",
                views: 200,
                visitors: 85,
                bounces: 35,
            },
            {
                date: "2026-02-02T00:00:00.000Z",
                views: 205,
                visitors: 85,
                bounces: 35,
            },
        ],
        pages: [
            { siteId: "alpha.dev", path: "/docs", views: 420, visitors: 210 },
            { siteId: "beta.dev", path: "/pricing", views: 190, visitors: 95 },
        ],
        sources: [
            {
                source: "google.com",
                channel: "referral",
                visitors: 240,
                views: 550,
            },
            {
                source: "newsletter",
                channel: "campaign",
                visitors: 140,
                views: 350,
            },
            { source: null, channel: "direct", visitors: 120, views: 300 },
        ],
        audience: {
            countries: [
                { label: "Spain", count: 220 },
                { label: "United States", count: 180 },
            ],
            devices: [
                { label: "Desktop", count: 310 },
                { label: "Mobile", count: 190 },
            ],
            browsers: [
                { label: "Chrome", count: 290 },
                { label: "Safari", count: 210 },
            ],
            pageviews: {
                countries: [
                    { label: "Spain", count: 600 },
                    { label: "United States", count: 400 },
                ],
                devices: [
                    { label: "Desktop", count: 780 },
                    { label: "Mobile", count: 420 },
                ],
                browsers: [
                    { label: "Chrome", count: 710 },
                    { label: "Safari", count: 490 },
                ],
            },
            countryPageviews: [
                { label: "Spain", count: 600 },
                { label: "United States", count: 400 },
            ],
        },
        ...overrides,
    };
    return base;
}

describe("Overview route", () => {
    beforeAll(() => {
        global.ResizeObserver = ResizeObserverPolyfill;
    });

    afterEach(() => {
        cleanup();
    });

    test("renders KPI cards, charts, top pages, sources, and audience toggles", async () => {
        const loader = () => makeOverviewLoaderData();
        const Stub = createRoutesStub([
            {
                path: "/",
                Component: Overview,
                loader,
            },
        ]);

        render(<Stub />);

        expect(
            await screen.findByRole("heading", { name: "Overview" }),
        ).toBeInTheDocument();
        expect(screen.getByText("1,200")).toBeInTheDocument();
        expect(screen.getByText("500")).toBeInTheDocument();
        expect(screen.getByText("40%")).toBeInTheDocument();
        expect(screen.getByText("2.40 views per visitor")).toBeInTheDocument();
        expect(screen.getAllByText("+20%").length).toBeGreaterThanOrEqual(1);

        expect(screen.getByText("Traffic over time")).toBeInTheDocument();
        expect(screen.getByText("Traffic by site")).toBeInTheDocument();
        expect(screen.getByText("Activity by weekday")).toBeInTheDocument();

        const docsLink = screen.getByRole("link", { name: /\/docs/ });
        expect(docsLink).toHaveAttribute(
            "href",
            "/dashboard?site=alpha.dev&interval=7d&path=%2Fdocs",
        );

        // Switch Audience dimension to Devices and metric to Pageviews
        fireEvent.click(screen.getByRole("button", { name: "Devices" }));
        expect(screen.getByText("Desktop")).toBeInTheDocument();
        fireEvent.click(
            within(
                screen.getByRole("group", { name: "Audience metric" }),
            ).getByRole("button", { name: "Pageviews" }),
        );
        expect(screen.getByText("780")).toBeInTheDocument();
    });

    test("supports searching and paginating sites when more than 8 sites exist", async () => {
        const manySites = Array.from({ length: 10 }, (_, idx) => ({
            siteId: `site-${String(idx + 1).padStart(2, "0")}.dev`,
            views: 100 - idx * 5,
            visitors: 50 - idx * 2,
            bounces: 10,
            trend: [10, 20, 30],
        }));

        const loader = () => makeOverviewLoaderData({ sites: manySites });
        const Stub = createRoutesStub([
            {
                path: "/",
                Component: Overview,
                loader,
            },
        ]);

        render(<Stub />);

        const sitesTable = await screen.findByRole("table");
        expect(within(sitesTable).getByText("site-01.dev")).toBeInTheDocument();
        expect(
            within(sitesTable).queryByText("site-09.dev"),
        ).not.toBeInTheDocument();
        expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(within(sitesTable).getByText("site-09.dev")).toBeInTheDocument();
        expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();

        const searchInput = screen.getByRole("searchbox", {
            name: "Search sites",
        });
        fireEvent.change(searchInput, { target: { value: "site-10" } });
        expect(within(sitesTable).getByText("site-10.dev")).toBeInTheDocument();
        expect(
            within(sitesTable).queryByText("site-09.dev"),
        ).not.toBeInTheDocument();
    });

    test("renders empty states cleanly when no traffic exists", async () => {
        const loader = () =>
            makeOverviewLoaderData({
                previous: undefined,
                sites: [],
                trend: [],
                pages: [],
                sources: [],
                audience: {
                    countries: [],
                    devices: [],
                    browsers: [],
                    pageviews: { countries: [], devices: [], browsers: [] },
                    countryPageviews: [],
                },
            });

        const Stub = createRoutesStub([
            {
                path: "/",
                Component: Overview,
                loader,
            },
        ]);

        render(<Stub />);

        expect(
            await screen.findByText("No traffic in this period"),
        ).toBeInTheDocument();
        expect(screen.getByText("No pageviews to compare")).toBeInTheDocument();
        expect(
            screen.getByText("No sites have recorded traffic yet"),
        ).toBeInTheDocument();
        expect(
            screen.getByText("No pages viewed in this period"),
        ).toBeInTheDocument();
        expect(
            screen.getByText("No activity recorded yet"),
        ).toBeInTheDocument();
    });
});

describe("DeltaBadge", () => {
    afterEach(() => {
        cleanup();
    });

    test("renders percentage and inverted percentage-point deltas", () => {
        const { rerender } = render(
            <DeltaBadge current={150} previous={100} />,
        );
        expect(screen.getByText("+50%")).toBeInTheDocument();

        rerender(
            <DeltaBadge
                current={0.35}
                previous={0.45}
                mode="points"
                invertSentiment
            />,
        );
        const badge = screen.getByText("-10pp");
        expect(badge).toBeInTheDocument();
        expect(badge.className).toContain("emerald");
    });

    test("renders New badge when previous is zero and current is positive", () => {
        render(<DeltaBadge current={25} previous={0} />);
        expect(screen.getByText("New")).toBeInTheDocument();
    });
});
