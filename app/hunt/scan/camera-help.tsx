import { btnPlain, card } from "@/app/admin/ui";

function cameraErrorMessage(name: string) {
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return null;
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera found on this device.";
    case "NotReadableError":
    case "TrackStartError":
      return "The camera is in use by another app. Close it and try again.";
    default:
      return "The camera could not be started.";
  }
}

export function CameraHelp({ errorName, onRetry }: { errorName: string; onRetry: () => void }) {
  const secure = window.isSecureContext;
  const message = cameraErrorMessage(errorName);
  return (
    <section className={`${card} space-y-3`}>
      <h1 className="text-xl font-bold">Camera unavailable</h1>
      {!secure && <p>The camera needs a secure connection (HTTPS). Open the HTTPS link to use it.</p>}
      {secure && message && <p>{message}</p>}
      {secure && message === null && (
        <>
          <p>Allow camera access for this site, then try again.</p>
          <h2 className="font-bold">iOS Safari</h2>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Open Settings, then Safari and Camera. On newer versions, find Safari under Apps.</li>
            <li>Choose Allow, or open the Safari page menu (aA), choose Website Settings, and set Camera to Allow.</li>
          </ol>
          <h2 className="font-bold">Android Chrome</h2>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Tap the lock or site controls icon in the address bar.</li>
            <li>Open Permissions, choose Camera, and select Allow.</li>
          </ol>
        </>
      )}
      <button type="button" className={btnPlain} onClick={onRetry}>Try again</button>
    </section>
  );
}
