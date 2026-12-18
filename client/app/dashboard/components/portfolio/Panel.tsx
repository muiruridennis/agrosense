// app/dashboard/components/portfolio/Panel.tsx
//
// The one container every dashboard region uses, so headings, padding and
// borders can never drift apart. Uses the design system's `.card` class.

import { cn } from "@/lib/utils";

export function Panel({
  id,
  title,
  question,
  action,
  children,
  className,
}: {
  /** Used to wire aria-labelledby. Unique per page. */
  id: string;
  title: string;
  /** The single question this region answers. */
  question?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const headingId = `${id}-heading`;

  return (
    <section id={id} aria-labelledby={headingId} className={cn("card p-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3
            id={headingId}
            className="text-sm font-semibold tracking-normal text-foreground"
          >
            {title}
          </h3>
          {question && (
            <p className="mt-0.5 text-xs text-foreground-muted">{question}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}