import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "~/lib/utils";

const badgeVariants = cva(
    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums leading-none whitespace-nowrap",
    {
        variants: {
            variant: {
                default: "bg-primary/10 text-primary",
                secondary: "bg-muted text-muted-foreground",
                accent: "bg-accent text-accent-foreground",
                positive: "bg-emerald-500/12 text-emerald-700",
                negative: "bg-rose-500/12 text-rose-700",
                outline: "border border-border bg-card text-foreground",
            },
        },
        defaultVariants: {
            variant: "secondary",
        },
    },
);

export interface BadgeProps
    extends React.HTMLAttributes<HTMLSpanElement>,
        VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
    return (
        <span className={cn(badgeVariants({ variant }), className)} {...props} />
    );
}

export function DeltaBadge({
    current,
    previous,
    mode = "percent",
    invertSentiment = false,
    className,
}: {
    current: number;
    previous?: number;
    mode?: "percent" | "points";
    invertSentiment?: boolean;
    className?: string;
}) {
    if (previous === undefined || Number.isNaN(previous) || Number.isNaN(current)) {
        return null;
    }

    if (mode === "percent") {
        if (previous === 0 && current === 0) return null;
        if (previous === 0 && current > 0) {
            return (
                <Badge
                    variant={invertSentiment ? "negative" : "positive"}
                    className={className}
                    title="New activity compared to previous period"
                >
                    New
                </Badge>
            );
        }

        const pct = ((current - previous) / previous) * 100;
        const rounded = Math.round(pct);
        if (rounded === 0) {
            return (
                <Badge variant="secondary" className={className}>
                    <Minus size={11} aria-hidden="true" />
                    0%
                </Badge>
            );
        }

        const isUp = rounded > 0;
        const isGood = invertSentiment ? !isUp : isUp;
        const formatted =
            Math.abs(pct) >= 100
                ? `${isUp ? "+" : ""}${rounded}%`
                : `${isUp ? "+" : ""}${pct.toFixed(Math.abs(pct) < 10 ? 1 : 0)}%`;

        return (
            <Badge
                variant={isGood ? "positive" : "negative"}
                className={className}
                title="Change compared to previous period"
            >
                {isUp ? (
                    <TrendingUp size={11} aria-hidden="true" />
                ) : (
                    <TrendingDown size={11} aria-hidden="true" />
                )}
                {formatted}
            </Badge>
        );
    }

    // Percentage points mode (for rates in [0, 1])
    const diffPoints = Math.round((current - previous) * 100);
    if (diffPoints === 0) {
        return (
            <Badge variant="secondary" className={className}>
                <Minus size={11} aria-hidden="true" />
                0pp
            </Badge>
        );
    }

    const isUp = diffPoints > 0;
    const isGood = invertSentiment ? !isUp : isUp;

    return (
        <Badge
            variant={isGood ? "positive" : "negative"}
            className={className}
            title="Percentage point change compared to previous period"
        >
            {isUp ? (
                <TrendingUp size={11} aria-hidden="true" />
            ) : (
                <TrendingDown size={11} aria-hidden="true" />
            )}
            {`${isUp ? "+" : ""}${diffPoints}pp`}
        </Badge>
    );
}
