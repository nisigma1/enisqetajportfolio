import type { Metadata } from "next";
import Link from "next/link";
import { barberProject, buildCapabilities, problems } from "@/data/site";
import { duoBarProject } from "@/data/duo-bar";
import { StructuredData } from "@/components/seo/StructuredData";
import { BookingMessageDemo } from "@/components/showcase/BookingMessageDemo";
import { baseStructuredData, ogImage, routeSeo } from "@/lib/seo";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: routeSeo.build.title,
  description: routeSeo.build.description,
  alternates: { canonical: "/build" },
  openGraph: { type: "website", url: "/build", title: routeSeo.build.title, description: routeSeo.build.description, images: [ogImage()] },
  twitter: { card: "summary_large_image", title: routeSeo.build.title, description: routeSeo.build.description, images: ["/og.png"] },
};

export default function BuildPage() {
  return (
    <>
      <main id="main" tabIndex={-1} className="route-page build-route">
      <header className="route-hero">
        <p>Build / Digital products</p>
        <h1>AI products, websites and automation</h1>
        <div>
          <p>This prototype shows how a salon message can become appointment options. The demo takes saved interpretations of Albanian requests and filters a fictional calendar by date and time.</p>
          <span>Context / Product / System</span>
        </div>
      </header>

      <BookingMessageDemo />

      <section className="case-study__chapter" aria-labelledby="build-examples">
        <div><h2 id="build-examples">See the work</h2></div>
        <div>
          <p>Malera Studio built the online booking flow for Barber Brothers in Fushë Kosovë. Customers can choose a service, barber, date and time on the <a className="portfolio-text-link" href={barberProject.bookingUrl}>live Barber Brothers booking page</a>. <Link className="portfolio-text-link" href={`/work/${barberProject.slug}`}>Read the case study</Link>.</p>
          <p><Link className="portfolio-text-link" href={`/work/${duoBarProject.slug}`}>DUO Bar POS</Link> shows the table plan and order panel staff use during service.</p>
        </div>
      </section>

      <section className="route-section route-build-matrix" aria-labelledby="build-matrix-title">
        <div>
          <p>01 / Problem-led practice</p>
          <h2 id="build-matrix-title">The form follows the job.</h2>
        </div>
        <ol>
          {problems.map((item, index) => (
            <li key={item.problem}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{item.problem}</h3>
              <p>{item.reframe}</p>
              <strong>{item.forms}</strong>
            </li>
          ))}
        </ol>
      </section>

      <section className="route-section route-domains" aria-labelledby="build-capabilities-title">
        <div>
          <p>02 / Useful forms</p>
          <h2 id="build-capabilities-title">What I build.</h2>
        </div>
        <ul>
          {buildCapabilities.map((capability) => <li key={capability}>{capability}</li>)}
        </ul>
      </section>
      </main>
      <StructuredData data={baseStructuredData(routeSeo.build)} />
    </>
  );
}
