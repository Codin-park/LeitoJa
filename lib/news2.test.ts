import { describe, expect, it } from "vitest";
import { computeNews2, scoreHeartRate, scoreRespRate, scoreSpo2, scoreSystolic, scoreTemperature } from "./news2";

describe("NEWS2 — limites de cada parâmetro (RCP 2017)", () => {
  it("frequência respiratória", () => {
    expect([8, 9, 11, 12, 20, 21, 24, 25].map(scoreRespRate)).toEqual([3, 1, 1, 0, 0, 2, 2, 3]);
  });
  it("SpO2 escala 1", () => {
    expect([91, 92, 93, 94, 95, 96].map(scoreSpo2)).toEqual([3, 2, 2, 1, 1, 0]);
  });
  it("PA sistólica", () => {
    expect([90, 91, 100, 101, 110, 111, 219, 220].map(scoreSystolic)).toEqual([3, 2, 2, 1, 1, 0, 0, 3]);
  });
  it("frequência cardíaca", () => {
    expect([40, 41, 50, 51, 90, 91, 110, 111, 130, 131].map(scoreHeartRate)).toEqual([3, 1, 1, 0, 0, 1, 1, 2, 2, 3]);
  });
  it("temperatura", () => {
    expect([35.0, 35.1, 36.0, 36.1, 38.0, 38.1, 39.0, 39.1].map(scoreTemperature)).toEqual([3, 1, 1, 0, 0, 1, 1, 2]);
  });
});

describe("NEWS2 — total e faixa", () => {
  it("paciente normal = 0, baixo", () => {
    const r = computeNews2({ respRate: 16, spo2: 98, onOxygen: false, systolic: 120, heartRate: 75, consciousness: "A", temperature: 36.8 });
    expect(r.score).toBe(0);
    expect(r.band).toBe("baixo");
  });
  it("parâmetro isolado vermelho (3) → médio mesmo com total baixo", () => {
    const r = computeNews2({ respRate: 16, spo2: 98, onOxygen: false, systolic: 120, heartRate: 75, consciousness: "C", temperature: 36.8 });
    expect(r.score).toBe(3);
    expect(r.band).toBe("medio");
  });
  it("sepse grave → alto", () => {
    // FR 28 (3) + SpO2 89 (3) + O2 (2) + PAS 88 (3) + FC 128 (2) + C (3) + T 39,1 (2) = 18
    const r = computeNews2({ respRate: 28, spo2: 89, onOxygen: true, systolic: 88, heartRate: 128, consciousness: "C", temperature: 39.1 });
    expect(r.score).toBe(18);
    expect(r.band).toBe("alto");
  });
  it("total 5 → médio", () => {
    // FR 22 (2) + SpO2 94 (1) + FC 105 (1) + T 38,5 (1) = 5
    const r = computeNews2({ respRate: 22, spo2: 94, onOxygen: false, systolic: 130, heartRate: 105, consciousness: "A", temperature: 38.5 });
    expect(r.score).toBe(5);
    expect(r.band).toBe("medio");
  });
});
