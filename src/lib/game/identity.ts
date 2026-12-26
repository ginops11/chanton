import { getRandomAvatarId, isValidAvatarId } from "./avatars";

const ID_KEY = "chanton-player";
const NAME_KEY = "chanton-name";
const AVATAR_KEY = "chanton-avatar";
const memory = new Map<string, string>();

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function writeStored(key: string, value: string): void {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode and some embedded previews block storage. The session copy is enough.
  }
}

export function getPlayerId(): string {
  const existing = readStored(ID_KEY);
  if (existing && /^p_[a-z0-9]{12}$/.test(existing)) return existing;
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const id = `p_${Array.from(bytes, (byte) => (byte % 36).toString(36)).join("")}`;
  writeStored(ID_KEY, id);
  return id;
}

export function getStoredName(): string {
  return readStored(NAME_KEY) ?? "";
}

export function storeName(name: string): void {
  writeStored(NAME_KEY, name);
}

/**
 * The avatar this browser last chose. The first time (nothing saved yet) a
 * random one is picked and remembered, so creating or joining is effortless.
 */
export function getStoredAvatar(): string {
  const existing = readStored(AVATAR_KEY);
  if (isValidAvatarId(existing)) return existing;
  const picked = getRandomAvatarId();
  writeStored(AVATAR_KEY, picked);
  return picked;
}

export function storeAvatar(avatar: string): void {
  if (isValidAvatarId(avatar)) writeStored(AVATAR_KEY, avatar);
}
