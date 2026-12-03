import { card } from "./ui";

export default function AdminLoading() {
  return <p role="status" className={`${card} w-fit font-bold`}>Loading...</p>;
}
