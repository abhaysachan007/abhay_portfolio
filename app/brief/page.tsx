import type { Metadata } from "next";
import Link from "next/link";
import PrintButton from "@/components/PrintButton";
import {
  honors,
  mainArc,
  profile,
  projects,
  sideQuests,
  skills,
  timeline,
} from "@/lib/data";
import "../doc.css";

export const metadata: Metadata = {
  title: "Abhay Sachan — Brief (one page)",
  description: profile.headline,
  alternates: { canonical: "/brief" },
};

export default function Brief() {
  return (
    <div className="doc">
      <a href="#brief" className="skip">
        Skip to the brief
      </a>
      <div className="doc-bar">
        <Link href="/" className="doc-back cond">
          ← Watch the film
        </Link>
        <div className="doc-actions">
          <a className="btn btn-ghost" href={`mailto:${profile.email}`}>
            Email Abhay
          </a>
          <PrintButton />
        </div>
      </div>

      <main id="brief" className="doc-sheet">
        <p className="doc-kicker">The brief · read in 30 seconds</p>
        <h1 className="doc-title">{profile.name}</h1>
        <p className="doc-lede">
          {profile.role}. {profile.headline}
        </p>
        <ul className="doc-meta">
          <li>{profile.location}</li>
          <li>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
          </li>
          {profile.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} rel="noreferrer">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <section className="doc-sec" aria-labelledby="b-num">
          <h2 id="b-num" className="doc-h">
            Headline numbers
          </h2>
          <dl className="doc-stats">
            {mainArc.stats.map((s) => (
              <div key={s.label} className="doc-stat">
                <dt>{s.label}</dt>
                <dd>
                  {s.value.toFixed(s.decimals)}
                  {s.suffix}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="doc-sec" aria-labelledby="b-sum">
          <h2 id="b-sum" className="doc-h">
            Summary
          </h2>
          <p className="doc-item">{profile.summary}</p>
          <p className="doc-item">{profile.goal}</p>
        </section>

        <section className="doc-sec" aria-labelledby="b-proj">
          <h2 id="b-proj" className="doc-h">
            Projects
          </h2>
          {projects.map((p) => (
            <article key={p.id} className="doc-item">
              <div className="doc-item-head">
                <h3>
                  <Link href={`/case/${p.id}`}>{p.title}</Link>
                </h3>
                <span className="doc-when">{p.status}</span>
              </div>
              <p>{p.summary}</p>
              <ul>
                {p.result.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section className="doc-sec" aria-labelledby="b-side">
          <h2 id="b-side" className="doc-h">
            Other builds
          </h2>
          {sideQuests.map((s) => (
            <div key={s.title} className="doc-item">
              <div className="doc-item-head">
                <h3>{s.title}</h3>
                <span className="doc-when">{s.kicker}</span>
              </div>
              <p>{s.text}</p>
            </div>
          ))}
        </section>

        <section className="doc-sec" aria-labelledby="b-hon">
          <h2 id="b-hon" className="doc-h">
            Honours
          </h2>
          {honors.map((h) => (
            <div key={h.title} className="doc-item">
              <div className="doc-item-head">
                <h3>{h.title}</h3>
                <span className="doc-when">{h.when}</span>
              </div>
              <p>{h.note}</p>
            </div>
          ))}
        </section>

        <section className="doc-sec" aria-labelledby="b-skill">
          <h2 id="b-skill" className="doc-h">
            Skills
          </h2>
          <dl className="doc-skills">
            {skills.map((s) => (
              <div key={s.key}>
                <dt>{s.key}</dt>
                <dd>{s.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="doc-sec" aria-labelledby="b-rec">
          <h2 id="b-rec" className="doc-h">
            Education, leadership, certifications
          </h2>
          {timeline.map((t) => (
            <div key={t.title} className="doc-item">
              <div className="doc-item-head">
                <h3>{t.title}</h3>
                <span className="doc-when">{t.when}</span>
              </div>
              <p>
                {t.place}. {t.note}
              </p>
            </div>
          ))}
        </section>
      </main>
      <p className="doc-foot">
        Prefer the cinematic cut? <Link href="/">Watch the film</Link>.
      </p>
    </div>
  );
}
