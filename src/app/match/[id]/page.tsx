import { Suspense } from "react";
import { Loading } from "@/components/ui/Loading";
import { MatchRoom } from "./MatchRoom";

export default function MatchPage() {
  return (
    <Suspense fallback={<Loading text="正在進入房間…" />}>
      <MatchRoom />
    </Suspense>
  );
}
