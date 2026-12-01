import { RegisterFlow } from "@/components/auth/RegisterFlow";
import { PageShell } from "@/components/ui/PageShell";

export default function NewAccountPage() {
  return (
    <PageShell compact>
      <RegisterFlow />
    </PageShell>
  );
}
