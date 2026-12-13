import type { ApiErrorBody } from '../types/api';

const DEFAULT_API_BASE_URL = 'http://localhost:3000';

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL;
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly messages: string[];
  readonly path?: string;
  readonly timestamp?: string;

  constructor(
    statusCode: number,
    messages: string[],
    path?: string,
    timestamp?: string,
  ) {
    super(messages.join(' | ') || `Error HTTP ${statusCode}`);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.messages = messages;
    this.path = path;
    this.timestamp = timestamp;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  token?: string | null;
  skipAuth?: boolean;
}

type TokenGetter = () => string | null;
type UnauthorizedHandler = () => void;

let tokenGetter: TokenGetter = () => null;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function configureHttpClient(options: {
  getToken: TokenGetter;
  onUnauthorized?: UnauthorizedHandler;
}): void {
  tokenGetter = options.getToken;
  unauthorizedHandler = options.onUnauthorized ?? null;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${getApiBaseUrl()}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function normalizeMessages(raw: ApiErrorBody | string | null, status: number): string[] {
  if (typeof raw === 'string' && raw.trim()) {
    return [raw.trim()];
  }
  if (raw && typeof raw === 'object' && raw.message !== undefined) {
    if (Array.isArray(raw.message)) {
      return raw.message.map(String);
    }
    if (typeof raw.message === 'string') {
      return [raw.message];
    }
  }
  return [`Error HTTP ${status}`];
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, query, token, skipAuth = false } = options;
  const activeToken = skipAuth ? null : (token ?? tokenGetter());

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, [
      `No se pudo conectar con la API en ${getApiBaseUrl()}. Verifica que el backend esté activo y CORS configurado.`,
    ]);
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const rawBody =
    response.status === 204
      ? null
      : isJson
        ? ((await response.json().catch(() => null)) as ApiErrorBody | T | null)
        : await response.text().catch(() => '');

  if (!response.ok) {
    const errorBody =
      rawBody && typeof rawBody === 'object' ? (rawBody as ApiErrorBody) : null;
    const messages = normalizeMessages(
      typeof rawBody === 'string' ? rawBody : errorBody,
      response.status,
    );

    if (response.status === 401 && activeToken && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(
      response.status,
      messages,
      errorBody?.path ?? path,
      errorBody?.timestamp,
    );
  }

  return rawBody as T;
}
