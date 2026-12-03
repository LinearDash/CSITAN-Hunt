import QRCode from "qrcode";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "./print-button";

// One large QR per checkpoint, one per printed page. Labelled with the name only (never the hint).
export default async function QrPage({ params }: PageProps<"/admin/events/[id]/qr">) {
  const { id } = await params;
  const db = await createClient();
  const { data: event } = await db.from("events").select("name").eq("id", id).maybeSingle();
  if (!event) notFound();
  const { data: checkpoints } = await db.from("checkpoints").select("id, name, scan_token").eq("event_id", id).order("created_at");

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
      <div className="mb-6 flex items-center justify-between print:hidden">
        <p className="text-sm text-ink/70">QR codes point to {base}. Check this is the production URL before printing.</p>
        <PrintButton />
      </div>
      {codes.map((c) => (
        <section key={c.id} className="mb-10 break-after-page text-center">
          <h2 className="font-heading text-3xl font-semibold">{c.name}</h2>
          <div className="mx-auto mt-6 w-full max-w-md" dangerouslySetInnerHTML={{ __html: c.svg }} />
        </section>
      ))}
      {codes.length === 0 && <p className="text-ink/60">No checkpoints yet.</p>}
    </div>
  );
}
