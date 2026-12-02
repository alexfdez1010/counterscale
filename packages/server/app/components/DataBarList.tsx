import type { BreakdownCount } from "~/analytics/overview";
import { EmptyState } from "~/components/ui/empty-state";
import { cn } from "~/lib/utils";

const count = new Intl.NumberFormat("en");

export function DataBarList({
    counts,
    otherLabel,
    emptyLabel = "No visitors in this period",
    expanded = false,
    maxRows = 6,
    showShare = true,
    className,
}: {
    counts: BreakdownCount[];
    otherLabel: string;
    emptyLabel?: string;
    expanded?: boolean;
    maxRows?: number;
    showShare?: boolean;
    className?: string;
}) {
    const total = counts.reduce((sum, row) => sum + row.count, 0);
    if (!total) {
        return <EmptyState message={emptyLabel} className={className} />;
    }

    const rows = expanded ? counts : counts.slice(0, maxRows);
    const shown = rows.reduce((sum, row) => sum + row.count, 0);
    const bars =
        shown < total
            ? [...rows, { label: otherLabel, count: total - shown }]
            : rows;

    return (
        <ul className={cn("grid gap-3", className)}>
            {bars.map(({ label, count: value }, index) => {
                const share = (100 * value) / total;
                const roundedShare =
                    share > 0 && share < 1 ? "<1%" : `${Math.round(share)}%`;
                return (
                    <li key={`${index}:${label}`} className="grid gap-1.5">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span
                                className="min-w-0 truncate font-medium text-foreground"
                                title={label}
                            >
                                {label}
                            </span>
                            <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                                <span className="font-semibold text-foreground">
                                    {count.format(value)}
                                </span>
                                {showShare && (
                                    <span className="w-9 text-right text-xs text-muted-foreground">
                                        {roundedShare}
                                    </span>
                                )}
                            </span>
                        </div>
                        <div
                            className="h-1.5 overflow-hidden rounded-full bg-muted"
                            aria-hidden="true"
                        >
                            <div
                                className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
                                style={{ width: `${Math.max(2, share)}%` }}
                            />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
