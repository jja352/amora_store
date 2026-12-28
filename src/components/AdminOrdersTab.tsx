import {useMemo, useState} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  MessageTemplateKey,
  Order,
  OrderStatus,
  PaymentStatus,
} from '../types';
import {buildWhatsAppLink, formatUsd} from '../utils/storage';

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Awaiting Confirmation',
  'Confirmed',
  'Processing',
  'Ready for Dispatch',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export const ALL_PAYMENT_STATUSES: PaymentStatus[] = [
  'Unpaid',
  'Pending',
  'Paid',
  'Failed',
  'Refunded',
];

function statusToTemplateKey(status: OrderStatus): MessageTemplateKey | null {
  switch (status) {
    case 'Pending':
    case 'Awaiting Confirmation':
      return 'order_received';
    case 'Confirmed':
      return 'order_confirmed';
    case 'Processing':
    case 'Ready for Dispatch':
      return 'order_processing';
    case 'Out for Delivery':
      return 'out_for_delivery';
    case 'Delivered':
      return 'order_delivered';
    case 'Cancelled':
      return 'order_cancelled';
    default:
      return null;
  }
}

interface AdminOrdersTabProps {
  orders: Order[];
  whatsappMode: 'live' | 'demo';
  onUpdateOrder: (order: Order, notifyTemplate?: MessageTemplateKey | null) => void;
  onDeleteOrder: (id: string) => void;
  onOpenNotificationPreview: (order: Order, templateKey: MessageTemplateKey) => void;
}

