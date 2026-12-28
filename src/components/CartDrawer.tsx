import {useEffect, useState} from 'react';
import {CheckCircle2, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X} from 'lucide-react';
import {SHIPPING_OPTIONS} from '../data/seedData';
import type {CartItem, Order, ShippingMethod} from '../types';
import {buildWhatsAppLink, formatUsd, normalizePhoneDigits} from '../utils/storage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onPlaceOrder: (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status'>) => Order;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onPlaceOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('Card on File');
  const [giftNote, setGiftNote] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (step === 'confirmed') {
          setStep('bag');
          setConfirmedOrder(null);
        }
        setFormError('');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, step, onClose]);

  if (!open) return null;

  const subtotalUsd = items.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0);
  const selectedShipping =
    SHIPPING_OPTIONS.find((opt) => opt.id === shippingMethod) || SHIPPING_OPTIONS[0];
  const qualifiesFreeStandard =
    shippingMethod === 'standard' &&
    typeof selectedShipping.freeThreshold === 'number' &&
    subtotalUsd >= selectedShipping.freeThreshold;
  const shippingCostUsd = items.length === 0 || qualifiesFreeStandard ? 0 : selectedShipping.costUsd;
  const totalUsd = subtotalUsd + shippingCostUsd;

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    setFormError('');
    onClose();
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = normalizePhoneDigits(phone);
    if (!customerName.trim() || !address.trim() || !city.trim() || !country.trim()) {
      setFormError('Please fill in your full name, street address, city, and country.');
      return;
    }
    if (digits.length < 8) {
      setFormError('Please enter a valid WhatsApp phone number including your country code (e.g. +92 300 1234567 or +1 555 0100).');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address or leave it blank.');
      return;
    }
    setFormError('');
    const now = new Date().toISOString();
    const order = onPlaceOrder({
      customerName: customerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      postalCode: postalCode.trim() || undefined,
      country: country.trim(),
      deliveryInstructions: deliveryInstructions.trim() || undefined,
      whatsappOptIn,
      shippingMethod,
      shippingCostUsd,
      giftNote: giftNote.trim(),
      paymentMethod,
      paymentStatus: paymentMethod === 'Cash on Delivery' ? 'Unpaid' : 'Pending',
      source: 'website',
      statusHistory: [
        {
          status: 'Pending',
          paymentStatus: paymentMethod === 'Cash on Delivery' ? 'Unpaid' : 'Pending',
          note: 'Order placed via website checkout.',
          actor: 'customer',
          timestamp: now,
        },
      ],
      items: [...items],
      subtotalUsd,
      totalUsd,
    });
    setConfirmedOrder(order);
    setStep('confirmed');
    setCustomerName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setCity('');
    setPostalCode('');
    setDeliveryInstructions('');
    setGiftNote('');
  };

  const waReceiptLink = confirmedOrder
    ? buildWhatsAppLink(
        confirmedOrder.phone,
        `Hello ${confirmedOrder.customerName}! Thank you for shopping with Amorahaven. We have received your order #${confirmedOrder.orderNumber} (${formatUsd(confirmedOrder.totalUsd)}). Our team will review and confirm it shortly.`,
      )
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={handleClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E5E0D8] bg-[#FAF8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E0D8] px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#1F4A3E]" />
            <h2 className="font-serif text-xl font-medium text-[#1C1917]">
              {step === 'bag'
                ? `Your Bag (${items.reduce((s, i) => s + i.quantity, 0)})`
                : step === 'checkout'
                  ? 'Checkout'
                  : 'Order Received'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close shopping bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="space-y-5 py-4">
              <div className="flex items-center gap-3 text-[#1F4A3E]">
                <CheckCircle2 className="h-7 w-7 shrink-0" />
                <div>
                  <p className="font-serif text-2xl font-medium text-[#1C1917]">
                    Order {confirmedOrder.orderNumber} Received
                  </p>
                  <p className="text-sm text-[#57534E]">
                    Status: {confirmedOrder.status} · Payment: {confirmedOrder.paymentStatus || 'Pending'}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 border border-[#E5E0D8] bg-white p-4 text-sm">
                <p className="font-medium text-[#1C1917]">{confirmedOrder.customerName}</p>
                <p className="text-[#57534E]">{confirmedOrder.phone}</p>
                <p className="text-[#57534E]">
                  {confirmedOrder.address}
                  {confirmedOrder.city ? `, ${confirmedOrder.city}` : ''}
                  {confirmedOrder.postalCode ? ` ${confirmedOrder.postalCode}` : ''}
                </p>
                <p className="text-[#57534E]">{confirmedOrder.country}</p>
                {confirmedOrder.deliveryInstructions && (
                  <p className="mt-1.5 text-xs text-[#57534E]">
                    Instructions: {confirmedOrder.deliveryInstructions}
                  </p>
                )}
                {confirmedOrder.giftNote && (
                  <p className="mt-2 border-t border-[#F0EBE2] pt-2 text-xs italic text-[#57534E]">
                    Gift note: &ldquo;{confirmedOrder.giftNote}&rdquo;
                  </p>
                )}
              </div>

              <div className="space-y-2 border-t border-[#E5E0D8] pt-4 text-sm tabular-nums">
                {confirmedOrder.items.map((item) => (
                  <div key={item.id} className="space-y-0.5">
                    <div className="flex justify-between">
                      <span className="text-[#44403C]">
                        {item.quantity}× {item.title}
                      </span>
                      <span className="font-medium text-[#1C1917]">
                        {formatUsd(item.unitPriceUsd * item.quantity)}
                      </span>
                    </div>
                    {item.customizations && item.customizations.length > 0 && (
                      <p className="text-[11px] text-[#78716C]">{item.customizations.join(' · ')}</p>
                    )}
                    {item.deliveryDate && (
                      <p className="text-[11px] text-[#8B5A2B]">Delivery: {item.deliveryDate}</p>
                    )}
                    {item.giftNote && (
                      <p className="text-[11px] italic text-[#57534E]">Card: &ldquo;{item.giftNote}&rdquo;</p>
                    )}
                  </div>
                ))}
                <div className="flex justify-between text-xs text-[#57534E] pt-1">
                  <span>Subtotal</span>
                  <span>{formatUsd(confirmedOrder.subtotalUsd)}</span>
                </div>
                <div className="flex justify-between text-xs text-[#57534E]">
                  <span>Delivery</span>
                  <span>{confirmedOrder.shippingCostUsd === 0 ? 'Free' : formatUsd(confirmedOrder.shippingCostUsd)}</span>
                </div>
                <div className="flex justify-between border-t border-[#E5E0D8] pt-2 text-base font-semibold text-[#1C1917]">
                  <span>Total ({confirmedOrder.paymentMethod})</span>
                  <span>{formatUsd(confirmedOrder.totalUsd)}</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#57534E]">
                {confirmedOrder.whatsappOptIn
                  ? 'Order saved and logged in the Admin Orders & WhatsApp Notification queue. Payment is not marked Paid until verified.'
                  : 'Order saved in the Admin Orders queue. You chose not to receive automated WhatsApp updates.'}
              </p>

              {confirmedOrder.whatsappOptIn && waReceiptLink && (
                <a
                  href={waReceiptLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#1F4A3E] bg-white text-xs font-medium text-[#1F4A3E] hover:bg-[#1F4A3E]/5"
                >
                  <MessageCircle className="h-4 w-4" />
                  Open Order Summary in WhatsApp
                </a>
              )}

              <button
                type="button"
                onClick={handleClose}
                className="h-11 w-full rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] hover:bg-[#173A30]"
              >
                Continue Browsing
              </button>
            </div>
          ) : step === 'checkout' ? (
            <form id="worldleaf-checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              {formError && (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ayesha Khan"
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#44403C]">WhatsApp Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#44403C]">Email (optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Delivery Address *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="123 Oak Street, Apt 4B"
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#44403C]">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lahore"
                    className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#44403C]">Postal Code</label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="54000"
                    className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Country *</label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Pakistan / United States"
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Delivery Instructions</label>
                <input
                  type="text"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Call before arrival, leave at reception..."
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-white px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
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
                  I agree to receive order confirmation and delivery updates on WhatsApp at the number above.
                </span>
              </label>

              <div>
                <p className="mb-2 text-xs font-medium text-[#44403C]">Global Shipping Option</p>
                <div className="space-y-2">
                  {SHIPPING_OPTIONS.map((opt) => {
                    const free =
                      opt.id === 'standard' &&
                      typeof opt.freeThreshold === 'number' &&
                      subtotalUsd >= opt.freeThreshold;
                    return (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-start justify-between gap-3 rounded-md border p-3 text-sm transition-colors ${
                          shippingMethod === opt.id
                            ? 'border-[#1F4A3E] bg-[#1F4A3E]/5'
                            : 'border-[#E5E0D8] bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="radio"
                            name="shipping"
                            checked={shippingMethod === opt.id}
                            onChange={() => setShippingMethod(opt.id)}
                            className="mt-1 accent-[#1F4A3E]"
                          />
                          <div>
                            <p className="font-medium text-[#1C1917]">{opt.label}</p>
                            <p className="text-xs text-[#57534E]">{opt.eta}</p>
                          </div>
                        </div>
                        <span className="tabular-nums font-medium text-[#1C1917]">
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
                  {(['Card on File', 'Cash on Delivery', 'PayPal Express'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                        paymentMethod === method
                          ? 'border-[#1F4A3E] bg-[#1F4A3E] text-[#FAF8F4]'
                          : 'border-[#E5E0D8] bg-white text-[#44403C]'
                      }`}
                    >
                      {method === 'Card on File'
                        ? 'Card'
                        : method === 'Cash on Delivery'
                          ? 'COD'
                          : 'PayPal'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">
                  Optional Gift Note (Handwritten on Linen Card)
                </label>
                <textarea
                  rows={2}
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="Write a personal dedication..."
                  className="w-full rounded-md border border-[#E5E0D8] bg-white px-3 py-2 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>
            </form>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="mb-3 h-8 w-8 text-[#A8A29E]" />
              <p className="font-serif text-xl text-[#1C1917]">Your bag is empty</p>
              <p className="mt-1 max-w-xs text-sm text-[#57534E]">
                Add print editions, curated bundle deals, or thoughtful literary gifts to start an order.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {subtotalUsd < 60 && (
                <div className="border border-[#E5E0D8] bg-[#F2EFE9] px-3.5 py-2.5 text-xs text-[#44403C]">
                  Add <span className="font-semibold tabular-nums">{formatUsd(60 - subtotalUsd)}</span> more for free Standard Global shipping.
                </div>
              )}
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 border-b border-[#E5E0D8] pb-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-base font-medium leading-snug text-[#1C1917]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#57534E]">{item.subtitle}</p>
                    {item.customizations && item.customizations.length > 0 && (
                      <p className="mt-1 text-[11px] leading-relaxed text-[#78716C]">
                        {item.customizations.join(' · ')}
                      </p>
                    )}
                    {item.deliveryDate && (
                      <p className="mt-0.5 text-[11px] font-medium text-[#8B5A2B]">
                        Preferred delivery: {item.deliveryDate}
                      </p>
                    )}
                    {item.giftNote && (
                      <p className="mt-0.5 text-[11px] italic text-[#57534E]">
                        Card note: &ldquo;{item.giftNote}&rdquo;
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E5E0D8] bg-white text-[#1C1917]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label={`Increase quantity of ${item.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E5E0D8] bg-white text-[#1C1917]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="ml-2 inline-flex h-7 w-7 items-center justify-center text-[#78716C] hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-[#1C1917]">
                    {formatUsd(item.unitPriceUsd * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && step !== 'confirmed' && (
          <div className="border-t border-[#E5E0D8] bg-white px-6 py-4">
            <div className="mb-3 space-y-1 text-sm tabular-nums">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span>{formatUsd(subtotalUsd)}</span>
              </div>
              <div className="flex justify-between text-[#57534E]">
                <span>{selectedShipping.label}</span>
                <span>{shippingCostUsd === 0 ? 'Free' : formatUsd(shippingCostUsd)}</span>
              </div>
              <div className="flex justify-between border-t border-[#F0EBE2] pt-2 text-base font-semibold text-[#1C1917]">
                <span>Total (PKR)</span>
                <span>{formatUsd(totalUsd)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="h-11 w-full rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30]"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="h-11 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-4 text-sm font-medium text-[#1C1917]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="worldleaf-checkout-form"
                  className="h-11 flex-1 rounded-md bg-[#1F4A3E] text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30]"
                >
                  Place Order ({formatUsd(totalUsd)})
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
