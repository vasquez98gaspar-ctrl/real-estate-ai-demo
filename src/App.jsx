import { useState } from "react";

// ============================================================
// Real Estate AI Command Center — portfolio demo
// Built by Gaspar Vasquez
// Tries a live Claude API call first; falls back to built-in
// sample responses if the runtime proxy is unavailable (mobile).
// ============================================================

const T = {
  ink: "#20312C",
  paper: "#F7F4ED",
  card: "#FFFFFF",
  copper: "#B5663C",
  copperSoft: "#F0E2D6",
  sage: "#7A9183",
  line: "#E3DDD2",
  faint: "#8A8273",
};

const font = {
  display: "'Fraunces', Georgia, serif",
  body: "'Inter', -apple-system, system-ui, sans-serif",
};

// ---------- demo data ----------
const KPIS = [
  { label: "Active listings", value: "24", sub: "+3 this week" },
  { label: "Pipeline value", value: "$11.2M", sub: "38 transactions" },
  { label: "New leads (7d)", value: "47", sub: "Zillow, site, referral" },
  { label: "Median response", value: "4 min", sub: "was 3.5 hrs before AI" },
];

const SOURCES = [
  { name: "Zillow", count: 18 },
  { name: "Website", count: 12 },
  { name: "Referral", count: 9 },
  { name: "Open house", count: 5 },
  { name: "Social", count: 3 },
];

const PIPELINE = [
  { stage: "New lead", n: 14 },
  { stage: "Contacted", n: 11 },
  { stage: "Touring", n: 7 },
  { stage: "Offer", n: 4 },
  { stage: "Pending", n: 2 },
];

const SAMPLE_LEAD =
  "Hi, my wife and I saw the Sellwood craftsman on your site. We're pre-approved up to 740k, renting in Beaverton now, lease ends in August. Would love to see it this weekend if possible. Also curious if you have anything similar in Multnomah Village. — Dan";

const FALLBACK_TRIAGE = {
  score: 88,
  intent: "Hot — ready to tour",
  summary:
    "Pre-approved buyer ($740k) with a hard timeline (lease ends August). Asking for a weekend showing on a specific listing plus comparable inventory in Multnomah Village.",
  next_action:
    "Book weekend showing within 24h; send 2–3 comparable Multnomah Village listings in the same message.",
  sms_draft:
    "Hi Dan! Great to hear from you — the Sellwood craftsman is available to tour this weekend. I have Sat 11am or Sun 1:30pm open. I'll also pull 2–3 similar homes in Multnomah Village for you tonight. Which time works?",
};

const FALLBACK_LISTING =
  "Tucked beneath mature Douglas firs on a quiet Sellwood street, this 1924 craftsman pairs original character with thoughtful updates. The 3-bedroom, 2-bath layout opens with a covered front porch and a light-filled living room anchored by the original brick fireplace and fir floors. The remodeled kitchen features quartz counters, a farmhouse sink, and direct flow to a fenced backyard with raised garden beds — ideal for entertaining through Portland's long summer evenings. Upstairs, the primary suite adds a walk-in closet and a renovated bath with heated tile. Blocks from Sellwood Park, the Springwater Corridor, and the neighborhood's cafés and shops. A rare blend of period charm and move-in-ready comfort.";

// ---------- shared Claude call with graceful fallback ----------
async function askClaude(prompt, expectJson) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error("API unavailable");
  const data = await res.json();
  const text = (data.content || [])
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("\n")
    .trim();
  if (!text) throw new Error("Empty response");
  if (expectJson) {
    const clean = text.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  }
  return text;
}

// ---------- small UI atoms ----------
function Badge({ mode }) {
  if (!mode) return null;
  const live = mode === "live";
  return (
    <span
      style={{
        fontFamily: font.body,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: 0.4,
        padding: "3px 10px",
        borderRadius: 999,
        background: live ? "#E5EFE7" : T.copperSoft,
        color: live ? "#2F6B43" : T.copper,
      }}
    >
      {live ? "LIVE AI RESPONSE" : "OFFLINE DEMO MODE"}
    </span>
  );
}

