import { Cloud, HardDrive, LogOut, RefreshCw } from "lucide-react";
import { useState } from "react";
import { navigate } from "../hooks/useRoute";
import { signInWithEmail, signOut, syncAvailable, syncNow, useSync } from "../sync/sync";
import { useUi } from "../store/ui";
import { Button } from "./ui/Button";
import { Input, Label } from "./ui/Controls";
import { Dialog } from "./ui/Dialog";

export function AccountDialog() {
  const open = useUi((s) => s.accountOpen);
  const set = useUi((s) => s.set);
  const sync = useSync();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const close = () => set({ accountOpen: false });

  if (!syncAvailable) {
    return (
      <Dialog
        open={open}
        onClose={close}
        title="Account"
        description="Your solves are saved in this browser. No account is needed to use split."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={close}>Close</Button>
            <Button size="sm" onClick={() => { close(); navigate("settings"); requestAnimationFrame(() => document.getElementById("data")?.scrollIntoView()); }}>
              Export or import data
            </Button>
          </>
        }
      >
        <div className="flex gap-3 rounded-md border border-line bg-bg p-4 text-[13px] leading-5 text-fg-2">
          <HardDrive size={16} className="mt-0.5 shrink-0 text-muted" />
          <p>Cloud sync isn't enabled on this deployment. To move your data to another device, export it from Settings and import it there.</p>
        </div>
      </Dialog>
    );
  }

  if (sync.email) {
    return (
      <Dialog
        open={open}
        onClose={close}
        title="Account"
        description={<>Signed in as <span className="text-fg">{sync.email}</span></>}
        footer={
          <>
            <Button size="sm" variant="ghost" icon={<LogOut size={14} />} onClick={() => void signOut()}>Sign out</Button>
            <Button size="sm" icon={<RefreshCw size={14} className={sync.status === "syncing" ? "animate-spin" : ""} />} disabled={sync.status === "syncing"} onClick={() => void syncNow()}>
              Sync now
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-3 rounded-md border border-line bg-bg p-4 text-[13px]">
          <Cloud size={16} className={sync.status === "error" ? "text-error" : "text-success"} />
          <div className="leading-5">
            <div className="text-fg">
              {sync.status === "syncing" ? "Syncing…" : sync.status === "error" ? "Sync failed" : "Synced"}
            </div>
            <div className="text-muted">
              {sync.status === "error"
                ? sync.error
                : sync.lastSyncedAt
                  ? `Last synced ${new Date(sync.lastSyncedAt).toLocaleTimeString()}`
                  : "Waiting for first sync"}
            </div>
          </div>
        </div>
        <p className="mt-3 text-[13px] leading-5 text-muted">Solves sync automatically across devices signed in to this account. Signing out keeps your data on this device.</p>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Sign in to sync"
      description="Optional. Keep your sessions in sync across devices. Everything works without an account."
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={close}>Cancel</Button>
          <Button
            size="sm"
            variant="primary"
            type="submit"
            form="signin"
            disabled={busy || sent || !/^\S+@\S+\.\S+$/.test(email)}
          >
            {busy ? "Sending…" : sent ? "Link sent" : "Send sign-in link"}
          </Button>
        </>
      }
    >
      <form
        id="signin"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            await signInWithEmail(email.trim());
            setSent(true);
          } catch (e) {
            setErr(e instanceof Error ? e.message : "Couldn't send the link");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setSent(false); }} />
        {sent && <p className="mt-2 text-[13px] text-success">Check your inbox for a sign-in link.</p>}
        {err && <p className="mt-2 text-[13px] text-error">{err}</p>}
      </form>
    </Dialog>
  );
}
