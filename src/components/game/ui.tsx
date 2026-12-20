import { Link } from "@tanstack/react-router";
import { ArrowLeft, Crown, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { isMuted, subscribeMute, toggleMuted, unlockAudio } from "@/lib/game/audio";

const CHIPS = [
  "bg-coral text-cream",
  "bg-teal text-cream",
  "bg-amber text-ink",
  "bg-ink text-cream",
  "bg-cream text-coral",
  "bg-cream text-teal",
  "bg-amber text-coral",
  "bg-ink text-amber",
] as const;

export function chipClass(index: number): string {
  return CHIPS[((index % CHIPS.length) + CHIPS.length) % CHIPS.length] ?? CHIPS[0];
}

export function initial(name: string): string {
  const char = name.trim().charAt(0);
  return char ? char.toLocaleUpperCase("es") : "?";
}

export function Shell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const onGesture = () => unlockAudio();
    const onVisible = () => {
      if (document.visibilityState === "visible") unlockAudio();
    };
    window.addEventListener("pointerdown", onGesture);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-paper text-ink">
      <div className="relative mx-auto w-full max-w-xl px-4 py-5 pb-28">{children}</div>
    </div>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display leading-none ${className}`}>
      CHANT<span className="text-coral">ÓN</span>
    </span>
  );
}

export function useSound(): [boolean, () => void] {
  const [muted, setMutedState] = useState(false);
  useEffect(() => {
    setMutedState(isMuted());
    return subscribeMute(() => setMutedState(isMuted()));
  }, []);
  return [
    muted,
    () => {
      unlockAudio();
      toggleMuted();
    },
  ];
}

export function TopBar({ code }: { code?: string }) {
  const [muted, toggle] = useSound();
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <Link to="/" className="inline-flex items-center gap-2 rounded-xl">
        <ArrowLeft className="size-5" aria-hidden />
        <Wordmark className="text-2xl" />
      </Link>
      <div className="flex items-center gap-2">
        {code ? (
          <span className="raise-sm rounded-xl border-2 border-ink bg-cream px-3 py-1 font-display tracking-widest">
            {code}
          </span>
        ) : null}
        <button
          type="button"
          className="press raise-sm grid size-11 place-items-center rounded-xl border-2 border-ink bg-cream"
          aria-label={muted ? "Activar sonido" : "Silenciar"}
          aria-pressed={!muted}
          onClick={toggle}
        >
          {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>
      </div>
    </div>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ink" | "ghost" | "amber";
  size?: "md" | "lg";
};

const VARIANTS: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-coral text-cream",
  ink: "bg-ink text-cream",
  ghost: "bg-cream text-ink",
  amber: "bg-amber text-ink",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const sizing = size === "lg" ? "w-full px-4 py-4 text-2xl" : "px-4 py-3 text-lg";
  return (
    <button
      type={type}
      className={`press raise inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-ink text-center font-display leading-tight disabled:opacity-50 ${VARIANTS[variant]} ${sizing} ${className}`}
      {...props}
    />
  );
}

export function Banner({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="rounded-2xl border-2 border-ink bg-amber px-4 py-3 font-semibold">
      {text}
    </p>
  );
}

export function Avatar({ name, color, host = false }: { name: string; color: number; host?: boolean }) {
  return (
    <span className="relative shrink-0">
      <span
        className={`grid size-11 place-items-center rounded-full border-2 border-ink font-display text-lg ${chipClass(color)}`}
      >
        {initial(name)}
      </span>
      {host ? (
        <Crown className="absolute -top-1 -right-1 size-4 fill-amber text-ink" aria-label="Anfitrión" />
      ) : null}
    </span>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = props.id ?? props.name;
  return (
    <label className="block" htmlFor={id}>
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      <input
        id={id}
        className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 text-lg font-semibold outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal"
        {...props}
      />
    </label>
  );
}
