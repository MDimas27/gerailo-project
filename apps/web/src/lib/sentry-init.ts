// Sentry (Task ⑧ W4-LAUNCH-GATE; ACC dependency 6 Des). Init **no-op** bila
// VITE_SENTRY_DSN kosong (stop condition a) — tidak ada pengiriman apa pun.
// Tanpa PII: tanpa sendDefaultPii, tanpa user data; tracesSampleRate = 0.
export function initSentry(
  dsn: string | undefined,
  pasang: (dsn: string) => void,
): boolean {
  if (!dsn) {
    return false;
  }
  pasang(dsn);
  return true;
}