export function AdminOrdersTab({
  orders,
  whatsappMode,
  onUpdateOrder,
  onDeleteOrder,
  onOpenNotificationPreview,
}: AdminOrdersTabProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [paymentFilter, setPaymentFilter] = useState<'All' | PaymentStatus>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Local editing controls inside expanded card
  const [cancelReasonDraft, setCancelReasonDraft] = useState<Record<string, string>>({});
  const [adminNoteDraft, setAdminNoteDraft] = useState<Record<string, string>>({});
  const [pendingAction, setPendingAction] = useState<{
    order: Order;
    kind: 'cancel' | 'deliver' | 'mark_paid';
  } | null>(null);
  const [verifyChecked, setVerifyChecked] = useState(false);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      const pStatus = order.paymentStatus || 'Pending';
      if (paymentFilter !== 'All' && pStatus !== paymentFilter) return false;
      if (dateFrom) {
        const orderDate = order.createdAt.slice(0, 10);
        if (orderDate < dateFrom) return false;
      }
      if (dateTo) {
        const orderDate = order.createdAt.slice(0, 10);
        if (orderDate > dateTo) return false;
      }
      if (q) {
        return (
          order.orderNumber.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.phone.toLowerCase().includes(q) ||
          order.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, query, statusFilter, paymentFilter, dateFrom, dateTo]);

  const applyStatusUpdate = (
    order: Order,
    nextStatus: OrderStatus,
    note?: string,
    cancellationReason?: string,
  ) => {
    const now = new Date().toISOString();
    const updated: Order = {
      ...order,
      status: nextStatus,
      cancellationReason: cancellationReason ?? order.cancellationReason,
      statusHistory: [
        ...(order.statusHistory || [
          {
            status: order.status,
            paymentStatus: order.paymentStatus || 'Pending',
            note: 'Initial order record.',
            actor: 'system',
            timestamp: order.createdAt,
          },
        ]),
        {
          status: nextStatus,
          paymentStatus: order.paymentStatus || 'Pending',
          note: note || `Status updated to ${nextStatus}.`,
          actor: 'admin',
          timestamp: now,
        },
      ],
    };
    onUpdateOrder(updated, statusToTemplateKey(nextStatus));
  };

  const applyPaymentUpdate = (order: Order, nextPayment: PaymentStatus, note?: string) => {
    const now = new Date().toISOString();
    const updated: Order = {
      ...order,
      paymentStatus: nextPayment,
      statusHistory: [
        ...(order.statusHistory || []),
        {
          status: order.status,
          paymentStatus: nextPayment,
          note: note || `Payment status updated to ${nextPayment}.`,
          actor: 'admin',
          timestamp: now,
        },
      ],
    };
    onUpdateOrder(updated, nextPayment === 'Paid' ? 'payment_confirmation' : null);
  };

  const handleStatusSelect = (order: Order, nextStatus: OrderStatus) => {
    if (nextStatus === order.status) return;
    if (nextStatus === 'Cancelled') {
      setVerifyChecked(false);
      setPendingAction({order, kind: 'cancel'});
      return;
    }
    if (nextStatus === 'Delivered') {
      setVerifyChecked(false);
      setPendingAction({order, kind: 'deliver'});
      return;
    }
    applyStatusUpdate(order, nextStatus);
  };

  const handlePaymentSelect = (order: Order, nextPayment: PaymentStatus) => {
    const current = order.paymentStatus || 'Pending';
    if (nextPayment === current) return;
    if (nextPayment === 'Paid') {
      setVerifyChecked(false);
      setPendingAction({order, kind: 'mark_paid'});
      return;
    }
    applyPaymentUpdate(order, nextPayment);
  };

  return (
    <div className="space-y-4">
      {/* Search & Multi-Filter Bar */}
      <div className="grid gap-3 border border-[#E5E0D8] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.9fr_0.9fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ID, name, phone..."
            className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
          aria-label="Filter by order status"
          className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs"
        >
          <option value="All">All Order Statuses</option>
          {ALL_ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as 'All' | PaymentStatus)}
          aria-label="Filter by payment status"
          className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs"
        >
          <option value="All">All Payment Statuses</option>
          {ALL_PAYMENT_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Orders from date"
          className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="Orders to date"
          className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 text-xs"
        />
      </div>

      {/* Mode Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
        <p className="tabular-nums">
          Showing {filteredOrders.length} of {orders.length} orders
        </p>
        <p className="font-medium text-[#8B5A2B]">
          WhatsApp mode: {whatsappMode === 'live' ? 'Live Cloud API' : 'DEMO MODE (previews & click-to-chat only)'}
        </p>
      </div>

      {/* Order Cards with Inline Details */}
      {filteredOrders.length === 0 ? (
        <div className="border border-[#E5E0D8] bg-white p-10 text-center text-sm text-[#57534E]">
          No orders match your current search or filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id;
            const paymentStatus = order.paymentStatus || 'Pending';
            const tplKey = statusToTemplateKey(order.status) || 'order_received';
            const waLink = buildWhatsAppLink(
              order.phone,
              `Hello ${order.customerName}, regarding your Amorahaven order #${order.orderNumber} (Status: ${order.status}).`,
            );

            return (
              <div key={order.id} className="border border-[#E5E0D8] bg-white">
                <div className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5">
                  <div className="min-w-0">
                    <p className="text-xs text-[#57534E] tabular-nums">
                      <span className="font-semibold text-[#1C1917]">{order.orderNumber}</span>
                      {' · '}
                      {new Date(order.createdAt).toLocaleString()}
                      {order.source === 'whatsapp_ai' ? ' · WhatsApp AI' : ' · Website'}
                    </p>
                    <h3 className="mt-0.5 font-serif text-xl font-medium text-[#1C1917]">
                      {order.customerName}
                    </h3>
                    <p className="text-xs text-[#57534E]">
                      {order.phone}
                      {order.email ? ` · ${order.email}` : ''}
                      {' · '}
                      {order.city ? `${order.city}, ` : ''}
                      {order.country}
                      {order.whatsappOptIn === false ? ' · No WA opt-in' : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-base font-semibold tabular-nums text-[#1C1917]">
                      {formatUsd(order.totalUsd)}
                    </span>

                    <select
                      value={order.status}
                      onChange={(e) => handleStatusSelect(order, e.target.value as OrderStatus)}
                      aria-label={`Order status for ${order.orderNumber}`}
                      className="h-9 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs font-medium text-[#1C1917]"
                    >
                      {ALL_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>

                    <select
                      value={paymentStatus}
                      onChange={(e) => handlePaymentSelect(order, e.target.value as PaymentStatus)}
                      aria-label={`Payment status for ${order.orderNumber}`}
                      className="h-9 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs font-medium text-[#44403C]"
                    >
                      {ALL_PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps}>Pay: {ps}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : order.id)}
                      className="inline-flex h-9 items-center gap-1 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs font-medium text-[#1C1917] hover:border-[#1F4A3E]"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'Details'}</span>
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteOrder(order.id)}
                      aria-label={`Delete order ${order.orderNumber}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E5E0D8] text-[#78716C] hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Inline Complete Order Details */}
                {isExpanded && (
                  <div className="grid gap-6 border-t border-[#E5E0D8] bg-[#FAF8F4] p-5 lg:grid-cols-2">
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                          Customer &amp; Delivery
                        </h4>
                        <div className="mt-2 space-y-1 text-xs text-[#44403C]">
                          <p><span className="font-medium text-[#1C1917]">Name:</span> {order.customerName}</p>
                          <p><span className="font-medium text-[#1C1917]">WhatsApp:</span> {order.phone}</p>
                          {order.email && <p><span className="font-medium text-[#1C1917]">Email:</span> {order.email}</p>}
                          <p>
                            <span className="font-medium text-[#1C1917]">Address:</span> {order.address}
                            {order.city ? `, ${order.city}` : ''}
                            {order.postalCode ? ` ${order.postalCode}` : ''}, {order.country}
                          </p>
                          {order.deliveryInstructions && (
                            <p><span className="font-medium text-[#1C1917]">Instructions:</span> {order.deliveryInstructions}</p>
                          )}
                          {order.giftNote && (
                            <p className="italic"><span className="font-medium not-italic text-[#1C1917]">Gift Message:</span> &ldquo;{order.giftNote}&rdquo;</p>
                          )}
                          {order.cancellationReason && (
                            <p className="text-red-800"><span className="font-medium">Cancellation Reason:</span> {order.cancellationReason}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                          Ordered Products &amp; Totals
                        </h4>
                        <div className="mt-2 space-y-2 border border-[#E5E0D8] bg-white p-3 text-xs tabular-nums">
                          {order.items.map((item) => (
                            <div key={item.id} className="space-y-0.5 border-b border-[#F0EBE2] pb-2 last:border-b-0 last:pb-0">
                              <div className="flex justify-between font-medium text-[#1C1917]">
                                <span>{item.quantity}× {item.title}</span>
                                <span>{formatUsd(item.unitPriceUsd * item.quantity)}</span>
                              </div>
                              {item.customizations && item.customizations.length > 0 && (
                                <p className="text-[11px] text-[#78716C]">{item.customizations.join(' · ')}</p>
                              )}
                              {item.deliveryDate && (
                                <p className="text-[11px] text-[#8B5A2B]">Preferred delivery: {item.deliveryDate}</p>
                              )}
                              {item.giftNote && (
                                <p className="text-[11px] italic text-[#57534E]">Card: &ldquo;{item.giftNote}&rdquo;</p>
                              )}
                            </div>
                          ))}
                          <div className="flex justify-between pt-1 text-[#57534E]">
                            <span>Subtotal</span>
                            <span>{formatUsd(order.subtotalUsd)}</span>
                          </div>
                          <div className="flex justify-between text-[#57534E]">
                            <span>Delivery ({order.shippingMethod})</span>
                            <span>{order.shippingCostUsd === 0 ? 'Free' : formatUsd(order.shippingCostUsd)}</span>
                          </div>
                          <div className="flex justify-between border-t border-[#E5E0D8] pt-1.5 font-semibold text-[#1C1917]">
                            <span>Total ({order.paymentMethod})</span>
                            <span>{formatUsd(order.totalUsd)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenNotificationPreview(order, tplKey)}
                          className="inline-flex h-9 items-center gap-1.5 rounded bg-[#1F4A3E] px-3.5 text-xs font-medium text-[#FAF8F4] hover:bg-[#173A30]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Notify on WhatsApp</span>
                        </button>
                        {paymentStatus === 'Paid' && (
                          <button
                            type="button"
                            onClick={() => onOpenNotificationPreview(order, 'payment_confirmation')}
                            className="inline-flex h-9 items-center gap-1.5 rounded border border-[#1F4A3E] bg-white px-3 text-xs font-medium text-[#1F4A3E]"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Send Payment Receipt</span>
                          </button>
                        )}
                        {waLink && (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded border border-[#E5E0D8] bg-white px-3 text-xs font-medium text-[#1C1917] hover:border-[#1F4A3E]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>WhatsApp Chat</span>
                            <ExternalLink className="h-3 w-3 opacity-60" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                          Internal Admin Notes
                        </h4>
                        <textarea
                          rows={2}
                          value={adminNoteDraft[order.id] ?? order.adminNotes ?? ''}
                          onChange={(e) =>
                            setAdminNoteDraft((prev) => ({...prev, [order.id]: e.target.value}))
                          }
                          placeholder="Internal note for staff (never sent to customer)..."
                          className="mt-2 w-full rounded border border-[#E5E0D8] bg-white px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateOrder(
                              {...order, adminNotes: (adminNoteDraft[order.id] ?? order.adminNotes ?? '').trim()},
                              null,
                            )
                          }
                          className="mt-1.5 h-8 rounded border border-[#E5E0D8] bg-white px-3 text-xs font-medium text-[#1C1917] hover:border-[#1F4A3E]"
                        >
                          Save Note
                        </button>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                          Order History
                        </h4>
                        <div className="mt-2 max-h-48 space-y-2 overflow-y-auto border border-[#E5E0D8] bg-white p-3">
                          {(order.statusHistory && order.statusHistory.length > 0
                            ? order.statusHistory
                            : [
                                {
                                  status: order.status,
                                  paymentStatus,
                                  note: 'Order created.',
                                  actor: 'customer' as const,
                                  timestamp: order.createdAt,
                                },
                              ]
                          )
                            .slice()
                            .reverse()
                            .map((entry, idx) => (
                              <div key={`${entry.timestamp}-${idx}`} className="flex items-start gap-2 text-xs">
                                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                                <div className="min-w-0">
                                  <p className="font-medium text-[#1C1917]">
                                    {entry.status}
                                    {entry.paymentStatus ? ` · Pay: ${entry.paymentStatus}` : ''}
                                  </p>
                                  {entry.note && <p className="text-[11px] text-[#57534E]">{entry.note}</p>}
                                  <p className="text-[10px] text-[#78716C] tabular-nums">
                                    {new Date(entry.timestamp).toLocaleString()} · by {entry.actor}
                                  </p>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Authorization & Reason Modal for Cancel / Delivered / Paid */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingAction(null)}
        >
          <div
            className="w-full max-w-md space-y-4 border border-[#E5E0D8] bg-[#FAF8F4] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-xl font-medium text-[#1C1917]">
              {pendingAction.kind === 'cancel'
                ? `Cancel Order ${pendingAction.order.orderNumber}`
                : pendingAction.kind === 'deliver'
                  ? `Confirm Delivery — ${pendingAction.order.orderNumber}`
                  : `Verify Payment — ${pendingAction.order.orderNumber}`}
            </h3>

            {pendingAction.kind === 'cancel' ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">
                  Cancellation Reason (included in WhatsApp template) *
                </label>
                <textarea
                  rows={3}
                  value={cancelReasonDraft[pendingAction.order.id] || ''}
                  onChange={(e) =>
                    setCancelReasonDraft((prev) => ({
                      ...prev,
                      [pendingAction.order.id]: e.target.value,
                    }))
                  }
                  placeholder="Out of seasonal stock, customer requested cancellation..."
                  className="w-full rounded border border-[#E5E0D8] bg-white px-3 py-2 text-xs"
                />
              </div>
            ) : (
              <label className="flex cursor-pointer items-start gap-2.5 rounded border border-[#E5E0D8] bg-white p-3 text-xs text-[#44403C]">
                <input
                  type="checkbox"
                  checked={verifyChecked}
                  onChange={(e) => setVerifyChecked(e.target.checked)}
                  className="mt-0.5 accent-[#1F4A3E]"
                />
                <span>
                  {pendingAction.kind === 'mark_paid'
                    ? `I confirm payment of ${formatUsd(pendingAction.order.totalUsd)} has actually been verified before marking Paid.`
                    : `I confirm order ${pendingAction.order.orderNumber} has physically been delivered to the recipient.`}
                </span>
              </label>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="h-9 rounded border border-[#E5E0D8] bg-white px-4 text-xs font-medium text-[#44403C]"
              >
                Back
              </button>
              <button
                type="button"
                disabled={
                  pendingAction.kind === 'cancel'
                    ? !(cancelReasonDraft[pendingAction.order.id] || '').trim()
                    : !verifyChecked
                }
                onClick={() => {
                  const target = pendingAction.order;
                  if (pendingAction.kind === 'cancel') {
                    const reason = (cancelReasonDraft[target.id] || '').trim();
                    applyStatusUpdate(target, 'Cancelled', `Cancelled: ${reason}`, reason);
                  } else if (pendingAction.kind === 'deliver') {
                    applyStatusUpdate(target, 'Delivered', 'Authorized delivery confirmation by admin.');
                  } else {
                    applyPaymentUpdate(target, 'Paid', 'Payment verified and confirmed by admin.');
                  }
                  setPendingAction(null);
                }}
                className="h-9 rounded bg-[#1F4A3E] px-4 text-xs font-medium text-[#FAF8F4] disabled:opacity-40"
              >
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
