import { describe, expect, it } from "vitest";
import { RULES, RULES_MOTTO } from "./rules";

describe("Regelwerk", () => {
  it("ist lückenlos von § 1 an durchnummeriert", () => {
    expect(RULES.map((r) => r.paragraph)).toEqual(RULES.map((_, i) => i + 1));
  });

  it("endet mit der Allgemeinen Gültigkeit", () => {
    expect(RULES.at(-1)?.title).toBe("Allgemeine Gültigkeit");
  });

  it("enthält die Kernregeln", () => {
    const titles = RULES.map((r) => r.title);
    for (const t of ["Die AAA-Pflicht", "Das Warm-ARAM", "Die 18-Uhr-Regel", "Neue Spieler in der Lobby", "Die AAA-Session"])
      expect(titles).toContain(t);
  });

  it("jede Regel hat Text", () => {
    for (const r of RULES) expect(r.body.join("").length).toBeGreaterThan(10);
    expect(RULES_MOTTO).toBeTruthy();
  });
});
