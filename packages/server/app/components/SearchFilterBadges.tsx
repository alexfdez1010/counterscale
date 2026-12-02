import React from "react";
import { X } from "lucide-react";
import { SearchFilters } from "~/lib/types";

const filterLabels: Record<string, string> = {
    path: "Path",
    referrer: "Referrer",
    deviceType: "Device",
    country: "Country",
    browserName: "Browser",
    browserVersion: "Version",
    utmSource: "UTM Source",
    utmMedium: "UTM Medium",
    utmCampaign: "UTM Campaign",
    utmTerm: "UTM Term",
    utmContent: "UTM Content",
};

interface SearchFiltersProps {
    filters: SearchFilters;
    onFilterDelete: (key: keyof SearchFilters) => void;
    onClearAll?: () => void;
}

const SearchFilterBadges: React.FC<SearchFiltersProps> = ({
    filters = {},
    onFilterDelete,
    onClearAll,
}) => {
    const entries = Object.entries(filters);
    if (!entries.length) return null;

    return (
        <div
            className="flex flex-wrap items-center gap-2"
            aria-label="Active filters"
        >
            {entries.map(([key, value]) => {
                const label = filterLabels[key] ?? key;
                const displayValue = value || "(unknown)";
                return (
                    <span
                        key={key}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground ring-1 ring-primary/15"
                    >
                        <span className="text-muted-foreground">{label}</span>
                        <span className="max-w-[200px] truncate font-semibold text-foreground">
                            {displayValue}
                        </span>
                        <button
                            type="button"
                            aria-label={`Remove ${label} filter`}
                            onClick={() =>
                                onFilterDelete(key as keyof SearchFilters)
                            }
                            className="inline-flex h-4 w-4 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary"
                        >
                            <X size={12} aria-hidden="true" />
                        </button>
                    </span>
                );
            })}
            {entries.length > 1 && onClearAll && (
                <button
                    type="button"
                    onClick={onClearAll}
                    className="rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-accent hover:underline"
                >
                    Clear all
                </button>
            )}
        </div>
    );
};

export default SearchFilterBadges;
