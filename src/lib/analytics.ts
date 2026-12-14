export interface TrackEventPayload {
  branch?: string;
  label?: string;
  value?: string | number;
  [key: string]: unknown;
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function trackEvent(eventName: string, payload: TrackEventPayload = {}): void {
  const eventRecord = {
    event: eventName,
    timestamp: new Date().toISOString(),
    ...payload,
  };

  if (typeof window !== 'undefined') {
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(eventRecord);
    }
    window.dispatchEvent(new CustomEvent('heliox:analytics', { detail: eventRecord }));
  }
}
