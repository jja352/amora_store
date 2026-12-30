import {createContext, useContext} from 'react';

export const CLERK_PUBLISHABLE_KEY = (
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || ''
).trim();

export function isValidPublishableKeyFormat(value: string): boolean {
  return /^[\x21-\x7E]+$/.test(value) && /^pk_(test|live)_[A-Za-z0-9+/=_-]{10,}$/.test(value);
}

export const isClerkConfigured = isValidPublishableKeyFormat(CLERK_PUBLISHABLE_KEY);

export interface ClerkConfigStatus {
  ready: boolean;
  issue: string | null;
  message: string | null;
}

export const ClerkConfiguredContext = createContext<boolean>(isClerkConfigured);
export const ClerkConfigStatusContext = createContext<ClerkConfigStatus>({
  ready: isClerkConfigured,
  issue: null,
  message: null,
});

export function useClerkConfigured(): boolean {
  return useContext(ClerkConfiguredContext);
}

export function useClerkConfigStatus(): ClerkConfigStatus {
  return useContext(ClerkConfigStatusContext);
}

/**
 * Returns dynamic allowed redirect origins for the current runtime (never hardcodes localhost).
 */
export function getClerkAllowedRedirectOrigins(): string[] {
  if (typeof window === 'undefined' || !window.location?.origin) return [];
  return [window.location.origin];
}

/**
 * Detects whether the app is embedded inside a preview iframe (e.g. Google AI Studio preview),
 * where cross-origin OAuth providers like Google & Facebook require popup flow instead of framed redirects.
 */
export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Prevents open redirects by allowing only internal single-slash paths.
 */
export function getSafeRedirect(raw: string | null | undefined, fallback = '/checkout'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\r\n\t\0]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

/**
 * Builds an auth route URL using Clerk's standard redirect_url parameter.
 */
export function buildAuthPath(
  mode: 'sign-in' | 'sign-up',
  redirectUrl?: string | null,
  reason?: string | null,
): string {
  const params = new URLSearchParams();
  if (redirectUrl) {
    params.set('redirect_url', getSafeRedirect(redirectUrl, '/checkout'));
  }
  if (reason) {
    params.set('reason', reason);
  }
  const qs = params.toString();
  return `/${mode}${qs ? `?${qs}` : ''}`;
}

export const clerkAppearance = {
  layout: {
    socialButtonsPlacement: 'top' as const,
    socialButtonsVariant: 'blockButton' as const,
    showOptionalFields: false,
  },
  variables: {
    colorPrimary: '#1F4A3E',
    colorBackground: '#FAF8F4',
    colorText: '#1C1917',
    colorTextSecondary: '#57534E',
    colorInputBackground: '#FFFFFF',
    colorInputText: '#1C1917',
    borderRadius: '0.375rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'w-full shadow-none border border-[#E5E0D8] rounded-md bg-white',
    card: 'shadow-none border-0 bg-white',
    headerTitle: 'font-serif text-[#1C1917]',
    headerSubtitle: 'text-[#57534E]',
    socialButtonsBlockButton:
      'border border-[#E5E0D8] bg-white text-[#1C1917] hover:bg-[#F2EFE9] font-medium transition-colors',
    socialButtonsBlockButtonText: 'text-[#1C1917] font-medium',
    dividerLine: 'bg-[#E5E0D8]',
    dividerText: 'text-[#78716C]',
    formFieldLabel: 'text-[#44403C] font-medium',
    formFieldInput: 'border-[#E5E0D8] bg-[#FAF8F4] text-[#1C1917] focus:border-[#1F4A3E]',
    formButtonPrimary: 'bg-[#1F4A3E] hover:bg-[#173A30] text-[#FAF8F4]',
    footerActionLink: 'text-[#1F4A3E] hover:text-[#173A30] font-medium',
    footer: 'bg-[#FAF8F4]/70 border-t border-[#E5E0D8]',
  },
};
