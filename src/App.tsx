import { useMemo, useRef, useState, type CSSProperties } from "react";
import { BRAND } from "./brand";

const APP_TITLE = "Triton One Fit & Bandwidth Forecast";
const APP_TAGLINE =
  "A 9 question diagnostic that profiles your Solana / Sui / Monad / Pythnet stack against Triton One's product surface (Yellowstone Dragon's Mouth gRPC, Geyser, Titan Prime, Metis, Photon, Metaplex) and produces a Fit Score, top product recommendations, and a monthly cost forecast using Triton's published rates.";

type Question = { id: string; label: string; type: "pills"; options: string[] };

const Q: Question[] = [
  {
    id: "chains",
    label: "Which chains do you actively run on today?",
    type: "pills",
    options: [
      "Solana mainnet only",
      "Solana plus Pythnet",
      "Solana plus Sui",
      "Solana plus Monad",
      "Multi chain across Solana, Sui, Monad, Pythnet",
      "Just exploring, no production traffic yet",
    ],
  },
  {
    id: "workload",
    label: "What is the dominant shape of your Solana workload?",
    type: "pills",
    options: [
      "Read heavy RPC (wallets, balances, account state)",
      "Streaming heavy (live trades, slot updates, account writes)",
      "Indexing heavy (historical reconstruction, analytics)",
      "Mixed reads and streaming",
      "Send transactions only (relayer, bot, executor)",
      "Not sure yet",
    ],
  },
  {
    id: "realtime",
    label: "How real-time does your data path need to be?",
    type: "pills",
    options: [
      "Sub-slot, every block matters (trading, MEV, liquidations)",
      "Low latency but tolerant of 1-2 slot lag",
      "Polling every few seconds is fine",
      "Batch / overnight is fine (analytics)",
      "Not sure",
    ],
  },
  {
    id: "geyser",
    label: "Do you need Geyser plugins or custom account streams?",
    type: "pills",
    options: [
      "Yes, we run a custom Geyser plugin today",
      "Yes, we want to but our provider does not allow it",
      "We use Yellowstone Dragon's Mouth gRPC already",
      "Considering it, evaluating providers",
      "No, standard RPC and WebSockets are fine",
      "Not sure what Geyser is",
    ],
  },
  {
    id: "metaplex",
    label: "How heavily do you read NFT or Metaplex data?",
    type: "pills",
    options: [
      "Constantly (gallery, marketplace, mint flows)",
      "Occasionally (user profile views, holdings)",
      "Cold paths only (analytics, dashboards)",
      "Not part of our product",
      "Building it now and looking for an API",
    ],
  },
  {
    id: "photon",
    label: "Do you read compressed NFTs or Light Protocol state?",
    type: "pills",
    options: [
      "Yes, cNFTs are a core part of the product",
      "Some cNFT reads, not core",
      "Evaluating compression for cost reasons",
      "No, full account NFTs only",
      "Not sure",
    ],
  },
  {
    id: "metis",
    label: "Do you need DEX routing or Jupiter-style aggregation?",
    type: "pills",
    options: [
      "Yes, we route swaps in production (DEX, perps, wallet)",
      "Yes, on the roadmap, not yet shipped",
      "We aggregate ourselves and want to stop",
      "No, no swap routing in our product",
      "Not sure",
    ],
  },
  {
    id: "proximity",
    label: "How sensitive are you to validator proximity and latency?",
    type: "pills",
    options: [
      "Very, we need nodes co-located with validator clusters",
      "Sensitive, p99 latency is in our SLA",
      "Mildly sensitive, average latency is fine",
      "Not sensitive, public RPC works for us",
      "Not sure",
    ],
  },
  {
    id: "volume",
    label: "Roughly what is your monthly Solana RPC volume today?",
    type: "pills",
    options: [
      "Under 10M calls per month",
      "10M to 50M calls per month",
      "50M to 250M calls per month",
      "250M to 1B calls per month",
      "1B+ calls per month",
      "Not sure",
    ],
  },
];

type Answers = Record<string, string>;

