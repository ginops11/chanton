// The 20 funny avatars approved by Gino (designed by Webby). Only the id is
// stored per player; the image path is resolved here.

export interface AvatarDef {
  id: string;
  name: string;
  src: string;
  bg: string;
  alt: string;
}

export const AVATARS: readonly AvatarDef[] = [
  {
    id: "capibara-zen",
    name: "Capibara zen",
    src: "/avatars/capibara-zen.webp",
    bg: "#FDCF6E",
    alt: "Capibara tranquila con los ojos cerrados y una naranja en la cabeza",
  },
  {
    id: "aguacate-drama",
    name: "Aguacate dramático",
    src: "/avatars/aguacate-drama.webp",
    bg: "#6FBBB1",
    alt: "Aguacate con cara de susto dramático y la boca abierta",
  },
  {
    id: "llama-chismosa",
    name: "Llama chismosa",
    src: "/avatars/llama-chismosa.webp",
    bg: "#FD958C",
    alt: "Llama con mirada pícara de lado y cara de chisme",
  },
  {
    id: "tostada-susto",
    name: "Tostada asustada",
    src: "/avatars/tostada-susto.webp",
    bg: "#6FBBB3",
    alt: "Rebanada de pan tostado aterrada, con ojos enormes y mantequilla encima",
  },
  {
    id: "perezoso-apuro",
    name: "Perezoso apurado",
    src: "/avatars/perezoso-apuro.webp",
    bg: "#FDC96D",
    alt: "Perezoso con vincha deportiva, en pánico y sudando de apuro",
  },
  {
    id: "pulpo-ocupado",
    name: "Pulpo ocupado",
    src: "/avatars/pulpo-ocupado.webp",
    bg: "#FEC9A3",
    alt: "Pulpo morado mareado con ojos en espiral, sosteniendo lápiz, cuchara y taza",
  },
  {
    id: "empanada-diva",
    name: "Empanada diva",
    src: "/avatars/empanada-diva.webp",
    bg: "#FE9389",
    alt: "Empanada diva con pestañas largas, labios pintados y lentes de estrella",
  },
  {
    id: "rana-cantante",
    name: "Rana cantante",
    src: "/avatars/rana-cantante.webp",
    bg: "#FDC862",
    alt: "Rana verde cantando ópera con corbatín rojo",
  },
  {
    id: "platano-cool",
    name: "Plátano cool",
    src: "/avatars/platano-cool.webp",
    bg: "#70BDB6",
    alt: "Plátano con lentes oscuros y sonrisa confiada",
  },
  {
    id: "gato-detective",
    name: "Gato detective",
    src: "/avatars/gato-detective.webp",
    bg: "#FFCD9C",
    alt: "Gato naranja con gorra de detective mirando por una lupa",
  },
  {
    id: "chile-bravo",
    name: "Chile bravo",
    src: "/avatars/chile-bravo.webp",
    bg: "#FBC464",
    alt: "Ají rojo furioso, con los dientes apretados y vapor saliendo",
  },
  {
    id: "cafe-nervioso",
    name: "Café nervioso",
    src: "/avatars/cafe-nervioso.webp",
    bg: "#72BDB6",
    alt: "Taza de café con cara de nervios, sudando y con el café salpicando",
  },
  {
    id: "tortuga-veloz",
    name: "Tortuga veloz",
    src: "/avatars/tortuga-veloz.webp",
    bg: "#FE8F86",
    alt: "Tortuga con casco de carreras y sonrisa decidida de velocista",
  },
  {
    id: "alpaca-flequillo",
    name: "Alpaca con flequillo",
    src: "/avatars/alpaca-flequillo.webp",
    bg: "#72BBB4",
    alt: "Alpaca blanca con flequillo enorme tapándole un ojo, cara de aburrida",
  },
  {
    id: "huevo-cool",
    name: "Huevo cool",
    src: "/avatars/huevo-cool.webp",
    bg: "#FF948A",
    alt: "Huevo frito con lentes oscuros y sonrisa relajada",
  },
  {
    id: "pina-fiesta",
    name: "Piña fiestera",
    src: "/avatars/pina-fiesta.webp",
    bg: "#6DBDB5",
    alt: "Piña feliz con gorro de fiesta y confeti alrededor",
  },
  {
    id: "mapache-pillo",
    name: "Mapache pillo",
    src: "/avatars/mapache-pillo.webp",
    bg: "#F5BA60",
    alt: "Mapache con sonrisa traviesa sosteniendo una galleta",
  },
  {
    id: "nube-llorona",
    name: "Nube llorona",
    src: "/avatars/nube-llorona.webp",
    bg: "#FFC6A1",
    alt: "Nube blanca llorando a mares de forma dramática",
  },
  {
    id: "loro-parlanchin",
    name: "Loro parlanchín",
    src: "/avatars/loro-parlanchin.webp",
    bg: "#6DBDB6",
    alt: "Loro rojo con el pico abierto hablando sin parar",
  },
  {
    id: "cuy-campeon",
    name: "Cuy campeón",
    src: "/avatars/cuy-campeon.webp",
    bg: "#FE9084",
    alt: "Cuy tricolor sonriente con una medalla de oro",
  },
];

export type AvatarId = (typeof AVATARS)[number]["id"];

const BY_ID = new Map(AVATARS.map((avatar) => [avatar.id, avatar]));

export function isValidAvatarId(value: unknown): value is string {
  return typeof value === "string" && BY_ID.has(value);
}

export function getAvatarById(id: unknown): AvatarDef | null {
  return typeof id === "string" ? (BY_ID.get(id) ?? null) : null;
}

/** Small stable string hash (FNV-1a), so the same seed always maps to the same avatar. */
function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

/**
 * Deterministic fallback for players without a (valid) avatar, e.g. players who
 * joined before avatars existed. Same seed, same avatar on every device.
 */
export function getDefaultAvatarForPlayer(seed: string): AvatarDef {
  const index = hashSeed(seed || "chanton") % AVATARS.length;
  return AVATARS[index] ?? AVATARS[0]!;
}

/** The avatar to show for a player: the chosen one if valid, otherwise the deterministic fallback. */
export function resolveAvatar(avatarId: unknown, seed: string): AvatarDef {
  return getAvatarById(avatarId) ?? getDefaultAvatarForPlayer(seed);
}

export function getRandomAvatarId(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  const index = (bytes[0] ?? 0) % AVATARS.length;
  return (AVATARS[index] ?? AVATARS[0]!).id;
}
