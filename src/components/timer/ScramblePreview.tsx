import { useEffect, useRef, useState } from "react";
import { PUZZLE_MAP, type PuzzleId } from "../../lib/puzzles";

type TwistyPlayer = HTMLElement & {
  puzzle: string;
  experimentalSetupAlg: string;
  alg: string;
  visualization: string;
};

let twistyLoad: Promise<typeof import("cubing/twisty")> | null = null;

/** Lazily loads cubing.js' twisty-player and shows the scrambled state. */
export function ScramblePreview({ puzzle, scramble, mode }: { puzzle: PuzzleId; scramble: string | null; mode: "2D" | "3D" }) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<TwistyPlayer | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    twistyLoad ??= import("cubing/twisty");
    twistyLoad
      .then(({ TwistyPlayer }) => {
        if (cancelled || !host.current) return;
        const p = new TwistyPlayer({
          puzzle: PUZZLE_MAP[puzzle].twisty as never,
          visualization: mode === "3D" ? "3D" : "2D",
          controlPanel: "none",
          background: "none",
          hintFacelets: "none",
          experimentalDragInput: mode === "3D" ? "auto" : "none",
          experimentalSetupAlg: (scramble ?? "").replace(/\n/g, " "),
        } as never) as unknown as TwistyPlayer;
        host.current.replaceChildren(p);
        player.current = p;
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      player.current = null;
    };
    // Recreate only when puzzle or mode changes; scramble updates in place below.
  }, [puzzle, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (player.current) player.current.experimentalSetupAlg = (scramble ?? "").replace(/\n/g, " ");
  }, [scramble]);

  if (failed) return <div className="grid h-full place-items-center text-2xs text-muted">Preview unavailable</div>;
  return <div ref={host} className={`h-full w-full transition-opacity duration-150 ${scramble ? "" : "opacity-30"}`} aria-label="Scramble preview" role="img" />;
}
