import BurningFile from "@/components/BurningFile";
import CardDeck from "@/components/CardDeck";
import CaseDialog from "@/components/CaseDialog";
import CaseMap from "@/components/CaseMap";
import CommandPalette from "@/components/CommandPalette";
import Cursor from "@/components/Cursor";
import DominoFall from "@/components/DominoFall";
import DotSignature from "@/components/DotSignature";
import EasterEgg from "@/components/EasterEgg";
import EvidenceLab from "@/components/EvidenceLab";
import EvidenceWall from "@/components/EvidenceWall";
import FilmReel from "@/components/FilmReel";
import GetawayDrive from "@/components/GetawayDrive";
import Hud from "@/components/Hud";
import Interrogation from "@/components/Interrogation";
import InterrogationLamp from "@/components/InterrogationLamp";
import LaserHeist from "@/components/LaserHeist";
import LiveWire from "@/components/LiveWire";
import MoneyStorm from "@/components/MoneyStorm";
import MotionRoot from "@/components/MotionRoot";
import Nav from "@/components/Nav";
import NightExpress from "@/components/NightExpress";
import NightFlight from "@/components/NightFlight";
import Preloader from "@/components/Preloader";
import RainGlass from "@/components/RainGlass";
import SceneCanvas from "@/components/SceneCanvas";
import ShatteredGlass from "@/components/ShatteredGlass";
import SniperShot from "@/components/SniperShot";
import VaultDoor from "@/components/VaultDoor";
import WaxSeal from "@/components/WaxSeal";
import {
  chapters,
  credits,
  honors,
  mainArc,
  manifesto,
  marquee,
  pillars,
  profile,
  projects,
  recordStrip,
  sideQuests,
  timeline,
} from "@/lib/data";

const ch = Object.fromEntries(chapters.map((c) => [c.id, c]));

function ChapterCard({ id }: { id: string }) {
  const c = ch[id];
  return (
    <header className="chapter-card" data-chapter>
      <p className="chapter-num cond">
        <span className="chapter-rule" aria-hidden="true" />
        {id === "contact" ? "Finale" : `Chapter ${c.num}`}
      </p>
      <h2 className="chapter-title">{c.title}</h2>
      <p className="chapter-sub">{c.sub}</p>
    </header>
  );
}

function Count({ value, decimals }: { value: number; decimals: number }) {
  return (
    <span data-count={value} data-decimals={decimals}>
      {value.toLocaleString("en-US", { minimumFractionDigits: decimals })}
    </span>
  );
}

function Band({ reverse }: { reverse?: boolean }) {
  const items = reverse ? [...marquee].reverse() : marquee;
  const row = [...items, ...items];
  return (
    <div className={`band${reverse ? " band-rev" : ""}`} aria-hidden="true">
      <div className="band-track">
        {[0, 1].map((copy) =>
          row.map((w, i) => (
            <span key={`${copy}-${i}-${w}`} className="band-item">
              {w}
            </span>
          )),
        )}
      </div>
    </div>
  );
}

function OpenFile({ id, title }: { id: string; title: string }) {
  return (
    <button type="button" className="case-open cond" data-case-id={id}>
      Open the file <span className="sr-only">: {title}</span>
      <span aria-hidden="true">→</span>
    </button>
  );
}

const manifestoWords = manifesto
  .split(" ")
  .map((w, i) => ({ w, id: `${i}-${w}` }));
const [lus, neoscan, ...operations] = projects;
const LINEUP = [7, 6, 5, 4];

