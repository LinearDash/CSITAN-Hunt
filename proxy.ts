import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Runs on every page request: refreshes the Supabase session cookie and sends
// logged-out visitors to /login. Role checks happen in pages and the database, not here.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  if (!data.user && path !== "/login") {
    // A scan link opened from the native camera must survive the login detour.
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = path.startsWith("/scan/") ? `?next=${encodeURIComponent(path)}` : "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Skip Next internals, the PWA manifest, and static images (logo, icons) so logged-out pages can show them.
  matcher: ["/((?!_next/static|_next/image|manifest.webmanifest|.*\\.(?:png|svg|jpg|jpeg|webp|ico)$).*)"],
};
