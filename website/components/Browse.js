"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  SCOPE_ORDER,
  TYPE_LABELS,
  deadlineState,
  deadlineStateLabel,
  formatDate,
  linkLabel,
  scopeLabel,
} from "../lib/format";

const INITIAL_LIMIT = 30;

function haystack(o) {
  return [o.title, o.organization, o.description, o.country, o.region, o.category, ...(o.theme || []), ...(o.eligibility || [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function compareRecommended(a, b) {
  const scope = (SCOPE_ORDER[a.scope] ?? 9) - (SCOPE_ORDER[b.scope] ?? 9);
  if (scope !== 0) return scope;
  const da = a.deadline || "9999-12-31";
  const db = b.deadline || "9999-12-31";
  if (da !== db) return da < db ? -1 : 1;
  return a.title.localeCompare(b.title);
}

function compareDeadline(a, b) {
  const da = a.deadline || "9999-12-31";
  const db = b.deadline || "9999-12-31";
  if (da !== db) return da < db ? -1 : 1;
  return a.title.localeCompare(b.title);
}

export default function Browse({ opportunities }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [scope, setScope] = useState("all");
  const [sort, setSort] = useState("recommended");
  const [hidePassed, setHidePassed] = useState(true);
  const [visible, setVisible] = useState(INITIAL_LIMIT);

  const types = useMemo(
    () => [...new Set(opportunities.map((o) => o.type))].sort(),
    [opportunities],
  );
  const scopes = useMemo(
    () =>
      [...new Set(opportunities.map((o) => o.scope))].sort(
        (a, b) => (SCOPE_ORDER[a] ?? 9) - (SCOPE_ORDER[b] ?? 9),
      ),
    [opportunities],
  );

  const filtered = useMemo(() => {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = opportunities.filter((o) => {
      if (type !== "all" && o.type !== type) return false;
      if (scope !== "all" && o.scope !== scope) return false;
      if (hidePassed && deadlineState(o) === "closed") return false;
      if (tokens.length > 0) {
        const text = haystack(o);
        if (!tokens.every((t) => text.includes(t))) return false;
      }
      return true;
    });
    rows.sort(sort === "deadline" ? compareDeadline : sort === "title" ? (a, b) => a.title.localeCompare(b.title) : compareRecommended);
    return rows;
  }, [opportunities, query, type, scope, sort, hidePassed]);

  const shown = filtered.slice(0, visible);
  const hasFilters = query !== "" || type !== "all" || scope !== "all";

  function update(setter) {
    return (event) => {
      setter(event.target.value);
      setVisible(INITIAL_LIMIT);
    };
  }

  function clearFilters() {
    setQuery("");
    setType("all");
    setScope("all");
    setHidePassed(true);
    setVisible(INITIAL_LIMIT);
  }

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Funding opportunities, inside your AI assistant.</h1>
          <p>
            Posivio is an open-source connector that surfaces fellowships, grants, seminars and events for
            non-profits — with eligibility, direct application links, calendar reminders and success tips.
            Search it here, or connect it to Claude, ChatGPT and Gemini.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="/install/">
              Connect to your AI
            </a>
            <a className="btn" href="#browse">
              Browse {opportunities.length} listings
            </a>
          </div>
        </div>
      </section>

      <section id="browse" className="container">
        <div className="controls" role="search">
          <div className="field field-search">
            <label htmlFor="q">Search</label>
            <input
              id="q"
              type="search"
              value={query}
              onChange={update(setQuery)}
              placeholder="Climate, education, women, Nigeria, fellowship…"
            />
          </div>
          <div className="field">
            <label htmlFor="type">Type</label>
            <select id="type" value={type} onChange={update(setType)}>
              <option value="all">All types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[t] ?? t}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="scope">Scope</label>
            <select id="scope" value={scope} onChange={update(setScope)}>
              <option value="all">All scopes</option>
              {scopes.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sort">Sort</label>
            <select id="sort" value={sort} onChange={update(setSort)}>
              <option value="recommended">Recommended</option>
              <option value="deadline">Deadline soonest</option>
              <option value="title">Title A–Z</option>
            </select>
          </div>
          <label className="controls-check">
            <input
              type="checkbox"
              checked={hidePassed}
              onChange={(e) => {
                setHidePassed(e.target.checked);
                setVisible(INITIAL_LIMIT);
              }}
            />
            Hide passed deadlines
          </label>
        </div>

        <div className="results-bar">
          <span>
            Showing <strong>{shown.length}</strong> of <strong>{filtered.length}</strong>{" "}
            {filtered.length === 1 ? "listing" : "listings"}
            {filtered.length !== opportunities.length ? ` (${opportunities.length} total)` : ""}
          </span>
          {hasFilters && (
            <button type="button" className="btn btn-sm" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <p>No listings match those filters.</p>
            <button type="button" className="btn btn-sm" onClick={clearFilters}>
              Reset search
            </button>
          </div>
        ) : (
          <div className="grid">
            {shown.map((o) => {
              const state = deadlineState(o);
              return (
                <article key={o.id} className="card">
                  <div className="badges">
                    <span className="badge badge-type">{TYPE_LABELS[o.type] ?? o.type}</span>
                    <span className="badge badge-scope">{scopeLabel(o)}</span>
                  </div>
                  <h2>
                    <Link href={`/opportunity/${o.id}/`}>{o.title}</Link>
                  </h2>
                  <p className="card-org">{o.organization || "Organization not listed"}</p>
                  <p className="card-desc">{o.description}</p>
                  <div className="card-meta">
                    <span className="meta-item" title={deadlineStateLabel(state, o)}>
                      <span className={`dot dot-${state}`} aria-hidden="true" />
                      <strong>{o.deadline ? formatDate(o.deadline) : o.rolling ? "Rolling" : "Deadline unknown"}</strong>
                    </span>
                    {o.funding_amount && (
                      <span className="meta-item">
                        <strong>{o.funding_amount}</strong>
                      </span>
                    )}
                    <a
                      className="meta-item"
                      href={o.application_link}
                      target="_blank"
                      rel="noreferrer noopener"
                      title={linkLabel(o)}
                    >
                      Apply ↗
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {visible < filtered.length && (
          <div style={{ textAlign: "center", marginTop: 22 }}>
            <button type="button" className="btn" onClick={() => setVisible((v) => v + INITIAL_LIMIT)}>
              Show more ({filtered.length - visible} remaining)
            </button>
          </div>
        )}
      </section>
    </>
  );
}
