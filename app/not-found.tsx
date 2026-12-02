import type { Metadata } from "next";
import Link from "next/link";
import { ActionMark } from "@/components/ui/ActionMark";

export const metadata: Metadata = {
  title: "Page not found | Enis Qetaj",
  alternates: { canonical: null },
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="route-page not-found">
      <p>404 / Wrong turn</p>
      <h1>Nothing lives<br />on this page.</h1>
      <Link className="button button--primary" href="/">Return to the index <ActionMark direction="forward" /></Link>
    </main>
  );
}
