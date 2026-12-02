import { useState } from "react";
import type { AudienceDimension, OverviewData } from "~/analytics/overview";
import { DataBarList } from "~/components/DataBarList";
import { Card } from "~/components/ui/card";
import { SegmentedControl } from "~/components/ui/segmented-control";

const dimensions = [
    { key: "countries", label: "Countries", other: "Other countries" },
    { key: "devices", label: "Devices", other: "Other devices" },
    { key: "browsers", label: "Browsers", other: "Other browsers" },
] as const;

const dimensionOptions = dimensions.map(({ key, label }) => ({
    value: key,
    label,
}));

const metricOptions = [
    { value: "visitors", label: "Visitors" },
    { value: "pageviews", label: "Pageviews" },
] as const;

type AudienceMetric = (typeof metricOptions)[number]["value"];

export default function AudienceCard({
    audience,
}: {
    audience: OverviewData["audience"];
}) {
    const [selected, setSelected] = useState<AudienceDimension>("countries");
    const [metric, setMetric] = useState<AudienceMetric>("visitors");
    const [expanded, setExpanded] = useState(false);

    const dimension = dimensions.find(({ key }) => key === selected)!;
    const counts =
        metric === "pageviews"
            ? (audience.pageviews?.[selected] ??
              (selected === "countries"
                  ? audience.countryPageviews
                  : audience[selected]))
            : audience[selected];

    return (
        <Card className="flex h-full flex-col p-4 sm:p-5">
            <header className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-2">
                <h2 className="section-title">Audience</h2>
                <SegmentedControl
                    size="sm"
                    ariaLabel="Audience metric"
                    options={metricOptions}
                    value={metric}
                    onChange={(nextMetric) => {
                        setMetric(nextMetric);
                        setExpanded(false);
                    }}
                />
            </header>
            <div className="mb-4">
                <SegmentedControl
                    size="sm"
                    ariaLabel="Audience breakdown"
                    options={dimensionOptions}
                    value={selected}
                    onChange={(nextDim) => {
                        setSelected(nextDim);
                        setExpanded(false);
                    }}
                />
            </div>
            <div
                id="audience-breakdown"
                aria-live="polite"
                className="flex flex-1 flex-col"
            >
                <DataBarList
                    counts={counts}
                    otherLabel={dimension.other}
                    emptyLabel={
                        metric === "pageviews"
                            ? "No pageviews in this period"
                            : undefined
                    }
                    expanded={expanded}
                    maxRows={6}
                />
            </div>
            {counts.length > 6 && (
                <div className="mt-auto pt-3">
                    <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls="audience-breakdown"
                        onClick={() => setExpanded(!expanded)}
                        className="min-h-8 rounded-md text-xs font-semibold text-primary hover:underline"
                    >
                        {expanded ? "Show fewer" : `Show all ${counts.length}`}
                    </button>
                </div>
            )}
        </Card>
    );
}
