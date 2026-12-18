interface SectionLabelProps {
  label: string;
  collapsed: boolean;
  /** Render as a strong visual divider (rule + centered uppercase label). */
  divider?: boolean;
}

export function SectionLabel({
  label,
  collapsed,
  divider = false,
}: SectionLabelProps) {
  if (collapsed) {
    return <div aria-hidden="true" className="my-3 h-px w-7 bg-border" />;
  }

  if (divider) {
    return (
      <div className="mt-5 mb-2 px-3">
        <div className="flex items-center gap-2">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/70">
            {label}
          </span>
          <span className="h-px flex-1 bg-border" />
        </div>
      </div>
    );
  }

  return (
    <p className="mb-1.5 mt-5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/70">
      {label}
    </p>
  );
}