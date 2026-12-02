import * as React from "react";
import { BarChart3 } from "lucide-react";
import { cn } from "~/lib/utils";

export function EmptyState({
    message,
    icon,
    className,
}: {
    message: string;
    icon?: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex flex-1 min-h-[160px] flex-col items-center justify-center gap-2.5 rounded-xl bg-muted/45 px-4 py-6 text-center",
                className,
            )}
        >
            <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-primary"
            >
                {icon ?? <BarChart3 size={17} />}
            </span>
            <p className="text-sm font-medium text-muted-foreground">
                {message}
            </p>
        </div>
    );
}
