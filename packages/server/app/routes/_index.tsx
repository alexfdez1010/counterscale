import { LockKeyhole } from "lucide-react";
import {
    Form,
    redirect,
    useActionData,
    useNavigation,
    type ActionFunctionArgs,
    type LoaderFunctionArgs,
    type MetaFunction,
} from "react-router";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { getUser, login, isAuthEnabled } from "~/lib/auth";

export const meta: MetaFunction = () => [{ title: "Sign in | Counterscale" }];

export async function loader({ request, context }: LoaderFunctionArgs) {
    const user = await getUser(request, context.cloudflare.env);
    if (user.authenticated) return redirect("/overview");
    return null;
}

export async function action({ request, context }: ActionFunctionArgs) {
    const env = context.cloudflare.env;
    if (!isAuthEnabled(env)) return redirect("/overview");

    const formData = await request.formData();
    const password = formData.get("password");
    if (typeof password !== "string" || !password) {
        return { error: "Password is required" };
    }

    try {
        return await login(request, password, env);
    } catch {
        return { error: "Invalid password" };
    }
}

export default function Index() {
    const actionData = useActionData<typeof action>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state !== "idle";

    return (
        <div className="grid min-h-[65vh] place-items-center py-8">
            <Card className="w-full max-w-[410px] p-6 sm:p-8">
                <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                    <LockKeyhole size={21} aria-hidden="true" />
                </span>
                <h1 className="page-title mb-6">Sign in</h1>
                <Form method="post" className="space-y-4">
                    <div className="space-y-2">
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium"
                        >
                            Password
                        </label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            autoComplete="current-password"
                            required
                            disabled={isSubmitting}
                            aria-invalid={Boolean(actionData?.error)}
                            aria-describedby={
                                actionData?.error ? "password-error" : undefined
                            }
                            className="h-11 w-full rounded-lg border border-input bg-white px-3 text-base shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                        />
                    </div>
                    {actionData?.error && (
                        <p
                            id="password-error"
                            role="alert"
                            className="text-sm text-destructive"
                        >
                            {actionData.error}
                        </p>
                    )}
                    <Button
                        type="submit"
                        className="h-11 w-full"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? "Signing in…" : "Sign in"}
                    </Button>
                </Form>
            </Card>
        </div>
    );
}
