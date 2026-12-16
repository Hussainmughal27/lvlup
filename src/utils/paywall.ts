/** Any screen can ask for the Pro sheet without passing props down. <PaywallHost> in App listens. */
export const PAYWALL_EVENT = 'atrova:paywall';

export function openPaywall(reason?: string): void {
  window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: reason ?? '' }));
}

/**
 * Billing is not connected yet. While this is true the Pro sheet has a "Preview Pro" button so the
 * app can be tried. Set it to false before a public release; the button then says "Coming soon".
 */
export const PRO_PREVIEW = true;
