import { Hand } from "lucide-react";
import { useEffect, useState, type KeyboardEvent } from "react";
import { maybeTick } from "@/lib/game/audio";
import type { Snapshot } from "@/lib/game/types";
import { Avatar, Button } from "./ui";

export function PlayScreen({
  snap,
  drafts,
  locking,
  receivedAt,
  onChange,
  onStop,
}: {
  snap: Snapshot;
  drafts: Record<string, string>;
  locking: boolean;
  receivedAt: number;
  onChange: (category: string, value: string) => void;
  onStop: () => void;
}) {
  const categories = snap.settings.categories;
  const letter = snap.letter ?? "?";
  const filled = categories.filter((category) => (drafts[category] ?? "").trim().length > 0).length;
  const canStop = snap.settings.endMode !== "timer";
  const writing = snap.players.filter((player) => {
    if (!player.connected) return false;
    if (player.id === snap.youId) return filled < categories.length;
    return player.filled < categories.length;
  }).length;

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const inputs = document.querySelectorAll<HTMLInputElement>("[data-cat-input]");
    const next = inputs[index + 1];
    if (next) next.focus();
    else event.currentTarget.blur();
  }

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-4 bg-paper/95 px-4 pt-1 pb-3 backdrop-blur-md">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">
              Ronda {snap.round} de {snap.settings.totalRounds}
            </p>
            <p data-letter={letter} className="pop font-display text-7xl leading-none">
              {letter}
            </p>
          </div>
          <Clock endsAt={snap.endsAt} serverNow={snap.serverNow} receivedAt={receivedAt} />
        </div>
        {canStop ? (
          <Button size="lg" className="mt-3" disabled={locking} onClick={onStop}>
            <Hand className="size-7" aria-hidden />
            {locking ? "Parando…" : "¡PÁREME LA MANO!"}
          </Button>
        ) : (
          <p className="mt-3 rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold">
            Esta ronda la cierra el reloj.
          </p>
        )}
        <p className="mt-2 text-sm font-semibold">
          {filled}/{categories.length} tuyas
          {writing === 0 ? " · Todos llenaron" : ` · ${writing} todavía escriben`}
        </p>
      </div>

      <ul className="mt-2 mb-4 flex gap-2 overflow-x-auto pb-1">
        {snap.players.map((player) => (
          <li key={player.id} className="flex shrink-0 items-center gap-2">
            <Avatar name={player.name} avatar={player.avatar} playerId={player.id} host={player.isHost} />
            <span className="max-w-24 truncate text-sm font-semibold">
              {player.id === snap.youId
                ? filled === categories.length
                  ? "Listo"
                  : "Tú"
                : !player.connected
                  ? "Fuera"
                  : player.filled >= categories.length
                    ? "Listo"
                    : "Escribe"}
            </span>
          </li>
        ))}
      </ul>

      <ul className="space-y-3">
        {categories.map((category, index) => (
          <li key={category}>
            <label className="block">
              <span className="mb-1 block font-display text-lg">{category}</span>
              <input
                data-cat-input
                value={drafts[category] ?? ""}
                disabled={locking}
                maxLength={48}
                autoCapitalize="words"
                autoComplete="off"
                enterKeyHint={index === categories.length - 1 ? "done" : "next"}
                placeholder={`${letter}…`}
                onChange={(event) => onChange(category, event.target.value)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 text-lg font-semibold outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:opacity-60"
              />
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Clock({
  endsAt,
  serverNow,
  receivedAt,
}: {
  endsAt: number | null;
  serverNow: number;
  receivedAt: number;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    let frame = 0;
    let last = 0;
    const loop = (time: number) => {
      if (time - last > 200) {
        last = time;
        setNow(Date.now());
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [endsAt]);

  const remain = endsAt == null ? null : Math.max(0, endsAt - (now + (serverNow - receivedAt)));
  const sec = remain == null ? 0 : Math.ceil(remain / 1000);
  useEffect(() => {
    if (remain == null) return;
    maybeTick(remain);
  }, [sec, remain]);

  if (remain == null) {
    return <p className="font-display text-xl">Sin reloj</p>;
  }
  const label = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  const urgent = sec <= 5;
  return (
    <p role="timer" className={`font-display text-5xl leading-none ${urgent ? "text-coral" : ""}`}>
      {label}
    </p>
  );
}
