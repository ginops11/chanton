import { Check } from "lucide-react";
import { AVATARS } from "@/lib/game/avatars";

export function AvatarPicker({
  value,
  onChange,
  label = "Tu avatar",
}: {
  value: string;
  onChange: (avatarId: string) => void;
  label?: string;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 block text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-5 gap-2">
        {AVATARS.map((avatar) => {
          const selected = avatar.id === value;
          return (
            <button
              key={avatar.id}
              type="button"
              aria-label={avatar.name}
              aria-pressed={selected}
              title={avatar.name}
              onClick={() => onChange(avatar.id)}
              className={`press relative grid aspect-square min-h-12 w-full place-items-center rounded-2xl border-2 p-0.5 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal ${
                selected ? "raise-sm border-ink bg-amber" : "border-ink/25 bg-paper"
              }`}
            >
              <img
                src={avatar.src}
                alt=""
                width={512}
                height={512}
                loading="lazy"
                decoding="async"
                draggable={false}
                className={`size-full rounded-full border-2 object-cover ${selected ? "border-ink" : "border-transparent"}`}
                style={{ backgroundColor: avatar.bg }}
              />
              {selected ? (
                <span
                  aria-hidden
                  className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border-2 border-ink bg-coral text-cream"
                >
                  <Check className="size-3" strokeWidth={4} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
