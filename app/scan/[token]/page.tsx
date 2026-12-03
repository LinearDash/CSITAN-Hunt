import { HuntFrame } from "@/app/hunt/frame";
import { requireTeam } from "@/lib/team";
import { DeepLinkScan } from "./deep-link-scan";

export default async function DeepLinkPage({ params }: PageProps<"/scan/[token]">) {
  await requireTeam();
  const { token } = await params;
  return <HuntFrame><DeepLinkScan key={token} token={token} /></HuntFrame>;
}
