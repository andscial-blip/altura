"use client";
import { useEffect, useState } from "react";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const b64 = (s: string) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const raw = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
type State = "check" | "unsupported" | "install" | "off" | "on" | "denied";

/** Attiva o disattiva le notifiche su questo dispositivo. Su iPhone funzionano solo dall'app aggiunta alla schermata Home. */
export function Notifications() {
  const [st, setSt] = useState<State>("check");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    (async () => {
      if (!KEY) return setSt("unsupported");
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setSt(/iPhone|iPad/.test(navigator.userAgent) && !standalone ? "install" : "unsupported");
      if (Notification.permission === "denied") return setSt("denied");
      const reg = await navigator.serviceWorker.ready.catch(() => null);
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      setSt(sub ? "on" : "off");
    })();
  }, []);
  const enable = async () => {
    setBusy(true); setMsg("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setSt(perm === "denied" ? "denied" : "off"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(KEY) });
      const r = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...sub.toJSON(), label: navigator.platform || "dispositivo" }) });
      if (!r.ok) throw new Error("Il server non ha registrato il dispositivo.");
      setSt("on"); setMsg("Notifiche attive su questo dispositivo.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Attivazione non riuscita."); }
    finally { setBusy(false); }
  };
  const disable = async () => {
    setBusy(true); setMsg("");
    try {
      const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription();
      if (sub) { await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }); await sub.unsubscribe(); }
      setSt("off"); setMsg("Notifiche disattivate su questo dispositivo.");
    } finally { setBusy(false); }
  };
  const test = async () => {
    setBusy(true); setMsg("");
    try { const r = await fetch("/api/push/test", { method: "POST" }); const j = (await r.json()) as { sent?: number }; setMsg(r.ok && j.sent ? "Prova inviata: dovrebbe arrivare tra pochi secondi." : "La prova non è partita."); }
    finally { setBusy(false); }
  };
  return (
    <div className="stack">
      {st === "check" && <p className="note">Controllo del dispositivo…</p>}
      {st === "unsupported" && <p>Questo browser non supporta le notifiche di Altura.</p>}
      {st === "install" && <p>Su iPhone le notifiche funzionano solo dall&apos;app sulla schermata Home: in Safari tocca Condividi, poi «Aggiungi alla schermata Home», e apri Altura da lì.</p>}
      {st === "denied" && <p>Le notifiche sono bloccate per Altura nelle impostazioni del dispositivo: riattivale da lì, poi torna qui.</p>}
      {st === "off" && <button type="button" className="btn primary" onClick={enable} disabled={busy}>Attiva le notifiche su questo dispositivo</button>}
      {st === "on" && (
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn" onClick={test} disabled={busy}>Invia una prova</button>
          <button type="button" className="btn" onClick={disable} disabled={busy}>Disattiva su questo dispositivo</button>
        </div>
      )}
      <p className="note" role="status" aria-live="polite">{msg}</p>
    </div>
  );
}
