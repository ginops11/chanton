import { useEffect, useRef, useState } from "react";
import {
  castVote,
  closeRound,
  nextRound,
  replayGame,
  saveAnswers,
  saveSettings,
  setOverride,
  startGame,
  stopRound,
  syncRoom,
} from "@/lib/game/api";
import { resetTicks, sfxGo, sfxStop, sfxWin, unlockAudio } from "@/lib/game/audio";
import { getPlayerId, getStoredAvatar, getStoredName, storeAvatar, storeName } from "@/lib/game/identity";
import { cleanName } from "@/lib/game/rules";
import type { Result, Settings, Snapshot, Vote } from "@/lib/game/types";
import { NEED_NAME } from "@/lib/game/types";
import { AvatarPicker } from "./avatar-picker";
import { LobbyScreen } from "./lobby-screen";
import { PlayScreen } from "./play-screen";
import { ResultsScreen } from "./results-screen";
import { ReviewScreen } from "./review-screen";
import { Banner, Button, Field, Shell, TopBar } from "./ui";

export function RoomApp({ code: rawCode }: { code: string }) {
  const code = rawCode.toUpperCase();
  const valid = /^[A-Z0-9]{4}$/.test(code);
  const [booted, setBooted] = useState(false);
  const [playerId, setPlayerId] = useState("");
  const [name, setName] = useState("");
  const [draftName, setDraftName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [receivedAt, setReceivedAt] = useState(() => Date.now());
  const [banner, setBanner] = useState("");
  const [busy, setBusy] = useState(false);
  const [locking, setLocking] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const rev = useRef(0);
  const seq = useRef(0);
  const seqReady = useRef(false);
  const dirty = useRef(new Set<string>());
  const draftsRef = useRef(drafts);
  const saveGen = useRef(0);
  const saveTimer = useRef(0);
  const phaseRef = useRef<string | null>(null);
  const timer = useRef(0);
  draftsRef.current = drafts;

  useEffect(() => {
    setPlayerId(getPlayerId());
    const stored = getStoredName();
    setName(stored);
    setDraftName(stored);
    setAvatar(getStoredAvatar());
    setBooted(true);
  }, []);

  useEffect(() => {
    rev.current = 0;
    seqReady.current = false;
    phaseRef.current = null;
    setSnap(null);
  }, [code]);

  function apply(next: Snapshot) {
    if (next.revision < rev.current) return;
    rev.current = next.revision;
    if (!seqReady.current) {
      seq.current = next.yourDraftSeq;
      seqReady.current = true;
    }
    setReceivedAt(Date.now());
    setSnap(next);
    if (next.phase === "playing") {
      setDrafts((prev) => {
        const merged: Record<string, string> = {};
        const mine = next.answers[next.youId] ?? {};
        for (const category of next.settings.categories) {
          merged[category] = dirty.current.has(category) ? (prev[category] ?? "") : (mine[category] ?? "");
        }
        return merged;
      });
    } else {
      dirty.current.clear();
    }
  }

  useEffect(() => {
    if (!snap) return;
    const prev = phaseRef.current;
    phaseRef.current = `${snap.phase}:${snap.round}`;
    if (!prev || prev === phaseRef.current) return;
    if (snap.phase === "playing") {
      resetTicks();
      sfxGo();
    } else if (snap.phase === "validating") sfxStop();
    else if (snap.phase === "results" || snap.phase === "final") sfxWin();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [snap]);

  useEffect(() => {
    if (!booted || !valid || !playerId || !name) return;
    let cancel = false;
    const tick = async () => {
      try {
        const result = await syncRoom({ data: { code, playerId, name, avatar: avatar || undefined } });
        if (cancel) return;
        if (result.ok) {
          apply(result.snapshot);
          setBanner((current) => (current === "Se perdió la sala un momento." ? "" : current));
        } else if (result.error !== NEED_NAME) {
          setBanner(result.error);
        }
        const phase = result.ok ? result.snapshot.phase : "lobby";
        const delay = phase === "playing" || phase === "validating" ? 500 : phase === "lobby" ? 900 : 1400;
        timer.current = window.setTimeout(() => void tick(), delay);
      } catch {
        if (cancel) return;
        setBanner("Se perdió la sala un momento.");
        timer.current = window.setTimeout(() => void tick(), 1200);
      }
    };
    void tick();
    return () => {
      cancel = true;
      window.clearTimeout(timer.current);
    };
    // apply uses refs; name/code/playerId are the poll identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted, valid, playerId, name, avatar, code]);

  useEffect(() => {
    if (!banner) return;
    const timeout = window.setTimeout(() => setBanner(""), 3600);
    return () => window.clearTimeout(timeout);
  }, [banner]);

  useEffect(() => {
    if (snap?.phase !== "playing") setLocking(false);
  }, [snap?.phase]);

  useEffect(() => {
    if (valid) document.title = `CHANTÓN · ${code}`;
  }, [code, valid]);

  async function persist(payload: Record<string, string>) {
    if (!seqReady.current) return;
    const gen = ++saveGen.current;
    seq.current += 1;
    const sent = seq.current;
    const result = await saveAnswers({
      data: { code, playerId, seq: sent, answers: payload },
    });
    if (gen !== saveGen.current) return;
    if (!result.ok) {
      setBanner(result.error);
      return;
    }
    for (const category of Object.keys(payload)) {
      if ((draftsRef.current[category] ?? "") === (payload[category] ?? "")) dirty.current.delete(category);
    }
    apply(result.snapshot);
  }

  function scheduleSave(next: Record<string, string>) {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => void persist(next), 280);
  }

  async function flush() {
    window.clearTimeout(saveTimer.current);
    await persist(draftsRef.current);
  }

  function onDraft(category: string, value: string) {
    const next = { ...draftsRef.current, [category]: value.slice(0, 48) };
    draftsRef.current = next;
    dirty.current.add(category);
    setDrafts(next);
    scheduleSave(next);
  }

  async function run(action: () => Promise<Result>) {
    setBusy(true);
    unlockAudio();
    try {
      const result = await action();
      if (!result.ok) setBanner(result.error);
      else apply(result.snapshot);
    } finally {
      setBusy(false);
    }
  }

  async function onStop() {
    setLocking(true);
    unlockAudio();
    await flush();
    const result = await stopRound({ data: { code, playerId } });
    if (!result.ok) {
      setLocking(false);
      setBanner(result.error);
      return;
    }
    apply(result.snapshot);
  }

  if (!valid) {
    return (
      <Shell>
        <TopBar />
        <Banner text="Ese código no existe. Son 4 letras o números." />
      </Shell>
    );
  }

  if (!booted || (name && !snap)) {
    return (
      <Shell>
        <TopBar code={code} />
        <p className="font-display text-3xl">Entrando a la sala…</p>
        <div className="mt-4">
          <Banner text={banner} />
        </div>
      </Shell>
    );
  }

  if (!name) {
    return (
      <Shell>
        <TopBar code={code} />
        <form
          className="raise space-y-4 rounded-3xl border-2 border-ink bg-cream p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const field = event.currentTarget.elements.namedItem("nickname");
            const typed = field instanceof HTMLInputElement ? field.value : draftName;
            const cleaned = cleanName(typed);
            if (!cleaned) {
              setBanner("Escribe cómo te van a ver.");
              return;
            }
            storeName(cleaned);
            setDraftName(cleaned);
            setName(cleaned);
          }}
        >
          <h1 className="font-display text-4xl leading-none">Sala {code}</h1>
          <Field
            label="Tu nombre"
            name="nickname"
            maxLength={20}
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
          />
          <AvatarPicker
            value={avatar}
            onChange={(next) => {
              setAvatar(next);
              storeAvatar(next);
            }}
          />
          <Banner text={banner} />
          <Button type="submit" className="w-full">
            Entrar
          </Button>
        </form>
      </Shell>
    );
  }

  return (
    <Shell>
      <div data-phase={snap?.phase ?? "loading"}>
        <TopBar code={code} />
        <div className="mb-3">
          <Banner text={banner} />
        </div>
        {snap?.phase === "lobby" ? (
          <LobbyScreen
            snap={snap}
            busy={busy}
            banner=""
            onSettings={(settings: Settings) => void run(() => saveSettings({ data: { code, playerId, settings } }))}
            onStart={() => void run(() => startGame({ data: { code, playerId } }))}
          />
        ) : null}
        {snap?.phase === "playing" ? (
          <PlayScreen
            snap={snap}
            drafts={drafts}
            locking={locking}
            receivedAt={receivedAt}
            onChange={onDraft}
            onStop={() => void onStop()}
          />
        ) : null}
        {snap?.phase === "validating" ? (
          <ReviewScreen
            snap={snap}
            busy={busy}
            onVote={(category, targetId, vote: Vote | null) =>
              void run(() => castVote({ data: { code, playerId, category, targetId, vote } }))
            }
            onOverride={(category, targetId, status) =>
              void run(() => setOverride({ data: { code, playerId, category, targetId, status } }))
            }
            onClose={() => void run(() => closeRound({ data: { code, playerId } }))}
          />
        ) : null}
        {snap && (snap.phase === "results" || snap.phase === "final") ? (
          <ResultsScreen
            snap={snap}
            busy={busy}
            onNext={() => void run(() => nextRound({ data: { code, playerId } }))}
            onReplay={() => void run(() => replayGame({ data: { code, playerId } }))}
          />
        ) : null}
      </div>
    </Shell>
  );
}
