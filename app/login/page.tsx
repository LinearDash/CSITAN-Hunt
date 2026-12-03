import { Logo } from "@/components/logo";
import { HuntScene } from "./hunt-scene";
import { LoginForm } from "./login-form";

const logoSticker = "w-fit rounded-2xl border-[3px] border-ink bg-white shadow-pop";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="flex min-h-dvh flex-col lg:grid lg:grid-cols-2">
      <section aria-label="About the hunt" className="border-b-[3px] border-ink bg-[color-mix(in_srgb,var(--color-teal)_90%,var(--color-ink))] px-5 py-2.5 text-white lg:border-r-[3px] lg:border-b-0 lg:px-10 lg:py-[clamp(1rem,4dvh,2rem)] xl:px-14">
        <div className={`${logoSticker} p-1.5 lg:p-3`}>
          <Logo height={58} className="h-8 w-auto lg:h-auto" />
        </div>
        <div className="mt-2 lg:mt-8">
          <p className="font-heading text-2xl leading-tight font-bold tracking-tight lg:text-[clamp(2.5rem,min(4vw,7dvh),3.75rem)] lg:leading-[1.08]">
            <span className="lg:block">Follow the hints.</span>{" "}
            <span className="lg:block">Scan the codes.</span>{" "}
            <span className="lg:block">Finish first.</span>
          </p>
          <p className="mt-1 text-lg leading-snug font-semibold lg:mt-4">
            CSITAN Hunt, the annual treasure hunt.
          </p>
        </div>
        <HuntScene />
      </section>
      <section aria-labelledby="login-title" className="flex flex-1 items-center justify-center px-5 py-6 sm:px-8 lg:py-10">
        <div className="w-full max-w-[420px]">
          <div className={`${logoSticker} mb-4 p-2 lg:hidden`}>
            <Logo height={42} />
          </div>
          <h1 id="login-title" className="text-4xl font-bold">CSITAN Hunt</h1>
          <p className="mt-1 mb-5 text-lg font-medium lg:mt-2 lg:mb-7">Log in to continue.</p>
          <LoginForm next={typeof next === "string" ? next : ""} />
        </div>
      </section>
    </main>
  );
}
