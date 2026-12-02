import type { ReactNode } from "react";
import { InnerPageStyles } from "@/components/layout/InnerPageStyles";

type InnerPageShellProps = {
  variant: "background" | "work" | "malera" | "analysis" | "contact";
  eyebrow?: string;
  title: ReactNode;
  summary: string;
  meta?: readonly string[];
  mastheadDecoration?: ReactNode;
  children: ReactNode;
};

export function InnerPageShell({
  variant,
  eyebrow,
  title,
  summary,
  meta = [],
  mastheadDecoration,
  children,
}: InnerPageShellProps) {
  return (
    <main id="main" tabIndex={-1} className={`inner-page inner-page--${variant}`}>
      <InnerPageStyles />
      <header className="inner-masthead">
        {mastheadDecoration}
        {eyebrow && <p className="inner-masthead__eyebrow">{eyebrow}</p>}
        <div className="inner-masthead__lead">
          <h1>{title}</h1>
          <p>{summary}</p>
        </div>
        {meta.length > 0 && (
          <ul className="inner-masthead__meta" aria-label={eyebrow ? `${eyebrow} overview` : "Page overview"}>
            {meta.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
      </header>
      {children}
    </main>
  );
}
