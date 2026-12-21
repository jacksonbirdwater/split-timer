import { useEffect, useState } from "react";
import { storage } from "../db/db";
import type { Session, Solve } from "../lib/types";
import { useData } from "../store/data";

/** All live sessions and solves, reloaded whenever data changes. */
export function useAllData() {
  const version = useData((s) => s.version);
  const [state, setState] = useState<{ loaded: boolean; sessions: Session[]; solves: Solve[] }>({ loaded: false, sessions: [], solves: [] });
  useEffect(() => {
    let cancelled = false;
    Promise.all([storage.allSessions(), storage.allSolves()]).then(([sessions, solves]) => {
      if (cancelled) return;
      setState({
        loaded: true,
        sessions: sessions.filter((s) => !s.deleted),
        solves: solves.filter((s) => !s.deleted).sort((a, b) => a.createdAt - b.createdAt),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [version]);
  return state;
}
