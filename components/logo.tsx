import Image from "next/image";

// CSIT Association of Nepal, Pokhara logo. The artwork is red and blue on transparent,
// so always place it on a white surface (it is unreadable on amber or teal).
export function Logo({ height = 40, className }: { height?: number; className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt="CSIT Association of Nepal, Pokhara"
      width={Math.round((height * 720) / 446)}
      height={height}
      className={className}
      priority
    />
  );
}
