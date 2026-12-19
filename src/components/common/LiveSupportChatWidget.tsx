import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  RotateCcw,
  Minimize2,
  Maximize2,
  Truck,
  RotateCcw as ReturnIcon,
  Ruler,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Bot,
  User,
  CheckCircle2,
  Shirt,
  Tag,
} from 'lucide-react';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  quickActions?: { label: string; action?: string; query?: string }[];
  isAiGenerated?: boolean;
}

const INITIAL_GREETING: ChatMessage = {
  id: 'msg-welcome',
  sender: 'assistant',
  text: `Hello! I am **ROSHI'S Atelier AI Concierge**.\n\nI can assist you with real-time answers regarding:\n- 📦 **Shipping:** Delivery times across Pakistan & Flat Rs. 250 / Free delivery above Rs. 3,000.\n- 💵 **Payment:** Cash on Delivery (COD) only.\n- 🔄 **Returns & Exchanges:** Our 7-day policy & free size exchanges.\n- 👗 **Product & Sizing:** Fabrics (Raw Silk, Lawn, Chiffon), size charts & bespoke tailoring.\n- 🚚 **Order Tracking:** Checking your live package status.\n\nHow can I help you today?`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  quickActions: [
    { label: '📦 Shipping Rates', query: 'What are your shipping rates and delivery times across Pakistan?' },
    { label: '🔄 Return Policy', query: 'What is your return and exchange policy?' },
    { label: '🚚 Track Order', action: 'track' },
    { label: '👗 Sizing & Fit', query: 'How does sizing and bespoke tailoring work?' },
    { label: '🏷️ Discount Code', query: 'Do you have any first-order discount codes?' },
  ],
};

