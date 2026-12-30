import {useEffect, useMemo, useState} from 'react';
import {useAuth, useUser} from '@clerk/react';
import {
  CheckCircle2,
  Lock,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import {SHIPPING_OPTIONS} from '../data/seedData';
import type {AppView, CartItem, Order, ShippingMethod} from '../types';
import {useClerkConfigured} from '../lib/clerkConfig';
import {formatUsd, normalizePhoneDigits} from '../utils/storage';

interface CheckoutViewProps {
  items: CartItem[];
  onNavigate: (view: AppView, opts?: {redirect?: string; reason?: string}) => void;
  onOrderCreated: (order: Order) => void;
}

interface VerifiedOrderResult {
  order: Order;
  whatsappMessage: string;
  whatsappUrl: string | null;
}

function AuthenticatedCheckoutForm({
  items,
  onNavigate,
  onOrderCreated,
}: CheckoutViewProps) {
  const {isLoaded, isSignedIn, getToken} = useAuth();
  const {user} = useUser();

  const verifiedEmailObj = useMemo(() => {
    if (!user) return null;
    const primary = user.primaryEmailAddress;
    if (primary && primary.verification?.status === 'verified') return primary;
    return user.emailAddresses.find((e) => e.verification?.status === 'verified') || primary || null;
  }, [user]);

  const isEmailVerified = verifiedEmailObj?.verification?.status === 'verified';
  const clerkEmail = verifiedEmailObj?.emailAddress || '';
  const clerkFullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() ||
    user?.fullName ||
    '';

  const [customerName, setCustomerName] = useState(clerkFullName);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [giftNote, setGiftNote] = useState('');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('Cash on Delivery');
  const [formError, setFormError] = useState('');
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<VerifiedOrderResult | null>(null);
  const cartSignature = useMemo(
    () =>
      items
        .map((i) => `${i.type}:${i.refId}:${i.quantity}:${(i.customizations || []).join('|')}`)
        .sort()
        .join('~'),
    [items],
  );
  const idempotencyKey = useMemo(
    () => `chk-${Date.now()}-${cartSignature.length}-${Math.random().toString(36).slice(2, 8)}`,
    [cartSignature],
  );

  useEffect(() => {
    if (clerkFullName && !customerName) {
      setCustomerName(clerkFullName);
    }
  }, [clerkFullName, customerName]);

  // Redirect unauthenticated users to Sign In without clearing cart
  useEffect(() => {
    if (isLoaded && !isSignedIn && !result) {
      onNavigate('sign-in', {redirect: '/checkout', reason: 'checkout'});
    }
  }, [isLoaded, isSignedIn, result, onNavigate]);

  const subtotalUsd = items.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0);
  const selectedShipping =
    SHIPPING_OPTIONS.find((opt) => opt.id === shippingMethod) || SHIPPING_OPTIONS[0];
  const qualifiesFreeStandard =
    shippingMethod === 'standard' &&
    typeof selectedShipping.freeThreshold === 'number' &&
    subtotalUsd >= selectedShipping.freeThreshold;
  const shippingCostUsd = items.length === 0 || qualifiesFreeStandard ? 0 : selectedShipping.costUsd;
  const totalUsd = subtotalUsd + shippingCostUsd;

  if (!isLoaded || !isSignedIn) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
        <Lock className="h-7 w-7 text-[#1F4A3E]" />
        <p className="mt-3 text-sm text-[#57534E]">
          {!isLoaded
            ? 'Verifying your session...'
            : 'Please sign in or create an account before proceeding to checkout.'}
        </p>
      </div>
    );
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="border border-[#E5E0D8] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3 text-[#1F4A3E]">
            <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0" />
            <div>
              <h1 className="font-serif text-3xl font-medium text-[#1C1917]">
                Order #{result.order.orderNumber} Submitted
              </h1>
              <p className="mt-1 text-sm font-medium text-[#8B5A2B]">
                Status: Awaiting confirmation through WhatsApp
              </p>
              <p className="mt-0.5 text-xs text-[#57534E]">
                Your order is not confirmed until our team reviews and confirms it via WhatsApp. Payment status: {result.order.paymentStatus || 'Unpaid'}.
              </p>
            </div>
          </div>

          <div className="space-y-1 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] p-4 text-sm">
            <p className="font-medium text-[#1C1917]">{result.order.customerName}</p>
            <p className="text-xs text-[#1F4A3E]">{result.order.email} (verified)</p>
            <p className="text-[#57534E]">{result.order.phone}</p>
            <p className="text-[#57534E]">
              {result.order.address}
              {result.order.city ? `, ${result.order.city}` : ''}
              {result.order.postalCode ? ` ${result.order.postalCode}` : ''}, {result.order.country}
            </p>
          </div>

          <div className="space-y-2 border-t border-[#E5E0D8] pt-4 text-sm tabular-nums">
            {result.order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <span className="text-[#44403C]">
                  {item.quantity}× {item.title}
                </span>
                <span className="font-medium text-[#1C1917]">
                  {formatUsd(item.unitPriceUsd * item.quantity)}
                </span>
              </div>
            ))}
            <div className="flex justify-between pt-1 text-xs text-[#57534E]">
              <span>Subtotal (server verified)</span>
              <span>{formatUsd(result.order.subtotalUsd)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#57534E]">
              <span>Delivery</span>
              <span>
                {result.order.shippingCostUsd === 0 ? 'Free' : formatUsd(result.order.shippingCostUsd)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E5E0D8] pt-2 text-base font-semibold text-[#1C1917]">
              <span>Final Total (PKR)</span>
              <span>{formatUsd(result.order.totalUsd)}</span>
            </div>
          </div>

          <div className="rounded-md border border-[#E5E0D8] bg-[#FAF8F4] p-3 text-xs text-[#44403C]">
            <p className="mb-1.5 font-medium text-[#1C1917]">Prepared WhatsApp Message</p>
            <pre className="whitespace-pre-wrap font-sans leading-relaxed text-[#57534E]">
              {result.whatsappMessage}
            </pre>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {result.whatsappUrl && (
              <a
                href={result.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#1F4A3E] px-4 text-sm font-medium text-[#FAF8F4] hover:bg-[#173A30]"
              >
                <MessageCircle className="h-4 w-4" />
                Send Order on WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="h-11 rounded-md border border-[#E5E0D8] bg-white px-5 text-sm font-medium text-[#1C1917] hover:border-[#1F4A3E]"
            >
              View My Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <ShoppingBag className="mx-auto h-8 w-8 text-[#A8A29E]" />
        <h1 className="mt-3 font-serif text-3xl font-medium text-[#1C1917]">Your bag is empty</h1>
        <p className="mt-2 text-sm text-[#57534E]">
          Add books, flowers, coffee, or gifts before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="mt-6 h-10 rounded-md bg-[#1F4A3E] px-6 text-sm font-medium text-[#FAF8F4]"
        >
          Browse Collection
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing: string[] = [];
    if (!customerName.trim()) missing.push('Full Name');
    if (!clerkEmail || !isEmailVerified) missing.push('Verified Email Address');
    const phoneDigits = normalizePhoneDigits(phone);
    if (phoneDigits.length < 8) missing.push('Valid WhatsApp Phone Number (include country code)');
    if (!address.trim()) missing.push('Delivery Address');
    if (!city.trim()) missing.push('City');
    if (!country.trim()) missing.push('Country');

    if (missing.length > 0) {
      setMissingFields(missing);
      setFormError('Please complete all required verified delivery details before submitting.');
      return;
    }

    setMissingFields([]);
    setFormError('');
    setSubmitting(true);

    try {
      const token = await getToken();
      if (!token) {
        onNavigate('sign-in', {redirect: '/checkout', reason: 'checkout'});
        return;
      }

      // Send item references & quantities only; server computes authoritative prices & totals.
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim() || undefined,
          country: country.trim(),
          deliveryInstructions: deliveryInstructions.trim() || undefined,
          giftNote: giftNote.trim(),
          whatsappOptIn,
          shippingMethod,
          paymentMethod,
          idempotencyKey,
          items: items.map((item) => ({
            type: item.type,
            refId: item.refId,
            quantity: item.quantity,
            customizations: item.customizations,
            deliveryDate: item.deliveryDate,
            giftNote: item.giftNote,
          })),
        }),
      });

      const data = await res.json();
      if (res.status === 401) {
        onNavigate('sign-in', {redirect: '/checkout', reason: 'checkout'});
        return;
      }
      if (!res.ok) {
        setFormError(data.error || 'Could not validate your order. Please check your details.');
        if (Array.isArray(data.missingFields)) {
          setMissingFields(data.missingFields);
        }
        return;
      }

      const verifiedOrder = data.order as Order;
      onOrderCreated(verifiedOrder);
      setResult({
        order: verifiedOrder,
        whatsappMessage: data.whatsappMessage || '',
        whatsappUrl: data.whatsappUrl || null,
      });

      if (data.whatsappUrl && whatsappOptIn) {
        // Open validated WhatsApp summary only after server validation succeeded
        const a = document.createElement('a');
        a.href = data.whatsappUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch {
      setFormError('Unable to reach the server to verify your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#E5E0D8] pb-5">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4A3E]">
          <ShieldCheck className="h-4 w-4" />
          <span>Protected Checkout · Server-Verified Pricing</span>
        </div>
        <h1 className="mt-1 font-serif text-4xl font-medium text-[#1C1917]">Checkout</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
        <form onSubmit={handleSubmit} className="space-y-5 border border-[#E5E0D8] bg-white p-6 sm:p-8">
          {formError && (
            <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <p className="font-medium">{formError}</p>
              {missingFields.length > 0 && (
                <ul className="mt-1.5 list-disc pl-5 space-y-0.5">
                  {missingFields.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {!isEmailVerified && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              Your email address is not yet verified in Clerk. Please verify your email in{' '}
              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="font-semibold underline"
              >
                My Account
              </button>{' '}
              before submitting an order.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#44403C]">Full Name *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Your full name"
                className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#44403C]">
                Verified Email (from Clerk) *
              </label>
              <input
                type="email"
                readOnly
                value={clerkEmail}
                className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#F2EFE9] px-3 text-sm text-[#44403C]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#44403C]">
              WhatsApp Phone Number *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 300 1234567"
              className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#44403C]">
              Delivery Address *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Street / Sector / Apartment"
              className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#44403C]">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lahore"
                className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#44403C]">Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="54000"
                className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#44403C]">Country *</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Pakistan"
                className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#44403C]">
              Delivery Instructions
            </label>
            <input
              type="text"
              value={deliveryInstructions}
              onChange={(e) => setDeliveryInstructions(e.target.value)}
              placeholder="Call before arrival, gate instructions..."
              className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-[#44403C]">Shipping Option</p>
            <div className="space-y-2">
              {SHIPPING_OPTIONS.map((opt) => {
                const free =
                  opt.id === 'standard' &&
                  typeof opt.freeThreshold === 'number' &&
                  subtotalUsd >= opt.freeThreshold;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border p-3 text-sm ${
                      shippingMethod === opt.id
                        ? 'border-[#1F4A3E] bg-[#1F4A3E]/5'
                        : 'border-[#E5E0D8] bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="checkout-shipping"
                        checked={shippingMethod === opt.id}
                        onChange={() => setShippingMethod(opt.id)}
                        className="accent-[#1F4A3E]"
                      />
                      <div>
                        <p className="font-medium text-[#1C1917]">{opt.label}</p>
                        <p className="text-xs text-[#57534E]">{opt.eta}</p>
                      </div>
                    </div>
                    <span className="font-medium tabular-nums text-[#1C1917]">
                      {free ? 'Free' : formatUsd(opt.costUsd)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-[#44403C]">Payment Method</p>
            <div className="grid grid-cols-3 gap-2">
              {(['Cash on Delivery', 'Card on File', 'PayPal Express'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`rounded-md border px-2 py-2.5 text-xs font-medium ${
                    paymentMethod === method
                      ? 'border-[#1F4A3E] bg-[#1F4A3E] text-[#FAF8F4]'
                      : 'border-[#E5E0D8] bg-[#FAF8F4] text-[#44403C]'
                  }`}
                >
                  {method === 'Cash on Delivery' ? 'COD' : method === 'Card on File' ? 'Card' : 'PayPal'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#44403C]">
              Optional Gift Note
            </label>
            <textarea
              rows={2}
              value={giftNote}
              onChange={(e) => setGiftNote(e.target.value)}
              placeholder="Add a handwritten dedication..."
              className="w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-sm focus:border-[#1F4A3E] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#E5E0D8] bg-[#F2EFE9] p-3 text-xs text-[#44403C]">
            <input
              type="checkbox"
              checked={whatsappOptIn}
              onChange={(e) => setWhatsappOptIn(e.target.checked)}
              className="mt-0.5 accent-[#1F4A3E]"
            />
            <span>
              Open WhatsApp order confirmation summary after server validation (order stays awaiting confirmation until our team verifies it).
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting || !isEmailVerified}
            className="h-12 w-full rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30] disabled:opacity-50"
          >
            {submitting ? 'Validating Order on Server...' : `Submit & Confirm on WhatsApp (${formatUsd(totalUsd)})`}
          </button>
        </form>

        <aside className="h-fit border border-[#E5E0D8] bg-white p-6">
          <h2 className="font-serif text-2xl font-medium text-[#1C1917]">Order Summary</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            Final prices &amp; shipping are re-verified on the server before saving.
          </p>
          <div className="mt-4 divide-y divide-[#F0EBE2] text-sm">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-[#1C1917]">{item.title}</p>
                  <p className="text-xs text-[#57534E]">Qty {item.quantity}</p>
                  {item.customizations && item.customizations.length > 0 && (
                    <p className="mt-0.5 text-[11px] text-[#78716C]">
                      {item.customizations.join(' · ')}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-medium tabular-nums text-[#1C1917]">
                  {formatUsd(item.unitPriceUsd * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1.5 border-t border-[#E5E0D8] pt-4 text-sm tabular-nums">
            <div className="flex justify-between text-[#57534E]">
              <span>Subtotal</span>
              <span>{formatUsd(subtotalUsd)}</span>
            </div>
            <div className="flex justify-between text-[#57534E]">
              <span>Delivery</span>
              <span>{shippingCostUsd === 0 ? 'Free' : formatUsd(shippingCostUsd)}</span>
            </div>
            <div className="flex justify-between border-t border-[#F0EBE2] pt-2 text-base font-semibold text-[#1C1917]">
              <span>Estimated Total (PKR)</span>
              <span>{formatUsd(totalUsd)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function CheckoutView(props: CheckoutViewProps) {
  const clerkReady = useClerkConfigured();
  const {onNavigate} = props;

  useEffect(() => {
    if (!clerkReady) {
      onNavigate('sign-in', {redirect: '/checkout', reason: 'checkout'});
    }
  }, [clerkReady, onNavigate]);

  if (!clerkReady) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Lock className="mx-auto h-7 w-7 text-[#1F4A3E]" />
        <p className="mt-3 text-sm text-[#57534E]">
          Please sign in or create an account before proceeding to checkout.
        </p>
      </div>
    );
  }

  return <AuthenticatedCheckoutForm {...props} />;
}
