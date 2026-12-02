import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "~/lib/utils";

export interface SearchInputProps
    extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
    value: string;
    onValueChange: (value: string) => void;
    clearLabel?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
    (
        {
            value,
            onValueChange,
            className,
            clearLabel = "Clear search",
            placeholder = "Search",
            ...props
        },
        ref,
    ) => {
        return (
            <div className={cn("relative flex items-center", className)}>
                <Search
                    size={14}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-2.5 text-muted-foreground"
                />
                <input
                    ref={ref}
                    type="search"
                    value={value}
                    placeholder={placeholder}
                    onChange={(event) =>
                        onValueChange(event.currentTarget.value)
                    }
                    className="h-9 w-full rounded-lg border border-input/70 bg-muted/70 pl-8 pr-7 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring"
                    {...props}
                />
                {value.length > 0 && (
                    <button
                        type="button"
                        aria-label={clearLabel}
                        onClick={() => onValueChange("")}
                        className="absolute right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground"
                    >
                        <X size={13} aria-hidden="true" />
                    </button>
                )}
            </div>
        );
    },
);
SearchInput.displayName = "SearchInput";
