import type { Metadata, Viewport } from "next";
import {
  Inter_Tight,
  Oswald,
  Playfair_Display,
  Special_Elite,
} from "next/font/google";
import { profile, skills, timeline } from "@/lib/data";
import { siteUrl } from "@/lib/site";
import Analytics from "@/components/Analytics";
import "./globals.css";

const display = Playfair_Display({
  variable: "--font-playfair",
  weight: ["700", "900"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});
const condensed = Oswald({ variable: "--font-oswald", subsets: ["latin"] });
const typewriter = Special_Elite({
  variable: "--font-typewriter",
  weight: "400",
  subsets: ["latin"],
});
const body = Inter_Tight({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Abhay Sachan — AI / ML Engineer",
  alternates: { canonical: "/" },
  twitter: { card: "summary_large_image" },
  keywords: [
    "Abhay Sachan",
    "AI engineer",
    "ML engineer",
    "medical computer vision",
    "lung ultrasound",
    "PyTorch",
    "portfolio",
  ],
  description:
    "Abhay Sachan builds medical computer vision and applied deep learning: a neonatal lung ultrasound classifier at 98.46% test accuracy, NeoScan AI, Valiron and more.",
  openGraph: {
    title: "Abhay Sachan — AI / ML Engineer",
    description:
      "Medical computer vision and applied deep learning, end to end.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#0b0b0a" };

const school = timeline.find((t) => t.kind === "school");
const personLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.role,
  description: profile.summary,
  url: siteUrl,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Dehradun",
    addressCountry: "IN",
  },
  alumniOf: school && {
    "@type": "CollegeOrUniversity",
    name: school.place.split(",")[0],
  },
  knowsAbout: skills.flatMap((s) => s.items).slice(0, 24),
  sameAs: profile.links.map((l) => l.href),
}).replace(/</g, "\\u003c");

const motionPref = `try{var d=document.documentElement,m=localStorage.getItem('motion'),off=m==='off',n=navigator,lite=m!=='on'&&((n.connection&&n.connection.saveData)||(n.deviceMemory&&n.deviceMemory<=2)||(n.hardwareConcurrency&&n.hardwareConcurrency<=2));if(off)d.dataset.motion='off';if(lite)d.dataset.lite='';var c=document.createElement('canvas');if(!off&&!lite&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&(c.getContext('webgl2')||c.getContext('webgl')))d.classList.add('fx')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${condensed.variable} ${typewriter.variable} ${body.variable}`}
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static pre-paint motion preference */}
        <script dangerouslySetInnerHTML={{ __html: motionPref }} />
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD built from local data, "<" escaped
          dangerouslySetInnerHTML={{ __html: personLd }}
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
