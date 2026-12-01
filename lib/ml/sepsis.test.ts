import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { predict } from "./sepsis";
import expected from "./sepsis.expected.json";

describe("modelo de sepse em TypeScript", () => {
  it("bate com a travessia de referência em Python", () => {
    for (const c of expected as { x: (number | null)[]; p: number }[]) {
      expect(predict(c.x.map((v) => (v === null ? NaN : v)))).toBeCloseTo(c.p, 6);
    }
  });
  it("paciente grave tem risco maior que paciente estável", () => {
    const [grave, estavel] = expected as { p: number }[];
    expect(grave.p).toBeGreaterThan(estavel.p);
  });
});
