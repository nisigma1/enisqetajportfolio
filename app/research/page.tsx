import type { Metadata } from "next";
import Link from "next/link";
import { nisigmaOnChain, researchDomains, researchMethod } from "@/data/site";
import { ActionMark } from "@/components/ui/ActionMark";
import { StructuredData } from "@/components/seo/StructuredData";
import { baseStructuredData, ogImage, routeSeo } from "@/lib/seo";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: routeSeo.research.title,
  description: routeSeo.research.description,
  alternates: { canonical: "/research" },
  openGraph: { type: "website", url: "/research", title: routeSeo.research.title, description: routeSeo.research.description, images: [ogImage()] },
  twitter: { card: "summary_large_image", title: routeSeo.research.title, description: routeSeo.research.description, images: ["/og.png"] },
};

export default function ResearchPage() {
  return (
    <>
      <main id="main" tabIndex={-1} className="route-page research-route">
      <header className="route-hero">
        <p>Research practice / Enis Qetaj</p>
        <h1>Research by Enis Qetaj</h1>
        <div>
          <p><Link href="/about">Enis Qetaj (Nisigma)</Link> studies crypto markets through on-chain data, liquidity and macroeconomics. This page connects his CryptoQuant dashboard, research method and public writing.</p>
        </div>
      </header>

      <section className="case-study__chapter" aria-labelledby="onchain-project-title">
        <div><h2 id="onchain-project-title">{nisigmaOnChain.name}</h2></div>
        <div>
          <p>A public CryptoQuant dashboard that brings together the metrics I use to follow network activity, investor behavior and capital flows.</p>
          <Link className="portfolio-text-link" href={nisigmaOnChain.path}>Read the dashboard case study</Link>
        </div>
      </section>

      <section className="case-study__chapter" id="published-writing" aria-labelledby="published-writing-title">
        <div>
          <h2 id="published-writing-title">Published writing</h2>
          <p>Selected commentary by Enis Qetaj, with links to the original posts.</p>
        </div>
        <div>
          <article>
            <h3>How I put my on-chain dashboard together</h3>
            <p>I built Nisigma OnChain to compare network activity, investor behavior and capital flows in one view. I use those groups of metrics to ask what changed on-chain during a market move.</p>
            <p><a className="portfolio-text-link" href="https://www.linkedin.com/posts/enis-qetaj-47a847308_nisigma-onchain-cryptoquant-activity-7505997268227989504-6Z5a">Read the dashboard announcement on LinkedIn</a></p>
          </article>
          <article>
            <h3>What changes Ethereum’s supply?</h3>
            <p>In my commentary on Ethereum, I discussed staking, issuance and fee burning. To assess whether supply rose or fell over a period, compare how much ETH was issued with how much was burned over the same dates.</p>
            <p><a className="portfolio-text-link" href="https://www.linkedin.com/posts/enis-qetaj-47a847308_ethereum-bitcoin-institutions-activity-7347670279529107456-PV-p">Read the Ethereum commentary on LinkedIn</a></p>
            <p><a className="portfolio-text-link" href="https://ethereum.org/roadmap/merge/issuance/">Read Ethereum’s documentation on issuance and burn</a></p>
          </article>
          <article>
            <h3>What puts pressure on crypto exchanges?</h3>
            <p>I looked at the pressures that can lead an exchange to wind down, including compliance costs, lower trading activity and competition. The useful comparison is which pressures show up across platforms and which are specific to a single exchange.</p>
            <p><a className="portfolio-text-link" href="https://www.linkedin.com/posts/enis-qetaj-47a847308_crypto-cryptoexchange-digitalassets-activity-7505988987610726402-e-uW">Read the exchange commentary on LinkedIn</a></p>
          </article>
        </div>
      </section>

      <section className="route-section route-method" aria-labelledby="method-title">
        <div>
          <p>01 / Method</p>
          <h2 id="method-title">Evidence before narrative.</h2>
        </div>
        <ol>
          {researchMethod.map((step) => (
            <li key={step.number}>
              <span>{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.note}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="route-section route-domains" aria-labelledby="domains-title">
        <div>
          <p>02 / Fields of inquiry</p>
          <h2 id="domains-title">The situation is larger than one signal.</h2>
        </div>
        <ul>{researchDomains.map((domain) => <li key={domain}>{domain}</li>)}</ul>
      </section>

      <section className="route-callout">
        <p>Research and educational content only. Not financial advice.</p>
        <Link className="button button--primary" href="/markets">Explore Enis Qetaj&apos;s market framework <ActionMark direction="forward" /></Link>
      </section>
      </main>
      <StructuredData data={baseStructuredData(routeSeo.research)} />
    </>
  );
}
