/**
 * Safely extracts an internal post-authentication redirect path from router location state.
 */
export function getSafeRedirectPath(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof state.from === 'object' &&
    state.from !== null &&
    'pathname' in state.from &&
    typeof state.from.pathname === 'string'
  ) {
    const { pathname } = state.from;
    if (pathname.startsWith('/') && !pathname.startsWith('//')) {
      return pathname;
    }
  }

  return '/';
}
