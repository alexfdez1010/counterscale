import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface PaginationButtonsProps {
    page: number;
    hasMore: boolean;
    handlePagination: (page: number) => void;
}

const PaginationButtons: React.FC<PaginationButtonsProps> = ({
    page,
    hasMore,
    handlePagination,
}) => {
    const control =
        "inline-flex h-8 w-8 items-center justify-center rounded-lg bg-muted/70 text-primary transition-colors hover:bg-accent disabled:opacity-40 disabled:hover:bg-muted/70";

    return (
        <div className="flex items-center justify-end gap-1.5">
            <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => handlePagination(page - 1)}
                className={control}
            >
                <ArrowLeft size={16} aria-hidden="true" />
            </button>
            <button
                type="button"
                aria-label="Next page"
                disabled={!hasMore}
                onClick={() => handlePagination(page + 1)}
                className={control}
            >
                <ArrowRight size={16} aria-hidden="true" />
            </button>
        </div>
    );
};

export default PaginationButtons;