export default function Home() {
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Preloader />
      <SceneCanvas />
      <div className="grain" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="leak" aria-hidden="true" />
      <div className="letterbox" aria-hidden="true">
        <span className="lb lb-top" />
        <span className="lb lb-bot" />
      </div>
      <Cursor />
      <Nav />
      <Hud />
      <CaseMap />
      <div className="progress" aria-hidden="true">
        <div className="progress-bar" />
      </div>

      <main id="main">
        {/* cold open — name slam over a line-up height chart */}
        <section
          id="top"
          className="ch hero-wrap"
          data-scene
          aria-labelledby="hero-title"
        >
          <div className="stage hero">
            <div className="lineup" aria-hidden="true">
              {LINEUP.map((ft) => (
                <span key={ft} className="lineup-row">
                  <span className="lineup-ft cond">{ft} ft</span>
                </span>
              ))}
            </div>
            <div className="wrap hero-inner">
              <p className="hero-kicker cond" data-hero-fade>
                Episode 01 <span className="dot" aria-hidden="true" /> The Firm
              </p>
              <h1 id="hero-title" className="hero-name">
                <span className="hero-line">
                  <span className="hero-word">Abhay</span>
                </span>
                <span className="hero-line">
                  <span className="hero-word hero-word-b">Sachan</span>
                </span>
                <span className="sr-only"> — {profile.role}</span>
              </h1>
              <p className="caption-card" data-hero-caption>
                <span className="caption-name">
                  Abhay &ldquo;{profile.tag.split("//")[0].toLowerCase()}&rdquo;
                  Sachan
                </span>
                <span className="caption-row">
                  <span className="cond">Occupation</span> {profile.role}
                </span>
                <span className="caption-row">
                  <span className="cond">Known for</span> {profile.knownFor}
                </span>
                <span className="caption-row">
                  <span className="cond">Last seen</span> {profile.location}
                </span>
              </p>
              <div className="hero-foot">
                <p className="hero-fact" data-hero-fade>
                  {profile.headline}
                </p>
                <div className="hero-ctas" data-hero-fade>
                  <a href="#job" className="btn">
                    Open the case file
                  </a>
                  <a href={`mailto:${profile.email}`} className="btn btn-ghost">
                    Make me an offer
                  </a>
                </div>
              </div>
              <dl className="record-strip" data-hero-fade>
                {recordStrip.map((s) => (
                  <div key={s.label} className="rs-item">
                    <dt className="rs-label cond">{s.label}</dt>
                    <dd className="rs-value">
                      <Count value={s.value} decimals={s.decimals} />
                      {s.suffix}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="scroll-cue cond" aria-hidden="true">
              Scroll <span className="scroll-cue-line" />
            </p>
          </div>
        </section>

        {/* chapter I — the man */}
        <section id="man" className="ch section rule opaque" data-hud>
          <InterrogationLamp>
            <ChapterCard id="man" />
          </InterrogationLamp>
          <div className="wrap">
            <div className="man-grid">
              <p className="man-summary">{profile.summary}</p>
              <p className="man-goal tw">{profile.goal}</p>
            </div>
            <p className="manifesto">
              {manifestoWords.map(({ w, id }) => (
                <span key={id} className="mword">
                  {w}{" "}
                </span>
              ))}
            </p>
            <ol className="house-rules">
              {pillars.map((p, i) => (
                <li key={p.title} className="house-rule">
                  <span className="rule-num cond">House rule 0{i + 1}</span>
                  <h3 className="h3">{p.title}</h3>
                  <p>{p.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* chapter II — the big job: a dossier opens */}
        <section id="job" className="ch job-wrap" data-hud>
          <LaserHeist>
            <ChapterCard id="job" />
          </LaserHeist>
          <div className="job-pin" data-scene>
            <div className="stage job">
              <div className="wrap job-inner">
                <div className="dossier">
                  <div className="dossier-cover" aria-hidden="true">
                    <span className="dossier-tab cond">Case file 01</span>
                    <span className="dossier-cover-title">{lus.title}</span>
                    <span className="stamp stamp-cover">Confidential</span>
                  </div>
                  <article className="dossier-page">
                    <p className="dossier-meta tw">
                      Status: {lus.status} · {lus.kicker}
                    </p>
                    <h3 className="dossier-title">{lus.title}</h3>
                    <ul className="dossier-lines">
                      {lus.result.map((pt) => (
                        <li key={pt} className="redact-line tw">
                          <span className="redact-text">{pt}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="chips">
                      {lus.stack.map((s) => (
                        <span key={s} className="chip">
                          {s}
                        </span>
                      ))}
                    </div>
                    <OpenFile id={lus.id} title={lus.title} />
                    <span className="stamp stamp-verified" aria-hidden="true">
                      Verified
                    </span>
                  </article>
                  <div className="ledger">
                    <p className="ledger-head cond">The ledger</p>
                    {mainArc.stats.map((s) => (
                      <div key={s.label} className="ledger-row">
                        <span className="ledger-label tw">{s.label}</span>
                        <span className="ledger-value">
                          <Count value={s.value} decimals={s.decimals} />
                          {s.suffix}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <EvidenceLab />
          <div className="wrap job-next" data-scene>
            <article className="case case-wide">
              <span className="pin" aria-hidden="true" />
              <div className="case-head">
                <span className="case-num cond">Case file 02</span>
                <span className="stamp stamp-small">{neoscan.status}</span>
              </div>
              <p className="case-kicker cond">{neoscan.kicker}</p>
              <h3 className="case-title">{neoscan.title}</h3>
              <p className="case-summary">{neoscan.summary}</p>
              <ul className="case-points">
                {neoscan.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <div className="chips">
                {neoscan.stack.map((s) => (
                  <span key={s} className="chip">
                    {s}
                  </span>
                ))}
              </div>
              <OpenFile id={neoscan.id} title={neoscan.title} />
            </article>
          </div>
        </section>

        {/* chapter III — operations: horizontal evidence board */}
        <section id="operations" className="ch ops-wrap" data-scene data-hud>
          <BurningFile>
            <ChapterCard id="operations" />
          </BurningFile>
          <div className="ops">
            <div className="board">
              <svg className="board-string" aria-hidden="true">
                <path className="board-string-path" />
              </svg>
              <div className="board-track">
                {operations.map((p, i) => (
                  <article key={p.id} className="case" data-case>
                    <span className="pin" aria-hidden="true" />
                    <div className="case-head">
                      <span className="case-num cond">Case file 0{i + 3}</span>
                      <span className="stamp stamp-small">{p.status}</span>
                    </div>
                    <p className="case-kicker cond">{p.kicker}</p>
                    <h3 className="case-title">{p.title}</h3>
                    <p className="case-summary">{p.summary}</p>
                    <ul className="case-points">
                      {p.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                    <div className="chips">
                      {p.stack.map((s) => (
                        <span key={s} className="chip">
                          {s}
                        </span>
                      ))}
                    </div>
                    <OpenFile id={p.id} title={p.title} />
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <NightFlight />

        <EvidenceWall />

        <SniperShot />
        <ShatteredGlass />

        {/* chapter IV — the headlines: proof straight after the work */}
        <section
          id="headlines"
          className="ch headlines-wrap"
          data-scene
          data-hud
          data-land="0.16"
        >
          <div className="stage headlines">
            <div className="wrap headlines-inner">
              <ChapterCard id="headlines" />
              <div className="papers">
                {honors.map((h) => (
                  <article key={h.title} className="paper">
                    <header className="paper-mast">
                      <span className="paper-rule cond">Special edition</span>
                      <span className="paper-name">The Sachan Gazette</span>
                      <span className="paper-rule cond">{h.when}</span>
                    </header>
                    <h3 className="paper-headline">{h.title}</h3>
                    <p className="paper-deck">{h.note}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="bands opaque">
          <Band />
          <Band reverse />
        </div>

        {/* chapter V — the arsenal: a deck of cards */}
        <section id="arsenal" className="ch section arsenal opaque" data-hud>
          <GetawayDrive>
            <ChapterCard id="arsenal" />
          </GetawayDrive>
          <div className="wrap">
            <CardDeck />
          </div>
        </section>

        {/* chapter VI — the fronts */}
        <section id="fronts" className="ch section fronts-wrap opaque" data-hud>
          <RainGlass>
            <ChapterCard id="fronts" />
          </RainGlass>
          <div className="wrap">
            <div className="fronts">
              {sideQuests.map((q, i) => (
                <article key={q.title} className="front">
                  <span className="front-num cond">
                    No. {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="front-kicker cond">{q.kicker}</p>
                  <h3 className="front-title">{q.title}</h3>
                  <p className="front-text">{q.text}</p>
                </article>
              ))}
              <a
                className="front front-cta"
                href="https://github.com/abhaysachan007"
                target="_blank"
                rel="noreferrer"
              >
                <span className="front-num cond">No. ∞</span>
                <h3 className="front-title">Every public repo is on GitHub</h3>
                <span className="cond">github.com/abhaysachan007 ↗</span>
              </a>
            </div>
            <LiveWire />
          </div>
        </section>

        {/* chapter VII — the record: rap-sheet timeline */}
        <section id="record" className="ch section record-wrap opaque" data-hud>
          <NightExpress>
            <ChapterCard id="record" />
          </NightExpress>
          <div className="wrap">
            <div className="timeline">
              <svg className="tl-line" aria-hidden="true">
                <path className="tl-line-path" />
              </svg>
              <ol className="tl-list">
                {timeline.map((t) => (
                  <li key={t.title} className={`tl-item tl-${t.kind}`}>
                    <span className="tl-dot" aria-hidden="true" />
                    <p className="tl-when tw">{t.when}</p>
                    <div className="tl-card">
                      <h3 className="tl-title">{t.title}</h3>
                      <p className="tl-place">{t.place}</p>
                      {t.note && <p className="tl-note">{t.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <FilmReel />
        </section>

        <DominoFall />

        {/* finale — the offer, then end credits */}
        <section id="contact" className="ch finale-wrap" data-scene data-hud>
          <VaultDoor>
            <div className="flare" aria-hidden="true" />
            <div className="wrap finale-inner">
              <ChapterCard id="contact" />
              <p className="finale-line">
                Hiring for ML where the model has to be right?
              </p>
              <a
                className="finale-email link-draw"
                href={`mailto:${profile.email}`}
              >
                {profile.email}
              </a>
              <div className="socials">
                {profile.links.map((l) => (
                  <a
                    key={l.label}
                    className="social"
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="cond">{l.label}</span>
                    <strong>{l.handle}</strong>
                  </a>
                ))}
              </div>
              <WaxSeal />
            </div>
          </VaultDoor>
          <MoneyStorm />
          <div className="credits">
            <div className="wrap credits-inner">
              <p className="credits-title">Sachan &amp; Co.</p>
              <DotSignature text="Sachan & Co." />
              <dl className="credits-list">
                {credits.map(([role, name]) => (
                  <div key={role} className="credit">
                    <dt className="cond">{role}</dt>
                    <dd>{name}</dd>
                  </div>
                ))}
              </dl>
              <footer className="footer cond">
                <span>© 2026 {profile.name}</span>
                <span>No models were harmed in the making of this site</span>
              </footer>
            </div>
          </div>
        </section>
      </main>
      <CaseDialog />
      <Interrogation />
      <CommandPalette />
      <EasterEgg />
      <MotionRoot />
    </>
  );
}
