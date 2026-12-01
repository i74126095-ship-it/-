type Props = { title: string; subtitle?: string };

/** 頁面標題：40px，副標 24px */
export function PageTitle({ title, subtitle }: Props) {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-[40px] font-bold leading-tight">{title}</h1>
      {subtitle && <p className="text-[24px] text-muted">{subtitle}</p>}
    </header>
  );
}
