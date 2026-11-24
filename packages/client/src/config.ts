// Base URL of the Vibemosphere API.
// Locally it falls back to the dev server; in production set VITE_API_URL
// (e.g. https://vibemosphere-api.onrender.com) in the hosting dashboard.
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
