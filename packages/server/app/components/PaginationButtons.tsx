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
        "inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-accent disabled:opacity-40 disabled:hover:bg-transparent";

    return (
        <div className="flex justify-end gap-1 px-2 py-1">
            <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => handlePagination(page - 1)}
                className={control}
            >
                <ArrowLeft size={17} aria-hidden="true" />
            </button>
            <button
                type="button"
                aria-label="Next page"
                disabled={!hasMore}
                onClick={() => handlePagination(page + 1)}
                className={control}
            >
                <ArrowRight size={17} aria-hidden="true" />
            </button>
        </div>
    );
};

export default PaginationButtons;
