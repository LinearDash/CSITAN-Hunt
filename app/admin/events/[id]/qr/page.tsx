import QRCode from "qrcode";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "./print-button";

// One large QR per checkpoint, one per printed page. Labelled with the name only (never the hint).
export default async function QrPage({ params }: PageProps<"/admin/events/[id]/qr">) {
  const { id } = await params;
  const db = await createClient();
  const { data: event } = await db.from("events").select("name").eq("id", id).maybeSingle();
  if (!event) notFound();
  const { data: checkpoints, error } = await db.from("checkpoints").select("id, name, scan_token").eq("event_id", id).order("created_at");
  if (error) throw new Error(error.message);

  const base = process.env.NEXT_PUBLIC_APP_URL;
  if (!base) throw new Error("NEXT_PUBLIC_APP_URL is not set. QR codes need it.");

  const codes = await Promise.all(
    (checkpoints ?? []).map(async (c) => ({
      id: c.id as string,
      name: c.name as string,
      svg: await QRCode.toString(`${base.replace(/\/$/, "")}/scan/${c.scan_token}`, { type: "svg", margin: 1 }),
    })),
  );

  return (
    <div>
      <div className="mb-8 space-y-4 print:hidden">
        <Link href={`/admin/events/${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/80 hover:text-ink">
          <ArrowLeft size={16} /> Back to {event.name}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl font-bold">QR codes</h1>
            <p className="mt-1 text-sm text-ink/80">
              Codes point to <span className="font-medium">{base}</span>. Check this is the production URL before printing.
            </p>
          </div>
          <PrintButton />
        </div>
      </div>
      {codes.map((c) => (
        <section
          key={c.id}
          className="mx-auto mb-8 max-w-md rounded-2xl border-[3px] border-ink bg-white p-6 text-center shadow-pop print:mb-0 print:max-w-none print:border-0 print:shadow-none print:not-last:break-after-page"
        >
          <h2 className="font-heading text-3xl font-bold">{c.name}</h2>
          <div className="mx-auto mt-6 w-full max-w-md" dangerouslySetInnerHTML={{ __html: c.svg }} />
        </section>
      ))}
      {codes.length === 0 && <p className="text-ink/80">No checkpoints yet.</p>}
    </div>
  );
}