// Higher number = stronger Triton fit / more product surface lit up
const RISK: Record<string, Record<string, number>> = {
  chains: {
    "Solana mainnet only": 2,
    "Solana plus Pythnet": 2.6,
    "Solana plus Sui": 2.8,
    "Solana plus Monad": 2.8,
    "Multi chain across Solana, Sui, Monad, Pythnet": 3,
    "Just exploring, no production traffic yet": 1,
  },
  workload: {
    "Read heavy RPC (wallets, balances, account state)": 2,
    "Streaming heavy (live trades, slot updates, account writes)": 3,
    "Indexing heavy (historical reconstruction, analytics)": 2.6,
    "Mixed reads and streaming": 2.8,
    "Send transactions only (relayer, bot, executor)": 2.2,
    "Not sure yet": 1,
  },
  realtime: {
    "Sub-slot, every block matters (trading, MEV, liquidations)": 3,
    "Low latency but tolerant of 1-2 slot lag": 2.4,
    "Polling every few seconds is fine": 1.4,
    "Batch / overnight is fine (analytics)": 0.8,
    "Not sure": 1.2,
  },
  geyser: {
    "Yes, we run a custom Geyser plugin today": 3,
    "Yes, we want to but our provider does not allow it": 3,
    "We use Yellowstone Dragon's Mouth gRPC already": 2.8,
    "Considering it, evaluating providers": 2.4,
    "No, standard RPC and WebSockets are fine": 0.8,
    "Not sure what Geyser is": 1,
  },
  metaplex: {
    "Constantly (gallery, marketplace, mint flows)": 3,
    "Occasionally (user profile views, holdings)": 1.6,
    "Cold paths only (analytics, dashboards)": 1,
    "Not part of our product": 0.4,
    "Building it now and looking for an API": 2.4,
  },
  photon: {
    "Yes, cNFTs are a core part of the product": 3,
    "Some cNFT reads, not core": 1.8,
    "Evaluating compression for cost reasons": 2.2,
    "No, full account NFTs only": 0.6,
    "Not sure": 1,
  },
  metis: {
    "Yes, we route swaps in production (DEX, perps, wallet)": 3,
    "Yes, on the roadmap, not yet shipped": 2.4,
    "We aggregate ourselves and want to stop": 2.6,
    "No, no swap routing in our product": 0.6,
    "Not sure": 1,
  },
  proximity: {
    "Very, we need nodes co-located with validator clusters": 3,
    "Sensitive, p99 latency is in our SLA": 2.4,
    "Mildly sensitive, average latency is fine": 1.4,
    "Not sensitive, public RPC works for us": 0.8,
    "Not sure": 1,
  },
  volume: {
    "Under 10M calls per month": 1.4,
    "10M to 50M calls per month": 1.8,
    "50M to 250M calls per month": 2.4,
    "250M to 1B calls per month": 2.8,
    "1B+ calls per month": 3,
    "Not sure": 1.2,
  },
};

const MAX_SCORE = 27;
function score(answers: Answers) {
  let s = 0;
  for (const q of Q) {
    const v = answers[q.id];
    if (!v) continue;
    s += RISK[q.id]?.[v] ?? 0;
  }
  return Math.min(100, Math.round((s / MAX_SCORE) * 100));
}

type Band = { label: string; color: string; tone: "good" | "warn" | "bad" };
function band(pct: number): Band {
  if (pct < 25) return { label: "Light fit, narrow Solana needs", color: "var(--good)", tone: "good" };
  if (pct < 50) return { label: "Moderate fit, a few obvious wins", color: "var(--accent-2)", tone: "good" };
  if (pct < 70) return { label: "Strong fit across Triton's product surface", color: "var(--accent)", tone: "warn" };
  return { label: "High fit, Triton's bandwidth model likely beats CU pricing", color: "var(--accent)", tone: "bad" };
}

