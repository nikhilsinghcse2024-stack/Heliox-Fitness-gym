export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  isJson: boolean;
  data: T | null;
}

export async function safeJsonFetch<T>(
  url: string,
  init?: RequestInit
): Promise<SafeJsonResult<T>> {
  const res = await fetch(url, init);
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!isJson) {
    return {
      ok: false,
      status: res.status,
      isJson: false,
      data: null,
    };
  }

  try {
    const data = (await res.json()) as T;
    return {
      ok: res.ok,
      status: res.status,
      isJson: true,
      data,
    };
  } catch {
    return {
      ok: false,
      status: res.status,
      isJson: false,
      data: null,
    };
  }
}
