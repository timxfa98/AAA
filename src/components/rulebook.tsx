import { Cog, Scale, ScrollText } from "lucide-react";
import { RULES, RULES_MOTTO } from "@/lib/rules";

/**
 * Das vollständige Regelwerk. `level` = Überschriftenebene des Titels
 * (1 auf /regeln, 2 auf der Startseite unter dem Hero).
 */
export function Rulebook({ level = 1 }: { level?: 1 | 2 }) {
  // Die letzte Regel („Allgemeine Gültigkeit“) steht als Schlusswort unter allen anderen.
  const general = RULES.at(-1)!;
  const Title = level === 1 ? "h1" : "h2";
  const Section = level === 1 ? "h2" : "h3";
  return (
    <article className="hextech-frame relative overflow-hidden rounded-2xl p-6 sm:p-10">
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-gold-500/10 blur-3xl" />
      <header className="mb-8 text-center">
        <ScrollText className="mx-auto mb-3 size-10 text-gold-400" />
        <Title className="font-display text-3xl font-bold tracking-wide text-gold-gradient sm:text-4xl">
          Das AAA-Regelwerk
        </Title>
        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-ice-300/70">
          Verbindlich für alle Teilnehmer
        </p>
      </header>

      <ol className="space-y-6">
        {RULES.filter((r) => r !== general).map((rule) => (
          <li key={rule.paragraph} id={`p${rule.paragraph}`} className="scroll-mt-28">
            <Section className="font-display text-xl font-semibold text-gold-100">
              <span className="text-gold-400">§ {rule.paragraph}</span> – {rule.title}
            </Section>
            <div className="mt-2 space-y-1.5 text-base leading-relaxed text-ice-100/90">
              {rule.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {rule.list && (
                <ul className="ml-5 list-disc space-y-1 marker:text-gold-400">
                  {rule.list.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              )}
            </div>
            {rule.enforced && (
              <p className="mt-2 inline-flex items-center gap-2 rounded-md border border-hextech-500/40 bg-hextech-400/5 px-2.5 py-1 text-xs text-hextech-300">
                <Cog className="size-3.5" /> Technisch durchgesetzt: {rule.enforced}
              </p>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-8 border-t border-gold-700/50 pt-6">
        <Section className="flex items-center gap-2 font-display text-xl font-semibold text-gold-100">
          <Scale className="size-5 text-gold-400" />
          <span className="text-gold-400">§ {general.paragraph}</span> – {general.title}
        </Section>
        <p className="mt-2 text-base text-ice-100/90">{general.body[0]}</p>
        <p className="mt-8 text-center font-display text-xl font-bold uppercase tracking-[0.25em] text-gold-gradient">
          {RULES_MOTTO}
        </p>
      </div>
    </article>
  );
}
