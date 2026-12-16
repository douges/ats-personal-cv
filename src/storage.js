const STORAGE_PREFIX = "trilha.";

export function readStored(key, fallback) {
  const stored = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
  return stored ? JSON.parse(stored) : fallback;
}

export function writeStored(key, value) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch (error) {
    console.error(`Não foi possível salvar ${key} no armazenamento local.`, error);
    throw new Error("Não foi possível salvar os dados neste navegador.");
  }
}
