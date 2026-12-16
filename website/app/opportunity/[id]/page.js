import { notFound } from "next/navigation";
import {
  TYPE_LABELS,
  deadlineLabel,
  deadlineState,
  deadlineStateLabel,
  googleCalendarUrl,
  isSourceListing,
  linkLabel,
  loadOpportunities,
  scopeLabel,
} from "../../../lib/data";

export const dynamicParams = false;

export function generateStaticParams() {
  return loadOpportunities().map((o) => ({ id: o.id }));
}

function findOpportunity(id) {
  return loadOpportunities().find((o) => o.id === id);
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const o = findOpportunity(id);
  if (!o) return { title: "Opportunity not found" };
  return {
    title: o.title,
    description: (o.description || "").slice(0, 160),
  };
}

export default async function OpportunityPage({ params }) {
  const { id } = await params;
  const o = findOpportunity(id);
  if (!o) notFound();

  const state = deadlineState(o);
  const calendarUrl = googleCalendarUrl(o);
  const sourceListing = isSourceListing(o);

  return (
    <article className="detail">
      <a className="back-link" href="/">
        ← All opportunities
      </a>

      <div className="badges">
        <span className="badge badge-type">{TYPE_LABELS[o.type] ?? o.type}</span>
        <span className="badge badge-scope">{scopeLabel(o)}</span>
        {o.status === "closed" && <span className="badge">Closed</span>}
        {o.status === "upcoming" && <span className="badge">Upcoming</span>}
      </div>

      <h1>{o.title}</h1>
      <p className="detail-org">{o.organization || "Organization not listed"}</p>

      <div className="detail-card">
        <dl className="facts">
          <div>
            <dt>Deadline</dt>
            <dd>
              <span className={`dot dot-${state}`} aria-hidden="true" style={{ marginRight: 6 }} />
              {deadlineLabel(o)}
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{deadlineStateLabel(state, o)}</dd>
          </div>
          <div>
            <dt>Funding</dt>
            <dd>{o.funding_amount || "Not stated"}</dd>
          </div>
          <div>
            <dt>Type</dt>
            <dd>{TYPE_LABELS[o.type] ?? o.type}</dd>
          </div>
          <div>
            <dt>Scope</dt>
            <dd>{scopeLabel(o)}</dd>
          </div>
          <div>
            <dt>Theme</dt>
            <dd>{(o.theme && o.theme.length ? o.theme : ["general"]).join(", ")}</dd>
          </div>
        </dl>

        <div className="detail-actions" style={{ marginTop: 20 }}>
          <a className="btn btn-primary" href={o.application_link} target="_blank" rel="noreferrer noopener">
            {sourceListing ? "Open source listing ↗" : "Open application information ↗"}
          </a>
          {calendarUrl && (
            <a className="btn" href={calendarUrl} target="_blank" rel="noreferrer noopener">
              Add deadline to Google Calendar
            </a>
          )}
        </div>
        {sourceListing && (
          <p className="notice">
            This record comes from a news/feed listing. The application portal has not been verified — confirm
            details with the organizer before applying.
          </p>
        )}
      </div>

      <div className="detail-card">
        <h2 className="section-title">Description</h2>
        <p className="prose">{o.description}</p>
      </div>

      <div className="detail-card">
        <h2 className="section-title">Eligibility</h2>
        {o.eligibility && o.eligibility.length ? (
          <ul className="check-list">
            {o.eligibility.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="prose">Not specified — check the official listing.</p>
        )}
      </div>

      {o.tips && o.tips.length > 0 && (
        <div className="detail-card">
          <h2 className="section-title">Application tips</h2>
          <ul className="tip-list">
            {o.tips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="detail-card">
        <h2 className="section-title">Source</h2>
        <p className="prose">
          <a href={o.source} target="_blank" rel="noreferrer noopener">
            {o.source}
          </a>
        </p>
        <p className="notice">
          {linkLabel(o)}. Always verify deadlines and eligibility on the official portal before relying on
          them. Spotted something outdated?{" "}
          <a
            href="https://github.com/contactwaleedbello/posivio/blob/main/CONTRIBUTING.md"
            target="_blank"
            rel="noreferrer noopener"
          >
            Suggest a fix
          </a>
          .
        </p>
      </div>
    </article>
  );
}