// Cost forecast — Triton's published rates: $0.08/GB bandwidth + per-million by API tier
// Rough avg payload assumption: 8 KB per RPC response (typical Solana getAccountInfo / getTransaction)
function costForecast(volume: string, workload: string, geyser: string, metaplex: string, photon: string, metis: string): { low: number; high: number; note: string } {
  const volMap: Record<string, number> = {
    "Under 10M calls per month": 5_000_000,
    "10M to 50M calls per month": 30_000_000,
    "50M to 250M calls per month": 150_000_000,
    "250M to 1B calls per month": 600_000_000,
    "1B+ calls per month": 1_500_000_000,
    "Not sure": 30_000_000,
  };
  const calls = volMap[volume] ?? 30_000_000;

  // Avg bytes per call (low/high range)
  const bytesLow = 4_000;
  const bytesHigh = 10_000;
  // GB conversion: bytes / 1e9
  let bandwidthGbLow = (calls * bytesLow) / 1_000_000_000;
  let bandwidthGbHigh = (calls * bytesHigh) / 1_000_000_000;

  // Streaming workloads add raw GB (Yellowstone gRPC is bandwidth-heavy)
  const streamingHeavy = workload.includes("Streaming") || workload.includes("Mixed") || geyser.startsWith("Yes") || geyser.includes("Dragon's Mouth");
  if (streamingHeavy) {
    bandwidthGbLow += 200;
    bandwidthGbHigh += 1500;
  }

  // Per-million tiers — split calls across APIs based on usage signals
  // Default 80% standard ($10/M), but raise Metaplex/Photon/Metis splits if signaled
  let standardShare = 0.8;
  let metaplexShare = 0;
  let photonShare = 0;
  let metisShare = 0;
  if (metaplex.startsWith("Constantly") || metaplex.startsWith("Building")) {
    metaplexShare = 0.25;
    standardShare -= 0.2;
  } else if (metaplex.startsWith("Occasionally")) {
    metaplexShare = 0.1;
    standardShare -= 0.08;
  }
  if (photon.startsWith("Yes, cNFTs")) {
    photonShare = 0.2;
    standardShare -= 0.15;
  } else if (photon.startsWith("Some")) {
    photonShare = 0.08;
    standardShare -= 0.05;
  }
  if (metis.startsWith("Yes, we route") || metis.includes("aggregate")) {
    metisShare = 0.15;
    standardShare -= 0.1;
  } else if (metis.startsWith("Yes, on the roadmap")) {
    metisShare = 0.05;
    standardShare -= 0.03;
  }
  standardShare = Math.max(0.4, standardShare);

  const standardCalls = calls * standardShare;
  const metaplexCalls = calls * metaplexShare;
  const photonCalls = calls * photonShare;
  const metisCalls = calls * metisShare;

  // Triton rates: standard $10/M, Metaplex/Photon $50/M, Metis $80/M, bandwidth $0.08/GB
  const callCost =
    (standardCalls / 1_000_000) * 10 +
    (metaplexCalls / 1_000_000) * 50 +
    (photonCalls / 1_000_000) * 50 +
    (metisCalls / 1_000_000) * 80;

  const lowCost = bandwidthGbLow * 0.08 + callCost;
  const highCost = bandwidthGbHigh * 0.08 + callCost;

  // Floor at $125 (deposit), only in low when below
  const finalLow = Math.max(125, Math.round(lowCost));
  const finalHigh = Math.round(highCost);

  let note = `Estimate based on ${(calls / 1_000_000).toFixed(0)}M calls/month split across standard RPC, Metaplex, Photon, and Metis tiers using Triton's published rates ($0.08/GB + $10 / $50 / $80 per million).`;
  if (streamingHeavy) {
    note += " Includes 200-1500 GB/month of Yellowstone gRPC streaming.";
  }
  return { low: finalLow, high: finalHigh, note };
}

