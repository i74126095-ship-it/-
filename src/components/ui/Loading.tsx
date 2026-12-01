import { PageShell } from "@/components/ui/PageShell";

export function Loading({ text = "載入中，請稍等…" }: { text?: string }) {
  return (
    <PageShell>
      <p className="text-[28px]" role="status">
        {text}
      </p>
    </PageShell>
  );
}
