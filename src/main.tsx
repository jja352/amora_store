import {ClerkProvider} from '@clerk/react';
import {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {
  CLERK_PUBLISHABLE_KEY,
  ClerkConfigStatusContext,
  ClerkConfiguredContext,
  clerkAppearance,
  getClerkAllowedRedirectOrigins,
  isClerkConfigured,
  isValidPublishableKeyFormat,
  type ClerkConfigStatus,
} from './lib/clerkConfig';

const spaNavigate = (to: string, replace = false) => {
  if (typeof window === 'undefined') return;
  try {
    const resolved = new URL(to, window.location.origin);
    if (resolved.origin !== window.location.origin) {
      if (resolved.protocol === 'https:' || resolved.protocol === 'http:') {
        window.location.assign(resolved.toString());
      }
      return;
    }
    const target = `${resolved.pathname}${resolved.search}${resolved.hash}`;
    if (replace) {
      window.history.replaceState({}, '', target);
    } else {
      window.history.pushState({}, '', target);
    }
    window.dispatchEvent(new PopStateEvent('popstate'));
  } catch {
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
};

function ClerkAppShell({publishableKey}: {publishableKey: string}) {
  return (
    <ClerkConfigStatusContext.Provider value={{ready: true, issue: null, message: null}}>
      <ClerkConfiguredContext.Provider value={true}>
        <ClerkProvider
          publishableKey={publishableKey}
          appearance={clerkAppearance}
          allowedRedirectOrigins={getClerkAllowedRedirectOrigins()}
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          signInFallbackRedirectUrl="/checkout"
          signUpFallbackRedirectUrl="/checkout"
          afterSignOutUrl="/"
          routerPush={(to) => spaNavigate(to, false)}
          routerReplace={(to) => spaNavigate(to, true)}
        >
          <App />
        </ClerkProvider>
      </ClerkConfiguredContext.Provider>
    </ClerkConfigStatusContext.Provider>
  );
}

function ClerkRuntimeBootstrap() {
  const [status, setStatus] = useState<ClerkConfigStatus>({
    ready: isClerkConfigured,
    issue: null,
    message: null,
  });
  const [runtimeKey, setRuntimeKey] = useState<string>(isClerkConfigured ? CLERK_PUBLISHABLE_KEY : '');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/config', {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (!data.configured) {
          setRuntimeKey('');
          setStatus({
            ready: false,
            issue: typeof data.configIssue === 'string' ? data.configIssue : null,
            message: typeof data.message === 'string' ? data.message : null,
          });
          return;
        }
        const candidate =
          (typeof data.publishableKey === 'string' ? data.publishableKey.trim() : '') ||
          CLERK_PUBLISHABLE_KEY;
        if (isValidPublishableKeyFormat(candidate)) {
          setRuntimeKey(candidate);
          setStatus({ready: true, issue: null, message: null});
        } else {
          setRuntimeKey('');
          setStatus({
            ready: false,
            issue: 'invalid_publishable_key',
            message:
              'CLERK_PUBLISHABLE_KEY is not a valid plaintext Clerk publishable key (pk_test_... or pk_live_...).',
          });
        }
      })
      .catch(() => {
        // Keep current client-only state if config endpoint is temporarily unreachable.
      });
    return () => {
      active = false;
    };
  }, []);

  if (status.ready && runtimeKey) {
    return <ClerkAppShell publishableKey={runtimeKey} />;
  }

  return (
    <ClerkConfigStatusContext.Provider value={status}>
      <ClerkConfiguredContext.Provider value={false}>
        <App />
      </ClerkConfiguredContext.Provider>
    </ClerkConfigStatusContext.Provider>
  );
}

const rootEl = document.getElementById('root')!;

createRoot(rootEl).render(<ClerkRuntimeBootstrap />);
