import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { kindLabel, judge, rankPlayers, sumAwards } from "@/lib/game/rules";
import type { Snapshot } from "@/lib/game/types";
import { Avatar, Button } from "./ui";

export function ResultsScreen({
  snap,
  busy,
  onNext,
  onReplay,
}: {
  snap: Snapshot;
  busy: boolean;
  onNext: () => void;
  onReplay: () => void;
}) {
  const finalRound = snap.phase === "final";
  const youHost = snap.youId === snap.hostId;
  const ranked = rankPlayers(snap.players);
  const roundRank = rankPlayers(
    snap.players.map((player) => ({
      id: player.id,
      name: player.name,
      score: sumAwards(snap.awarded, player.id),
    })),
  );
  const leader = roundRank[0];
  const tied = roundRank.filter((player) => player.rank === 1);
  const board = judge({
    playerIds: snap.players.map((player) => player.id),
    categories: snap.settings.categories,
    letter: snap.letter ?? "A",
    answers: snap.answers,
    votes: snap.votes,
    overrides: snap.overrides,
    uniquePoints: snap.settings.uniquePoints,
    sharedPoints: snap.settings.sharedPoints,
  });
  const you = ranked.find((player) => player.id === snap.youId);

  return (
    <div className="space-y-5">
      {finalRound ? <Confetti /> : null}
      <div>
        <p className="text-sm font-semibold">
          {finalRound ? "Partida terminada" : `Ronda ${snap.round} de ${snap.settings.totalRounds}`}
          {snap.letter ? ` · letra ${snap.letter}` : ""}
        </p>
        <h2 className="pop font-display text-5xl leading-none">
          {finalRound
            ? you?.rank === 1
              ? "¡Te llevaste el chantón!"
              : "¡Se acabó!"
            : tied.length > 1
              ? "Empate en la ronda"
              : `Ronda para ${leader?.name ?? ""}`}
        </h2>
      </div>

      {finalRound && ranked.length >= 3 ? (
        <Podium ranked={ranked} players={snap.players} youId={snap.youId} />
      ) : (
        <ol className="space-y-2">
          {ranked.map((player) => {
            const source = snap.players.find((item) => item.id === player.id);
            const round = sumAwards(snap.awarded, player.id);
            return (
              <li
                key={player.id}
                className={`flex items-center gap-3 rounded-2xl border-2 border-ink px-3 py-2 ${player.rank === 1 ? "raise bg-amber" : "raise-sm bg-cream"}`}
              >
                <span className="w-8 font-display text-2xl">{player.rank}</span>
                {source ? <Avatar name={player.name} avatar={source.avatar} playerId={source.id} host={source.isHost} /> : null}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{player.name}</p>
                  <p className="text-sm">Esta ronda +{round}</p>
                </div>
                <p className="font-display text-2xl">{player.score}</p>
              </li>
            );
          })}
        </ol>
      )}

      {finalRound ? (
        <div className="space-y-2">
          {youHost ? (
            <Button size="lg" disabled={busy} onClick={onReplay}>
              {busy ? "Reiniciando…" : "Volver a jugar"}
            </Button>
          ) : (
            <p className="rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold">
              El anfitrión puede armar otra partida en esta sala.
            </p>
          )}
          <Link
            to="/"
            className="press raise flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-ink bg-ink px-4 font-display text-lg text-cream"
          >
            Nueva partida
          </Link>
        </div>
      ) : youHost ? (
        <Button size="lg" disabled={busy} onClick={onNext}>
          {busy ? "Sorteando letra…" : "Siguiente ronda"}
        </Button>
      ) : (
        <p className="rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold">
          Esperando la siguiente ronda.
        </p>
      )}

      <section className="space-y-3">
        <h3 className="font-display text-2xl">Desglose</h3>
        {snap.settings.categories.map((category) => (
          <div key={category} className="rounded-2xl border-2 border-ink bg-cream p-3">
            <p className="font-display text-lg">{category}</p>
            <ul className="mt-1 space-y-1">
              {snap.players.map((player) => {
                const text = snap.answers[player.id]?.[category]?.trim() ?? "";
                const cell = board[player.id]?.[category];
                const points = snap.awarded.find(
                  (row) => row.playerId === player.id && row.category === category,
                )?.points;
                return (
                  <li key={player.id} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      <span className="font-semibold">{player.name}: </span>
                      {text || "—"}
                      {cell ? ` · ${kindLabel(cell.kind)}` : ""}
                    </span>
                    <span className="font-display text-lg">{points ?? cell?.points ?? 0}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}

function Podium({
  ranked,
  players,
  youId,
}: {
  ranked: { id: string; name: string; score: number; rank: number }[];
  players: Snapshot["players"];
  youId: string;
}) {
  const [first, second, third] = ranked;
  const slots = [second, first, third];
  return (
    <ol className="grid grid-cols-3 items-end gap-2 text-center">
      {slots.map((player) =>
        player ? (
          <li
            key={player.id}
            className={`rounded-2xl border-2 border-ink px-2 py-3 ${player.rank === 1 ? "pop raise bg-amber" : "raise-sm bg-cream"}`}
          >
            <p className="font-display text-3xl">{player.rank}</p>
            <PodiumAvatar player={player} source={players.find((item) => item.id === player.id)} />
            <p className="truncate font-semibold">{player.name}</p>
            <p className="font-display text-2xl">{player.score}</p>
            {player.id === youId ? <p className="text-sm">Tú</p> : null}
          </li>
        ) : (
          <li key="empty" />
        ),
      )}
    </ol>
  );
}

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 16 }, (_, index) => ({
        left: `${(index * 6.5) % 100}%`,
        delay: `${(index % 8) * 90}ms`,
        color: ["bg-coral", "bg-amber", "bg-teal", "bg-ink"][index % 4] ?? "bg-coral",
      })),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {bits.map((bit, index) => (
        <span
          key={index}
          className={`confetti-bit ${bit.color}`}
          style={{ left: bit.left, animationDelay: bit.delay }}
        />
      ))}
    </div>
  );
}

function PodiumAvatar({
  player,
  source,
}: {
  player: { id: string; name: string; rank: number };
  source: Snapshot["players"][number] | undefined;
}) {
  return (
    <span className="my-1 flex justify-center">
      <Avatar
        name={player.name}
        avatar={source?.avatar}
        playerId={player.id}
        host={source?.isHost}
        size={player.rank === 1 ? "lg" : "md"}
      />
    </span>
  );
}
