import {
  honors,
  manifesto,
  pillars,
  profile,
  projects,
  sideQuests,
  skills,
  timeline,
} from "@/lib/data";

export type Answer = {
  text: string;
  link?: { href: string; label: string };
};

type Doc = Answer & { keys: Set<string>; title: Set<string> };

const STOP = new Set(
  "a an the is are was were be been do does did what which who whom whose how why when where can could would should will shall may might of in on at to for from by with about into over and or not no yes you your he his him me my i it its this that these those there their they them tell show give any some anything something much many please us we our ok okay hey hi hello".split(
    " ",
  ),
);

const norm = (w: string) =>
  w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;

export const tokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9.+#/ ]+/g, " ")
    .split(/[\s/]+/)
    .map((w) => norm(w.replace(/^\.+|\.+$/g, "")))
    .filter((w) => w.length > 1 && !STOP.has(w));

const doc = (title: string, body: string, extra: string, a: Answer): Doc => ({
  ...a,
  title: new Set(tokens(`${title} ${extra}`)),
  keys: new Set(tokens(`${title} ${body} ${extra}`)),
});

const ALIAS: Record<string, string> = {
  lus: "lung ultrasound neonatal baby infant preterm surfactant research main best flagship accuracy model cnn classifier nicu",
  neoscan:
    "triage multimodal self-supervised ssl fyp final year sncu covid hindi offline explainable",
  therma:
    "thermal ladakh shelter sih smart india hackathon simulation ansys digital twin techforge",
  crypto:
    "blockchain aml crypto forensics hawala money laundering police cyber fraud",
  valiron:
    "compliance library pypi open source package regulation audit cdsco fda",
  adaptiq: "accessibility neurodivergent youtube chrome extension deaf",
  myvrxx:
    "breast pump wearable patent invention medical device hardware mother",
};

