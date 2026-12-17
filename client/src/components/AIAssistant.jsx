import { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  X,
  Calculator,
  MessageSquare,
  Loader2,
  Trash2,
  AlertCircle,
} from 'lucide-react';

export default function AIAssistant({
  isOpen,
  onClose,
  selectedCountry,
  selectedCity,
}) {
  const [mode, setMode] = useState('chat'); // 'chat' | 'budget'
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);

  // Budget estimator state
  const [days, setDays] = useState(7);
  const [travellers, setTravellers] = useState(2);
  const [style, setStyle] = useState('mid-range');
  const [budgetResult, setBudgetResult] = useState(null);
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [budgetError, setBudgetError] = useState(null);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  if (!isOpen) return null;

  const destinationPayload = selectedCountry
    ? {
        countryName: selectedCountry.name,
        cityName: selectedCity?.name || null,
        capital: selectedCountry.capital,
        region: selectedCountry.region,
        currencies: selectedCountry.currencies.map((c) => c.code),
        languages: selectedCountry.languages,
      }
    : null;

  const destinationLabel = selectedCity
    ? `${selectedCity.name}, ${selectedCountry?.name}`
    : selectedCountry?.name || 'Global Explorer';

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || chatLoading) return;

    const nextMessages = [...messages, { role: 'user', text }];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages,
          destination: destinationPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI request failed');
      }
      setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
    } catch (err) {
      setChatError(err.message);
    } finally {
      setChatLoading(false);
    }
  };

  const handleEstimateBudget = async (e) => {
    e.preventDefault();
    if (!destinationPayload || budgetLoading) return;

    setBudgetLoading(true);
    setBudgetError(null);

    try {
      const res = await fetch('/api/ai/budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: destinationPayload,
          days,
          travellers,
          style,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Budget estimate failed');
      }
      setBudgetResult(data);
    } catch (err) {
      setBudgetError(err.message);
    } finally {
      setBudgetLoading(false);
    }
  };

  const quickPrompts = selectedCountry
    ? [
        `3-day itinerary for ${destinationLabel}`,
        `Best local dishes to try in ${selectedCountry.name}`,
        `Cultural etiquette tips for ${selectedCountry.name}`,
      ]
    : [
        'Suggest a 5-day autumn trip in Europe',
        'Best destinations for stargazing',
        'Budget-friendly beach destinations in Asia',
      ];

  return (
    <section
      aria-label="AI Travel Assistant"
      className="fixed z-30 bottom-4 left-4 right-4 sm:left-4 sm:right-auto sm:w-[400px] h-[540px] max-h-[80vh] glass-panel rounded-3xl flex flex-col overflow-hidden shadow-2xl"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-violet-500 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">AI Travel Guide</h3>
            <p className="text-[11px] text-sky-300 truncate">Context: {destinationLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {mode === 'chat' && messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setChatError(null);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              title="Clear conversation"
              aria-label="Clear conversation"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close AI assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="px-3 py-2 border-b border-slate-800/80 flex gap-1.5">
        <button
          type="button"
          onClick={() => setMode('chat')}
          className={`flex-1 py-1.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition ${
            mode === 'chat'
              ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" /> Chat
        </button>
        <button
          type="button"
          onClick={() => setMode('budget')}
          className={`flex-1 py-1.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition ${
            mode === 'budget'
              ? 'bg-violet-500/20 text-violet-200 border border-violet-400/30'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" /> Budget Estimator
        </button>
      </div>

      {mode === 'chat' ? (
        <>
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Ask me anything about <strong>{destinationLabel}</strong>—itineraries,
                  local cuisine, transport, or hidden gems.
                </p>
                <div className="space-y-1.5">
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="w-full text-left text-xs px-3 py-2 rounded-xl glass-card hover:border-sky-400/40 text-slate-200 transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white'
                        : 'glass-card text-slate-200'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))
            )}

            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-sky-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Thinking…
              </div>
            )}

            {chatError && (
              <div
                role="alert"
                className="rounded-xl p-3 bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{chatError}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-slate-800/80 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${destinationLabel}…`}
              aria-label="Ask AI travel assistant"
              className="flex-1 bg-slate-900/70 border border-slate-700/70 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || chatLoading}
              className="p-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white disabled:opacity-40 hover:opacity-90 transition"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      ) : (
        /* Budget Estimator */
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!selectedCountry ? (
            <div className="glass-card rounded-2xl p-4 text-xs text-slate-300 text-center">
              Select a country or city on the globe first to estimate your trip budget.
            </div>
          ) : (
            <>
              <form onSubmit={handleEstimateBudget} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] text-slate-400">Days</span>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                      className="mt-1 w-full bg-slate-900/70 border border-slate-700/70 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-400">Travellers</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={travellers}
                      onChange={(e) => setTravellers(Number(e.target.value))}
                      className="mt-1 w-full bg-slate-900/70 border border-slate-700/70 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                  </label>
                </div>

                <div>
                  <span className="text-[11px] text-slate-400 block mb-1">Travel Style</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['budget', 'mid-range', 'luxury'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStyle(s)}
                        className={`py-2 rounded-xl text-xs capitalize font-medium transition ${
                          style === s
                            ? 'bg-violet-500/25 text-violet-200 border border-violet-400/40'
                            : 'glass-card text-slate-400 hover:text-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={budgetLoading}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition flex items-center justify-center gap-2"
                >
                  {budgetLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Calculating AI Estimate…
                    </>
                  ) : (
                    <>
                      <Calculator className="w-4 h-4" />
                      Estimate Trip Budget
                    </>
                  )}
                </button>
              </form>

              {budgetError && (
                <div
                  role="alert"
                  className="rounded-xl p-3 bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200"
                >
                  {budgetError}
                </div>
              )}

              {budgetResult && (
                <div className="glass-card rounded-2xl p-4 space-y-3 border border-violet-400/25">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-semibold">
                      AI Estimate · Excl. Intl Flights
                    </span>
                    <span className="text-xs text-slate-400">
                      ${budgetResult.dailyPerPersonUSD}/person/day
                    </span>
                  </div>

                  <div className="text-2xl font-bold text-white font-display">
                    ${new Intl.NumberFormat('en-US').format(budgetResult.totalUSD)} USD
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-slate-900/60">
                      <span className="text-slate-400 block text-[10px]">Stay</span>
                      <span className="font-semibold text-white">
                        ${budgetResult.accommodationUSD}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-900/60">
                      <span className="text-slate-400 block text-[10px]">Food</span>
                      <span className="font-semibold text-white">${budgetResult.foodUSD}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-900/60">
                      <span className="text-slate-400 block text-[10px]">Local Transit</span>
                      <span className="font-semibold text-white">
                        ${budgetResult.localTransportUSD}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-900/60">
                      <span className="text-slate-400 block text-[10px]">Activities</span>
                      <span className="font-semibold text-white">
                        ${budgetResult.activitiesUSD}
                      </span>
                    </div>
                  </div>

                  {budgetResult.summary && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {budgetResult.summary}
                    </p>
                  )}
                  {budgetResult.moneySavingTip && (
                    <p className="text-[11px] text-sky-300">
                      Tip: {budgetResult.moneySavingTip}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