function topProducts(answers: Answers): Array<{ name: string; why: string }> {
  const recs: Array<{ name: string; why: string; weight: number }> = [];

  // Standard RPC always relevant
  recs.push({
    name: "Triton Standard RPC",
    why: `Bare metal nodes in 20+ data centres across 15+ cities, GeoDNS routed near validator clusters. Your chain footprint (${answers.chains}) and proximity sensitivity (${answers.proximity}) make this the baseline.`,
    weight: (RISK.chains[answers.chains] ?? 0) + (RISK.proximity[answers.proximity] ?? 0),
  });

  // Yellowstone Dragon's Mouth gRPC
  if (
    answers.workload === "Streaming heavy (live trades, slot updates, account writes)" ||
    answers.workload === "Mixed reads and streaming" ||
    answers.realtime === "Sub-slot, every block matters (trading, MEV, liquidations)" ||
    answers.geyser === "We use Yellowstone Dragon's Mouth gRPC already" ||
    answers.geyser === "Considering it, evaluating providers"
  ) {
    recs.push({
      name: "Yellowstone Dragon's Mouth (gRPC)",
      why: `Your real-time path (${answers.realtime}) and workload shape (${answers.workload}) point straight at gRPC streaming. Dragon's Mouth is Triton's open-source gRPC interface (rpcpool/yellowstone-grpc) and replaces fragile WebSocket fan-out for trading and indexing.`,
      weight: (RISK.workload[answers.workload] ?? 0) + (RISK.realtime[answers.realtime] ?? 0) * 0.7,
    });
  }

  // Geyser plugins
  if (
    answers.geyser === "Yes, we run a custom Geyser plugin today" ||
    answers.geyser === "Yes, we want to but our provider does not allow it"
  ) {
    recs.push({
      name: "Yellowstone Geyser (custom plugins)",
      why: `Your Geyser situation (${answers.geyser}) is the exact gap Triton fills. Dedicated Geyser nodes with custom plugin slots are part of Triton's Custom PAYG / Dedicated Nodes offering.`,
      weight: RISK.geyser[answers.geyser] ?? 1,
    });
  }

  // Metaplex API
  if (
    answers.metaplex === "Constantly (gallery, marketplace, mint flows)" ||
    answers.metaplex === "Occasionally (user profile views, holdings)" ||
    answers.metaplex === "Building it now and looking for an API"
  ) {
    recs.push({
      name: "Metaplex API",
      why: `You read NFT data (${answers.metaplex}). Triton's Metaplex API is priced at $0.08/GB + $50 per million calls, replacing dozens of raw RPC calls per query.`,
      weight: RISK.metaplex[answers.metaplex] ?? 1,
    });
  }

  // Photon API (cNFTs)
  if (
    answers.photon === "Yes, cNFTs are a core part of the product" ||
    answers.photon === "Some cNFT reads, not core" ||
    answers.photon === "Evaluating compression for cost reasons"
  ) {
    recs.push({
      name: "Photon API",
      why: `Your compressed NFT path (${answers.photon}) maps directly onto Photon, Triton's indexed RPC API for cNFTs and Light Protocol state. Same $50 per million tier as Metaplex.`,
      weight: RISK.photon[answers.photon] ?? 1,
    });
  }

  // Metis API
  if (
    answers.metis === "Yes, we route swaps in production (DEX, perps, wallet)" ||
    answers.metis === "Yes, on the roadmap, not yet shipped" ||
    answers.metis === "We aggregate ourselves and want to stop"
  ) {
    recs.push({
      name: "Metis API",
      why: `You need DEX routing (${answers.metis}). Metis is Triton's Jupiter-grade routing API at $0.08/GB + $80 per million calls, removing the need to host your own aggregator.`,
      weight: RISK.metis[answers.metis] ?? 1,
    });
  }

  // Titan Prime / Dedicated Nodes
  if (
    answers.proximity === "Very, we need nodes co-located with validator clusters" ||
    answers.volume === "1B+ calls per month" ||
    answers.volume === "250M to 1B calls per month"
  ) {
    recs.push({
      name: "Dedicated Nodes + Titan Prime",
      why: `Your volume (${answers.volume}) and proximity needs (${answers.proximity}) suggest moving past shared PAYG. Dedicated Nodes give you private hardware co-located with validators; Titan Prime adds gRPC-grade access included in Simple PAYG.`,
      weight: 2.8,
    });
  }

  return recs.sort((a, b) => b.weight - a.weight).slice(0, 5);
}

