import { Scale, ScrollText } from "lucide-react";
import { RULES, RULES_MOTTO } from "@/lib/rules";

/**
 * Das vollständige Regelwerk. `level` = Überschriftenebene des Titels
 * (2 auf der Startseite unter dem Titelbild).
 */
export function Rulebook({ level = 1 }: { level?: 1 | 2 }) {
  // Die letzte Regel („Allgemeine Gültigkeit“) steht als Schlusswort unter allen anderen.
  const general = RULES.at(-1)!;
  const Title = level === 1 ? "h1" : "h2";
  const Section = level === 1 ? "h2" : "h3";
  return (
    <article className="hextech-frame relative overflow-hidden rounded-2xl p-5 sm:p-10">
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-gold-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-24 size-80 rounded-full bg-hextech-400/10 blur-3xl" />
      <header className="relative mb-8 text-center sm:mb-10">
        <ScrollText className="mx-auto mb-3 size-10 text-gold-400" />
        <Title className="font-display text-4xl font-bold tracking-wide text-gold-gradient sm:text-6xl">
          Das AAA-Regelwerk
        </Title>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.35em] text-ice-300/70 sm:text-sm">
          Verbindlich für alle Teilnehmer
        </p>
      </header>

      <ol className="relative grid gap-4 lg:grid-cols-2 lg:gap-5">
        {RULES.filter((r) => r !== general).map((rule) => (
          <li
            key={rule.paragraph}
            id={`p${rule.paragraph}`}
            // bei ungerader Anzahl füllt die letzte Kachel die ganze Zeile
            className="scroll-mt-28 rounded-xl border border-abyss-600/70 bg-abyss-900/55 p-5 transition-colors hover:border-gold-700/80 sm:p-6 lg:odd:last:col-span-2"
          >
            <Section className="font-display text-xl font-semibold text-gold-100 sm:text-2xl">
              <span className="text-gold-400">§ {rule.paragraph}</span> – {rule.title}
            </Section>
            <div className="mt-2 space-y-1.5 text-base leading-relaxed text-ice-100/90 sm:text-lg">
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
          </li>
        ))}
      </ol>

      <div className="relative mt-8 border-t border-gold-700/50 pt-6 text-center sm:mt-10 sm:pt-8">
        <Section className="flex items-center justify-center gap-2 font-display text-xl font-semibold text-gold-100 sm:text-2xl">
          <Scale className="size-5 text-gold-400" />
          <span className="text-gold-400">§ {general.paragraph}</span> – {general.title}
        </Section>
        <p className="mx-auto mt-2 max-w-3xl text-base text-ice-100/90 sm:text-lg">{general.body[0]}</p>
        <p className="mt-8 text-center font-display text-2xl font-bold uppercase tracking-[0.25em] text-gold-gradient sm:text-4xl">
          {RULES_MOTTO}
        </p>
      </div>
    </article>
  );
}
