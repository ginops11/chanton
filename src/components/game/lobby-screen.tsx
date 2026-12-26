import { Check, Copy, Plus, Share2 } from "lucide-react";
import { useState } from "react";
import type { EndMode, Settings, Snapshot } from "@/lib/game/types";
import { CATALOG, cleanCategory, HARD_LETTERS, LETTERS, MIN_DRAW_LETTERS } from "@/lib/game/rules";
import { Avatar, Banner, Button } from "./ui";

const TIMES = [30, 45, 60, 90, 120] as const;

const MODES: { id: EndMode; label: string; hint: string }[] = [
  { id: "either", label: "Mano o reloj", hint: "Para el primero, o se acaba el tiempo." },
  { id: "stop", label: "Solo la mano", hint: "La ronda sigue hasta que alguien pare." },
  { id: "timer", label: "Solo reloj", hint: "Nadie puede parar. Cierra el reloj." },
];

export function LobbyScreen({
  snap,
  busy,
  banner,
  onSettings,
  onStart,
}: {
  snap: Snapshot;
  busy: boolean;
  banner: string;
  onSettings: (settings: Settings) => void;
  onStart: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [custom, setCustom] = useState("");
  const host = snap.players.find((player) => player.isHost);
  const youHost = snap.youId === snap.hostId;
  const settings = snap.settings;
  const catalog = CATALOG as readonly string[];
  const extras = settings.categories.filter((category) => !catalog.includes(category));
  const mode = MODES.find((item) => item.id === settings.endMode) ?? MODES[0]!;
  const hard = HARD_LETTERS as readonly string[];
  const excluded = settings.excludedLetters;

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "CHANTÓN", text: `Entra a mi sala ${snap.code}`, url });
        return;
      } catch {
        // The player dismissed the sheet. Copying is the fallback.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function patch(next: Partial<Settings>) {
    if (!youHost || busy) return;
    onSettings({ ...settings, ...next });
  }

  function toggleCategory(category: string) {
    const has = settings.categories.includes(category);
    if (has && settings.categories.length <= 3) return;
    const categories = has
      ? settings.categories.filter((item) => item !== category)
      : [...settings.categories, category];
    if (categories.length > 12) return;
    patch({ categories });
  }

  function addCustom() {
    const category = cleanCategory(custom);
    if (!category) return;
    setCustom("");
    if (settings.categories.some((item) => item.toLowerCase() === category.toLowerCase())) return;
    if (settings.categories.length >= 12) return;
    patch({ categories: [...settings.categories, category] });
  }

  function toggleLetter(letter: string) {
    if (excluded.includes(letter)) {
      patch({ excludedLetters: excluded.filter((item) => item !== letter) });
      return;
    }
    if (excluded.length >= LETTERS.length - MIN_DRAW_LETTERS) return;
    patch({ excludedLetters: [...excluded, letter] });
  }

  function toggleHard() {
    const allOut = hard.every((letter) => excluded.includes(letter));
    const next = allOut
      ? excluded.filter((letter) => !hard.includes(letter))
      : [...excluded, ...hard.filter((letter) => !excluded.includes(letter))];
    patch({ excludedLetters: next });
  }

  return (
    <div className="space-y-5">
      <section className="raise rounded-3xl border-2 border-ink bg-cream p-4">
        <p className="text-sm font-semibold tracking-widest uppercase">Código de sala</p>
        <p className="font-display text-5xl tracking-widest">{snap.code}</p>
        <div className="mt-3 flex gap-2">
          <Button variant="ink" className="flex-1" onClick={() => void share()}>
            {copied ? <Check className="size-5" /> : <Copy className="size-5" />}
            {copied ? "Enlace copiado" : "Copiar enlace"}
          </Button>
          <Button variant="ghost" aria-label="Compartir invitación" onClick={() => void share()}>
            <Share2 className="size-5" />
          </Button>
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-display text-2xl">En la sala</h2>
        <ul className="space-y-2">
          {snap.players.map((player) => (
            <li
              key={player.id}
              className="raise-sm flex items-center gap-3 rounded-2xl border-2 border-ink bg-cream px-3 py-2"
            >
              <Avatar name={player.name} avatar={player.avatar} playerId={player.id} host={player.isHost} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {player.name}
                  {player.id === snap.youId ? " (tú)" : ""}
                </p>
                <p className="text-sm text-ink/70">
                  {player.isHost ? "Anfitrión · " : ""}
                  {player.connected ? "Conectado" : "Se desconectó"}
                </p>
              </div>
            </li>
          ))}
        </ul>
        {snap.players.length < 2 ? (
          <p className="mt-2 text-sm text-ink/70">Puedes empezar solo para probar, o esperar amigos.</p>
        ) : null}
      </section>

      <section className={`space-y-4 ${youHost ? "" : "opacity-80"}`}>
        <div>
          <h2 className="font-display text-2xl">La partida</h2>
          <p className="text-sm text-ink/70">
            {youHost ? "Tú armas las reglas." : `Espera a ${host?.name ?? "el anfitrión"}.`}
          </p>
        </div>
        <Stepper
          label="Rondas"
          value={settings.totalRounds}
          min={1}
          max={8}
          disabled={!youHost || busy}
          onChange={(totalRounds) => patch({ totalRounds })}
        />
        <div className="flex flex-wrap gap-2">
          {MODES.map((item) => (
            <Chip
              key={item.id}
              selected={settings.endMode === item.id}
              disabled={!youHost || busy}
              onClick={() =>
                patch({
                  endMode: item.id,
                  seconds: item.id !== "stop" && settings.seconds === 0 ? 60 : settings.seconds,
                })
              }
            >
              {item.label}
            </Chip>
          ))}
        </div>
        <p className="text-sm">{mode.hint}</p>
        {settings.endMode !== "stop" ? (
          <div className="flex flex-wrap gap-2">
            {TIMES.map((seconds) => (
              <Chip
                key={seconds}
                selected={settings.seconds === seconds}
                disabled={!youHost || busy}
                onClick={() => patch({ seconds })}
              >
                {seconds === 120 ? "2 min" : `${seconds}s`}
              </Chip>
            ))}
          </div>
        ) : null}
        <Stepper
          label="Única"
          value={settings.uniquePoints}
          min={10}
          max={200}
          step={10}
          disabled={!youHost || busy}
          onChange={(uniquePoints) =>
            patch({
              uniquePoints,
              sharedPoints: Math.min(settings.sharedPoints, uniquePoints),
            })
          }
        />
        <Stepper
          label="Repetida"
          value={settings.sharedPoints}
          min={0}
          max={settings.uniquePoints}
          step={10}
          disabled={!youHost || busy}
          onChange={(sharedPoints) => patch({ sharedPoints })}
        />
        <div>
          <h3 className="font-display text-2xl">Letras fuera</h3>
          <p className="text-sm text-ink/70">
            {excluded.length
              ? `No salen: ${excluded.join(", ")}`
              : "Salen todas. Toca las que quieres sacar del sorteo."}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip
              selected={hard.every((letter) => excluded.includes(letter))}
              disabled={!youHost || busy}
              onClick={toggleHard}
            >
              Difíciles
            </Chip>
            <Chip
              selected={excluded.length === 0}
              disabled={!youHost || busy}
              onClick={() => patch({ excludedLetters: [] })}
            >
              Todas
            </Chip>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {LETTERS.map((letter) => {
              const out = excluded.includes(letter);
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={!youHost || busy}
                  aria-pressed={out}
                  aria-label={out ? `Volver a usar ${letter}` : `Sacar ${letter}`}
                  onClick={() => toggleLetter(letter)}
                  className={`press grid h-11 place-items-center rounded-xl border-2 border-ink font-display text-lg disabled:opacity-50 ${out ? "bg-ink text-cream" : "bg-cream text-ink"}`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-display text-2xl">Categorías</h2>
        <div className="flex flex-wrap gap-2">
          {[...catalog, ...extras].map((category) => (
            <Chip
              key={category}
              selected={settings.categories.includes(category)}
              disabled={!youHost || busy}
              onClick={() => toggleCategory(category)}
            >
              {category}
            </Chip>
          ))}
        </div>
        {youHost ? (
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              addCustom();
            }}
          >
            <input
              value={custom}
              maxLength={22}
              placeholder="Otra categoría"
              onChange={(event) => setCustom(event.target.value)}
              className="min-w-0 flex-1 rounded-2xl border-2 border-ink bg-cream px-4 py-3 text-lg font-semibold outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal"
            />
            <Button variant="ink" type="submit" aria-label="Agregar categoría" disabled={busy}>
              <Plus className="size-5" />
            </Button>
          </form>
        ) : null}
        <details className="mt-3 rounded-2xl border-2 border-ink bg-cream px-4 py-3">
          <summary className="cursor-pointer font-display text-lg">Cómo se puntúa</summary>
          <ul className="mt-2 space-y-1 text-sm">
            <li>Empieza con la letra. Mayúsculas y tildes no importan. La ñ sí.</li>
            <li>Única y válida: {settings.uniquePoints}.</li>
            <li>Válida pero repetida: {settings.sharedPoints}.</li>
            <li>Vacía, inválida o con otra letra: 0.</li>
            <li>Los demás votan. Si hay empate, vale. El anfitrión puede decidir.</li>
          </ul>
        </details>
      </section>

      <Banner text={banner} />
      {youHost ? (
        <Button size="lg" disabled={busy || settings.categories.length < 3} onClick={onStart}>
          {busy ? "Abriendo ronda…" : "Comenzar partida"}
        </Button>
      ) : (
        <p className="rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold">
          Esperando a que {host?.name ?? "el anfitrión"} comience.
        </p>
      )}
    </div>
  );
}

function Chip({
  selected,
  disabled,
  onClick,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onClick}
      className={`press raise-sm min-h-11 rounded-full border-2 border-ink px-4 py-2 font-semibold disabled:opacity-50 ${selected ? "bg-ink text-cream" : "bg-cream text-ink"}`}
    >
      {children}
    </button>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="press raise-sm grid size-11 place-items-center rounded-xl border-2 border-ink bg-cream font-display text-2xl disabled:opacity-40"
          disabled={disabled || value <= min}
          onClick={() => onChange(Math.max(min, value - step))}
          aria-label={`Bajar ${label}`}
        >
          −
        </button>
        <span className="w-12 text-center font-display text-2xl">{value}</span>
        <button
          type="button"
          className="press raise-sm grid size-11 place-items-center rounded-xl border-2 border-ink bg-cream font-display text-2xl disabled:opacity-40"
          disabled={disabled || value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
          aria-label={`Subir ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}
