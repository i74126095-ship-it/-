import { Suspense } from "react";
import { Loading } from "@/components/ui/Loading";
import { Join } from "./Join";

export default function JoinPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Join />
    </Suspense>
  );
}
