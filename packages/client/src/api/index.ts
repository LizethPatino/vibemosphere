import { demoApi } from './demo';
import { liveApi } from './live';
import type { VibeApi } from './types';

/** `vite --mode demo` serves saved readings; any other mode talks to the server. */
export const isDemo = import.meta.env.MODE === 'demo';

export const api: VibeApi = isDemo ? demoApi : liveApi;
