import { Link } from "react-router";
import { cn } from "~/lib/utils";

export interface SegmentedOption<T extends string = string> {
    value: T;
    label: string;
    shortLabel?: string;
}

const containerStyles = {
    default: "inline-flex items-center gap-0.5 rounded-xl bg-[#e8eef9] p-1",
    sm: "inline-flex items-center gap-0.5 rounded-lg bg-[#eef3fb] p-0.5",
};

const itemStyles = {
    default:
        "inline-flex min-h-9 items-center justify-center rounded-lg px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary sm:text-sm",
    sm: "inline-flex min-h-7 items-center justify-center rounded-md px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary",
};

const activeLinkClass =
    "aria-[current=true]:bg-card aria-[current=true]:text-primary aria-[current=true]:shadow-sm";
const activeButtonClass =
    "aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm";

export function SegmentedControl<T extends string>({
    options,
    value,
    onChange,
    ariaLabel,
    size = "default",
    className,
}: {
    options: readonly SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
    size?: "default" | "sm";
    className?: string;
}) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={cn(containerStyles[size], className)}
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-label={option.label}
                        aria-pressed={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(itemStyles[size], activeButtonClass)}
                    >
                        {option.shortLabel ? (
                            <>
                                <span className="sm:hidden">
                                    {option.shortLabel}
                                </span>
                                <span className="hidden sm:inline">
                                    {option.label}
                                </span>
                            </>
                        ) : (
                            option.label
                        )}
                    </button>
                );
            })}
        </div>
    );
}

export function SegmentedLinkControl<T extends string>({
    options,
    value,
    getHref,
    ariaLabel,
    size = "default",
    className,
}: {
    options: readonly SegmentedOption<T>[];
    value: T;
    getHref: (value: T) => string;
    ariaLabel: string;
    size?: "default" | "sm";
    className?: string;
}) {
    return (
        <nav
            aria-label={ariaLabel}
            className={cn(containerStyles[size], className)}
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <Link
                        key={option.value}
                        to={getHref(option.value)}
                        preventScrollReset
                        aria-label={option.label}
                        aria-current={selected ? "true" : undefined}
                        className={cn(
                            itemStyles[size],
                            activeLinkClass,
                            size === "default" && "min-w-11 sm:min-w-[66px]",
                        )}
                    >
                        {option.shortLabel ? (
                            <>
                                <span className="sm:hidden">
                                    {option.shortLabel}
                                </span>
                                <span className="hidden sm:inline">
                                    {option.label}
                                </span>
                            </>
                        ) : (
                            option.label
                        )}
                    </Link>
                );
            })}
        </nav>
    );
}
