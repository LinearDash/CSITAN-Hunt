import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <h1 className="font-heading text-3xl font-semibold text-brand-red">CSITAN Hunt</h1>
      <p className="mt-2 text-ink/70">Log in to continue.</p>
      <LoginForm next={typeof next === "string" ? next : ""} />
    </main>
  );
}
