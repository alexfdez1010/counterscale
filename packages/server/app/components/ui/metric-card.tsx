import * as React from "react";
import { Card } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/utils";

export function MetricCard({
    label,
    value,
    exactTitle,
    icon,
    badge,
    secondary,
    primary = false,
    loading = false,
    className,
}: {
    label: string;
    value: React.ReactNode;
    exactTitle?: string;
    icon?: React.ReactNode;
    badge?: React.ReactNode;
    secondary?: React.ReactNode;
    primary?: boolean;
    loading?: boolean;
    className?: string;
}) {
    return (
        <Card
            className={cn(
                "flex h-full flex-col justify-between gap-3 p-4 sm:p-5",
                className,
            )}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground sm:text-sm">
                    {label}
                </span>
                {icon && (
                    <span
                        aria-hidden="true"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/80 text-primary"
                    >
                        {icon}
                    </span>
                )}
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                {loading ? (
                    <Skeleton className="h-9 w-24" />
                ) : (
                    <span
                        title={exactTitle}
                        className={cn(
                            "min-w-0 break-words text-[1.75rem] font-semibold leading-none tracking-tight tabular-nums sm:text-[2.15rem]",
                            primary ? "text-primary" : "text-foreground",
                        )}
                    >
                        {value}
                    </span>
                )}
                {!loading && badge}
            </div>

            <div className="min-h-[1.125rem] text-xs leading-snug text-muted-foreground tabular-nums">
                {loading ? <Skeleton className="h-3.5 w-28" /> : secondary}
            </div>
        </Card>
    );
}
