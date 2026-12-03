import { card } from "../admin/ui";
import { HuntFrame } from "./frame";

export default function HuntLoading() {
  return <HuntFrame><p role="status" className={`${card} font-bold`}>Loading...</p></HuntFrame>;
}
