import { useEffect, useState } from "react";
import TableCard from "~/components/TableCard";
import { Card } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import PaginationButtons from "./PaginationButtons";
import { SearchFilters } from "~/lib/types";
import { cn } from "~/lib/utils";

interface PaginatedTableCardProps {
    siteId: string;
    interval: string;
    dataFetcher: any;
    columnHeaders: string[];
    filters?: SearchFilters;
    loaderUrl: string;
    onClick?: (key: string) => void;
    timezone?: string;
    labelFormatter?: (label: string) => string;
}

const PaginatedTableCard = ({
    siteId,
    interval,
    dataFetcher,
    columnHeaders,
    filters,
    loaderUrl,
    onClick,
    timezone,
    labelFormatter,
}: PaginatedTableCardProps) => {
    const countsByProperty = dataFetcher.data?.countsByProperty || [];
    const [page, setPage] = useState(1);

    useEffect(() => {
        setPage(1);
    }, [siteId, interval, filters]);

    useEffect(() => {
        const params = {
            site: siteId,
            interval,
            timezone,
            ...filters,
            page,
        };

        dataFetcher.submit(params, {
            method: "get",
            action: loaderUrl,
        });
        // NOTE: dataFetcher is intentionally omitted from the useEffect dependency array
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loaderUrl, siteId, interval, filters, timezone, page]);

    function handlePagination(nextPage: number) {
        setPage(nextPage);
    }

    const isInitialLoad =
        dataFetcher.data === undefined && dataFetcher.state !== "idle";
    const isRefetching =
        dataFetcher.data !== undefined && dataFetcher.state === "loading";
    const hasMore = countsByProperty.length === 10;

    return (
        <Card
            className={cn(
                "flex h-full min-w-0 flex-col p-4 transition-opacity sm:p-5",
                isRefetching && "opacity-60",
            )}
        >
            <div className="flex-1 min-h-[240px]">
                {isInitialLoad ? (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between pb-1">
                            <span className="text-[15px] font-semibold text-foreground sm:text-base">
                                {columnHeaders[0]}
                            </span>
                            <Skeleton className="h-3.5 w-16" />
                        </div>
                        {Array.from({ length: 5 }).map((_, idx) => (
                            <Skeleton key={idx} className="h-8 w-full" />
                        ))}
                    </div>
                ) : (
                    <TableCard
                        countByProperty={countsByProperty}
                        columnHeaders={columnHeaders}
                        onClick={onClick}
                        labelFormatter={labelFormatter}
                    />
                )}
            </div>
            {(page > 1 || hasMore) && (
                <div className="mt-auto flex items-center justify-between pt-3">
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                        Page {page}
                    </span>
                    <PaginationButtons
                        page={page}
                        hasMore={hasMore}
                        handlePagination={handlePagination}
                    />
                </div>
            )}
        </Card>
    );
};

export default PaginatedTableCard;
