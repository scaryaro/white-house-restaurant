export class ApiError extends Error {
  constructor(public status: number, message: string, public data?: any) { super(message); }
}

const BASE = '/api/v1';
const TIMEOUT_MS = 25_000;
let refreshing: Promise<boolean> | null = null;

/** fetch with a hard deadline so a stalled connection cannot leave a button spinning forever. */
async function timedFetch(input: string, init: RequestInit) {
  try {
    return await fetch(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    const timedOut = (e as Error)?.name === 'TimeoutError' || (e as Error)?.name === 'AbortError';
    throw new ApiError(0, timedOut
      ? 'The server took too long to respond. Check your connection and try again.'
      : 'Network error. Check your connection and try again.');
  }
}

async function parse(res: Response) {
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const m = data?.message;
    throw new ApiError(res.status, Array.isArray(m) ? m.join('. ') : m || res.statusText || 'Something went wrong', data);
  }
  return data;
}

function refresh() {
  refreshing ??= timedFetch(`${BASE}/admin/auth/refresh`, { method: 'POST', headers: { 'X-Requested-With': 'whitehouse' }, credentials: 'same-origin' })
    .then((r) => r.ok).catch(() => false).finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const init: RequestInit = {
    method: opts.method || (opts.body || opts.form ? 'POST' : 'GET'), credentials: 'same-origin',
    headers: { 'X-Requested-With': 'whitehouse', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
    body: opts.form ?? (opts.body ? JSON.stringify(opts.body) : undefined),
  };
  let res = await timedFetch(BASE + path, init);
  if (res.status === 401 && path.startsWith('/admin') && !path.startsWith('/admin/auth/login') && !path.startsWith('/admin/auth/refresh')) {
    if (await refresh()) res = await timedFetch(BASE + path, init);
  }
  return parse(res);
}

/** Multipart upload with progress (fetch cannot report upload progress). */
export function upload<T = any>(path: string, form: FormData, onProgress?: (pct: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', BASE + path);
    xhr.setRequestHeader('X-Requested-With', 'whitehouse');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new ApiError(0, 'Network error. Check your connection and try again.'));
    xhr.onload = () => {
      let data: any = null;
      try { data = JSON.parse(xhr.responseText); } catch { /* not json */ }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(data);
      const m = data?.message;
      reject(new ApiError(xhr.status, Array.isArray(m) ? m.join('. ') : m || 'Upload failed', data));
    };
    xhr.send(form);
  });
}

/** Server-component fetch (SSR + ISR). Returns null if the API is unreachable so pages still render. */
export async function serverGet<T>(path: string, revalidate = 30): Promise<T | null> {
  try {
    const base = process.env.INTERNAL_API_URL || 'http://127.0.0.1:4000';
    // A hung API must not hang the page render.
    const res = await fetch(`${base}/api/v1${path}`, { next: { revalidate }, signal: AbortSignal.timeout(8_000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
}
