import { ExternalLink } from "lucide-react";
import { EmptyState } from "~/components/ui/empty-state";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "~/components/ui/table";

type CountByProperty = [string, string, string?][];

function calculateCountPercentages(countByProperty: CountByProperty) {
    const totalCount = countByProperty.reduce(
        (sum, row) => sum + parseInt(row[1]),
        0,
    );

    if (!totalCount) return countByProperty.map(() => "0%");

    return countByProperty.map((row) => {
        const count = parseInt(row[1]);
        const percentage = ((count / totalCount) * 100).toFixed(2);
        return `${percentage}%`;
    });
}

export default function TableCard({
    countByProperty,
    columnHeaders,
    onClick,
    labelFormatter,
    emptyMessage = "No data for this period",
}: {
    countByProperty: CountByProperty;
    columnHeaders: string[];
    onClick?: (key: string) => void;
    labelFormatter?: (label: string) => string;
    emptyMessage?: string;
}) {
    const barChartPercentages = calculateCountPercentages(countByProperty);

    const countFormatter = Intl.NumberFormat("en", { notation: "compact" });

    const gridCols =
        (columnHeaders || []).length === 3
            ? "grid-cols-[minmax(0,1fr),minmax(0,7.5ch),minmax(0,7.5ch)]"
            : "grid-cols-[minmax(0,1fr),minmax(0,8ch)]";

    return (
        <Table>
            <TableHeader>
                <TableRow className={`${gridCols} hover:bg-transparent`}>
                    {(columnHeaders || []).map((header: string, index) => (
                        <TableHead
                            key={header}
                            className={
                                index === 0
                                    ? "px-1 pb-3 pt-0 text-left text-[15px] font-semibold text-foreground sm:text-base"
                                    : "px-2 pb-3 pt-0 text-right text-xs font-medium text-muted-foreground"
                            }
                        >
                            {header}
                        </TableHead>
                    ))}
                </TableRow>
            </TableHeader>
            {countByProperty && countByProperty.length > 0 ? (
                <TableBody>
                    {countByProperty.map((item, index) => {
                        const desc = item[0];

                        // the description can be either a single string (that is both the key and the label),
                        // or a tuple of type [key, label]
                        const [key, label] = Array.isArray(desc)
                            ? [desc[0], desc[1] || "(unknown)"]
                            : [desc, desc || "(unknown)"];

                        const formattedLabel =
                            labelFormatter && typeof label === "string"
                                ? labelFormatter(label)
                                : label;

                        return (
                            <TableRow
                                key={key}
                                className={`group ${gridCols}`}
                                width={barChartPercentages[index]}
                            >
                                <TableCell className="relative flex min-w-0 items-center justify-start gap-2 overflow-hidden whitespace-normal py-2 font-medium text-foreground">
                                    {/^https?:\/\//.test(label) ? (
                                        <>
                                            <img
                                                src={`/favicon?url=${encodeURIComponent(label)}`}
                                                alt="Favicon"
                                                className="h-4 w-4 shrink-0 rounded-full bg-white p-0.5"
                                                onError={(e) => {
                                                    const target =
                                                        e.target as HTMLImageElement;
                                                    target.style.display =
                                                        "none";
                                                }}
                                            />
                                            {onClick ? (
                                                <button
                                                    onClick={() =>
                                                        onClick(key as string)
                                                    }
                                                    title={formattedLabel}
                                                    className="min-w-0 truncate text-left font-medium hover:underline select-text"
                                                >
                                                    {formattedLabel}
                                                </button>
                                            ) : (
                                                <span
                                                    className="min-w-0 truncate"
                                                    title={formattedLabel}
                                                >
                                                    {formattedLabel}
                                                </span>
                                            )}
                                            <a
                                                href={label}
                                                target={"_blank"}
                                                rel="noreferrer"
                                                aria-hidden="true"
                                                className="ml-0.5 inline shrink-0 text-muted-foreground hover:text-primary"
                                            >
                                                <ExternalLink size={14} />
                                            </a>
                                        </>
                                    ) : (
                                        <>
                                            {onClick ? (
                                                <button
                                                    onClick={() =>
                                                        onClick(key as string)
                                                    }
                                                    title={formattedLabel}
                                                    className="min-w-0 truncate text-left font-medium hover:underline select-text"
                                                >
                                                    {formattedLabel}
                                                </button>
                                            ) : (
                                                <span
                                                    className="min-w-0 truncate"
                                                    title={formattedLabel}
                                                >
                                                    {formattedLabel}
                                                </span>
                                            )}
                                        </>
                                    )}
                                </TableCell>

                                <TableCell className="min-w-0 py-2 text-right font-semibold tabular-nums text-foreground">
                                    {countFormatter.format(
                                        parseInt(item[1], 10),
                                    )}
                                </TableCell>

                                {item.length > 2 && item[2] !== undefined && (
                                    <TableCell className="min-w-0 py-2 text-right tabular-nums text-muted-foreground">
                                        {countFormatter.format(
                                            parseInt(item[2], 10),
                                        )}
                                    </TableCell>
                                )}
                            </TableRow>
                        );
                    })}
                </TableBody>
            ) : (
                <EmptyState message={emptyMessage} className="mt-1 min-h-[180px]" />
            )}
        </Table>
    );
}
