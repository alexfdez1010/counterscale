/// <reference types="vite/client" />
import styles from "./globals.css?url";
import { BarChart3, Github, LogOut, Settings2 } from "lucide-react";
import { LoaderFunctionArgs, type LinksFunction } from "react-router";

import {
    Links,
    Link,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
    useLoaderData,
} from "react-router";
import { getUser, isAuthEnabled } from "~/lib/auth";

export const links: LinksFunction = () => [{ rel: "stylesheet", href: styles }];
const repository = "https://github.com/alexfdez1010/counterscale";

/**
 * Generate GitHub information based on the version format
 * @param version - Version string (semver or git SHA)
 * @returns Object with GitHub URL and display version
 */
function getVersionMeta(version: string | null | undefined): {
    url: string | null;
    name: string | null;
} {
    if (!version) return { url: null, name: null };

    // Check if it's a semver (e.g., 1.2.3) or a git SHA
    const isSemver = /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(version);

    if (isSemver) {
        // Link to release page for semver
        return {
            url: `https://github.com/benvinegar/counterscale/releases/tag/v${version}`,
            name: version,
        };
    } else {
        // Link to commit for git SHA - show only first 7 characters
        return {
            url: `${repository}/commit/${version}`,
            name: version.slice(0, 7),
        };
    }
}

export const loader = async ({ context, request }: LoaderFunctionArgs) => {
    // specified during deploy via wrangler --var VERSION:value
    const version = context.cloudflare?.env?.VERSION;
    const user = await getUser(request, context.cloudflare.env);

    return {
        version: {
            ...getVersionMeta(version),
        },
        origin: new URL(request.url).origin,
        url: request.url,
        user,
        isAuthEnabled: isAuthEnabled(context.cloudflare.env),
    };
};

export const Layout = ({ children = [] }: { children: React.ReactNode }) => {
    const data = useLoaderData<typeof loader>() ?? {
        version: {
            url: "https://example.com/",
            name: "0.0.1",
        },
        origin: "counterscale.dev",
        url: "https://counterscale.dev/",
    };

    return (
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <meta
                    name="viewport"
                    content="width=device-width, initial-scale=1"
                />
                <link rel="icon" type="image/x-icon" href="/favicon.png" />
                <meta name="robots" content="noindex" />

                <meta property="og:url" content={data.url} />
                <meta property="og:type" content="website" />
                <meta property="og:title" content="Counterscale" />
                <meta
                    property="og:description"
                    content="Scalable web analytics you run yourself on Cloudflare"
                />
                <meta
                    property="og:image"
                    content={data.origin + "/counterscale-og-large.webp"}
                />

                <meta name="twitter:card" content="summary_large_image" />
                <meta property="twitter:domain" content="counterscale.dev" />
                <meta property="twitter:url" content={data.url} />
                <meta name="twitter:title" content="Counterscale" />
                <meta
                    name="twitter:description"
                    content="Scalable web analytics you run yourself on Cloudflare"
                />
                <meta
                    name="twitter:image"
                    content={data.origin + "/counterscale-og-large.webp"}
                />
                <Meta />
                <Links />
            </head>
            <body>
                {children}
                <ScrollRestoration />
                <Scripts />
            </body>
        </html>
    );
};

export default function App() {
    const data = useLoaderData<typeof loader>();

    const authenticated = data.user?.authenticated;

    return (
        <>
            <header className="bg-white">
                <div className="app-width flex min-h-16 items-center justify-between gap-3">
                    <Link
                        to={authenticated ? "/overview" : "/"}
                        className="inline-flex items-center gap-2.5 rounded-lg text-base font-bold tracking-tight sm:text-lg"
                    >
                        <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary text-primary-foreground sm:h-9 sm:w-9">
                            <BarChart3 size={19} aria-hidden="true" />
                        </span>
                        Counterscale
                    </Link>
                    <nav
                        aria-label="Account"
                        className="flex items-center gap-1"
                    >
                        <a
                            href={repository}
                            aria-label="GitHub"
                            title="GitHub"
                            className="header-link"
                        >
                            <Github size={17} aria-hidden="true" />
                        </a>
                        {authenticated && (
                            <>
                                <a
                                    href="/admin-redirect"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Admin"
                                    title="Admin"
                                    className="header-link"
                                >
                                    <Settings2 size={17} aria-hidden="true" />
                                </a>
                                {data.isAuthEnabled && (
                                    <a
                                        href="/logout"
                                        aria-label="Logout"
                                        title="Logout"
                                        className="header-link"
                                    >
                                        <LogOut size={17} aria-hidden="true" />
                                        <span className="hidden sm:inline">
                                            Logout
                                        </span>
                                    </a>
                                )}
                            </>
                        )}
                    </nav>
                </div>
            </header>
            <main className="app-width pb-4 pt-6 sm:pt-8">
                <Outlet />
            </main>
            {data.version?.name && data.version.url && (
                <footer className="app-width flex justify-end gap-1 pb-5 text-xs text-muted-foreground">
                    Version{" "}
                    <a href={data.version.url} className="hover:underline">
                        {data.version.name}
                    </a>
                </footer>
            )}
        </>
    );
}