function Card({ children, style }) {
  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.line}`,
        borderRadius: 14,
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div
      style={{
        fontFamily: font.body,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: 1.4,
        textTransform: "uppercase",
        color: T.faint,
        marginBottom: 12,
      }}
    >
      {children}
    </div>
  );
}

function Button({ onClick, children, busy }) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      style={{
        fontFamily: font.body,
        fontSize: 14,
        fontWeight: 600,
        color: "#fff",
        background: busy ? T.sage : T.ink,
        border: "none",
        borderRadius: 10,
        padding: "12px 20px",
        cursor: busy ? "wait" : "pointer",
        width: "100%",
      }}
    >
      {busy ? "Thinking…" : children}
    </button>
  );
}

// ---------- tabs ----------
function Dashboard() {
  const max = Math.max(...SOURCES.map((s) => s.count));
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 14,
        }}
      >
        {KPIS.map((k) => (
          <Card key={k.label}>
            <div style={{ fontFamily: font.body, fontSize: 12, color: T.faint }}>
              {k.label}
            </div>
            <div
              style={{
                fontFamily: font.display,
                fontSize: 30,
                fontWeight: 700,
                color: T.ink,
                margin: "4px 0 2px",
              }}
            >
              {k.value}
            </div>
            <div style={{ fontFamily: font.body, fontSize: 12, color: T.sage }}>
              {k.sub}
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <SectionTitle>Lead sources — last 7 days</SectionTitle>
        <div style={{ display: "grid", gap: 10 }}>
          {SOURCES.map((s) => (
            <div
              key={s.name}
              style={{ display: "flex", alignItems: "center", gap: 10 }}
            >
              <div
                style={{
                  fontFamily: font.body,
                  fontSize: 13,
                  color: T.ink,
                  width: 86,
                  flexShrink: 0,
                }}
              >
                {s.name}
              </div>
              <div
                style={{
                  flex: 1,
                  height: 10,
                  background: T.paper,
                  borderRadius: 999,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${(s.count / max) * 100}%`,
                    height: "100%",
                    background: T.copper,
                    borderRadius: 999,
                  }}
                />
              </div>
              <div
                style={{
                  fontFamily: font.body,
                  fontSize: 13,
                  fontWeight: 600,
                  color: T.ink,
                  width: 24,
                  textAlign: "right",
                }}
              >
                {s.count}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle>Transaction pipeline</SectionTitle>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {PIPELINE.map((p, i) => (
            <div
              key={p.stage}
              style={{
                flex: "1 1 90px",
                background: i === PIPELINE.length - 1 ? T.ink : T.paper,
                borderRadius: 10,
                padding: "12px 10px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: font.display,
                  fontSize: 22,
                  fontWeight: 700,
                  color: i === PIPELINE.length - 1 ? "#fff" : T.ink,
                }}
              >
                {p.n}
              </div>
              <div
                style={{
                  fontFamily: font.body,
                  fontSize: 11,
                  color: i === PIPELINE.length - 1 ? "#CFC9BB" : T.faint,
                }}
              >
                {p.stage}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function LeadTriage() {
  const [note, setNote] = useState(SAMPLE_LEAD);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState(null);

  const run = async () => {
    setBusy(true);
    setResult(null);
    const prompt = `You are a lead-qualification engine for a Portland, Oregon real estate brokerage. Analyze this raw inbound lead message and respond ONLY with a JSON object (no markdown, no preamble) with exactly these keys:
"score" (integer 0-100, likelihood to transact in 90 days),
"intent" (short label like "Hot — ready to tour"),
"summary" (2 sentences max),
"next_action" (1 sentence, concrete),
"sms_draft" (a friendly SMS reply under 320 chars, ready to send).

Lead message:
${note}`;
    try {
      const parsed = await askClaude(prompt, true);
      setResult(parsed);
      setMode("live");
    } catch (e) {
      setResult(FALLBACK_TRIAGE);
      setMode("offline");
    }
    setBusy(false);
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Card>
        <SectionTitle>Raw inbound lead</SectionTitle>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={6}
          style={{
            width: "100%",
            boxSizing: "border-box",
            fontFamily: font.body,
            fontSize: 14,
            lineHeight: 1.55,
            color: T.ink,
            background: T.paper,
            border: `1px solid ${T.line}`,
            borderRadius: 10,
            padding: 14,
            resize: "vertical",
            marginBottom: 12,
          }}
        />
        <Button onClick={run} busy={busy}>
          Qualify lead with AI
        </Button>
      </Card>

      {result && (
        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 14,
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <SectionTitle>AI triage result</SectionTitle>
            <Badge mode={mode} />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginBottom: 14,
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background: T.ink,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: font.display,
                fontSize: 24,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {result.score}
            </div>
            <div>
              <div
                style={{
                  fontFamily: font.display,
                  fontSize: 18,
                  fontWeight: 700,
                  color: T.copper,
                }}
              >
                {result.intent}
              </div>
              <div
                style={{
                  fontFamily: font.body,
                  fontSize: 13,
                  color: T.faint,
                }}
              >
                Lead score / 100
              </div>
            </div>
          </div>

          <p
            style={{
              fontFamily: font.body,
              fontSize: 14,
              lineHeight: 1.6,
              color: T.ink,
              margin: "0 0 12px",
            }}
          >
            {result.summary}
          </p>

          <div
            style={{
              fontFamily: font.body,
              fontSize: 13,
              color: T.ink,
              background: T.paper,
              borderLeft: `3px solid ${T.copper}`,
              borderRadius: 8,
              padding: "10px 12px",
              marginBottom: 12,
            }}
          >
            <strong>Next action:</strong> {result.next_action}
          </div>

          <SectionTitle>Drafted SMS reply</SectionTitle>
          <div
            style={{
              fontFamily: font.body,
              fontSize: 14,
              lineHeight: 1.55,
              color: T.ink,
              background: "#EDF1EC",
              borderRadius: "14px 14px 14px 4px",
              padding: "12px 14px",
            }}
          >
            {result.sms_draft}
          </div>
        </Card>
      )}

      <p
        style={{
          fontFamily: font.body,
          fontSize: 12,
          lineHeight: 1.6,
          color: T.faint,
          margin: 0,
          padding: "0 4px",
        }}
      >
        In production this runs as a webhook: new lead hits the CRM →
        AI qualifies and scores → reply drafted for agent approval →
        logged back to the contact record. Same pattern as my deployed
        Discord assistant (Anthropic API + PostgreSQL memory).
      </p>
    </div>
  );
}

function ListingWriter() {
  const [form, setForm] = useState({
    type: "1924 Craftsman",
    neighborhood: "Sellwood, Portland",
    beds: "3",
    baths: "2",
    sqft: "1,890",
    features:
      "original fir floors, brick fireplace, remodeled kitchen with quartz counters, fenced yard with raised garden beds, primary suite with heated tile bath, near Sellwood Park and Springwater Corridor",
  });
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState(null);
  const [mode, setMode] = useState(null);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const run = async () => {
    setBusy(true);
    setOut(null);
    const prompt = `Write a polished MLS listing description (one paragraph, 120-170 words, no headline, no bullet lists) for this Portland-area property. Warm, specific, professional — no clichés like "must see" or "won't last".

Property type: ${form.type}
Neighborhood: ${form.neighborhood}
Beds: ${form.beds} | Baths: ${form.baths} | Sq ft: ${form.sqft}
Key features: ${form.features}

Respond with ONLY the paragraph.`;
    try {
      const text = await askClaude(prompt, false);
      setOut(text);
      setMode("live");
    } catch (e) {
      setOut(FALLBACK_LISTING);
      setMode("offline");
    }
    setBusy(false);
  };

  const fields = [
    ["type", "Property type"],
    ["neighborhood", "Neighborhood"],
    ["beds", "Beds"],
    ["baths", "Baths"],
    ["sqft", "Sq ft"],
  ];

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Card>
        <SectionTitle>Property details</SectionTitle>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: 10,
            marginBottom: 10,
          }}
        >
          {fields.map(([k, label]) => (
            <div key={k}>
              <div
                style={{
                  fontFamily: font.body,
                  fontSize: 11,
                  fontWeight: 600,
                  color: T.faint,
                  marginBottom: 4,
                }}
              >
                {label}
              </div>
              <input
                value={form[k]}
                onChange={set(k)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  fontFamily: font.body,
                  fontSize: 14,
                  color: T.ink,
                  background: T.paper,
                  border: `1px solid ${T.line}`,
                  borderRadius: 8,
                  padding: "10px 12px",
                }}
              />
            </div>
          ))}
        </div>
        <div
          style={{
            fontFamily: font.body,
            fontSize: 11,
            fontWeight: 600,
            color: T.faint,
            marginBottom: 4,
          }}
        >
          Key features
        </div>
        <textarea
          value={form.features}
          onChange={set("features")}
          rows={3}
          style={{
            width: "100%",
            boxSizing: "border-box",
            fontFamily: font.body,
            fontSize: 14,
            lineHeight: 1.5,
            color: T.ink,
            background: T.paper,
            border: `1px solid ${T.line}`,
            borderRadius: 8,
            padding: "10px 12px",
            resize: "vertical",
            marginBottom: 12,
          }}
        />
        <Button onClick={run} busy={busy}>
          Generate listing description
        </Button>
      </Card>

      {out && (
        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <SectionTitle>Generated description</SectionTitle>
            <Badge mode={mode} />
          </div>
          <p
            style={{
              fontFamily: font.display,
              fontSize: 16,
              lineHeight: 1.7,
              color: T.ink,
              margin: 0,
            }}
          >
            {out}
          </p>
        </Card>
      )}

      <p
        style={{
          fontFamily: font.body,
          fontSize: 12,
          lineHeight: 1.6,
          color: T.faint,
          margin: 0,
          padding: "0 4px",
        }}
      >
        In production this same structured-data → document pattern extends
        to buyer agreements and listing paperwork, generated from CRM
        fields with a human-review step before anything is sent.
      </p>
    </div>
  );
}

