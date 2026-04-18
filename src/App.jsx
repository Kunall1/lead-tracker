import { useState, useEffect } from "react";

/*
 * ╔══════════════════════════════════════════════════════════╗
 * ║        LEAD TRACKER — CRED-Inspired Edition             ║
 * ╠══════════════════════════════════════════════════════════╣
 * ║                                                         ║
 * ║  Next.js Project Structure:                             ║
 * ║                                                         ║
 * ║  lead-tracker/                                          ║
 * ║  ├── app/                                               ║
 * ║  │   ├── layout.js         ← Root layout + dark theme   ║
 * ║  │   ├── page.js           ← Main app (this file)       ║
 * ║  │   └── globals.css       ← Tailwind + CSS vars        ║
 * ║  ├── components/                                         ║
 * ║  │   ├── LeadForm.jsx      ← Modal form to add leads    ║
 * ║  │   ├── LeadCard.jsx      ← Individual lead card       ║
 * ║  │   ├── PipelineView.jsx  ← Kanban board by status     ║
 * ║  │   ├── ListView.jsx      ← Classic list view          ║
 * ║  │   ├── StatsBar.jsx      ← Top-level analytics        ║
 * ║  │   ├── StatusBadge.jsx   ← Colored status pill         ║
 * ║  │   ├── EmptyState.jsx    ← Zero-state placeholder     ║
 * ║  │   └── ViewToggle.jsx    ← List/Pipeline switcher     ║
 * ║  ├── lib/                                                ║
 * ║  │   ├── constants.js      ← Status config, colors      ║
 * ║  │   └── utils.js          ← Scoring, date helpers      ║
 * ║  ├── tailwind.config.js                                  ║
 * ║  ├── package.json                                        ║
 * ║  └── README.md                                           ║
 * ║                                                         ║
 * ╚══════════════════════════════════════════════════════════╝
 */

// ═══════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════
const STATUSES = [
  { value: "new",       label: "New",           accent: "#6EE7B7", glow: "rgba(110,231,183,0.15)" },
  { value: "contacted", label: "Contacted",     accent: "#FCD34D", glow: "rgba(252,211,77,0.15)" },
  { value: "qualified", label: "Qualified",     accent: "#93C5FD", glow: "rgba(147,197,253,0.15)" },
  { value: "proposal",  label: "Proposal Sent", accent: "#C4B5FD", glow: "rgba(196,181,253,0.15)" },
  { value: "won",       label: "Won",           accent: "#D4AF37", glow: "rgba(212,175,55,0.20)" },
  { value: "lost",      label: "Lost",          accent: "#F87171", glow: "rgba(248,113,113,0.12)" },
];

const getStatus = (v) => STATUSES.find((s) => s.value === v) || STATUSES[0];

const calcScore = (lead) => {
  let s = 20;
  if (lead.email) s += 15;
  if (lead.notes) s += 10;
  if (lead.followUp) s += 15;
  const statusBonus = { new: 0, contacted: 10, qualified: 20, proposal: 30, won: 40, lost: -10 };
  s += statusBonus[lead.status] || 0;
  if (lead.followUp && new Date(lead.followUp) >= new Date()) s += 10;
  return Math.min(100, Math.max(0, s));
};

