export function usageAdmin(
  db: { from(name: string): unknown },
  auth: { userId?: string; method: string },
  request: { query?: Record<string, unknown>; body?: unknown },
  response: { setHeader(name: string, value: string): void; status(code: number): unknown },
  action: string,
): Promise<unknown>;