const DOCS: Doc[] = [
  ...projects.map((p) =>
    doc(
      p.title,
      `${p.kicker} ${p.summary} ${p.problem} ${p.approach.join(" ")} ${p.stack.join(" ")}`,
      `${ALIAS[p.id] ?? ""} project case`,
      {
        text: `${p.title}. ${p.summary} Result: ${p.result.join("; ")}. Kit: ${p.stack.join(", ")}.`,
        link: { href: `/case/${p.id}`, label: "Open the full case file" },
      },
    ),
  ),
  ...sideQuests.map((s) =>
    doc(s.title, `${s.kicker} ${s.text}`, "side build project", {
      text: `${s.title} (${s.kicker}). ${s.text}`,
    }),
  ),
  doc(
    "awards honours prizes",
    honors.map((h) => `${h.title} ${h.note}`).join(" "),
    "won win wins achievement achievements competition hackathon rank first place medal",
    {
      text: `Seven honours on file. ${honors
        .slice(0, 4)
        .map((h) => `${h.title} (${h.when})`)
        .join(". ")}. Plus three more in Chapter IV.`,
      link: { href: "/#headlines", label: "See the headlines" },
    },
  ),
  doc(
    "skills stack tools",
    skills.map((s) => s.items.join(" ")).join(" "),
    "skill tech technology language framework know experience proficient",
    {
      text: skills
        .slice(0, 5)
        .map((s) => `${s.key}: ${s.items.slice(0, 6).join(", ")}`)
        .join(". ")
        .concat("."),
      link: { href: "/#arsenal", label: "See the arsenal" },
    },
  ),
  ...skills.map((s) =>
    doc(s.key, s.items.join(" "), "skill skills", {
      text: `${s.key}: ${s.items.join(", ")}.`,
    }),
  ),
  ...timeline
    .filter((t) => t.kind === "school")
    .slice(0, 1)
    .map((t) =>
      doc(
        "education degree",
        `${t.title} ${t.place} ${t.note}`,
        "college university study studying cgpa gpa grade marks school btech graduate graduation",
        {
          text: `${t.title}, ${t.place}, ${t.when}. ${t.note}. Earlier: ${timeline
            .filter((x) => x.kind === "school")
            .slice(1)
            .map((x) => `${x.title} (${x.note})`)
            .join(", ")}.`,
          link: { href: "/#record", label: "See the record" },
        },
      ),
    ),
  ...timeline
    .filter((t) => t.kind !== "school")
    .map((t) =>
      doc(
        t.title,
        `${t.place} ${t.note}`,
        t.kind === "lead"
          ? "leadership lead leader club chapter acm events community"
          : "certification certificate course coursera stanford",
        { text: `${t.title}, ${t.place} (${t.when}). ${t.note}` },
      ),
    ),
  doc(
    "contact email reach",
    "",
    "hire hiring offer message mail connect talk call interview linkedin",
    {
      text: `Email ${profile.email}. Also on ${profile.links
        .map((l) => `${l.label} (${l.handle})`)
        .join(", ")}.`,
      link: { href: `mailto:${profile.email}`, label: "Email Abhay" },
    },
  ),
  doc(
    "location based",
    profile.location,
    "live city country india remote relocate relocation timezone where",
    {
      text: `Based in ${profile.location}. ${profile.goal}`,
    },
  ),
  doc(
    "role looking available",
    profile.goal,
    "job position open opportunity seeking hire hiring want internship fulltime work availability",
    {
      text: `${profile.goal} ${profile.headline}`,
      link: { href: `mailto:${profile.email}`, label: "Make him an offer" },
    },
  ),
  doc(
    "about who introduce",
    profile.summary,
    "yourself background bio summary person name abhay sachan",
    { text: profile.summary },
  ),
  doc(
    "why hire strengths",
    pillars.map((p) => `${p.title} ${p.text}`).join(" "),
    "why should strength strong different special unique good value",
    {
      text: `${manifesto} ${pillars.map((p) => `${p.title}: ${p.text}`).join(" ")}`,
    },
  ),
  ...profile.links.map((l) =>
    doc(l.label, l.handle, "profile link account repo code", {
      text: `${l.label}: ${l.handle}.`,
      link: { href: l.href, label: `Open ${l.label}` },
    }),
  ),
];

export const SUGGESTIONS = [
  "What's the main case?",
  "What has he won?",
  "Is he open to roles?",
  "Does he know PyTorch?",
  "What is Valiron?",
  "How do I reach him?",
];

export function interrogate(question: string): Answer {
  const q = tokens(question);
  if (!q.length)
    return { text: "Ask a proper question. The file is right here." };
  const asked = question.toLowerCase();
  if (
    /\b(know|use|used|uses|using|experience|familiar|worked|work with|skilled)\b/.test(
      asked,
    )
  ) {
    for (const s of skills)
      for (const item of s.items) {
        const name = item.replace(/\s*\(.*\)/, "").toLowerCase();
        const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (!new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`).test(asked))
          continue;
        const used = projects.filter((p) =>
          `${p.stack.join(" ")} ${p.approach.join(" ")}`
            .toLowerCase()
            .includes(name),
        );
        return {
          text: `Yes. ${item} is on file under ${s.key}.${
            used.length
              ? ` Used in: ${used.map((p) => p.title.split(" — ")[0]).join(", ")}.`
              : ""
          }`,
          link: used[0] && {
            href: `/case/${used[0].id}`,
            label: "See it in a case file",
          },
        };
      }
  }
  let best: Doc | null = null;
  let top = 0;
  for (const d of DOCS) {
    let s = 0;
    for (const w of q) {
      if (d.title.has(w)) s += 2;
      else if (d.keys.has(w)) s += 1;
    }
    if (s > top) {
      top = s;
      best = d;
    }
  }
  if (!best)
    return {
      text: "No comment. That isn't in the file. Try the projects, the honours, the skills, or how to reach him.",
    };
  return { text: best.text, link: best.link };
}
