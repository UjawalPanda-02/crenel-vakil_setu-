import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  FolderOpen,
  ShieldCheck,
  Languages,
  Link2,
} from "lucide-react";
import { Tour } from "@/components/tour";
import { PilotLink } from "@/components/shared";
import { steps } from "@/components/steps";

const principles = [
  {
    icon: FolderOpen,
    title: "One case workspace",
    detail: "Files, notes and briefs",
  },
  {
    icon: Link2,
    title: "Source-linked facts",
    detail: "Every citation in reach",
  },
  {
    icon: Languages,
    title: "Bilingual by design",
    detail: (
      <>
        English and <span lang="te">తెలుగు</span>
      </>
    ),
  },
  { icon: ShieldCheck, title: "Privacy first", detail: "Matter-level access" },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <Image
          unoptimized
          src="/court.webp"
          width={1536}
          height={1024}
          alt=""
          className="court"
          preload
        />
        <div className="wrap">
          <div className="eyebrow">Private pilot for Indian advocates</div>
          <h1>
            Every case,
            <br />
            <em>in context.</em>
          </h1>
          <p>
            Bring case files, evidence and hearing preparation together in one
            connected workspace for Indian advocates.
          </p>
          <div className="cta">
            <PilotLink />
            <Tour />
          </div>
        </div>
      </section>
      <section className="principles" aria-label="Pilot design priorities">
        <div className="wrap">
          {principles.map(({ icon: Icon, title, detail }) => (
            <div key={title}>
              <Icon size={34} strokeWidth={1.45} aria-hidden />
              <div>
                <strong>{title}</strong>
                <span>{detail}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap explore">
        <span className="eyebrow">Inside the private pilot</span>
        <h2>From the first file to the next hearing.</h2>
        <p>
          Explore the workflow we’re designing for advocates and chambers in
          Andhra Pradesh.
        </p>
        <div className="cards">
          {steps.map(({ title, id, icon: Icon, heading }) => (
            <Link key={id} href={"/workflow#" + id}>
              <Icon size={30} strokeWidth={1.5} />
              <ArrowUpRight className="corner" size={21} />
              <h3>{title}</h3>
              <span>{heading}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
