import { useNavigate } from "@tanstack/react-router";
import { Hand, Timer, Users } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createRoom } from "@/lib/game/api";
import { unlockAudio } from "@/lib/game/audio";
import {
  getPlayerId,
  getStoredAvatar,
  getStoredName,
  storeAvatar,
  storeName,
} from "@/lib/game/identity";
import { cleanName } from "@/lib/game/rules";
import { AvatarPicker } from "./avatar-picker";
import { Banner, Button, Field, Shell, Wordmark } from "./ui";

function nickFrom(form: HTMLFormElement, fallback: string): string {
  const field = form.elements.namedItem("nickname");
  if (field instanceof HTMLInputElement) return field.value;
  return fallback;
}

export function HomeScreen() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"create" | "join" | null>(null);
  const lock = useRef(false);

  useEffect(() => {
    setName((current) => current || getStoredName());
    setAvatar((current) => current || getStoredAvatar());
  }, []);

  function chooseAvatar(next: string) {
    setAvatar(next);
    storeAvatar(next);
  }

  async function createFrom(raw: string) {
    if (lock.current) return;
    unlockAudio();
    const cleaned = cleanName(raw);
    if (!cleaned) {
      setError("Escribe cómo te van a ver en la sala.");
      return;
    }
    lock.current = true;
    setPending("create");
    setError("");
    setName(cleaned);
    storeName(cleaned);
    try {
      const result = await createRoom({
        data: { playerId: getPlayerId(), name: cleaned, avatar: avatar || getStoredAvatar() },
      });
      if (!result?.ok) {
        setError(result?.error || "No pude crear la sala. Intenta otra vez.");
        return;
      }
      await navigate({ to: "/sala/$code", params: { code: result.code } });
      if (!window.location.pathname.toUpperCase().includes(result.code)) {
        window.location.assign(`/sala/${result.code}`);
      }
    } catch {
      setError("No pude crear la sala. Intenta otra vez.");
    } finally {
      lock.current = false;
      setPending(null);
    }
  }

  function typedName(): string {
    const field = document.getElementById("player-name");
    if (field instanceof HTMLInputElement && field.value.trim()) return field.value;
    return name;
  }

  function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void createFrom(nickFrom(event.currentTarget, typedName()));
  }

  function startCreate() {
    void createFrom(typedName());
  }

  async function onJoin(event: { preventDefault(): void; currentTarget: EventTarget | null }) {
    event.preventDefault();
    if (lock.current) return;
    unlockAudio();
    const target = event.currentTarget;
    const form = target instanceof HTMLButtonElement ? target.form : null;
    const raw = form ? nickFrom(form, name) : name;
    const cleaned = cleanName(raw);
    const next = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    if (!cleaned) {
      setError("Escribe cómo te van a ver en la sala.");
      return;
    }
    if (next.length !== 4) {
      setError("El código tiene 4 caracteres.");
      return;
    }
    setName(cleaned);
    storeName(cleaned);
    await navigate({ to: "/sala/$code", params: { code: next } });
  }

  return (
    <Shell>
      <div className="rise flex flex-col gap-6 pt-6">
        <p className="text-sm font-semibold tracking-widest uppercase">Juego de palabras</p>
        <div className="flex items-end justify-between gap-4">
          <Wordmark className="text-6xl sm:text-7xl" />
          <div className="pop grid size-24 shrink-0 rotate-[-8deg] place-items-center rounded-full border-2 border-dashed border-ink bg-amber">
            <Hand className="size-10" aria-hidden />
          </div>
        </div>
        <p className="max-w-sm text-xl font-semibold leading-snug">
          Piensa rápido. Escribe primero. ¡Páreme la mano!
        </p>
        <ul className="grid gap-2">
          <Step icon={<Timer className="size-5" />} text="Sale una letra. Todos escriben a la vez." />
          <Step icon={<Hand className="size-5" />} text="El primero grita y para la ronda." />
          <Step icon={<Users className="size-5" />} text="Única vale más. Repetida vale la mitad." />
        </ul>
        <form onSubmit={onCreate} className="raise space-y-4 rounded-3xl border-2 border-ink bg-cream p-4">
          <Field
            id="player-name"
            label="Tu nombre"
            name="nickname"
            autoComplete="nickname"
            enterKeyHint="go"
            maxLength={20}
            placeholder="Como te dicen"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <AvatarPicker
            value={avatar}
            onChange={chooseAvatar}
            label="Tu avatar (para crear o unirte)"
          />
          <Banner text={error} />
          <Button
            type="button"
            className="w-full"
            disabled={pending !== null}
            aria-busy={pending === "create"}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              startCreate();
            }}
            onClick={startCreate}
          >
            {pending === "create" ? "Creando sala…" : "Crear partida"}
          </Button>
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Field
                label="Código"
                name="code"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                maxLength={4}
                placeholder="AB3K"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                enterKeyHint="go"
              />
            </div>
            <Button variant="ink" disabled={pending !== null} onClick={(event) => void onJoin(event)}>
              Unirme
            </Button>
          </div>
        </form>
        <p className="text-sm text-ink/70">Hasta 30 amigos. Sin cuentas. La sala guarda la letra, el reloj y los puntos.</p>
      </div>
    </Shell>
  );
}

function Step({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-cream px-3 py-2">
      <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-amber">
        {icon}
      </span>
      <span className="font-semibold">{text}</span>
    </li>
  );
}