import type { Metadata } from "next";
import Link from "next/link";
import { StructuredData } from "@/components/seo/StructuredData";
import { identity, nisigmaOnChain } from "@/data/site";
import { absoluteUrl, baseStructuredData, canonicalOrigin, ogImage, routeSeo } from "@/lib/seo";

const page = routeSeo.nisigmaOnChain;
const netflowDefinition = "https://userguide.cryptoquant.com/cryptoquant-metrics/exchange/exchange-in-outflow-and-netflow";
const netflowChart = "https://cryptoquant.com/asset/btc/chart/exchange-flows/exchange-netflow-total?exchange=all_exchange&window=BLOCK";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: page.path },
  openGraph: {
    type: "article",
    url: page.path,
    title: page.title,
    description: page.description,
    images: [ogImage()],
  },
};

export default function NisigmaOnChainPage() {
  const structuredData = baseStructuredData(page);
  const url = absoluteUrl(page.path);

  return (
    <>
      <main id="main" tabIndex={-1} className="route-page research-route">
        <header className="route-hero">
          <p>Dashboard case study</p>
          <h1>{nisigmaOnChain.name}</h1>
          <div>
            <p><Link href="/about">{identity.name}</Link>, who publishes as Nisigma, created the <a href={nisigmaOnChain.dashboardUrl}>Nisigma OnChain dashboard on CryptoQuant</a> to compare blockchain activity, investor behavior and capital flows with moves in the crypto market.</p>
            <p><a href={nisigmaOnChain.announcementUrl}>Read Enis Qetaj’s dashboard announcement</a></p>
          </div>
        </header>

        <section className="case-study__chapter" aria-labelledby="dashboard-purpose">
          <div><h2 id="dashboard-purpose">What the dashboard tracks</h2></div>
          <div>
            <p>I wanted the metrics I use most often in one place. The dashboard groups indicators for network activity, investor behavior and capital flows so I can review them alongside market conditions.</p>
            <a className="portfolio-text-link" href={nisigmaOnChain.dashboardUrl}>Open Nisigma OnChain on CryptoQuant</a>
          </div>
        </section>

        <section className="case-study__chapter" aria-labelledby="dashboard-method">
          <div><h2 id="dashboard-method">How I read the data</h2></div>
          <div>
            <p>I start with a question about a market move, check which on-chain metrics changed over the same period, then compare them with price, liquidity and macroeconomic context.</p>
            <p>For example, if Bitcoin rises while on-chain activity stays flat, I first align the time windows. Then I check whether the pattern repeats across several metrics and whether liquidity or a macroeconomic event offers another explanation. If the evidence still points in different directions, I leave the cause open.</p>
            <Link className="portfolio-text-link" href="/research">Read my research method</Link>
          </div>
        </section>

        <section className="case-study__chapter" aria-labelledby="netflow-example">
          <div><h2 id="netflow-example">How to read Bitcoin exchange netflow</h2></div>
          <div>
            <p><a href={netflowDefinition}>CryptoQuant defines Bitcoin exchange netflow</a> as BTC entering tracked exchanges minus BTC leaving them during the same interval. In an example with 1,200 BTC in and 900 BTC out, netflow is +300 BTC. The value measures transfers.</p>
            <p>In a second example, 500 BTC in and 200 BTC out also gives +300 BTC, with fewer BTC moving in both directions. Both examples use invented numbers. Compare deposits and withdrawals separately over matching time windows before explaining what changed. To determine whether deposited BTC was sold or caused a price move, you need evidence beyond the transfer.</p>
            <p><a className="portfolio-text-link" href={netflowChart}>Open the Bitcoin exchange netflow chart on CryptoQuant</a></p>
          </div>
        </section>

        <section className="case-study__chapter" aria-labelledby="dashboard-limits">
          <div><h2 id="dashboard-limits">Limits of the data</h2></div>
          <div>
            <p>Interpretation depends on the metric definition, source coverage and time window. A transfer can have several explanations, and a single indicator cannot establish why the market moved.</p>
          </div>
        </section>
      </main>
      <StructuredData
        data={{
          ...structuredData,
          "@graph": [
            ...structuredData["@graph"],
            {
              "@type": "Article",
              "@id": `${url}#article`,
              headline: page.title,
              description: page.description,
              mainEntityOfPage: { "@id": `${url}#webpage` },
              author: { "@id": `${canonicalOrigin}/#person` },
              publisher: { "@id": `${canonicalOrigin}/#person` },
              inLanguage: "en",
              citation: [nisigmaOnChain.dashboardUrl, nisigmaOnChain.announcementUrl, netflowDefinition, netflowChart],
            },
          ],
        }}
      />
    </>
  );
}
