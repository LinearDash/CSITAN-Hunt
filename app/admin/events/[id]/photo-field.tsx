"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

export function CheckpointAddForm({ action, className, children }: {
  action: (form: FormData) => Promise<void>;
  className: string;
  children: ReactNode;
}) {
  const [revision, setRevision] = useState(0);

  async function submit(form: FormData) {
    await action(form);
    setRevision((value) => value + 1);
  }

  return <form key={revision} action={submit} className={className}>{children}</form>;
}

// Uploads straight from the browser to the "hints" bucket (RLS allows admins only),
// which avoids server upload size limits. The URL goes into a hidden form field.
export function PhotoField({ eventId, initialUrl }: { eventId: string; initialUrl: string | null }) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = inputRef.current;
    input?.setCustomValidity(busy ? "Wait for the photo upload to finish" : "");
    return () => input?.setCustomValidity("");
  }, [busy]);

  async function uploadFile(file: File) {
    const input = inputRef.current;
    if (!input) return;
    // The validity flag also guards picks before React renders the busy state.
    if (busy || input.validity.customError) {
      input.value = "";
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      input.value = "";
      return;
    }
    input.setCustomValidity("Wait for the photo upload to finish");
    setBusy(true);
    setError("");
    try {
      const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${eventId}/${crypto.randomUUID()}.${ext}`;
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage.from("hints").upload(path, file, { contentType: file.type });
      if (uploadError) setError(uploadError.message);
      else setUrl(supabase.storage.from("hints").getPublicUrl(path).data.publicUrl);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Photo upload failed");
    } finally {
      input.value = "";
      // The effect clears validity after the updated hidden URL is committed.
      setBusy(false);
    }
  }

  return (
    <div className="text-sm font-medium text-ink">
      Hint photo (optional)
      <input type="hidden" name="hint_photo_url" value={url} />
      {url && (
        <div className="mt-2 flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Hint" className="h-28 rounded-xl border-[3px] border-ink object-cover" />
          <button type="button" onClick={() => setUrl("")} className="min-h-11 px-2 font-medium text-brand-red underline">Remove photo</button>
        </div>
      )}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) void uploadFile(file);
        }}
        className={`mt-2 rounded-xl border-[3px] border-dashed border-ink p-4 transition-colors ${dragging ? "bg-brand-blue" : "bg-white/60"}`}
      >
        <p className="font-bold">Drag an image here or choose a file</p>
        <input ref={inputRef} type="file" aria-label="Hint photo (optional)" accept="image/*" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) void uploadFile(file);
        }} className="mt-2 block w-full text-base file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-[3px] file:border-ink file:bg-brand-blue file:px-4 file:font-bold file:text-ink" />
      </div>
      {busy && <p className="mt-1 text-ink/80">Uploading...</p>}
      {error && <p role="alert" className="mt-1 text-brand-red">{error}</p>}
    </div>
  );
}
