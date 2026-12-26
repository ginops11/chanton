import { Check, X } from "lucide-react";
import { judge, kindLabel, rankPlayers, sumAwards, awardsFromJudge } from "@/lib/game/rules";
import type { Snapshot, Vote } from "@/lib/game/types";
import { Avatar, Button } from "./ui";

export function ReviewScreen({
  snap,
  busy,
  onVote,
  onOverride,
  onClose,
}: {
  snap: Snapshot;
  busy: boolean;
  onVote: (category: string, targetId: string, vote: Vote | null) => void;
  onOverride: (category: string, targetId: string, status: "valid" | "invalid" | null) => void;
  onClose: () => void;
}) {
  const youHost = snap.youId === snap.hostId;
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
  const awarded = awardsFromJudge(board);
  const ranked = rankPlayers(
    snap.players.map((player) => ({
      id: player.id,
      name: player.name,
      score: sumAwards(awarded, player.id),
    })),
  );
  const stopper = snap.players.find((player) => player.id === snap.stoppedBy);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold">
          Ronda {snap.round} · letra {snap.letter}
        </p>
        <h2 className="font-display text-4xl leading-none">
          {snap.stoppedBy ? `¡${stopper?.name ?? "Alguien"} paró la mano!` : "Se acabó el tiempo"}
        </h2>
        <p className="mt-2 text-sm">
          Única {snap.settings.uniquePoints} · repetida {snap.settings.sharedPoints}. Si empatan los votos, vale.
          {youHost ? " Tu decisión manda." : " El anfitrión puede desempatar."}
        </p>
      </div>

      <ol className="flex gap-2 overflow-x-auto">
        {ranked.map((player) => (
          <li
            key={player.id}
            className="raise-sm shrink-0 rounded-2xl border-2 border-ink bg-cream px-3 py-2"
          >
            <p className="text-sm font-semibold">{player.name}</p>
            <p className="font-display text-2xl">{player.score}</p>
          </li>
        ))}
      </ol>

      {snap.settings.categories.map((category) => (
        <section key={category} className="raise rounded-3xl border-2 border-ink bg-cream p-3">
          <h3 className="mb-2 font-display text-2xl">{category}</h3>
          <ul className="space-y-3">
            {snap.players.map((player) => {
              const text = snap.answers[player.id]?.[category]?.trim() ?? "";
              const cell = board[player.id]?.[category];
              const mine = snap.votes.find(
                (vote) =>
                  vote.category === category &&
                  vote.targetId === player.id &&
                  vote.voterId === snap.youId,
              );
              const override = snap.overrides.find(
                (item) => item.category === category && item.targetId === player.id,
              );
              const own = player.id === snap.youId;
              const showVotes = !own || youHost;
              return (
                <li key={player.id} className="rounded-2xl border-2 border-ink/15 p-3">
                  <div className="flex items-start gap-3">
                    <Avatar name={player.name} avatar={player.avatar} playerId={player.id} host={player.isHost} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{player.name}</p>
                      <p className="text-lg font-semibold wrap-break-word">{text || "—"}</p>
                      <p className="text-sm text-ink/70">
                        {cell ? kindLabel(cell.kind) : ""} · {cell?.points ?? 0} pts
                        {override ? " · decisión del anfitrión" : ""}
                      </p>
                    </div>
                  </div>
                  {showVotes && cell && cell.kind !== "empty" && cell.kind !== "letter" ? (
                    <div className="mt-2 flex gap-2">
                      <VoteButton
                        label="Vale"
                        pressed={youHost ? override?.status === "valid" : mine?.vote === "up"}
                        tone="up"
                        disabled={busy}
                        onClick={() => {
                          if (youHost) {
                            onOverride(category, player.id, override?.status === "valid" ? null : "valid");
                          } else {
                            onVote(category, player.id, mine?.vote === "up" ? null : "up");
                          }
                        }}
                      />
                      <VoteButton
                        label="No vale"
                        pressed={youHost ? override?.status === "invalid" : mine?.vote === "down"}
                        tone="down"
                        disabled={busy}
                        onClick={() => {
                          if (youHost) {
                            onOverride(
                              category,
                              player.id,
                              override?.status === "invalid" ? null : "invalid",
                            );
                          } else {
                            onVote(category, player.id, mine?.vote === "down" ? null : "down");
                          }
                        }}
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {youHost ? (
        <Button size="lg" disabled={busy} onClick={onClose}>
          {busy ? "Contando…" : "Cerrar y contar puntos"}
        </Button>
      ) : (
        <p className="rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold">
          El anfitrión cierra la validación cuando estén de acuerdo.
        </p>
      )}
    </div>
  );
}

function VoteButton({
  label,
  pressed,
  tone,
  disabled,
  onClick,
}: {
  label: string;
  pressed: boolean;
  tone: "up" | "down";
  disabled: boolean;
  onClick: () => void;
}) {
  const active = tone === "up" ? "bg-teal text-cream" : "bg-coral text-cream";
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={pressed}
      onClick={onClick}
      className={`press raise-sm inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-ink px-3 font-semibold disabled:opacity-50 ${pressed ? active : "bg-paper"}`}
    >
      {tone === "up" ? <Check className="size-4" /> : <X className="size-4" />}
      {label}
    </button>
  );
}