function brief(answers: Answers, pct: number, b: Band, products: ReturnType<typeof topProducts>, cost: ReturnType<typeof costForecast>) {
  const lines: string[] = [];
  lines.push(`Triton One Fit & Bandwidth Forecast`);
  lines.push(`Fit score: ${pct} / 100 · ${b.label}`);
  lines.push(`Estimated monthly cost: $${cost.low.toLocaleString()} to $${cost.high.toLocaleString()} (Simple PAYG, $125 prepaid deposit applies)`);
  lines.push(``);
  lines.push(`Profile:`);
  for (const q of Q) {
    if (answers[q.id]) lines.push(`  • ${q.label.replace(/\?$/, "")}: ${answers[q.id]}`);
  }
  lines.push(``);
  lines.push(`Top Triton One products to evaluate:`);
  products.forEach((p, i) => lines.push(`  ${i + 1}. ${p.name} · ${p.why}`));
  lines.push(``);
  lines.push(`Cost note: ${cost.note}`);
  lines.push(`What this suggests: directional fit and a cost envelope based on Triton's published rates, not your real bill.`);
  lines.push(`Useful next step: pick the top 2 recommendations and run a side-by-side proof of concept against your current Solana provider.`);
  return lines.join("\n");
}

export default function App() {
  const [answers, setAnswers] = useState<Answers>({});
  const [showResult, setShowResult] = useState(false);
  const [toast, setToast] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const set = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));
  const allAnswered = Q.every((q) => answers[q.id]);

  const pct = useMemo(() => score(answers), [answers]);
  const b = useMemo(() => band(pct), [pct]);
  const products = useMemo(() => topProducts(answers), [answers]);
  const cost = useMemo(
    () => costForecast(answers.volume ?? "Not sure", answers.workload ?? "", answers.geyser ?? "", answers.metaplex ?? "", answers.photon ?? "", answers.metis ?? ""),
    [answers]
  );

  const onGenerate = () => {
    setShowResult(true);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const onCopy = async () => {
    const text = brief(answers, pct, b, products, cost);
    try {
      await navigator.clipboard.writeText(text);
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    }
  };

  const reset = () => {
    setAnswers({});
    setShowResult(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const ringStyle: CSSProperties = {
    ["--score" as any]: pct,
    ["--ring-color" as any]: b.color,
  };

  return (
    <div className="wrap">
      <header className="brand-bar">
        <a
          href={BRAND.homepage}
          target="_blank"
          rel="noopener noreferrer"
          className="brand-logo"
          aria-label={BRAND.company}
        >
          <span dangerouslySetInnerHTML={{ __html: BRAND.logoSvg }} />
        </a>
        <span className="brand-chip">Independent diagnostic</span>
      </header>
      <div className="eyebrow">For Solana teams evaluating Triton One · Pattern-based</div>
      <h1>{APP_TITLE}</h1>
      <p className="lede">{APP_TAGLINE}</p>

      <div className="card form-card">
        {Q.map((q) => (
          <div key={q.id} style={{ marginBottom: 16 }}>
            <label>{q.label}</label>
            <div className="pillgroup">
              {q.options.map((opt) => (
                <button
                  key={opt}
                  className={"pill " + (answers[q.id] === opt ? "active" : "")}
                  onClick={() => set(q.id, opt)}
                  type="button"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div style={{ display: "flex", gap: 10, marginTop: 14, alignItems: "center", flexWrap: "wrap" }}>
          <button
            className="btn"
            disabled={!allAnswered}
            onClick={onGenerate}
            style={{ opacity: allAnswered ? 1 : 0.45, cursor: allAnswered ? "pointer" : "not-allowed" }}
          >
            Generate diagnostic
          </button>
          <button className="btn secondary" onClick={reset}>
            Reset
          </button>
          <span style={{ color: "var(--muted)", fontSize: 12 }}>
            {allAnswered ? "Ready." : `${Object.keys(answers).length}/${Q.length} answered`}
          </span>
        </div>
      </div>

      {showResult && allAnswered && (
        <div ref={resultRef}>
          <div className="pdf-date">
            Generated {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
          </div>

          <div className="card">
            <h2>Your inputs</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, lineHeight: 1.6 }}>
              {Q.map((q) =>
                answers[q.id] ? (
                  <div key={q.id}>
                    <strong>{q.label.replace(/\?$/, "")}:</strong> {answers[q.id]}
                  </div>
                ) : null
              )}
            </div>
          </div>

          <div className="card">
            <div className="score-block">
              <div className="score-ring" style={ringStyle}>
                <div>{pct}</div>
              </div>
              <div>
                <div className={"tag " + b.tone}>{b.label}</div>
                <h2 style={{ marginTop: 8 }}>Triton One fit score</h2>
                <div style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.5 }}>
                  Higher means more of Triton's product surface (Standard RPC, Yellowstone Dragon's Mouth gRPC, Geyser, Titan Prime, Metaplex, Photon, Metis, Dedicated Nodes) maps directly onto your Solana stack. Lower means a narrower fit.
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Estimated monthly cost on Triton One</h2>
            <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "var(--font-display)", color: "var(--accent)", margin: "4px 0 10px" }}>
              ${cost.low.toLocaleString()} to ${cost.high.toLocaleString()} per month
            </div>
            <div style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.55 }}>
              {cost.note}
            </div>
            <div style={{ color: "var(--muted)", fontSize: 12, lineHeight: 1.5, marginTop: 10 }}>
              Triton's published rates: $0.08 per GB bandwidth on every product, plus $10 per million standard RPC calls, $50 per million Metaplex / Photon calls, $80 per million Metis calls. Simple PAYG requires a $125 prepaid deposit, valid 12 months. Custom PAYG and Dedicated Nodes are quote-based.
            </div>
          </div>

          <div className="card">
            <h2>Top Triton One products to evaluate</h2>
            <ul className="ticks">
              {products.length === 0 && <li>No major patterns flagged. Worth starting with Standard RPC anyway as a baseline.</li>}
              {products.map((p, i) => (
                <li key={i}>
                  <strong>{p.name}.</strong> {p.why}
                </li>
              ))}
            </ul>
          </div>

          <div className="row">
            <div className="card tight">
              <h2>What this suggests</h2>
              <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
                Where Triton's product surface maps onto problems you already have. Triton's bandwidth-based pricing (no Compute Units, no tiered request limits, no overage tables) usually beats CU-model providers once you know your real call mix and payload size.
              </div>
            </div>
            <div className="card tight">
              <h2>What this does not prove</h2>
              <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
                That Triton hits your specific p99 in your specific region, or that the cost envelope above matches your real traffic shape. Run a side-by-side POC on the top 2 products and measure GB and call counts on your real workload before committing.
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Questions worth asking next</h2>
            <ul className="ticks">
              <li>How many GB per month are we actually moving on Solana RPC today (request + response)?</li>
              <li>What share of our calls would route to Metaplex, Photon, or Metis tiers if we used Triton's APIs instead of raw RPC?</li>
              <li>If we moved streaming to Yellowstone Dragon's Mouth gRPC, how many WebSocket reconnections and dropped slots go away?</li>
              <li>Do we need a custom Geyser plugin, and is our current provider blocking that?</li>
              <li>At our peak volume, does Custom PAYG or a Dedicated Node beat Simple PAYG on unit economics?</li>
            </ul>
          </div>

          <div className="card actions-card">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="btn" onClick={onCopy}>
                Copy this brief
              </button>
              <button className="btn secondary" onClick={() => window.print()}>
                Download PDF
              </button>
              <button className="btn secondary" onClick={reset}>
                Run again with new inputs
              </button>
            </div>
          </div>

          <div className="pdf-footer">
            An independent tool by Ryan Lacerda. Not affiliated with {BRAND.company}. Visit {BRAND.company.toLowerCase()} at {BRAND.homepage}.
          </div>
        </div>
      )}

      <div className="footer-note">
        This is a directional, pattern-based diagnostic built around Triton One's publicly documented product surface (Standard RPC across Solana / Sui / Monad / Pythnet, Yellowstone Dragon's Mouth gRPC, Geyser plugins, Titan Prime, Metaplex API, Photon API, Metis API, Dedicated Nodes, RPC 2.0 read-layer partnership with the Solana Foundation, bandwidth-based pricing). It does not measure your real stack. Treat it as a conversation starter, not a verdict.
        <div className="branding">Built as a value-first artifact. No accounts, no data collected, runs locally in your browser.</div>
      </div>

      <footer className="attribution">{BRAND.attribution}</footer>

      <div className={"toast " + (toast ? "show" : "")}>Brief copied to clipboard</div>
    </div>
  );
}
