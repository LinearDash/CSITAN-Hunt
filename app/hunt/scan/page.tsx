import { requireTeam } from "@/lib/team";
import { HuntFrame } from "../frame";
import { CameraScanner } from "./camera-scanner";

export default async function ScanPage() {
  await requireTeam();
  return <HuntFrame><CameraScanner /></HuntFrame>;
}
