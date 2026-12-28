import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  ExternalLink,
  History,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  UserCheck,
  FileText,
  Bell,
} from 'lucide-react';
import type {
  Book,
  CoffeeProduct,
  ConversationMode,
  DealBundle,
  DeliveryLogEntry,
  FlowerProduct,
  GiftItem,
  MessageTemplate,
  MessageTemplateKey,
  Order,
  PairedBundle,
  SupportOverview,
  SupportSettings,
  WhatsAppApiStatus,
  WhatsAppConversation,
} from '../types';
import {buildCatalogContext, buildWhatsAppLink, formatUsd} from '../utils/storage';

type SupportSubTab =
  | 'notifications'
  | 'conversations'
  | 'ai_settings'
  | 'templates'
  | 'api_settings'
  | 'history';

interface AdminSupportHubProps {
  adminToken: string;
  orders: Order[];
  books: Book[];
  flowers: FlowerProduct[];
  coffeeItems: CoffeeProduct[];
  gifts: GiftItem[];
  bundles: DealBundle[];
  pairedBundles: PairedBundle[];
  initialSubTab?: SupportSubTab;
  previewOrder?: {order: Order; templateKey: MessageTemplateKey} | null;
  onClearPreviewOrder?: () => void;
  onNotifyToast: (msg: string, tone?: 'default' | 'success' | 'error') => void;
}

const SUB_TABS: Array<{id: SupportSubTab; label: string; icon: typeof Bell}> = [
  {id: 'notifications', label: 'Order Notifications', icon: Bell},
  {id: 'conversations', label: 'WhatsApp Conversations', icon: MessageCircle},
  {id: 'ai_settings', label: 'AI Assistant Settings', icon: Bot},
  {id: 'templates', label: 'Message Templates', icon: FileText},
  {id: 'api_settings', label: 'WhatsApp API Settings', icon: Settings},
  {id: 'history', label: 'Message Delivery History', icon: History},
];

function renderClientPreview(
  body: string,
  order: Order | undefined,
  settings: SupportSettings | null,
): string {
  const brand = settings?.brandName || 'Amorahaven';
  const currency = settings?.currencySymbol || '$';
  const total = order ? order.totalUsd.toFixed(order.totalUsd % 1 === 0 ? 0 : 2) : '0';
  const map: Record<string, string> = {
    customer_name: order?.customerName || 'Ayesha Khan',
    brand_name: brand,
    order_id: order?.orderNumber || 'WL-1043',
    total_amount: total,
    currency,
    cancellation_reason: order?.cancellationReason || 'Requested by customer',
  };
  return body.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_m, k: string) => map[k] ?? '');
}

