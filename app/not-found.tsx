import Link from "next/link";
import { btnPlain, card } from "./admin/ui";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <div className={`${card} space-y-4`}>
        <h1 className="text-2xl font-bold">Page not found</h1>
        <Link href="/" className={btnPlain}>Go home</Link>
      </div>
    </main>
  );
}
