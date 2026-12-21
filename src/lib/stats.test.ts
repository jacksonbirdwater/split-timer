import { describe, expect, it } from "vitest";
import { averageOf, bestAverage, currentAverage, histogram, mean, pbIndices, rollingAverage, stdDev, trimCount, trimmedIndices } from "./stats";
import { effectiveTime, formatTime, parseTimeInput } from "./time";

const D = Infinity;

describe("trimCount", () => {
  it("follows WCA/5% trimming", () => {
    expect(trimCount(3)).toBe(0);
    expect(trimCount(5)).toBe(1);
    expect(trimCount(12)).toBe(1);
    expect(trimCount(50)).toBe(3);
    expect(trimCount(100)).toBe(5);
  });
});

describe("averageOf", () => {
  it("computes an Ao5 dropping best and worst", () => {
    expect(averageOf([10000, 12000, 11000, 9000, 15000])).toBe(11000);
  });
  it("treats a single DNF as the worst result", () => {
    expect(averageOf([10000, 12000, D, 9000, 11000])).toBe(11000);
  });
  it("is DNF with two DNFs in an Ao5", () => {
    expect(averageOf([10000, D, D, 9000, 11000])).toBe(Infinity);
  });
  it("mean of 3 is untrimmed and DNF with any DNF", () => {
    expect(averageOf([1000, 2000, 3000])).toBe(2000);
    expect(averageOf([1000, 2000, D])).toBe(Infinity);
  });
  it("Ao12 trims one from each end", () => {
    const t = [5000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 99000];
    expect(averageOf(t)).toBe(10000);
  });
  it("Ao100 trims five from each end", () => {
    const t = Array.from({ length: 100 }, (_, i) => (i < 5 ? 1 : i >= 95 ? D : 10000));
    expect(averageOf(t)).toBe(10000);
    t[94] = D; // six DNFs -> DNF
    expect(averageOf(t)).toBe(Infinity);
  });
  it("returns null for empty input", () => {
    expect(averageOf([])).toBeNull();
  });
});

describe("current / rolling / best averages", () => {
  const t = [10000, 11000, 12000, 13000, 14000, 9000, 8000];
  it("current needs enough solves", () => {
    expect(currentAverage(t.slice(0, 4), 5)).toBeNull();
    // last five: 12,13,14,9,8 -> drop 8 and 14 -> mean(12,13,9)
    expect(currentAverage(t, 5)).toBeCloseTo(34000 / 3);
  });
  it("rolling matches window averages", () => {
    const r = rollingAverage(t, 5);
    expect(r.slice(0, 4)).toEqual([null, null, null, null]);
    expect(r[4]).toBe(12000);
    expect(r[5]).toBe(12000);
    expect(r[6]).toBeCloseTo(34000 / 3);
  });
  it("best average finds the lowest window", () => {
    const b = bestAverage(t, 5)!;
    expect(b.index).toBe(6);
    expect(b.value).toBeCloseTo(34000 / 3);
    expect(bestAverage(t, 12)).toBeNull();
  });
});

describe("mean, stdDev, pbs", () => {
  it("mean ignores DNFs", () => {
    expect(mean([1000, D, 3000])).toBe(2000);
    expect(mean([D])).toBeNull();
  });
  it("stdDev", () => {
    expect(stdDev([2000, 4000, 4000, 4000, 5000, 5000, 7000, 9000])).toBe(2000);
  });
  it("pb indices", () => {
    expect(pbIndices([D, 12000, 13000, 11000, 11000, 9000])).toEqual([1, 3, 5]);
  });
  it("trimmed indices", () => {
    expect([...trimmedIndices([10, 50, 20, 5, 30])].sort()).toEqual([1, 3]);
  });
});

describe("histogram", () => {
  it("counts every finite time once", () => {
    const t = [10000, 10500, 11000, 12000, 30000, D];
    const bins = histogram(t);
    expect(bins.reduce((a, b) => a + b.count, 0)).toBe(5);
  });
});

describe("time formatting & parsing", () => {
  it("formats", () => {
    expect(formatTime(12845)).toBe("12.84");
    expect(formatTime(12845, 3)).toBe("12.845");
    expect(formatTime(62340)).toBe("1:02.34");
    expect(formatTime(3723450)).toBe("1:02:03.45");
    expect(formatTime(Infinity)).toBe("DNF");
    expect(formatTime(null)).toBe("–");
    expect(formatTime(12846, 2, { round: true })).toBe("12.85");
  });
  it("effective time applies penalties", () => {
    expect(effectiveTime({ time: 10000, penalty: "plus2" })).toBe(12000);
    expect(effectiveTime({ time: 10000, penalty: "dnf" })).toBe(Infinity);
  });
  it("parses typed times", () => {
    expect(parseTimeInput("12.34")).toEqual({ time: 12340, penalty: "none" });
    expect(parseTimeInput("1234")).toEqual({ time: 12340, penalty: "none" });
    expect(parseTimeInput("10234")).toEqual({ time: 62340, penalty: "none" });
    expect(parseTimeInput("1:02.34")).toEqual({ time: 62340, penalty: "none" });
    expect(parseTimeInput("12.34+")).toEqual({ time: 12340, penalty: "plus2" });
    expect(parseTimeInput("DNF(9.5)")).toEqual({ time: 9500, penalty: "dnf" });
    expect(parseTimeInput("dnf")).toEqual({ time: 0, penalty: "dnf" });
    expect(parseTimeInput("abc")).toBeNull();
    expect(parseTimeInput("1:75.00")).toBeNull();
    expect(parseTimeInput("0")).toBeNull();
  });
});
