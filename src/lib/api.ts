export function getToken(): string | null {
  return localStorage.getItem('voltcart_token');
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem('voltcart_token', token);
  else localStorage.removeItem('voltcart_token');
}

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {})
  };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatPrice(amount: number | string | null | undefined, symbol = '₹'): string {
  const num = Number(amount || 0);
  return `${symbol}${num.toLocaleString('en-IN')}`;
}
