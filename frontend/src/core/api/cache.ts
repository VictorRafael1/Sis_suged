// CACHE SIMPLES NA MEMÓRIA
// Guarda por 1 minuto o resultado de algumas consultas (ex.: lista de escolas) para o site
// não pedir a mesma coisa ao servidor toda hora. Some ao recarregar a página.
//
const store = new Map<string, { data: unknown; expiresAt: number }>();

const TTL = 60 * 1000; // 1 minute

// Lê do cache (devolve null se não existe ou se já venceu).
export function getCache<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { store.delete(key); return null; }
  return entry.data as T;
}

// Guarda um valor no cache.
export function setCache(key: string, data: unknown, ttl = TTL) {
  store.set(key, { data, expiresAt: Date.now() + ttl });
}

// Apaga entradas do cache. Use depois de criar/editar/excluir algo, para a lista ser buscada de novo.
// Sem argumentos apaga tudo; com argumentos apaga as chaves que começam com o texto informado.
export function invalidate(...keys: string[]) {
  if (keys.length === 0) { store.clear(); return; }
  for (const key of keys) {
    for (const k of store.keys()) {
      if (k.startsWith(key)) store.delete(k);
    }
  }
}

// Usa o cache se tiver; se não, executa a busca (fetcher) e guarda o resultado.
export async function withCache<T>(key: string, fetcher: () => Promise<T>, ttl = TTL): Promise<T> {
  const cached = getCache<T>(key);
  if (cached !== null) return cached;
  const data = await fetcher();
  setCache(key, data, ttl);
  return data;
}
