import { describe, expect, it } from "vitest";
import { parseImport } from "./io";
import { nxnScramble, fallbackScramble } from "./randomMove";

describe("parseImport", () => {
  it("reads csTimer exports with names, puzzle types and penalties", () => {
    const cs = {
      session1: [
        [[0, 12345], "R U R'", "", 1700000000],
        [[2000, 10000], "F2", "note", 1700000100],
        [[-1, 9000], "B", "", 1700000200],
      ],
      session2: [[[0, 5000], "R U", "", 1700000300]],
      properties: { sessionData: JSON.stringify({ 1: { name: "Main" }, 2: { name: "Two", opt: { scrType: "222so" } } }) },
    };
    const r = parseImport(JSON.stringify(cs));
    expect(r.source).toBe("csTimer");
    expect(r.sessions.map((s) => [s.name, s.puzzle])).toEqual([["Main", "333"], ["Two", "222"]]);
    expect(r.solves.map((s) => s.penalty)).toEqual(["none", "plus2", "dnf", "none"]);
    expect(r.solves[1].note).toBe("note");
    expect(r.solves[0].createdAt).toBe(1700000000000);
  });

  it("round-trips split. exports and drops orphaned solves", () => {
    const b = {
      app: "split", version: 1, exportedAt: 1,
      sessions: [{ id: "s1", name: "A", puzzle: "444", createdAt: 1, updatedAt: 2 }],
      solves: [
        { id: "a", sessionId: "s1", puzzle: "444", time: 50000, penalty: "none", scramble: "", note: "", createdAt: 3, updatedAt: 3 },
        { id: "b", sessionId: "missing", puzzle: "444", time: 1, penalty: "none", scramble: "", note: "", createdAt: 3, updatedAt: 3 },
      ],
    };
    const r = parseImport(JSON.stringify(b));
    expect(r.solves.map((s) => s.id)).toEqual(["a"]);
  });

  it("rejects unknown files", () => {
    expect(() => parseImport("{}")).toThrow();
    expect(() => parseImport("not json")).toThrow();
  });
});

describe("random-move scrambles", () => {
  it("produces the requested length with no repeated face/depth on one axis", () => {
    for (const n of [2, 3, 5, 6, 7]) {
      const moves = nxnScramble(n, 80).split(" ");
      expect(moves).toHaveLength(80);
      for (let i = 1; i < moves.length; i++) expect(moves[i].replace(/['2]$/, "")).not.toBe(moves[i - 1].replace(/['2]$/, ""));
    }
  });
  it("uses 3-layer wide moves only on 6×6 and 7×7", () => {
    expect(nxnScramble(5, 200)).not.toMatch(/3[UDLRFB]w/);
    expect(nxnScramble(7, 300)).toMatch(/3[UDLRFB]w/);
  });
  it("has fallbacks for every puzzle except Square-1", () => {
    for (const p of ["222", "333", "444", "555", "666", "777", "pyram", "minx", "skewb", "clock"] as const) expect(fallbackScramble(p)).toBeTruthy();
    expect(fallbackScramble("sq1")).toBeNull();
  });
});
