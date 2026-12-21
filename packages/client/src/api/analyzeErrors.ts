export type AnalyzeErrorKind = 'transient' | 'serviceUnavailable' | 'rateLimit' | 'offline';

export type AnalyzeRequestFailure = {
  kind: AnalyzeErrorKind | 'malformedResponse';
};

export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function isAnalyzeRequestFailure(error: unknown): error is AnalyzeRequestFailure {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'kind' in error &&
      typeof (error as { kind?: unknown }).kind === 'string'
  );
}
