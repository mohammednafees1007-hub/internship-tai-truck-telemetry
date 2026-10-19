export const PI_LIVE = new URLSearchParams(window.location.search).get('mode') !== 'demo';
export const apiUrl = (value: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${value.replace(/^\//, '')}`;
export const fmt = (value: unknown, places = 1) => typeof value === 'number' && Number.isFinite(value) ? value.toFixed(places) : '—';
