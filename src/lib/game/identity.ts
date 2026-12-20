const ID_KEY = "chanton-player";
const NAME_KEY = "chanton-name";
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
