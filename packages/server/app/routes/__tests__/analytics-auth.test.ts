import { describe, expect, test, vi } from "vitest";
import type { LoaderFunctionArgs } from "react-router";
import { getDefaultContext } from "./testutils";

const loaders = import.meta.glob<
    (args: LoaderFunctionArgs) => Promise<unknown>
>(["../resources.*.tsx", "../overview.tsx"], { eager: true, import: "loader" });

describe("Analytics authentication", () => {
    test.each(Object.entries(loaders))(
        "%s checks for an active session",
        async (_route, loader) => {
            const { context } = getDefaultContext(true);
            const query = vi.spyOn(context.analyticsEngine, "query");
            const args = {
                context,
                params: {},
                request: new Request("https://example.com"),
            };

            const response = await loader(args).catch(
                (error: unknown) => error,
            );

            expect(response).toBeInstanceOf(Response);
            expect((response as Response).status).toBe(302);
            expect((response as Response).headers.get("Location")).toBe("/");
            expect(query).not.toHaveBeenCalled();
        },
    );
});
