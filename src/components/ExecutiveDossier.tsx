import { ArrowUpRight, FileText, MessageSquare } from "lucide-react";
import {
  CANDIDATE_PROFILE,
  EDUCATION_ENTRIES,
  EXPERIENCE_ENTRIES,
  type DossierEntry,
} from "../data/dossier";

interface ExecutiveDossierProps {
  onAskWorry: (prompt: string) => void;
}

function DossierRow({
  entry,
  onAskWorry,
}: {
  entry: DossierEntry;
  onAskWorry: (prompt: string) => void;
}) {
  return (
    <article className="py-6 border-t border-[#E5DFD3] grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start">
      <div className="md:col-span-3">
        <p className="text-xs font-medium tracking-wide text-[#57534E] tabular-nums">
          {entry.period}
        </p>
        <p className="text-xs text-[#78716C] mt-1">{entry.location}</p>
      </div>

      <div className="md:col-span-7 space-y-2">
        <div>
          <h4 className="font-serif text-xl font-medium text-[#1C1917] leading-snug">
            {entry.role}
          </h4>
          <p className="text-sm font-medium text-[#1E3A5F] mt-0.5">
            {entry.organization}
          </p>
        </div>
        <p className="text-sm text-[#57534E] leading-relaxed">{entry.summary}</p>
        <ul className="space-y-1 pt-1">
          {entry.highlights.map((item) => (
            <li
              key={item}
              className="text-xs text-[#57534E] flex items-start gap-2 leading-relaxed"
            >
              <span aria-hidden="true" className="text-[#1E3A5F] mt-0.5">
                ·
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="md:col-span-2 flex md:justify-end">
        <button
          type="button"
          onClick={() => onAskWorry(entry.prompt)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E3A5F] bg-[#F3EFE6] hover:bg-[#EAE3D5] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ask Worry</span>
        </button>
      </div>
    </article>
  );
}

export function ExecutiveDossier({ onAskWorry }: ExecutiveDossierProps) {
  return (
    <section
      id="dossier"
      className="py-16 sm:py-20 border-t border-[#E5DFD3]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-[#57534E] mb-3">
            <span>Executive Dossier</span>
            <span aria-hidden="true">·</span>
            <span>{CANDIDATE_PROFILE.location}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Born {CANDIDATE_PROFILE.birthDate}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] tracking-tight text-balance">
            {CANDIDATE_PROFILE.fullName}
          </h2>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 leading-relaxed">
            {CANDIDATE_PROFILE.headline}. Worry is briefed on every academic milestone,
            international exchange, and commercial engagement below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={CANDIDATE_PROFILE.cvUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Original CV (PDF)</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Contact & Key Competencies Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-6 px-6 bg-[#F3EFE6]/70 border border-[#E5DFD3] rounded-xl mb-12">
        <div>
          <p className="text-xs font-medium text-[#78716C]">Direct Contact</p>
          <p className="text-sm font-medium text-[#1C1917] mt-1">
            {CANDIDATE_PROFILE.email}
          </p>
          <p className="text-xs text-[#57534E] mt-0.5 tabular-nums">
            {CANDIDATE_PROFILE.phone}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-[#78716C]">Commercial Stack</p>
          <p className="text-sm text-[#1C1917] mt-1 leading-relaxed">
            {CANDIDATE_PROFILE.tools.join(" · ")}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-[#78716C]">CV Language Proficiencies</p>
          <p className="text-sm text-[#1C1917] mt-1 leading-relaxed">
            {CANDIDATE_PROFILE.cvLanguages
              .map((l) => `${l.language} (${l.level.split(" · ")[0]})`)
              .join(" · ")}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-[#78716C]">Core Strengths & Interests</p>
          <p className="text-sm text-[#1C1917] mt-1 leading-relaxed">
            Negotiation · Prospecting · {CANDIDATE_PROFILE.interests.slice(0, 3).join(" · ")}
          </p>
        </div>
      </div>

      {/* Professional Experience */}
      <div className="mb-14">
        <div className="flex items-baseline justify-between mb-4">
          <h3 className="font-serif text-2xl font-medium text-[#1C1917]">
            01. Professional Experience
          </h3>
          <span className="text-xs text-[#78716C] tabular-nums">
            {EXPERIENCE_ENTRIES.length} engagements
          </span>
        </div>
        <div className="border-b border-[#E5DFD3]">
          {EXPERIENCE_ENTRIES.map((entry) => (
            <DossierRow key={entry.id} entry={entry} onAskWorry={onAskWorry} />
          ))}
        </div>
      </div>

      {/* Education */}
      <div>
        <div className="flex items-baseline justify-between mb-4">
          <h3 className="font-serif text-2xl font-medium text-[#1C1917]">
            02. Academic Background
          </h3>
          <span className="text-xs text-[#78716C] tabular-nums">
            {EDUCATION_ENTRIES.length} institutions
          </span>
        </div>
        <div className="border-b border-[#E5DFD3]">
          {EDUCATION_ENTRIES.map((entry) => (
            <DossierRow key={entry.id} entry={entry} onAskWorry={onAskWorry} />
          ))}
        </div>
      </div>
    </section>
  );
}