export function AdminSupportHub({
  adminToken,
  orders,
  books,
  flowers,
  coffeeItems,
  gifts,
  bundles,
  pairedBundles,
  initialSubTab = 'notifications',
  previewOrder,
  onClearPreviewOrder,
  onNotifyToast,
}: AdminSupportHubProps) {
  const [subTab, setSubTab] = useState<SupportSubTab>(initialSubTab);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<SupportOverview | null>(null);
  const [apiStatus, setApiStatus] = useState<WhatsAppApiStatus | null>(null);
  const [conversations, setConversations] = useState<WhatsAppConversation[]>([]);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [logs, setLogs] = useState<DeliveryLogEntry[]>([]);
  const [settings, setSettings] = useState<SupportSettings | null>(null);
  const [keywordsText, setKeywordsText] = useState('');

  // Conversations Inbox state
  const [convoSearch, setConvoSearch] = useState('');
  const [selectedConvoId, setSelectedConvoId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Notification Composer / Preview state
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<MessageTemplateKey>('order_received');
  const [customMessage, setCustomMessage] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);

  // Template editor state
  const [editingTplKey, setEditingTplKey] = useState<MessageTemplateKey>('order_received');

  // AI Sample Tester
  const [testInput, setTestInput] = useState('I need a birthday gift for my friend under Rs. 22,000.');
  const [testPhone, setTestPhone] = useState('');
  const [testOutput, setTestOutput] = useState('');
  const [testHandover, setTestHandover] = useState(false);
  const [testingAi, setTestingAi] = useState(false);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    }),
    [adminToken],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const catalogSnapshot = buildCatalogContext(
        books,
        gifts,
        bundles,
        '',
        flowers,
        coffeeItems,
        pairedBundles,
      );
      await fetch('/api/support/orders/sync', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({orders, catalogSnapshot}),
      }).catch(() => {});

      const [ovRes, convRes, tplRes, logRes, setRes] = await Promise.all([
        fetch('/api/support/overview', {headers: authHeaders}),
        fetch('/api/support/conversations', {headers: authHeaders}),
        fetch('/api/support/templates', {headers: authHeaders}),
        fetch('/api/support/logs', {headers: authHeaders}),
        fetch('/api/support/settings', {headers: authHeaders}),
      ]);

      if (ovRes.ok) {
        const d = await ovRes.json();
        setOverview(d.overview);
        setApiStatus(d.apiStatus);
      }
      if (convRes.ok) {
        const d = await convRes.json();
        setConversations(d.conversations || []);
        if (!selectedConvoId && d.conversations?.length > 0) {
          setSelectedConvoId(d.conversations[0].id);
        }
      }
      if (tplRes.ok) {
        const d = await tplRes.json();
        setTemplates(d.templates || []);
      }
      if (logRes.ok) {
        const d = await logRes.json();
        setLogs(d.logs || []);
      }
      if (setRes.ok) {
        const d = await setRes.json();
        setSettings(d.settings);
        setKeywordsText((d.settings?.handoverKeywords || []).join(', '));
        setApiStatus(d.apiStatus);
      }
    } catch {
      onNotifyToast('Unable to load WhatsApp support data from server.', 'error');
    } finally {
      setLoading(false);
    }
  }, [authHeaders, books, bundles, coffeeItems, flowers, gifts, onNotifyToast, orders, pairedBundles, selectedConvoId]);

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  useEffect(() => {
    if (previewOrder) {
      setSubTab('notifications');
      setSelectedOrderId(previewOrder.order.id);
      setSelectedTemplateKey(previewOrder.templateKey);
      setCustomMessage('');
      onClearPreviewOrder?.();
    }
  }, [previewOrder, onClearPreviewOrder]);

  useEffect(() => {
    if (!selectedOrderId && orders.length > 0) {
      setSelectedOrderId(orders[0].id);
    }
  }, [orders, selectedOrderId]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || orders[0],
    [orders, selectedOrderId],
  );
  const activeTemplate = useMemo(
    () => templates.find((t) => t.key === selectedTemplateKey) || templates[0],
    [templates, selectedTemplateKey],
  );
  const editingTemplate = useMemo(
    () => templates.find((t) => t.key === editingTplKey) || templates[0],
    [templates, editingTplKey],
  );

  const previewText = customMessage.trim()
    ? customMessage
    : activeTemplate
      ? renderClientPreview(activeTemplate.body, activeOrder, settings)
      : '';

  const filteredConversations = useMemo(() => {
    const q = convoSearch.trim().toLowerCase();
    return conversations.filter((c) => {
      if (!q) return true;
      return (
        c.customerName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.linkedOrderNumbers.some((n) => n.toLowerCase().includes(q))
      );
    });
  }, [conversations, convoSearch]);

  const selectedConvo = useMemo(
    () => conversations.find((c) => c.id === selectedConvoId) || null,
    [conversations, selectedConvoId],
  );

  const handleSendNotification = async () => {
    if (!activeOrder) return;
    if (selectedTemplateKey === 'payment_confirmation' && activeOrder.paymentStatus !== 'Paid') {
      onNotifyToast('Payment Confirmation can only be sent after payment status is verified as Paid.', 'error');
      return;
    }
    setSendingNotif(true);
    try {
      const res = await fetch('/api/support/notifications/send', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          orderId: activeOrder.id,
          orderNumber: activeOrder.orderNumber,
          order: activeOrder,
          templateKey: selectedTemplateKey,
          customText: previewText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotifyToast(data.error || 'Failed to queue notification.', 'error');
        return;
      }
      if (data.overview) setOverview(data.overview);
      setLogs((prev) => [data.log, ...prev]);
      onNotifyToast(
        data.log?.channelMode === 'demo'
          ? 'DEMO MODE: Saved message preview in Delivery History (not sent via API).'
          : data.log?.status === 'sent'
            ? `WhatsApp notification sent to ${activeOrder.phone}`
            : `Failed to send: ${data.log?.errorDetail || 'API error'}`,
        data.log?.status === 'failed' ? 'error' : 'success',
      );
    } catch {
      onNotifyToast('Network error while sending notification.', 'error');
    } finally {
      setSendingNotif(false);
    }
  };

  const handleUpdateConversation = async (
    id: string,
    patch: {mode?: ConversationMode; status?: 'open' | 'resolved'; markRead?: boolean},
  ) => {
    try {
      const res = await fetch(`/api/support/conversations/${id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify(patch),
      });
      if (!res.ok) return;
      const data = await res.json();
      setConversations((prev) => prev.map((c) => (c.id === id ? data.conversation : c)));
      if (data.overview) setOverview(data.overview);
    } catch {
      onNotifyToast('Unable to update conversation.', 'error');
    }
  };

  const handleSendManualReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConvo || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/support/conversations/${selectedConvo.id}/reply`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({text: replyText.trim()}),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotifyToast(data.error || 'Could not send reply.', 'error');
        return;
      }
      setConversations((prev) =>
        prev.map((c) => (c.id === selectedConvo.id ? data.conversation : c)),
      );
      if (data.log) setLogs((prev) => [data.log, ...prev]);
      if (data.overview) setOverview(data.overview);
      setReplyText('');
      onNotifyToast(
        data.log?.channelMode === 'demo'
          ? 'DEMO MODE: Reply logged (use Click-to-Chat to send manually).'
          : 'Reply sent via WhatsApp Cloud API.',
        'success',
      );
    } finally {
      setSendingReply(false);
    }
  };

  const handleSaveTemplate = async (tpl: MessageTemplate) => {
    const res = await fetch(`/api/support/templates/${tpl.key}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(tpl),
    });
    if (res.ok) {
      onNotifyToast(`Saved "${tpl.label}" template`, 'success');
    } else {
      onNotifyToast('Could not save template.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const payload = {
      ...settings,
      handoverKeywords: keywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
    };
    const res = await fetch('/api/support/settings', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({settings: payload}),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      onNotifyToast('AI Assistant & Support settings saved.', 'success');
    } else {
      onNotifyToast('Unable to save settings.', 'error');
    }
  };

  const handleTestAi = async () => {
    if (!testInput.trim()) return;
    setTestingAi(true);
    setTestOutput('');
    try {
      const catalogSnapshot = buildCatalogContext(
        books,
        gifts,
        bundles,
        testInput,
        flowers,
        coffeeItems,
        pairedBundles,
      );
      const res = await fetch('/api/support/ai/test', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({message: testInput, phone: testPhone, catalogSnapshot}),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotifyToast(data.error || 'AI test failed.', 'error');
        return;
      }
      setTestOutput(data.reply);
      setTestHandover(Boolean(data.handoverTriggered));
    } catch {
      onNotifyToast('Network error running AI test.', 'error');
    } finally {
      setTestingAi(false);
    }
  };

  const handleRetryLog = async (logId: string) => {
    const res = await fetch(`/api/support/logs/${logId}/retry`, {
      method: 'POST',
      headers: authHeaders,
    });
    if (res.ok) {
      const data = await res.json();
      setLogs((prev) => [data.log, ...prev]);
      if (data.overview) setOverview(data.overview);
      onNotifyToast(
        data.log.channelMode === 'demo'
          ? 'DEMO MODE: Logged retry preview (configure Meta credentials for live send).'
          : data.log.status === 'sent'
            ? 'Retry succeeded!'
            : `Retry failed: ${data.log.errorDetail || 'Error'}`,
        data.log.status === 'failed' ? 'error' : 'success',
      );
    }
  };

  const isDemo = apiStatus?.mode !== 'live';
  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${apiStatus?.webhookPath || '/api/whatsapp/webhook'}`
      : '/api/whatsapp/webhook';

  const metrics = [
    {label: 'Total Orders', value: overview?.totalOrders ?? orders.length},
    {label: 'Awaiting Confirmation', value: overview?.awaitingConfirmation ?? orders.filter((o) => o.status === 'Pending' || o.status === 'Awaiting Confirmation').length},
    {label: 'Confirmed', value: overview?.confirmedOrders ?? orders.filter((o) => o.status === 'Confirmed').length},
    {label: 'Processing / Transit', value: overview?.processingOrders ?? 0},
    {label: 'Delivered', value: overview?.deliveredOrders ?? orders.filter((o) => o.status === 'Delivered').length},
    {label: 'Cancelled', value: overview?.cancelledOrders ?? orders.filter((o) => o.status === 'Cancelled').length},
    {label: 'Messages Sent', value: overview?.messagesSent ?? 0},
    {label: 'Messages Failed', value: overview?.messagesFailed ?? 0},
    {label: 'Unread Chats', value: overview?.unreadConversations ?? 0},
    {label: 'AI-Handled', value: overview?.aiHandledConversations ?? 0},
    {label: 'Human-Handled', value: overview?.humanHandledConversations ?? 0},
  ];

  return (
    <div className="space-y-6">
      {/* Mode Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E0D8] bg-[#F2EFE9] px-4 py-3">
        <div className="flex items-start gap-2.5 text-xs">
          {isDemo ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4A3E]" />
          )}
          <div>
            <p className="font-semibold text-[#1C1917]">
              {isDemo
                ? 'DEMO MODE ACTIVE — Official WhatsApp Cloud API credentials are not configured'
                : 'LIVE WHATSAPP CLOUD API ACTIVE'}
            </p>
            <p className="text-[#57534E]">
              {isDemo
                ? 'Templates, AI testing, and order previews work fully. Automated messages are honestly logged as demo previews—never falsely marked delivered. Use Click-to-Chat for manual outreach.'
                : `Connected via Meta Graph API ${apiStatus?.graphVersion}. Webhook signature verification is active.`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="inline-flex h-8 items-center gap-1.5 rounded border border-[#E5E0D8] bg-white px-3 text-xs font-medium text-[#1C1917] hover:border-[#1F4A3E]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Real Data KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
        {metrics.map((m) => (
          <div key={m.label} className="border border-[#E5E0D8] bg-white p-3">
            <p className="text-[11px] text-[#57534E]">{m.label}</p>
            <p className="mt-0.5 font-serif text-xl font-medium tabular-nums text-[#1C1917]">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E5E0D8] pb-3">
        {SUB_TABS.map(({id, label, icon: Icon}) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
              subTab === id
                ? 'bg-[#1F4A3E] text-[#FAF8F4]'
                : 'border border-[#E5E0D8] bg-white text-[#44403C] hover:border-[#1F4A3E]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* 1. ORDER NOTIFICATIONS */}
      {subTab === 'notifications' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-3 border border-[#E5E0D8] bg-white p-5">
            <h3 className="font-serif text-xl font-medium text-[#1C1917]">Send Order Notification</h3>
            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Select Order</label>
              <select
                value={activeOrder?.id || ''}
                onChange={(e) => {
                  setSelectedOrderId(e.target.value);
                  setCustomMessage('');
                }}
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} — {o.customerName} ({o.status} / Pay: {o.paymentStatus || 'Pending'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Template</label>
              <select
                value={selectedTemplateKey}
                onChange={(e) => {
                  setSelectedTemplateKey(e.target.value as MessageTemplateKey);
                  setCustomMessage('');
                }}
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs"
              >
                {templates.map((t) => (
                  <option key={t.key} value={t.key}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Message Preview (editable)</label>
              <textarea
                rows={7}
                value={previewText}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={sendingNotif || !activeOrder}
                onClick={handleSendNotification}
                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#1F4A3E] px-4 text-xs font-medium text-[#FAF8F4] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isDemo ? 'Log Demo Preview' : 'Send via WhatsApp API'}</span>
              </button>
              {activeOrder && buildWhatsAppLink(activeOrder.phone, previewText) && (
                <a
                  href={buildWhatsAppLink(activeOrder.phone, previewText) || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-4 text-xs font-medium text-[#1C1917] hover:border-[#1F4A3E]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open in WhatsApp (Manual)</span>
                </a>
              )}
            </div>
          </div>

          <div className="space-y-3 border border-[#E5E0D8] bg-white p-5">
            <h3 className="font-serif text-xl font-medium text-[#1C1917]">Opt-In Order Queue</h3>
            <div className="max-h-[420px] space-y-2 overflow-y-auto">
              {orders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setSelectedOrderId(o.id);
                    setCustomMessage('');
                  }}
                  className={`flex w-full items-center justify-between gap-3 border p-3 text-left text-xs transition-colors ${
                    activeOrder?.id === o.id ? 'border-[#1F4A3E] bg-[#F2EFE9]' : 'border-[#E5E0D8] bg-[#FAF8F4]'
                  }`}
                >
                  <div>
                    <p className="font-medium text-[#1C1917]">
                      {o.orderNumber} · {o.customerName}
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      {o.phone} · {o.whatsappOptIn === false ? 'Opt-out' : 'Opted in'}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-semibold text-[#1C1917]">{formatUsd(o.totalUsd)}</p>
                    <p className="text-[11px] text-[#57534E]">{o.status}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. WHATSAPP CONVERSATIONS INBOX */}
      {subTab === 'conversations' && (
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="flex flex-col border border-[#E5E0D8] bg-white">
            <div className="border-b border-[#E5E0D8] p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="search"
                  value={convoSearch}
                  onChange={(e) => setConvoSearch(e.target.value)}
                  placeholder="Search customer or order ID..."
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] pl-8 pr-3 text-xs"
                />
              </div>
            </div>
            <div className="max-h-[480px] divide-y divide-[#F0EBE2] overflow-y-auto">
              {filteredConversations.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#57534E]">
                  No conversations recorded yet. Customer WhatsApp chats and order notifications appear here automatically.
                </p>
              ) : (
                filteredConversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedConvoId(c.id);
                      if (c.unreadCount > 0) handleUpdateConversation(c.id, {markRead: true});
                    }}
                    className={`block w-full p-3.5 text-left transition-colors ${
                      selectedConvoId === c.id ? 'bg-[#F2EFE9]' : 'hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-[#1C1917]">{c.customerName}</p>
                      {c.unreadCount > 0 && (
                        <span className="rounded bg-[#1F4A3E] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#57534E]">{c.phone}</p>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-[#78716C]">
                      <span>Mode: {c.mode.toUpperCase()} {c.handoverRequested ? '· Handover!' : ''}</span>
                      <span>{c.status}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="flex min-h-[460px] flex-col border border-[#E5E0D8] bg-white">
            {!selectedConvo ? (
              <div className="flex flex-1 items-center justify-center p-10 text-sm text-[#57534E]">
                Select a conversation to inspect messages and reply.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] bg-[#FAF8F4] p-4">
                  <div>
                    <p className="font-serif text-lg font-medium text-[#1C1917]">
                      {selectedConvo.customerName}
                    </p>
                    <p className="text-xs text-[#57534E]">
                      {selectedConvo.phone}
                      {selectedConvo.linkedOrderNumbers.length > 0
                        ? ` · Orders: ${selectedConvo.linkedOrderNumbers.join(', ')}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedConvo.mode}
                      onChange={(e) =>
                        handleUpdateConversation(selectedConvo.id, {
                          mode: e.target.value as ConversationMode,
                        })
                      }
                      aria-label="Conversation handling mode"
                      className="h-8 rounded border border-[#E5E0D8] bg-white px-2 text-xs font-medium"
                    >
                      <option value="ai">AI Mode</option>
                      <option value="human">Human Mode (AI Paused)</option>
                      <option value="hybrid">Hybrid Mode</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateConversation(selectedConvo.id, {
                          status: selectedConvo.status === 'resolved' ? 'open' : 'resolved',
                          markRead: true,
                        })
                      }
                      className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs font-medium text-[#1C1917]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {selectedConvo.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                    </button>
                    {buildWhatsAppLink(selectedConvo.phone, '') && (
                      <a
                        href={buildWhatsAppLink(selectedConvo.phone, '') || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E0D8] bg-white px-2.5 text-xs font-medium text-[#1F4A3E]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Chat
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                  {selectedConvo.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.sender === 'customer' ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-md px-3.5 py-2 text-xs leading-relaxed whitespace-pre-line ${
                          m.sender === 'customer'
                            ? 'border border-[#E5E0D8] bg-[#FAF8F4] text-[#1C1917]'
                            : m.sender === 'ai'
                              ? 'bg-[#1F4A3E] text-[#FAF8F4]'
                              : m.sender === 'admin'
                                ? 'bg-[#8B5A2B] text-white'
                                : 'bg-[#F2EFE9] text-[#44403C]'
                        }`}
                      >
                        <p className="mb-1 text-[10px] font-semibold opacity-80">
                          {m.sender === 'customer'
                            ? 'Customer'
                            : m.sender === 'ai'
                              ? 'AI Assistant'
                              : m.sender === 'admin'
                                ? 'Admin'
                                : 'System Notification'}
                          {m.deliveryStatus ? ` · ${m.deliveryStatus}` : ''}
                        </p>
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendManualReply} className="flex gap-2 border-t border-[#E5E0D8] p-3">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={isDemo ? 'Type a manual reply (logged in Demo Mode)...' : 'Type reply to send on WhatsApp...'}
                    className="h-10 flex-1 rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !replyText.trim()}
                    className="inline-flex h-10 items-center gap-1.5 rounded bg-[#1F4A3E] px-4 text-xs font-medium text-[#FAF8F4] disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Reply
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. AI ASSISTANT SETTINGS & LIVE SAMPLE TESTER */}
      {subTab === 'ai_settings' && settings && (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <form onSubmit={handleSaveSettings} className="space-y-4 border border-[#E5E0D8] bg-white p-5">
            <h3 className="font-serif text-xl font-medium text-[#1C1917]">AI Assistant Settings</h3>

            <div className="flex flex-wrap gap-5 border-b border-[#F0EBE2] pb-3 text-xs text-[#44403C]">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.aiEnabled}
                  onChange={(e) => setSettings({...settings, aiEnabled: e.target.checked})}
                  className="accent-[#1F4A3E]"
                />
                Enable AI Assistant
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.autoReplyEnabled}
                  onChange={(e) => setSettings({...settings, autoReplyEnabled: e.target.checked})}
                  className="accent-[#1F4A3E]"
                />
                Auto-Reply on WhatsApp
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.orderNotificationsEnabled}
                  onChange={(e) => setSettings({...settings, orderNotificationsEnabled: e.target.checked})}
                  className="accent-[#1F4A3E]"
                />
                Order Notifications
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-[#57534E]">Brand Name</label>
                <input
                  type="text"
                  value={settings.brandName}
                  onChange={(e) => setSettings({...settings, brandName: e.target.value})}
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#57534E]">Template Currency</label>
                <select
                  value={settings.currencySymbol}
                  onChange={(e) => setSettings({...settings, currencySymbol: e.target.value})}
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs"
                >
                  <option value="Rs. ">Rs. (PKR)</option>
                  <option value="$">$ (USD)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#57534E]">Language Behavior</label>
                <select
                  value={settings.languageMode}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      languageMode: e.target.value as SupportSettings['languageMode'],
                    })
                  }
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2.5 text-xs"
                >
                  <option value="auto">Auto (EN / Urdu / Roman Urdu)</option>
                  <option value="en">English Only</option>
                  <option value="ur">Urdu</option>
                  <option value="roman_ur">Roman Urdu</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Business Greeting</label>
              <textarea
                rows={2}
                value={settings.greeting}
                onChange={(e) => setSettings({...settings, greeting: e.target.value})}
                className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Opening Hours</label>
              <input
                type="text"
                value={settings.businessHours}
                onChange={(e) => setSettings({...settings, businessHours: e.target.value})}
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Delivery Policy</label>
              <textarea
                rows={2}
                value={settings.deliveryPolicy}
                onChange={(e) => setSettings({...settings, deliveryPolicy: e.target.value})}
                className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#57534E]">AI Instructions</label>
              <textarea
                rows={3}
                value={settings.customInstructions}
                onChange={(e) => setSettings({...settings, customInstructions: e.target.value})}
                className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Human Handover Keywords (comma separated)</label>
              <input
                type="text"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
              />
            </div>

            <button
              type="submit"
              className="h-10 rounded-md bg-[#1F4A3E] px-5 text-xs font-medium text-[#FAF8F4] hover:bg-[#173A30]"
            >
              Save AI Settings
            </button>
          </form>

          <div className="space-y-4 border border-[#E5E0D8] bg-white p-5">
            <h3 className="font-serif text-xl font-medium text-[#1C1917]">Sample Conversation Tester</h3>
            <p className="text-xs text-[#57534E]">
              Test real Gemini replies in English, Urdu, or Roman Urdu using your live 4-department catalog before enabling automation.
            </p>
            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Optional Caller WhatsApp Number (for order lookup test)</label>
              <input
                type="tel"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="+44 7700 900142"
                className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#57534E]">Sample Customer Message</label>
              <textarea
                rows={3}
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Mujhe red roses aur ek book order karni hai..."
                className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              disabled={testingAi}
              onClick={handleTestAi}
              className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#8B5A2B] px-4 text-xs font-medium text-white disabled:opacity-50"
            >
              <Bot className="h-4 w-4" />
              {testingAi ? 'Testing...' : 'Test AI Reply'}
            </button>

            {testHandover && (
              <div className="flex items-center gap-2 rounded border border-[#B86B35]/40 bg-[#FAF1EA] px-3 py-2 text-xs text-[#8B5A2B]">
                <UserCheck className="h-4 w-4 shrink-0" />
                Handover keyword detected — live chat would switch to HUMAN MODE.
              </div>
            )}

            {testOutput && (
              <div className="whitespace-pre-line rounded border border-[#E5E0D8] bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#1C1917]">
                {testOutput}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. EDITABLE MESSAGE TEMPLATES */}
      {subTab === 'templates' && editingTemplate && (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <div className="space-y-1.5">
            {templates.map((tpl) => (
              <button
                key={tpl.key}
                type="button"
                onClick={() => setEditingTplKey(tpl.key)}
                className={`block w-full border px-3.5 py-2.5 text-left text-xs transition-colors ${
                  editingTplKey === tpl.key
                    ? 'border-[#1F4A3E] bg-[#F2EFE9] font-medium text-[#1C1917]'
                    : 'border-[#E5E0D8] bg-white text-[#44403C]'
                }`}
              >
                <p>{tpl.label}</p>
                <p className="text-[10px] text-[#78716C]">{tpl.enabled ? 'Enabled' : 'Disabled'}</p>
              </button>
            ))}
          </div>

          <div className="space-y-4 border border-[#E5E0D8] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-serif text-xl font-medium text-[#1C1917]">{editingTemplate.label}</h3>
                <p className="text-xs text-[#57534E]">{editingTemplate.description}</p>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editingTemplate.enabled}
                  onChange={(e) =>
                    setTemplates((prev) =>
                      prev.map((t) => (t.key === editingTemplate.key ? {...t, enabled: e.target.checked} : t)),
                    )
                  }
                  className="accent-[#1F4A3E]"
                />
                Enabled
              </label>
            </div>

            <p className="text-[11px] text-[#78716C]">
              Variables: <code>{'{{customer_name}}'}</code>, <code>{'{{brand_name}}'}</code>, <code>{'{{order_id}}'}</code>, <code>{'{{currency}}'}</code>, <code>{'{{total_amount}}'}</code>, <code>{'{{cancellation_reason}}'}</code>
            </p>

            <textarea
              rows={8}
              value={editingTemplate.body}
              onChange={(e) =>
                setTemplates((prev) =>
                  prev.map((t) => (t.key === editingTemplate.key ? {...t, body: e.target.value} : t)),
                )
              }
              className="w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 font-mono text-xs leading-relaxed"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#57534E]">Meta Approved Template Name</label>
                <input
                  type="text"
                  value={editingTemplate.metaTemplateName}
                  onChange={(e) =>
                    setTemplates((prev) =>
                      prev.map((t) => (t.key === editingTemplate.key ? {...t, metaTemplateName: e.target.value} : t)),
                    )
                  }
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#57534E]">Language Code</label>
                <input
                  type="text"
                  value={editingTemplate.languageCode}
                  onChange={(e) =>
                    setTemplates((prev) =>
                      prev.map((t) => (t.key === editingTemplate.key ? {...t, languageCode: e.target.value} : t)),
                    )
                  }
                  className="h-9 w-full rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs"
                />
              </div>
            </div>

            <div className="rounded border border-[#E5E0D8] bg-[#F2EFE9] p-4">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#57534E]">Live Preview</p>
              <p className="whitespace-pre-line text-xs leading-relaxed text-[#1C1917]">
                {renderClientPreview(editingTemplate.body, orders[0], settings)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSaveTemplate(editingTemplate)}
              className="h-10 rounded-md bg-[#1F4A3E] px-5 text-xs font-medium text-[#FAF8F4]"
            >
              Save Template
            </button>
          </div>
        </div>
      )}

      {/* 5. WHATSAPP API SETTINGS (READ-ONLY ENV CHECK — ZERO SECRET INPUTS) */}
      {subTab === 'api_settings' && apiStatus && (
        <div className="space-y-4 border border-[#E5E0D8] bg-white p-6">
          <h3 className="font-serif text-xl font-medium text-[#1C1917]">
            Official WhatsApp Cloud API Configuration
          </h3>
          <p className="max-w-2xl text-xs leading-relaxed text-[#57534E]">
            For security, WhatsApp API tokens and secrets are read strictly from server environment variables—never entered in browser UI or stored in client storage. Configure these in Settings → Secrets to switch automatically from DEMO MODE to Live Cloud API.
          </p>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {name: 'WHATSAPP_ACCESS_TOKEN', ok: apiStatus.configured.accessToken},
              {name: 'WHATSAPP_PHONE_NUMBER_ID', ok: apiStatus.configured.phoneNumberId},
              {name: 'WHATSAPP_BUSINESS_ACCOUNT_ID', ok: apiStatus.configured.businessAccountId},
              {name: 'WHATSAPP_VERIFY_TOKEN', ok: apiStatus.configured.verifyToken},
              {name: 'META_APP_SECRET', ok: apiStatus.configured.appSecret},
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between border border-[#E5E0D8] bg-[#FAF8F4] px-3.5 py-2.5 text-xs">
                <code className="text-[11px] text-[#1C1917]">{item.name}</code>
                <span className={`font-semibold ${item.ok ? 'text-[#1F4A3E]' : 'text-[#8B5A2B]'}`}>
                  {item.ok ? 'Set' : 'Missing'}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E5E0D8] pt-4">
            <p className="mb-1 text-xs font-medium text-[#1C1917]">Meta Webhook Callback URL</p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs">
                {webhookUrl}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(webhookUrl).catch(() => {});
                  onNotifyToast('Webhook URL copied', 'success');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded border border-[#E5E0D8] bg-white px-3 text-xs font-medium"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            </div>
            <p className="mt-2 text-[11px] text-[#78716C]">
              Supports Graph API {apiStatus.graphVersion}, GET verify token handshake, POST HMAC-SHA256 signature verification, 24-hour customer service window tracking, opt-in respect, and approved template names for business-initiated messages.
            </p>
          </div>
        </div>
      )}

      {/* 6. MESSAGE DELIVERY HISTORY */}
      {subTab === 'history' && (
        <div className="overflow-x-auto border border-[#E5E0D8] bg-white">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#E5E0D8] bg-[#FAF8F4] text-[#57534E]">
              <tr>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Order / Phone</th>
                <th className="px-4 py-3 font-medium">Template</th>
                <th className="px-4 py-3 font-medium">Mode / Status</th>
                <th className="px-4 py-3 font-medium">Preview / Error</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBE2]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#57534E]">
                    No message history logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-[#57534E] tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1C1917]">{log.orderNumber || 'Manual Chat'}</p>
                      <p className="text-[11px] text-[#57534E]">{log.recipientPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-[#57534E]">{log.templateKey || 'custom_reply'}</td>
                    <td className="px-4 py-3">
                      <p className={`font-semibold ${log.status === 'failed' ? 'text-red-700' : log.status === 'demo_preview' ? 'text-[#8B5A2B]' : 'text-[#1F4A3E]'}`}>
                        {log.status}
                      </p>
                      <p className="text-[10px] text-[#78716C]">{log.channelMode.toUpperCase()}</p>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-[#44403C]">
                      <p className="line-clamp-2">{log.messagePreview}</p>
                      {log.errorDetail && <p className="mt-1 text-[11px] text-red-700">{log.errorDetail}</p>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {(log.status === 'failed' || log.status === 'demo_preview') && (
                        <button
                          type="button"
                          onClick={() => handleRetryLog(log.id)}
                          className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E0D8] px-2.5 text-[11px] font-medium hover:border-[#1F4A3E]"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
