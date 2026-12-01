import { Suspense } from "react";
import { Loading } from "@/components/ui/Loading";
import { Waiting } from "./Waiting";

export default function InvitePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Waiting />
    </Suspense>
  );
}
