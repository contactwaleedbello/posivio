import type { Request } from "express";

const WINDOW_MS = 10 * 60 * 1000;

/** Gives each address so many tries in 10 minutes. Addresses stay in memory and are dropped after that. */
export function limiter(max: number) {
  let tries = new Map<string, number>();
  setInterval(() => (tries = new Map()), WINDOW_MS).unref();
  const spent = (req: Request) => tries.get(req.ip ?? "") ?? 0;
  return { over: (req: Request) => spent(req) >= max, spend: (req: Request) => void tries.set(req.ip ?? "", spent(req) + 1) };
}
