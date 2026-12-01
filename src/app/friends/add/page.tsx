import { Suspense } from "react";
import { Loading } from "@/components/ui/Loading";
import { AddFriend } from "./AddFriend";

export default function AddFriendPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AddFriend />
    </Suspense>
  );
}
