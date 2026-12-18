interface Props {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function ReportSection({ title, description, children }: Props) {
  return (
    <section className="space-y-3">
      <div className="border-b border-border pb-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground-subtle">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-foreground-muted">{description}</p>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}