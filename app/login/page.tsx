import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-8">
        <span className="mb-4 block h-1.5 w-12 rounded-full bg-brand-red" />
        <h1 className="font-heading text-4xl font-semibold">CSITAN Hunt</h1>
        <p className="mt-2 text-lg text-ink/70">Log in to continue.</p>
      </div>
      <LoginForm next={typeof next === "string" ? next : ""} />
    </main>
  );
}