// ---------- shell ----------
const TABS = [
  { id: "dash", label: "Dashboard", el: <Dashboard /> },
  { id: "triage", label: "AI Lead Triage", el: <LeadTriage /> },
  { id: "listing", label: "Listing Writer", el: <ListingWriter /> },
];

export default function App() {
  const [tab, setTab] = useState("dash");

  return (
    <div
      style={{
        minHeight: "100vh",
        background: T.paper,
        padding: "0 0 40px",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Inter:wght@400;500;600&display=swap');
        * { -webkit-tap-highlight-color: transparent; }
        button:focus-visible, input:focus-visible, textarea:focus-visible { outline: 2px solid ${T.copper}; outline-offset: 2px; }
      `}</style>

      <header
        style={{
          background: T.ink,
          padding: "26px 20px 22px",
        }}
      >
        <div style={{ maxWidth: 880, margin: "0 auto" }}>
          <div
            style={{
              fontFamily: font.body,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: 1.6,
              textTransform: "uppercase",
              color: T.sage,
              marginBottom: 6,
            }}
          >
            Portfolio demo · Gaspar Vasquez
          </div>
          <h1
            style={{
              fontFamily: font.display,
              fontSize: 26,
              fontWeight: 700,
              color: "#fff",
              margin: 0,
              lineHeight: 1.2,
            }}
          >
            Real Estate AI Command Center
          </h1>
          <p
            style={{
              fontFamily: font.body,
              fontSize: 13,
              color: "#B8C2B6",
              margin: "8px 0 0",
              lineHeight: 1.5,
              maxWidth: 560,
            }}
          >
            One source of truth for leads, listings, and transactions —
            with AI doing the first pass on qualification and paperwork.
          </p>
        </div>
      </header>

      <nav
        style={{
          maxWidth: 880,
          margin: "0 auto",
          padding: "14px 20px 0",
          display: "flex",
          gap: 8,
          overflowX: "auto",
        }}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              fontFamily: font.body,
              fontSize: 13,
              fontWeight: 600,
              padding: "10px 16px",
              borderRadius: 999,
              border: `1px solid ${tab === t.id ? T.ink : T.line}`,
              background: tab === t.id ? T.ink : T.card,
              color: tab === t.id ? "#fff" : T.ink,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main style={{ maxWidth: 880, margin: "0 auto", padding: "16px 20px 0" }}>
        {TABS.find((t) => t.id === tab).el}
      </main>
    </div>
  );
}
