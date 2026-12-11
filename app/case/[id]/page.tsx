import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { profile, projects } from "@/lib/data";
import "../../doc.css";

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/case/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = projects.find((x) => x.id === id);
  if (!p) return {};
  return {
    title: `${p.title} — ${profile.name}`,
    description: p.summary,
    alternates: { canonical: `/case/${p.id}` },
    openGraph: { title: p.title, description: p.summary, type: "article" },
  };
}

export default async function CasePage({ params }: PageProps<"/case/[id]">) {
  const { id } = await params;
  const i = projects.findIndex((x) => x.id === id);
  if (i < 0) notFound();
  const p = projects[i];
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];

  return (
    <div className="doc">
      <a href="#case" className="skip">
        Skip to the case file
      </a>
      <div className="doc-bar">
        <Link href="/#operations" className="doc-back cond">
          ← Back to the operations
        </Link>
        <div className="doc-actions">
          <Link className="btn btn-ghost" href="/brief">
            One-page brief
          </Link>
          <a className="btn" href={`mailto:${profile.email}`}>
            Make an offer
          </a>
        </div>
      </div>

      <main id="case" className="doc-sheet">
        <span className="doc-stamp" aria-hidden="true">
          {p.status}
        </span>
        <p className="doc-kicker">
          Case file {String(i + 1).padStart(2, "0")} · {p.kicker}
        </p>
        <h1 className="doc-title">{p.title}</h1>
        <p className="doc-lede">{p.summary}</p>

        <section className="doc-sec" aria-labelledby="c-prob">
          <h2 id="c-prob" className="doc-h">
            The problem
          </h2>
          <p className="doc-item">{p.problem}</p>
        </section>
        <section className="doc-sec" aria-labelledby="c-appr">
          <h2 id="c-appr" className="doc-h">
            The approach
          </h2>
          <ul className="doc-item">
            {p.approach.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>
        <section className="doc-sec" aria-labelledby="c-res">
          <h2 id="c-res" className="doc-h">
            The result
          </h2>
          <ul className="doc-item">
            {p.result.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>
        <section className="doc-sec" aria-labelledby="c-role">
          <h2 id="c-role" className="doc-h">
            Role and kit
          </h2>
          <p className="doc-item">{p.role}</p>
          <p className="doc-item">{p.stack.join(" · ")}</p>
          {p.link && (
            <p className="doc-item">
              <a href={p.link.href} rel="noreferrer">
                {p.link.label} ↗
              </a>
            </p>
          )}
        </section>
      </main>
      <nav
        className="doc-bar"
        aria-label="Other case files"
        style={{ marginTop: 16 }}
      >
        <Link href={`/case/${prev.id}`} className="doc-back cond">
          ← {prev.title.split(" — ")[0]}
        </Link>
        <Link href={`/case/${next.id}`} className="doc-back cond">
          {next.title.split(" — ")[0]} →
        </Link>
      </nav>
    </div>
  );
}
