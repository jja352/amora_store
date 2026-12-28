import {useEffect, useRef, useState} from 'react';
import {MessageCircle, Send, Square, X} from 'lucide-react';
import type {
  Book,
  ChatMessage,
  CoffeeProduct,
  DealBundle,
  FlowerProduct,
  GiftItem,
  PairedBundle,
} from '../types';
import {buildCatalogContext} from '../utils/storage';

interface ConciergeChatProps {
  books: Book[];
  gifts: GiftItem[];
  bundles: DealBundle[];
  flowers?: FlowerProduct[];
  coffeeItems?: CoffeeProduct[];
  pairedBundles?: PairedBundle[];
  audioDeckVisible: boolean;
  initialOpen?: boolean;
  onRequestClose?: () => void;
}

const SUGGESTIONS = [
  'Suggest a birthday gift with flowers & book',
  'Which coffee drinks are seasonal right now?',
  'Urdu ya English poetry recommend karein',
  'How do delivery charges & payment work?',
];

export default function ConciergeChat({
  books,
  gifts,
  bundles,
  flowers = [],
  coffeeItems = [],
  pairedBundles = [],
  audioDeckVisible,
  initialOpen = false,
  onRequestClose,
}: ConciergeChatProps) {
  const [open, setOpen] = useState(initialOpen);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Welcome to Amorahaven! Ask me in English, Urdu, or Roman Urdu about our Books, Flowers, Coffee, Gifts, Thoughtfully Paired bundles, delivery details, or how to publish your writing.',
      createdAt: new Date().toISOString(),
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    setOpen(initialOpen);
  }, [initialOpen]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({behavior: streaming ? 'auto' : 'smooth', block: 'end'});
    }
  }, [messages, open, streaming]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleClose = () => {
    setOpen(false);
    onRequestClose?.();
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    inFlightRef.current = false;
    setStreaming(false);
  };

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || inFlightRef.current) return;

    inFlightRef.current = true;
    const userId = `u-${Date.now()}`;
    const assistantId = `a-${Date.now() + 1}`;
    const historySnapshot = messages
      .slice(-6)
      .map((m) => ({role: m.role, text: m.text}));

    setMessages((prev) => [
      ...prev,
      {id: userId, role: 'user', text: trimmed, createdAt: new Date().toISOString()},
      {id: assistantId, role: 'assistant', text: '', createdAt: new Date().toISOString()},
    ]);
    setInput('');
    setError('');
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
          catalogContext: buildCatalogContext(
            books,
            gifts,
            bundles,
            trimmed,
            flowers,
            coffeeItems,
            pairedBundles,
          ),
        }),
      });

      if (!res.ok) {
        let serverError = 'Could not reach the literary concierge right now.';
        try {
          const errJson = await res.json();
          if (typeof errJson?.error === 'string') {
            serverError = errJson.error;
          }
        } catch {
          // keep default message
        }
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError(serverError);
        return;
      }

      if (!res.body) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError('Streaming is unavailable in this browser.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let receivedText = false;

      while (true) {
        const {done, value} = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, {stream: true});
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const chunk of events) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const payloadRaw = line.slice(5).trim();
          if (!payloadRaw) continue;

          try {
            const payload = JSON.parse(payloadRaw) as {
              delta?: string;
              error?: string;
              done?: boolean;
            };
            if (payload.error) {
              setError(payload.error);
              if (!receivedText) {
                setMessages((prev) => prev.filter((m) => m.id !== assistantId));
              }
              return;
            }
            if (payload.delta) {
              receivedText = true;
              const delta = payload.delta;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? {...m, text: m.text + delta} : m)),
              );
            }
          } catch {
            // Skip malformed SSE frame
          }
        }
      }

      if (!receivedText) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError('The concierge returned an empty reply. Please try again.');
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.filter((m) => m.id !== assistantId || m.text.trim().length > 0),
        );
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError('Connection error while contacting the concierge. Please try again.');
      }
    } finally {
      abortRef.current = null;
      inFlightRef.current = false;
      setStreaming(false);
    }
  };

  const bottomOffset = audioDeckVisible ? 'bottom-20' : 'bottom-5';

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Amorahaven assistant chat"
          className={`fixed right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#1F4A3E] px-5 text-sm font-medium text-[#FAF8F4] shadow-lg transition-all duration-200 hover:bg-[#173A30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E] focus-visible:ring-offset-2 ${bottomOffset}`}
        >
          <MessageCircle className="h-4 w-4" />
          <span>Ask Amorahaven</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="Amorahaven Literary Concierge"
          className={`fixed right-3 z-50 flex h-[500px] max-h-[75dvh] w-[calc(100vw-1.5rem)] max-w-sm flex-col border border-[#E5E0D8] bg-[#FAF8F4] shadow-2xl sm:right-5 ${bottomOffset}`}
        >
          <div className="flex items-center justify-between border-b border-[#E5E0D8] bg-[#1F4A3E] px-4 py-3 text-[#FAF8F4]">
            <div>
              <h2 className="font-serif text-base font-medium">Literary Concierge</h2>
              <p className="text-[11px] text-[#FAF8F4]/85">Streaming recommendations &amp; help</p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close chat"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#FAF8F4]/90 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className="flex-1 space-y-3 overflow-y-auto p-4 text-sm"
            aria-live="polite"
            aria-relevant="additions text"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3.5 py-2.5 leading-relaxed whitespace-pre-line break-words ${
                    msg.role === 'user'
                      ? 'bg-[#1F4A3E] text-[#FAF8F4]'
                      : 'border border-[#E5E0D8] bg-white text-[#1C1917]'
                  }`}
                >
                  {msg.text || (streaming ? 'Thinking...' : '')}
                </div>
              </div>
            ))}

            {error && (
              <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </div>
            )}

            {messages.length === 1 && !streaming && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {SUGGESTIONS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-md border border-[#E5E0D8] bg-white px-2.5 py-2 text-left text-xs text-[#44403C] transition-colors hover:border-[#1F4A3E] hover:text-[#1F4A3E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-[#E5E0D8] bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              maxLength={1000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about any book, author, or gift..."
              aria-label="Message the literary concierge"
              className="h-10 flex-1 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
            />
            {streaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                aria-label="Stop response"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#9A6B2F] text-[#FAF8F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B2F]"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#1F4A3E] text-[#FAF8F4] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4A3E]"
              >
                <Send className="h-4 w-4" />
              </button>
            )}
          </form>
        </section>
      )}
    </>
  );
}
