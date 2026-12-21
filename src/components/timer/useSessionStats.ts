import { useMemo } from "react";
import { averageOf, best, currentAverage, mean } from "../../lib/stats";
import { effectiveTime } from "../../lib/time";
import { useData } from "../../store/data";

export function useSessionStats() {
  const solves = useData((s) => s.solves);
  return useMemo(() => {
    const times = solves.map(effectiveTime);
    return {
      times,
      last: times.length ? times[times.length - 1] : null,
      best: best(times),
      ao5: currentAverage(times, 5),
      ao12: currentAverage(times, 12),
      ao100: currentAverage(times, 100),
      mean: mean(times),
      count: solves.length,
      averageOf,
    };
  }, [solves]);
}
