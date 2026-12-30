import {useEffect, useState} from 'react';
import {
  AuthenticateWithRedirectCallback,
  ClerkFailed,
  ClerkLoaded,
  ClerkLoading,
  Show,
  SignIn,
  SignUp,
  UserButton,
  UserProfile,
  useAuth,
  useUser,
} from '@clerk/react';
import {AlertCircle, ExternalLink, Lock, Package, ShieldCheck} from 'lucide-react';
import type {AppView, Order} from '../types';
import {
  buildAuthPath,
  clerkAppearance,
  getSafeRedirect,
  isRunningInIframe,
  useClerkConfigStatus,
  useClerkConfigured,
} from '../lib/clerkConfig';
import {formatUsd} from '../utils/storage';

interface ClerkAuthNoticeProps {
  title: string;
  redirectNotice?: boolean;
  onNavigate: (view: AppView) => void;
}

function ClerkUnconfiguredCard({title, redirectNotice, onNavigate}: ClerkAuthNoticeProps) {
  const {issue, message} = useClerkConfigStatus();
  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <div className="border border-[#E5E0D8] bg-white p-8">
        <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md bg-[#1F4A3E]/10 text-[#1F4A3E]">
          <Lock className="h-5 w-5" />
        </div>
        <p className="text-xs font-medium tracking-wide text-[#8B5A2B]">Amorahaven Account</p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-[#1C1917]">{title}</h1>
        {redirectNotice && (
          <p className="mt-3 rounded-md border border-[#1F4A3E]/25 bg-[#1F4A3E]/5 px-3.5 py-2.5 text-sm text-[#1F4A3E]">
            Please sign in or create an account before proceeding to checkout. Your shopping bag stays saved.
          </p>
        )}
        <div className="mt-4 space-y-2.5 rounded-md border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="font-medium">
              {issue === 'masked_or_non_ascii_secret_key'
                ? 'Your CLERK_SECRET_KEY contains masked bullets (•)'
                : 'Complete Clerk setup to enable Google, Facebook, and email sign-in:'}
            </p>
          </div>
          {message && <p className="pl-6 font-medium text-amber-950">{message}</p>}
          <ol className="list-decimal space-y-1.5 pl-7">
            <li>
              From <strong>Clerk Dashboard &rarr; API Keys</strong>, paste your Publishable Key and Secret Key into the Secrets panel (<span className="font-mono">VITE_CLERK_PUBLISHABLE_KEY</span>, <span className="font-mono">CLERK_PUBLISHABLE_KEY</span>, and <span className="font-mono">CLERK_SECRET_KEY</span>), then click <strong>Apply</strong>.
            </li>
            <li>
              In <strong>Clerk Dashboard &rarr; User &amp; Authentication &rarr; Social Connections</strong>, enable <strong>Google</strong> and <strong>Facebook</strong> so both social login buttons appear here.
            </li>
            <li>
              Refresh the preview. (For Vercel, add the same three environment variables in Project Settings.)
            </li>
          </ol>
          <p className="pl-5 text-[11px] opacity-90">
            Checkout remains protected and will never bypass authentication while Clerk is unconfigured.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="mt-6 h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] text-sm font-medium text-[#1C1917] transition-colors hover:border-[#1F4A3E]"
        >
          Continue Browsing
        </button>
      </div>
    </div>
  );
}

function ClerkLoadErrorNotice() {
  return (
    <div
      role="alert"
      className="w-full rounded-md border border-red-200 bg-red-50 p-4 text-xs leading-relaxed text-red-800"
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="space-y-1">
          <p className="font-medium">Unable to load Clerk sign-in right now.</p>
          <p>
            Please verify that <span className="font-mono">VITE_CLERK_PUBLISHABLE_KEY</span> is valid for this environment and that this domain is allowed in your Clerk Dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}

function PreviewIframeNote() {
  const [inIframe, setInIframe] = useState(false);

  useEffect(() => {
    setInIframe(isRunningInIframe());
  }, []);

  if (!inIframe) return null;

  return (
    <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-[#78716C]">
      <ExternalLink className="h-3 w-3 shrink-0" />
      <span>
        Social sign-in (Google / Facebook) opens in a popup inside preview mode. Allow popups or open this site in a new tab if prompted.
      </span>
    </p>
  );
}

function SignedInRedirectGuard({
  target,
  onNavigate,
}: {
  target: string;
  onNavigate: (view: AppView, opts?: {redirect?: string; reason?: string}) => void;
}) {
  const {isLoaded, isSignedIn} = useAuth();

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    if (target.startsWith('/checkout')) {
      onNavigate('checkout');
    } else if (target.startsWith('/account')) {
      onNavigate('account');
    } else {
      window.history.replaceState({}, '', target);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [isLoaded, isSignedIn, target, onNavigate]);

  if (!isLoaded || !isSignedIn) return null;

  return (
    <div className="rounded-md border border-[#1F4A3E]/25 bg-[#1F4A3E]/5 px-4 py-3 text-center text-sm text-[#1F4A3E]">
      Signed in — returning you to {target.startsWith('/checkout') ? 'checkout' : 'your destination'} with your bag saved...
    </div>
  );
}

function GreetingUserButton({onNavigate}: {onNavigate: (view: AppView) => void}) {
  const {user} = useUser();
  const firstName = user?.firstName || user?.username || '';
  return (
    <div className="flex items-center gap-2">
      {firstName && (
        <span className="hidden max-w-[96px] truncate text-xs font-medium text-[#44403C] xl:inline">
          Hi, {firstName}
        </span>
      )}
      <button
        type="button"
        onClick={() => onNavigate('account')}
        className="hidden text-xs font-medium text-[#57534E] hover:text-[#1F4A3E] sm:inline"
      >
        Orders
      </button>
      <UserButton
        appearance={{
          elements: {
            avatarBox: 'h-8 w-8',
          },
        }}
      />
    </div>
  );
}

export function NavbarAuthControls({
  onNavigate,
  mobile = false,
}: {
  onNavigate: (view: AppView) => void;
  mobile?: boolean;
}) {
  const clerkReady = useClerkConfigured();
  if (!clerkReady) {
    return (
      <div className={`flex items-center gap-1.5 ${mobile ? 'w-full pt-2' : ''}`}>
        <button
          type="button"
          onClick={() => onNavigate('sign-in')}
          className={`inline-flex h-9 items-center justify-center rounded-md border border-[#E5E0D8] bg-white px-2.5 text-xs font-medium text-[#1C1917] whitespace-nowrap transition-colors hover:border-[#1F4A3E]/50 hover:text-[#1F4A3E] ${
            mobile ? 'flex-1 h-10' : ''
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => onNavigate('sign-up')}
          className={`inline-flex h-9 items-center justify-center rounded-md border border-[#1F4A3E] bg-[#1F4A3E]/10 px-2.5 text-xs font-medium text-[#1F4A3E] whitespace-nowrap transition-colors hover:bg-[#1F4A3E] hover:text-[#FAF8F4] ${
            mobile ? 'flex-1 h-10' : ''
          }`}
        >
          Sign Up
        </button>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1.5 ${mobile ? 'w-full pt-2' : ''}`}>
      <Show when="signed-out">
        <button
          type="button"
          onClick={() => onNavigate('sign-in')}
          className={`inline-flex h-9 items-center justify-center rounded-md border border-[#E5E0D8] bg-white px-2.5 text-xs font-medium text-[#1C1917] whitespace-nowrap transition-colors hover:border-[#1F4A3E]/50 hover:text-[#1F4A3E] ${
            mobile ? 'flex-1 h-10' : ''
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => onNavigate('sign-up')}
          className={`inline-flex h-9 items-center justify-center rounded-md border border-[#1F4A3E] bg-[#1F4A3E]/10 px-2.5 text-xs font-medium text-[#1F4A3E] whitespace-nowrap transition-colors hover:bg-[#1F4A3E] hover:text-[#FAF8F4] ${
            mobile ? 'flex-1 h-10' : ''
          }`}
        >
          Sign Up
        </button>
      </Show>
      <Show when="signed-in">
        {mobile ? (
          <div className="flex w-full items-center justify-between rounded-md border border-[#E5E0D8] bg-white px-3 py-2">
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="text-sm font-medium text-[#1F4A3E]"
            >
              My Account &amp; Orders
            </button>
            <UserButton />
          </div>
        ) : (
          <GreetingUserButton onNavigate={onNavigate} />
        )}
      </Show>
    </div>
  );
}

export function ClerkSignInView({
  onNavigate,
  redirectPath,
  reason,
}: {
  onNavigate: (view: AppView, opts?: {redirect?: string; reason?: string}) => void;
  redirectPath: string;
  reason: string | null;
}) {
  const clerkReady = useClerkConfigured();
  const safeTarget = getSafeRedirect(redirectPath, '/checkout');
  const fromCheckout = reason === 'checkout' || safeTarget.startsWith('/checkout');

  if (!clerkReady) {
    return (
      <ClerkUnconfiguredCard
        title="Welcome Back"
        redirectNotice={fromCheckout}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-12 sm:px-6">
      <div className="mb-6 text-center">
        <p className="text-xs font-medium tracking-wide text-[#8B5A2B]">Amorahaven Member Access</p>
        <h1 className="mt-1.5 font-serif text-3xl font-medium text-[#1C1917] sm:text-4xl">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-[#57534E]">
          Sign in with Google, Facebook, or your email to access your orders and protected checkout.
        </p>
      </div>

      {fromCheckout && (
        <div
          role="status"
          className="mb-5 w-full rounded-md border border-[#1F4A3E]/30 bg-[#1F4A3E]/5 px-4 py-3 text-center text-sm font-medium text-[#1F4A3E]"
        >
          Please sign in or create an account before proceeding to checkout. Your bag is preserved.
        </div>
      )}

      <ClerkLoading>
        <div className="w-full rounded-md border border-[#E5E0D8] bg-white p-8 text-center text-sm text-[#57534E]">
          Loading secure sign-in...
        </div>
      </ClerkLoading>
      <ClerkFailed>
        <ClerkLoadErrorNotice />
      </ClerkFailed>
      <ClerkLoaded>
        <SignedInRedirectGuard target={safeTarget} onNavigate={onNavigate} />
        <Show when="signed-out">
          <SignIn
            routing="path"
            path="/sign-in"
            oauthFlow="auto"
            signUpUrl={buildAuthPath('sign-up', safeTarget, fromCheckout ? 'checkout' : reason)}
            forceRedirectUrl={safeTarget}
            fallbackRedirectUrl={safeTarget}
            appearance={clerkAppearance}
          />
        </Show>
      </ClerkLoaded>

      <PreviewIframeNote />
      <p className="mt-4 text-center text-xs text-[#57534E]">
        New to Amorahaven?{' '}
        <button
          type="button"
          onClick={() =>
            onNavigate('sign-up', {redirect: safeTarget, reason: fromCheckout ? 'checkout' : undefined})
          }
          className="font-medium text-[#1F4A3E] underline-offset-4 hover:underline"
        >
          Create an account
        </button>
      </p>
    </div>
  );
}

export function ClerkSignUpView({
  onNavigate,
  redirectPath,
  reason,
}: {
  onNavigate: (view: AppView, opts?: {redirect?: string; reason?: string}) => void;
  redirectPath: string;
  reason: string | null;
}) {
  const clerkReady = useClerkConfigured();
  const safeTarget = getSafeRedirect(redirectPath, '/checkout');
  const fromCheckout = reason === 'checkout' || safeTarget.startsWith('/checkout');

  if (!clerkReady) {
    return (
      <ClerkUnconfiguredCard
        title="Create Your Account"
        redirectNotice={fromCheckout}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-12 sm:px-6">
      <div className="mb-6 text-center">
        <p className="text-xs font-medium tracking-wide text-[#8B5A2B]">Join Amorahaven</p>
        <h1 className="mt-1.5 font-serif text-3xl font-medium text-[#1C1917] sm:text-4xl">
          Create your Amorahaven account
        </h1>
        <p className="mt-2 text-sm text-[#57534E]">
          Continue with Google, Facebook, or email to save orders and complete checkout.
        </p>
      </div>

      {fromCheckout && (
        <div
          role="status"
          className="mb-5 w-full rounded-md border border-[#1F4A3E]/30 bg-[#1F4A3E]/5 px-4 py-3 text-center text-sm font-medium text-[#1F4A3E]"
        >
          Create your account to finish checkout — your shopping bag and prices stay saved.
        </div>
      )}

      <ClerkLoading>
        <div className="w-full rounded-md border border-[#E5E0D8] bg-white p-8 text-center text-sm text-[#57534E]">
          Loading secure account creation...
        </div>
      </ClerkLoading>
      <ClerkFailed>
        <ClerkLoadErrorNotice />
      </ClerkFailed>
      <ClerkLoaded>
        <SignedInRedirectGuard target={safeTarget} onNavigate={onNavigate} />
        <Show when="signed-out">
          <SignUp
            routing="path"
            path="/sign-up"
            oauthFlow="auto"
            signInUrl={buildAuthPath('sign-in', safeTarget, fromCheckout ? 'checkout' : reason)}
            forceRedirectUrl={safeTarget}
            fallbackRedirectUrl={safeTarget}
            appearance={clerkAppearance}
          />
        </Show>
      </ClerkLoaded>

      <PreviewIframeNote />
      <p className="mt-4 text-center text-xs text-[#57534E]">
        Already have an account?{' '}
        <button
          type="button"
          onClick={() =>
            onNavigate('sign-in', {redirect: safeTarget, reason: fromCheckout ? 'checkout' : undefined})
          }
          className="font-medium text-[#1F4A3E] underline-offset-4 hover:underline"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}

export function ClerkSSOCallbackView({
  onNavigate,
  redirectPath,
}: {
  onNavigate: (view: AppView) => void;
  redirectPath: string;
}) {
  const clerkReady = useClerkConfigured();
  const safeTarget = getSafeRedirect(redirectPath, '/checkout');

  if (!clerkReady) {
    return (
      <ClerkUnconfiguredCard
        title="Completing Sign In"
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
      <div className="w-full border border-[#E5E0D8] bg-white p-8">
        <p className="font-serif text-2xl font-medium text-[#1C1917]">Completing sign-in...</p>
        <p className="mt-2 text-sm text-[#57534E]">
          Returning you to Amorahaven with your shopping bag saved.
        </p>
        <ClerkFailed>
          <div className="mt-4">
            <ClerkLoadErrorNotice />
          </div>
        </ClerkFailed>
        <AuthenticateWithRedirectCallback
          signInFallbackRedirectUrl={safeTarget}
          signUpFallbackRedirectUrl={safeTarget}
          signInForceRedirectUrl={safeTarget}
          signUpForceRedirectUrl={safeTarget}
        />
      </div>
    </div>
  );
}

function CustomerOrdersPanel() {
  const {getToken, isSignedIn, isLoaded} = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const res = await fetch('/api/orders/my', {
          headers: token ? {Authorization: `Bearer ${token}`} : {},
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || 'Unable to load your orders.');
        } else {
          setOrders(Array.isArray(data.orders) ? data.orders : []);
        }
      } catch {
        if (active) setError('Unable to reach the server to load orders.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [getToken, isLoaded, isSignedIn]);

  return (
    <div className="mt-8 border border-[#E5E0D8] bg-white p-6">
      <div className="flex items-center gap-2 border-b border-[#E5E0D8] pb-3">
        <Package className="h-4 w-4 text-[#1F4A3E]" />
        <h2 className="font-serif text-2xl font-medium text-[#1C1917]">My Verified Orders</h2>
      </div>
      {loading ? (
        <p className="py-6 text-sm text-[#57534E]">Loading your order history...</p>
      ) : error ? (
        <p className="py-6 text-sm text-red-700">{error}</p>
      ) : orders.length === 0 ? (
        <p className="py-6 text-sm text-[#57534E]">You have not placed any orders yet.</p>
      ) : (
        <div className="mt-4 divide-y divide-[#F0EBE2]">
          {orders.map((ord) => (
            <div key={ord.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-medium text-[#1C1917]">Order #{ord.orderNumber}</p>
                <p className="text-xs text-[#57534E]">
                  {new Date(ord.createdAt).toLocaleString()} · {ord.items.length} item(s)
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold tabular-nums text-[#1C1917]">
                  {formatUsd(ord.totalUsd)}
                </p>
                <p className="text-xs text-[#1F4A3E]">
                  {ord.status} · {ord.paymentStatus || 'Pending'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ClerkAccountView({onNavigate}: {onNavigate: (view: AppView) => void}) {
  const clerkReady = useClerkConfigured();
  if (!clerkReady) {
    return <ClerkUnconfiguredCard title="My Account" onNavigate={onNavigate} />;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Show when="signed-out">
        <div className="mx-auto max-w-md border border-[#E5E0D8] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-[#1F4A3E]" />
          <h1 className="mt-3 font-serif text-2xl font-medium text-[#1C1917]">Sign In Required</h1>
          <p className="mt-2 text-sm text-[#57534E]">
            Sign in to view your account details and order history.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('sign-in')}
            className="mt-5 h-10 w-full rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4]"
          >
            Go to Sign In
          </button>
        </div>
      </Show>
      <Show when="signed-in">
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-xs font-medium text-[#1F4A3E]">Amorahaven Account</p>
              <h1 className="mt-1 font-serif text-3xl font-medium text-[#1C1917]">
                Profile &amp; Orders
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="h-9 rounded-md border border-[#E5E0D8] bg-white px-4 text-xs font-medium text-[#1C1917] hover:border-[#1F4A3E]"
            >
              Back to Store
            </button>
          </div>
          <CustomerOrdersPanel />
          <div className="overflow-x-auto">
            <UserProfile appearance={clerkAppearance} />
          </div>
        </div>
      </Show>
    </div>
  );
}