export const LiveSupportChatWidget: React.FC = () => {
  const {
    products,
    selectedProductId,
    navigate,
    openSizeGuide,
    storeSettings,
    isSupportChatOpen: isOpen,
    setIsSupportChatOpen: setIsOpen,
  } = useStore();
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem('roshi_support_chat_history');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [INITIAL_GREETING];
  });

  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Current product context if user is browsing a product
  const currentProduct = products.find((p) => p.id === selectedProductId);

  // Save conversation to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem('roshi_support_chat_history', JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setHasUnread(false);
    }
  }, [messages, isOpen, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isTyping) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputValue('');
    setIsTyping(true);

    try {
      // Format recent turns for server API
      const history = messages
        .filter((m) => m.id !== 'msg-welcome')
        .slice(-6)
        .map((m) => ({
          role: m.sender === 'user' ? ('user' as const) : ('model' as const),
          text: m.text,
        }));

      const res = await fetch('/api/support-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history,
          currentProduct: currentProduct
            ? {
                name: currentProduct.name,
                category: currentProduct.category,
                fabric: currentProduct.fabric,
                price: currentProduct.price,
                sizes: currentProduct.sizes,
              }
            : undefined,
        }),
      });

      if (!res.ok) throw new Error('Network error');

      const data = await res.json();
      const botMsg: ChatMessage = {
        id: `msg-reply-${Date.now()}`,
        sender: 'assistant',
        text: data.reply || 'Thank you for your message. Our team is available on WhatsApp at +92 308 7779147.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        quickActions: data.quickActions,
        isAiGenerated: data.isAiGenerated,
      };

      setMessages((prev) => [...prev, botMsg]);
      if (!isOpen) setHasUnread(true);
    } catch (err) {
      console.warn('Live chat fallback response:', err);
      // Fallback response
      const fallbackReply: ChatMessage = {
        id: `msg-fallback-${Date.now()}`,
        sender: 'assistant',
        text: `Thank you for reaching out to **ROSHI'S Concierge**!\n\n- **Shipping:** 1–3 days in major cities across Pakistan (Rs. 250 flat, Free above Rs. 3,000).\n- **Payment:** Cash on Delivery (COD) only.\n- **Returns:** 7-day hassle-free exchange for any unworn items.\n- **Live Agent:** Connect directly with our concierge team on WhatsApp (+92 308 7779147).`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        quickActions: [
          { label: '💬 Chat on WhatsApp', action: 'whatsapp' },
          { label: '🚚 Track An Order', action: 'track' },
        ],
      };
      setMessages((prev) => [...prev, fallbackReply]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleActionClick = (action: string, query?: string) => {
    if (query) {
      handleSendMessage(query);
      return;
    }

    if (action === 'track') {
      navigate('order-tracking');
      setIsOpen(false);
    } else if (action === 'size-chart') {
      openSizeGuide(currentProduct?.category || 'women');
    } else if (action === 'whatsapp') {
      const raw = storeSettings?.whatsappNumber || '923087779147';
      const clean = raw.replace(/\D/g, '').replace(/^0/, '92');
      window.open(`https://wa.me/${clean}?text=${encodeURIComponent('Hello Roshi Support, I have a question.')}`, '_blank');
    } else if (action === 'orders') {
      navigate('account');
      setIsOpen(false);
    } else if (action === 'shop') {
      navigate('shop');
      setIsOpen(false);
    }
  };

  const handleResetChat = () => {
    setMessages([INITIAL_GREETING]);
    sessionStorage.removeItem('roshi_support_chat_history');
  };

  // Helper to format basic markdown (bold, lists)
  const renderFormattedText = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      // Bold replacement
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const formattedParts = parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-semibold text-stone-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={pIdx} className="bg-stone-200/70 text-[#B91C1C] px-1 py-0.2 rounded font-mono text-[11px]">
              {part.slice(1, -1)}
            </code>
          );
        }
        return part;
      });

      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        return (
          <li key={idx} className="ml-3.5 list-disc leading-relaxed my-0.5">
            {formattedParts}
          </li>
        );
      }

      if (!line.trim()) {
        return <div key={idx} className="h-1.5" />;
      }

      return (
        <p key={idx} className="leading-relaxed my-1">
          {formattedParts}
        </p>
      );
    });
  };

  return (
    <>
      {/* Expanded Live Chat Window (Triggered from AI Support button below Search bar) */}
      {isOpen && (
        <div
          className="fixed z-50 flex flex-col bg-[#FCFAF7] border border-[#C9AA72]/50 shadow-2xl rounded-t-sm sm:rounded-sm overflow-hidden transition-all duration-300 animate-in fade-in slide-in-from-bottom-6"
          style={{
            left: 'calc(16px + env(safe-area-inset-left, 0px))',
            bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
            width: 'calc(100vw - 32px)',
            maxWidth: '400px',
            height: 'min(540px, calc(100vh - 140px))',
          }}
        >
          {/* Header */}
          <div className="bg-[#211C1D] text-white p-3.5 sm:p-4 flex items-center justify-between border-b border-[#C9AA72]/40 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#B91C1C]/30 border border-[#C9AA72]/60 flex items-center justify-center text-[#C9AA72] shrink-0">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-serif text-sm font-bold tracking-wide text-white">
                    ROSHI Concierge AI
                  </h3>
                  <span className="px-1 py-0.2 bg-[#C9AA72] text-[#211C1D] text-[9px] font-bold uppercase rounded-2xs">
                    FAQ
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-stone-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Online · Instant Answers</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {/* Reset Chat */}
              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 text-stone-400 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                title="Reset conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              {/* Close / Minimize */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-stone-400 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                title="Minimize chat"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Current Browsing Banner (if on a product) */}
          {currentProduct && (
            <div className="bg-[#F5EFE6] px-3 py-1.5 border-b border-[#C9AA72]/30 flex items-center justify-between text-[11px] text-stone-700 shrink-0">
              <div className="flex items-center gap-1.5 truncate mr-2">
                <Shirt className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                <span className="truncate">
                  Viewing: <strong className="font-medium text-stone-900">{currentProduct.name}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSendMessage(`What are the fabric care instructions and sizes for ${currentProduct.name}?`)}
                className="text-[10px] text-[#B91C1C] hover:underline font-semibold shrink-0 cursor-pointer"
              >
                Ask about item
              </button>
            </div>
          )}

          {/* Scrollable Chat Area */}
          <div className="flex-1 p-3.5 sm:p-4 overflow-y-auto space-y-3.5 text-xs text-[#211C1D]">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} animate-in fade-in duration-200`}
                >
                  <div
                    className={`max-w-[85%] rounded-md p-3 text-xs shadow-2xs ${
                      isUser
                        ? 'bg-[#B91C1C] text-white rounded-br-none'
                        : 'bg-white text-stone-800 border border-stone-200 rounded-bl-none'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center justify-between gap-2 mb-1 pb-1 border-b border-stone-100 text-[10px] text-stone-500">
                        <span className="font-serif font-semibold text-[#211C1D] flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-[#C9AA72]" />
                          ROSHI Atelier AI
                        </span>
                        <span className="font-mono text-[9px] text-stone-400">{msg.timestamp}</span>
                      </div>
                    )}

                    <div className="text-xs leading-relaxed">
                      {isUser ? msg.text : renderFormattedText(msg.text)}
                    </div>
                  </div>

                  {/* Quick Action Chips attached to assistant replies */}
                  {msg.quickActions && msg.quickActions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2 max-w-[90%]">
                      {msg.quickActions.map((action, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleActionClick(action.action || '', action.query)}
                          className="px-2.5 py-1 bg-[#F5EFE6] hover:bg-amber-100/80 border border-[#C9AA72]/60 text-stone-800 text-[11px] font-medium rounded-xs transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <span>{action.label}</span>
                          <ChevronRight className="w-2.5 h-2.5 text-stone-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-center gap-2 text-stone-500 text-[11px] bg-white border border-stone-200 px-3 py-2 rounded-md w-fit">
                <Sparkles className="w-3.5 h-3.5 text-[#C9AA72] animate-spin" />
                <span>AI Concierge is typing...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-3 bg-white border-t border-stone-200 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask about shipping, returns, fabric, size..."
                disabled={isTyping}
                className="flex-1 bg-[#FCFAF7] border border-stone-300 rounded-xs px-3 py-2 text-xs focus:outline-hidden focus:border-[#B91C1C] text-stone-800 placeholder-stone-400"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                className="p-2 bg-[#211C1D] hover:bg-[#B91C1C] disabled:bg-stone-300 text-white rounded-xs transition-colors cursor-pointer shrink-0 disabled:cursor-not-allowed"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-1.5 flex items-center justify-between text-[10px] text-stone-400">
              <span>Powered by Gemini 3.8 Flash</span>
              <button
                type="button"
                onClick={() => handleActionClick('whatsapp')}
                className="text-[#B91C1C] hover:underline font-medium cursor-pointer"
              >
                Human agent on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
