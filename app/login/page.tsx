import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-8">
        <div className="mb-5 inline-block rounded-2xl border-[3px] border-ink bg-white p-3 shadow-pop">
          <Logo height={64} />
        </div>
        <h1 className="font-heading text-4xl font-extrabold">CSITAN Hunt</h1>
        <p className="mt-2 text-lg font-medium text-ink">Log in to continue.</p>
      </div>
      <LoginForm next={typeof next === "string" ? next : ""} />
    </main>
  );
}
