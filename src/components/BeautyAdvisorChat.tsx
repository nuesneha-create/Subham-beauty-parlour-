import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageSquareText, Send, X, ArrowRight } from 'lucide-react';
import { SERVICES, formatINR } from '../data/catalog.ts';
import { BrandProfileAvatar } from './BrandProfileAvatar.tsx';
import type { ChatMessage } from '../types.ts';

interface BeautyAdvisorChatProps {
  isOpen: boolean;
  onToggle: (open: boolean) => void;
  customerPhone: string;
  onSelectRecommendedService: (serviceId: string, note?: string) => void;
}

const QUICK_PROMPTS = [
  'Korean Glass Skin vs HydraFacial — which suits me?',
  'Best bridal facial & wine facial prep timeline?',
  'How do loyalty stamps & discounts work?',
  'Dry frizzy hair care treatment advice',
];

export function BeautyAdvisorChat({
  isOpen,
  onToggle,
  customerPhone,
  onSelectRecommendedService,
}: BeautyAdvisorChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        'Vanakkam! I am the Subham Beauty Advisor. Ask me about skincare for your skin type, bridal prep timelines, hair treatments, loyalty stamp perks, or help picking the right appointment.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setIsSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          customerPhone,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not reach Beauty Advisor.');
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        recommendedServiceIds: data.recommendedServiceIds,
        suggestedNote: data.suggestedNote,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Beauty Advisor could not respond right now.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <>
      {/* Floating Launcher (Single concise button, stays compact on mobile) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-label="Open AI Beauty Advisor chat"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-xl shadow-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B214A]"
        >
          <MessageSquareText className="w-4 h-4 shrink-0" />
          <span>Beauty Advisor</span>
        </button>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <aside
          aria-label="Subham Beauty AI Advisor"
          className="fixed bottom-3 right-3 left-3 sm:left-auto sm:bottom-6 sm:right-6 sm:w-[410px] z-50 bg-white rounded-xl border border-[#E4DFD7] shadow-2xl flex flex-col max-h-[82vh] overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 py-4 bg-[#1C1917] text-white flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <BrandProfileAvatar size="sm" shape="circle" />
              <div className="min-w-0">
                <p className="font-display text-xl font-semibold leading-none truncate">
                  Subham Beauty Advisor
                </p>
                <p className="text-[11px] text-[#D6CFC5] mt-1">
                  Personalized skin, hair &amp; booking guidance
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              aria-label="Close Beauty Advisor chat"
              className="p-1.5 rounded-lg text-[#D6CFC5] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF9F7]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#6B214A] text-white'
                      : 'bg-white border border-[#E4DFD7] text-[#1C1917]'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.content}</p>
                </div>

                {/* Clickable Recommended Services */}
                {msg.role === 'assistant' &&
                  msg.recommendedServiceIds &&
                  msg.recommendedServiceIds.length > 0 && (
                    <div className="mt-2 w-full max-w-[88%] space-y-1.5">
                      {msg.recommendedServiceIds.map((svcId) => {
                        const svc = SERVICES.find((s) => s.id === svcId);
                        if (!svc) return null;
                        return (
                          <button
                            key={svc.id}
                            type="button"
                            onClick={() =>
                              onSelectRecommendedService(svc.id, msg.suggestedNote)
                            }
                            className="w-full px-3 py-2 rounded-lg bg-white border border-[#D6CFC5] hover:border-[#6B214A] text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                          >
                            <span className="text-xs font-semibold text-[#1C1917] truncate">
                              Book: {svc.name}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B214A] tabular-nums shrink-0">
                              <span>{formatINR(svc.price)}</span>
                              <ArrowRight className="w-3 h-3" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
              </div>
            ))}

            {isSending && (
              <div className="text-xs text-[#57534E] px-1">
                Preparing personalized advice...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                {error}
              </div>
            )}
          </div>

          {/* Quick Prompt Suggestions (only at start of chat) */}
          {messages.length <= 2 && (
            <div className="px-4 py-2.5 bg-white border-t border-[#E4DFD7] flex gap-1.5 overflow-x-auto">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="px-2.5 py-1.5 text-[11px] font-medium bg-[#F2EFEA] hover:bg-[#E7E2DA] text-[#1C1917] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#E4DFD7] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about skin, hair, bridal or slots..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#6B214A]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#6B214A] hover:bg-[#541839] disabled:opacity-45 text-white transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