// ═══════════════════════════════════════════
// ANIMATIONS (CSS injected once)
// ═══════════════════════════════════════════
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Outfit:wght@300;400;500;600;700&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg-primary: #09090B;
      --bg-card: #121215;
      --bg-elevated: #1A1A1F;
      --bg-input: #1E1E24;
      --border: #27272A;
      --border-hover: #3F3F46;
      --text-primary: #FAFAFA;
      --text-secondary: #A1A1AA;
      --text-muted: #52525B;
      --gold: #D4AF37;
      --gold-dim: rgba(212,175,55,0.08);
    }

    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
    @keyframes pulse-ring {
      0% { transform: scale(0.9); opacity: 0.6; }
      100% { transform: scale(1.3); opacity: 0; }
    }
    .animate-fade-up { animation: fadeUp 0.45s cubic-bezier(0.16,1,0.3,1) forwards; }
    .animate-slide-down { animation: slideDown 0.35s cubic-bezier(0.16,1,0.3,1) forwards; }

    input:focus, select:focus, textarea:focus {
      border-color: var(--gold) !important;
      outline: none;
      box-shadow: 0 0 0 2px rgba(212,175,55,0.1);
    }

    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #27272A; border-radius: 4px; }
  `}</style>
);

// ═══════════════════════════════════════════
// COMPONENT: StatusBadge
// ═══════════════════════════════════════════
function StatusBadge({ status, size = "sm" }) {
  const s = getStatus(status);
  const pad = size === "sm" ? "4px 10px" : "5px 14px";
  const fs = size === "sm" ? 10 : 11;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: pad, borderRadius: 20, fontSize: fs,
      fontFamily: "Outfit", fontWeight: 600, letterSpacing: "0.04em",
      textTransform: "uppercase",
      color: s.accent, backgroundColor: s.glow,
      border: `1px solid ${s.accent}22`,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: s.accent, position: "relative" }}>
        {["new", "contacted"].includes(status) && (
          <span style={{
            position: "absolute", inset: -2, borderRadius: "50%",
            border: `1.5px solid ${s.accent}`,
            animation: "pulse-ring 1.8s ease-out infinite",
          }} />
        )}
      </span>
      {s.label}
    </span>
  );
}

// ═══════════════════════════════════════════
// COMPONENT: ScoreRing
// ═══════════════════════════════════════════
function ScoreRing({ score }) {
  const circumference = 2 * Math.PI * 16;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 70 ? "#D4AF37" : score >= 40 ? "#93C5FD" : "#52525B";
  return (
    <div style={{ position: "relative", width: 40, height: 40, flexShrink: 0 }}>
      <svg width="40" height="40" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="16" fill="none" stroke="#27272A" strokeWidth="2.5" />
        <circle cx="20" cy="20" r="16" fill="none" stroke={color} strokeWidth="2.5"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" transform="rotate(-90 20 20)"
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <span style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 10, fontFamily: "Outfit", fontWeight: 700, color,
      }}>{score}</span>
    </div>
  );
}

// ═══════════════════════════════════════════
// COMPONENT: LeadCard
// ═══════════════════════════════════════════
function LeadCard({ lead, onUpdate, onDelete, delay = 0 }) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(lead);
  const score = calcScore(lead);
  const isOverdue = lead.followUp && new Date(lead.followUp) < new Date() && !["won", "lost"].includes(lead.status);

  const saveEdit = () => { onUpdate(draft); setEditing(false); };

  const inputStyle = {
    width: "100%", padding: "10px 14px", borderRadius: 10,
    border: "1.5px solid var(--border)", fontSize: 13,
    fontFamily: "Outfit", color: "var(--text-primary)",
    backgroundColor: "var(--bg-input)", outline: "none",
    transition: "border-color 0.2s",
  };

  return (
    <div className="animate-fade-up" style={{
      animationDelay: `${delay}ms`, opacity: 0,
      background: "var(--bg-card)", borderRadius: 16,
      border: isOverdue ? "1px solid rgba(251,191,36,0.3)" : "1px solid var(--border)",
      padding: "18px 22px", transition: "all 0.25s ease",
      cursor: "default",
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = getStatus(lead.status).accent + "44";
        e.currentTarget.style.boxShadow = `0 8px 30px ${getStatus(lead.status).glow}`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = isOverdue ? "rgba(251,191,36,0.3)" : "var(--border)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <ScoreRing score={score} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 3 }}>
            <span style={{ fontFamily: "'Cormorant Garamond'", fontSize: 18, fontWeight: 600, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {lead.name}
            </span>
            <StatusBadge status={lead.status} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            {lead.email && <span style={{ fontSize: 12, color: "var(--text-secondary)", fontFamily: "Outfit" }}>{lead.email}</span>}
            {lead.followUp && (
              <span style={{ fontSize: 11, fontFamily: "Outfit", fontWeight: 500, color: isOverdue ? "#FBBF24" : "var(--text-muted)" }}>
                {isOverdue ? "⚠ " : ""}
                {new Date(lead.followUp + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </span>
            )}
            <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "Outfit" }}>Added {lead.createdAt}</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 2 }}>
          <select value={lead.status} onChange={(e) => onUpdate({ ...lead, status: e.target.value })}
            style={{
              fontSize: 11, padding: "4px 8px", borderRadius: 8,
              border: "1px solid var(--border)", background: "var(--bg-elevated)",
              color: "var(--text-secondary)", fontFamily: "Outfit", cursor: "pointer", outline: "none",
            }}>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <button onClick={() => { setEditing(!editing); setDraft(lead); }} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, padding: "4px 6px", color: "var(--text-muted)", transition: "color 0.15s" }}
            onMouseEnter={(e) => e.target.style.color = "var(--gold)"}
            onMouseLeave={(e) => e.target.style.color = "var(--text-muted)"}
          >✏️</button>
          <button onClick={() => onDelete(lead.id)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, padding: "4px 6px", color: "var(--text-muted)", transition: "color 0.15s" }}
            onMouseEnter={(e) => e.target.style.color = "#F87171"}
            onMouseLeave={(e) => e.target.style.color = "var(--text-muted)"}
          >🗑️</button>
        </div>
      </div>

      {lead.notes && (
        <div style={{ marginTop: 10, marginLeft: 54 }}>
          <button onClick={() => setExpanded(!expanded)} style={{
            background: "none", border: "none", fontSize: 11, color: "var(--gold)",
            cursor: "pointer", fontFamily: "Outfit", fontWeight: 500, padding: 0,
            letterSpacing: "0.03em",
          }}>
            {expanded ? "▾ HIDE NOTES" : "▸ VIEW NOTES"}
          </button>
          {expanded && (
            <p className="animate-slide-down" style={{
              marginTop: 8, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7,
              fontFamily: "Outfit", background: "var(--bg-elevated)",
              padding: "12px 16px", borderRadius: 12, border: "1px solid var(--border)",
              borderLeft: `2px solid ${getStatus(lead.status).accent}44`,
            }}>
              {lead.notes}
            </p>
          )}
        </div>
      )}

      {editing && (
        <div className="animate-slide-down" style={{ marginTop: 14, padding: 18, background: "var(--bg-elevated)", borderRadius: 14, border: "1px solid var(--border)", marginLeft: 54 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
            <input style={inputStyle} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Name" />
            <input style={inputStyle} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="Email" />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
            <input type="date" style={inputStyle} value={draft.followUp} onChange={(e) => setDraft({ ...draft, followUp: e.target.value })} />
            <select style={{ ...inputStyle, cursor: "pointer" }} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <textarea style={{ ...inputStyle, minHeight: 50, resize: "vertical", marginBottom: 12 }} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Notes..." />
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={saveEdit} style={{ padding: "9px 22px", borderRadius: 10, border: "none", background: "var(--gold)", color: "#09090B", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "Outfit", letterSpacing: "0.03em", textTransform: "uppercase" }}>Save</button>
            <button onClick={() => setEditing(false)} style={{ padding: "9px 22px", borderRadius: 10, border: "1px solid var(--border)", background: "transparent", color: "var(--text-secondary)", fontSize: 12, cursor: "pointer", fontFamily: "Outfit" }}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// COMPONENT: PipelineView (Kanban)
// ═══════════════════════════════════════════
function PipelineView({ leads, onUpdate, onDelete }) {
  const stages = STATUSES.filter((s) => !["won", "lost"].includes(s.value));
  const closed = STATUSES.filter((s) => ["won", "lost"].includes(s.value));
  const allCols = [...stages, ...closed];

  return (
    <div style={{ overflowX: "auto", paddingBottom: 8 }}>
      <div style={{ display: "flex", gap: 14, minWidth: allCols.length * 210 }}>
        {allCols.map((stage) => {
          const items = leads.filter((l) => l.status === stage.value);
          return (
            <div key={stage.value} style={{
              flex: 1, minWidth: 190, background: "var(--bg-card)", borderRadius: 16,
              border: "1px solid var(--border)", padding: 14,
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: stage.accent }} />
                  <span style={{ fontFamily: "Outfit", fontSize: 12, fontWeight: 600, color: "var(--text-primary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {stage.label}
                  </span>
                </div>
                <span style={{
                  fontSize: 10, fontFamily: "Outfit", fontWeight: 700,
                  color: stage.accent, backgroundColor: stage.glow,
                  padding: "2px 8px", borderRadius: 10,
                }}>{items.length}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {items.map((lead) => {
                  const score = calcScore(lead);
                  return (
                    <div key={lead.id} style={{
                      background: "var(--bg-elevated)", borderRadius: 12, padding: "12px 14px",
                      border: "1px solid var(--border)", transition: "all 0.2s", cursor: "default",
                    }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = stage.accent + "44"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "translateY(0)"; }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 6 }}>
                        <span style={{ fontFamily: "'Cormorant Garamond'", fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{lead.name}</span>
                        <span style={{ fontSize: 9, fontFamily: "Outfit", fontWeight: 700, color: score >= 70 ? "var(--gold)" : "var(--text-muted)" }}>{score}</span>
                      </div>
                      {lead.email && <p style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "Outfit", marginBottom: 4 }}>{lead.email}</p>}
                      {lead.followUp && (
                        <p style={{ fontSize: 10, fontFamily: "Outfit", color: new Date(lead.followUp) < new Date() ? "#FBBF24" : "var(--text-muted)" }}>
                          📅 {new Date(lead.followUp + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        </p>
                      )}
                      <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
                        <select value={lead.status} onChange={(e) => onUpdate({ ...lead, status: e.target.value })}
                          style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg-input)", color: "var(--text-muted)", fontFamily: "Outfit", cursor: "pointer", outline: "none", flex: 1 }}>
                          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                        <button onClick={() => onDelete(lead.id)} style={{ background: "none", border: "none", fontSize: 10, cursor: "pointer", color: "var(--text-muted)", padding: "2px 4px" }}>🗑️</button>
                      </div>
                    </div>
                  );
                })}
                {items.length === 0 && (
                  <div style={{ padding: "20px 0", textAlign: "center" }}>
                    <p style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "Outfit" }}>No leads</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// COMPONENT: LeadForm (Modal-style)
// ═══════════════════════════════════════════
function LeadForm({ onAdd, onClose }) {
  const empty = { name: "", email: "", status: "new", followUp: "", notes: "" };
  const [form, setForm] = useState(empty);
  const update = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const submit = () => {
    if (!form.name.trim()) return;
    onAdd({ ...form, id: Date.now(), createdAt: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) });
    onClose();
  };

  const labelStyle = {
    display: "block", fontSize: 10, fontWeight: 600,
    color: "var(--text-muted)", marginBottom: 6, letterSpacing: "0.08em",
    textTransform: "uppercase", fontFamily: "Outfit",
  };
  const inputStyle = {
    width: "100%", padding: "11px 14px", borderRadius: 10,
    border: "1.5px solid var(--border)", fontSize: 13,
    fontFamily: "Outfit", color: "var(--text-primary)",
    backgroundColor: "var(--bg-input)", outline: "none",
    transition: "border-color 0.2s, box-shadow 0.2s",
  };

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 100,
      display: "flex", alignItems: "center", justifyContent: "center",
      background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
      animation: "fadeIn 0.2s ease",
    }} onClick={onClose}>
      <div className="animate-fade-up" onClick={(e) => e.stopPropagation()} style={{
        background: "var(--bg-card)", borderRadius: 20, border: "1px solid var(--border)",
        padding: "32px 28px", width: "100%", maxWidth: 480,
        boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 24, fontWeight: 600, color: "var(--text-primary)" }}>New Lead</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 18, color: "var(--text-muted)", cursor: "pointer", transition: "color 0.15s" }}
            onMouseEnter={(e) => e.target.style.color = "var(--text-primary)"}
            onMouseLeave={(e) => e.target.style.color = "var(--text-muted)"}
          >✕</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div><label style={labelStyle}>Name *</label><input style={inputStyle} placeholder="Jane Cooper" value={form.name} onChange={update("name")} /></div>
          <div><label style={labelStyle}>Email</label><input style={inputStyle} placeholder="jane@company.com" value={form.email} onChange={update("email")} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div><label style={labelStyle}>Status</label>
            <select style={{ ...inputStyle, cursor: "pointer" }} value={form.status} onChange={update("status")}>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div><label style={labelStyle}>Follow-up</label><input type="date" style={inputStyle} value={form.followUp} onChange={update("followUp")} /></div>
        </div>
        <div style={{ marginBottom: 24 }}>
          <label style={labelStyle}>Notes</label>
          <textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" }} placeholder="Context, next steps..." value={form.notes} onChange={update("notes")} />
        </div>
        <button onClick={submit} style={{
          width: "100%", padding: "14px", borderRadius: 12,
          border: "none", fontSize: 13, fontWeight: 700, cursor: "pointer",
          fontFamily: "Outfit", letterSpacing: "0.05em", textTransform: "uppercase",
          background: "linear-gradient(135deg, #D4AF37, #B8962E)",
          color: "#09090B",
          boxShadow: "0 4px 16px rgba(212,175,55,0.25)",
          transition: "transform 0.15s, box-shadow 0.15s",
        }}
          onMouseEnter={(e) => { e.target.style.transform = "translateY(-1px)"; e.target.style.boxShadow = "0 6px 24px rgba(212,175,55,0.35)"; }}
          onMouseLeave={(e) => { e.target.style.transform = "translateY(0)"; e.target.style.boxShadow = "0 4px 16px rgba(212,175,55,0.25)"; }}
        >Save Lead</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════
export default function LeadTracker() {
  const [leads, setLeads] = useState([
    { id: 1, name: "Priya Sharma", email: "priya@techcorp.in", status: "new", followUp: "2026-04-22", notes: "Met at SaaS India. Interested in team plan. Budget approved for Q2.", createdAt: "15 Apr 2026" },
    { id: 2, name: "Arjun Mehta", email: "arjun@startupx.io", status: "contacted", followUp: "2026-04-18", notes: "Sent intro deck. Needs enterprise pricing. Follow up after board meeting.", createdAt: "12 Apr 2026" },
    { id: 3, name: "Neha Kapoor", email: "neha@designco.com", status: "qualified", followUp: "2026-04-25", notes: "Strong fit. Decision maker. Wants custom onboarding.", createdAt: "10 Apr 2026" },
    { id: 4, name: "Rahul Verma", email: "rahul@finserv.in", status: "proposal", followUp: "2026-04-20", notes: "Proposal sent. Awaiting legal review.", createdAt: "8 Apr 2026" },
    { id: 5, name: "Ananya Iyer", email: "ananya@cloudops.io", status: "won", followUp: "", notes: "Closed! Annual contract signed. Onboarding next week.", createdAt: "5 Apr 2026" },
  ]);
  const [view, setView] = useState("list");
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const addLead = (lead) => setLeads([lead, ...leads]);
  const updateLead = (u) => setLeads(leads.map((l) => l.id === u.id ? u : l));
  const deleteLead = (id) => setLeads(leads.filter((l) => l.id !== id));

  const counts = leads.reduce((acc, l) => { acc[l.status] = (acc[l.status] || 0) + 1; return acc; }, {});
  const filtered = leads
    .filter((l) => filter === "all" || l.status === filter)
    .filter((l) => l.name.toLowerCase().includes(search.toLowerCase()) || l.email.toLowerCase().includes(search.toLowerCase()));

  const totalScore = leads.length ? Math.round(leads.reduce((a, l) => a + calcScore(l), 0) / leads.length) : 0;
  const convRate = leads.length ? Math.round(((counts.won || 0) / leads.length) * 100) : 0;
  const overdueCount = leads.filter((l) => l.followUp && new Date(l.followUp) < new Date() && !["won", "lost"].includes(l.status)).length;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)", fontFamily: "Outfit" }}>
      <GlobalStyles />

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 20px" }}>
        {/* Header */}
        <div className="animate-fade-up" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 36 }}>
          <div>
            <p style={{ fontFamily: "Outfit", fontSize: 11, fontWeight: 600, color: "var(--gold)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 8 }}>
              Pipeline Manager
            </p>
            <h1 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 38, fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.1, marginBottom: 6 }}>
              Lead Tracker
            </h1>
            <p style={{ fontSize: 13, color: "var(--text-muted)", maxWidth: 320 }}>
              Track prospects. Schedule follow-ups. Close deals.
            </p>
          </div>
          <button onClick={() => setShowForm(true)} style={{
            padding: "12px 28px", borderRadius: 12, border: "none",
            background: "linear-gradient(135deg, #D4AF37, #B8962E)",
            color: "#09090B", fontSize: 13, fontWeight: 700, cursor: "pointer",
            fontFamily: "Outfit", letterSpacing: "0.04em", textTransform: "uppercase",
            boxShadow: "0 4px 16px rgba(212,175,55,0.25)",
            transition: "transform 0.15s, box-shadow 0.15s",
          }}
            onMouseEnter={(e) => { e.target.style.transform = "translateY(-2px)"; e.target.style.boxShadow = "0 8px 24px rgba(212,175,55,0.35)"; }}
            onMouseLeave={(e) => { e.target.style.transform = "translateY(0)"; e.target.style.boxShadow = "0 4px 16px rgba(212,175,55,0.25)"; }}
          >+ Add Lead</button>
        </div>

        {/* Stats */}
        <div className="animate-fade-up" style={{ animationDelay: "80ms", opacity: 0, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 28 }}>
          {[
            { label: "Total Leads", value: leads.length, accent: "var(--text-primary)" },
            { label: "Pipeline", value: leads.filter((l) => !["won", "lost"].includes(l.status)).length, accent: "#93C5FD" },
            { label: "Conversion", value: `${convRate}%`, accent: "var(--gold)" },
            { label: "Avg Score", value: totalScore, accent: totalScore >= 60 ? "var(--gold)" : "var(--text-muted)" },
            { label: "Overdue", value: overdueCount, accent: overdueCount > 0 ? "#FBBF24" : "var(--text-muted)" },
          ].map((s) => (
            <div key={s.label} style={{
              background: "var(--bg-card)", borderRadius: 14, padding: "16px 18px",
              border: "1px solid var(--border)", textAlign: "center",
              transition: "border-color 0.2s",
            }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = "var(--border-hover)"}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border)"}
            >
              <p style={{ fontFamily: "'Cormorant Garamond'", fontSize: 26, fontWeight: 700, color: s.accent, marginBottom: 2 }}>{s.value}</p>
              <p style={{ fontSize: 9, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Controls: search + view toggle + filters */}
        <div className="animate-fade-up" style={{ animationDelay: "140ms", opacity: 0, marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
            <input
              placeholder="Search leads..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              style={{
                flex: 1, padding: "10px 16px", borderRadius: 10,
                border: "1.5px solid var(--border)", fontSize: 13,
                fontFamily: "Outfit", color: "var(--text-primary)",
                backgroundColor: "var(--bg-card)", outline: "none",
                transition: "border-color 0.2s",
              }}
            />
            <div style={{
              display: "flex", background: "var(--bg-card)", borderRadius: 10,
              border: "1px solid var(--border)", overflow: "hidden",
            }}>
              {["list", "pipeline"].map((v) => (
                <button key={v} onClick={() => setView(v)} style={{
                  padding: "10px 16px", border: "none", fontSize: 12,
                  fontFamily: "Outfit", fontWeight: 600, cursor: "pointer",
                  textTransform: "uppercase", letterSpacing: "0.04em",
                  background: view === v ? "var(--bg-elevated)" : "transparent",
                  color: view === v ? "var(--gold)" : "var(--text-muted)",
                  transition: "all 0.15s",
                }}>
                  {v === "list" ? "☰ List" : "▥ Pipeline"}
                </button>
              ))}
            </div>
          </div>

          {view === "list" && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[{ value: "all", label: "All" }, ...STATUSES].map((s) => {
                const active = filter === s.value;
                const ct = s.value === "all" ? leads.length : (counts[s.value] || 0);
                return (
                  <button key={s.value} onClick={() => setFilter(s.value)} style={{
                    padding: "5px 14px", borderRadius: 20, fontSize: 11,
                    fontFamily: "Outfit", fontWeight: 500, cursor: "pointer",
                    transition: "all 0.15s", letterSpacing: "0.02em",
                    border: active ? `1.5px solid ${s.accent || "var(--gold)"}` : "1.5px solid var(--border)",
                    background: active ? (s.glow || "var(--gold-dim)") : "transparent",
                    color: active ? (s.accent || "var(--gold)") : "var(--text-muted)",
                  }}>
                    {s.label} ({ct})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* View */}
        {view === "list" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 0" }}>
                <p style={{ fontFamily: "'Cormorant Garamond'", fontSize: 20, color: "var(--text-secondary)", marginBottom: 6 }}>No leads found</p>
                <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Try adjusting your filters or add a new lead.</p>
              </div>
            ) : filtered.map((lead, i) => (
              <LeadCard key={lead.id} lead={lead} onUpdate={updateLead} onDelete={deleteLead} delay={i * 60} />
            ))}
          </div>
        ) : (
          <PipelineView leads={leads} onUpdate={updateLead} onDelete={deleteLead} />
        )}

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: 48, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <p style={{ fontSize: 10, color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "Outfit" }}>
            Lead Tracker · Built with Next.js + Tailwind
          </p>
        </div>
      </div>

      {showForm && <LeadForm onAdd={addLead} onClose={() => setShowForm(false)} />}
    </div>
  );
}
