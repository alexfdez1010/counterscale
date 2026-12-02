import { useState } from "react";
import type { AudienceDimension, OverviewData } from "~/analytics/overview";
import { RankedBreakdown } from "./OverviewCharts";
import { Card } from "./ui/card";

const dimensions = [
    { key: "countries", label: "Countries", other: "Other countries" },
    { key: "devices", label: "Devices", other: "Other devices" },
    { key: "browsers", label: "Browsers", other: "Other browsers" },
] as const;

export default function AudienceCard({
    audience,
}: {
    audience: OverviewData["audience"];
}) {
    const [selected, setSelected] = useState<AudienceDimension>("countries");
    const [countryMetric, setCountryMetric] = useState("visitors");
    const [expanded, setExpanded] = useState(false);
    const dimension = dimensions.find(({ key }) => key === selected)!;
    const showPageviews =
        selected === "countries" && countryMetric === "pageviews";
    const counts = showPageviews
        ? audience.countryPageviews
        : audience[selected];

    return (
        <Card className="min-w-0 p-4 sm:p-5">
            <header className="mb-3 flex min-h-9 items-center justify-between gap-2">
                <h2 className="section-title">Audience</h2>
                {selected === "countries" ? (
                    <select
                        aria-label="Rank countries by"
                        value={countryMetric}
                        onChange={(event) => {
                            setCountryMetric(event.currentTarget.value);
                            setExpanded(false);
                        }}
                        className="min-h-9 rounded-lg bg-muted px-2 text-xs font-medium text-foreground"
                    >
                        <option value="visitors">Visitors</option>
                        <option value="pageviews">Pageviews</option>
                    </select>
                ) : (
                    <span className="text-xs text-muted-foreground">
                        Visitors
                    </span>
                )}
            </header>
            <div
                role="group"
                aria-label="Audience breakdown"
                className="mb-4 flex flex-wrap gap-1"
            >
                {dimensions.map(({ key, label }) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={selected === key}
                        onClick={() => {
                            setSelected(key);
                            setExpanded(false);
                        }}
                        className="min-h-9 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted aria-pressed:bg-accent aria-pressed:text-primary"
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div id="audience-breakdown" aria-live="polite">
                <RankedBreakdown
                    counts={counts}
                    otherLabel={dimension.other}
                    emptyLabel={
                        showPageviews
                            ? "No pageviews in this period"
                            : undefined
                    }
                    expanded={expanded}
                />
            </div>
            {counts.length > 5 && (
                <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls="audience-breakdown"
                    onClick={() => setExpanded(!expanded)}
                    className="mt-2 min-h-9 rounded-md text-xs font-medium text-primary hover:underline"
                >
                    {expanded ? "Show fewer" : `Show all ${counts.length}`}
                </button>
            )}
        </Card>
    );
}
