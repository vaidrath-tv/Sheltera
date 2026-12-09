import React, { useRef, useState, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Loader2,
  Trash2,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import { buildCompactShelterContext, callAiEndpoint } from '../utils/helpers';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  error?: boolean;
}

const SUGGESTED_PROMPTS = [
  'Which dogs need vaccination this week or are overdue?',
  'Generate today’s daily shelter activity summary for management.',
  'Which food, vaccines, or medicines are low on stock or expiring soon?',
  'Recommend an adoptable animal for a quiet apartment with a first-time pet owner.',
  'Summarize the active rescue dispatches and which teams are assigned.',
  'Summarize Koda (PT-003) medical history and next veterinary steps.',
];

export function AIAssistantView() {
  const { state, currentUser } = useShelter();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am AnimalCare AI, connected directly to PawTrack’s live shelter records via the Gemini API. Ask me about overdue vaccinations, kennel capacity, inventory reorder priorities, adoption recommendations, rescue summaries, or general animal care guidance.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const shelterContext = buildCompactShelterContext(state);
      const data = await callAiEndpoint<{ reply: string }>('/api/ai/chat', {
        messages: nextHistory
          .filter((m) => !m.error)
          .map((m) => ({ role: m.role, content: m.content })),
        shelterContext,
        userRole: currentUser.role,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : 'Unable to reach AnimalCare AI right now. Please try again.',
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Sparkles className="h-6 w-6 text-[#D96B27]" />
            AnimalCare AI Assistant
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Natural-language queries grounded in your live shelter registry ({state.animals.length}{' '}
            animals, {state.medicalRecords.length} medical records, {state.inventory.length} supplies).
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setMessages([
              {
                id: `welcome-${Date.now()}`,
                role: 'assistant',
                content:
                  'Conversation cleared. Ask me anything about live shelter animals, vaccinations, rescues, adoptions, volunteers, or inventory.',
              },
            ])
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-xs font-medium hover:border-neutral-400 whitespace-nowrap shrink-0"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Chat
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Suggested Prompts Sidebar */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
          <h2 className="font-display text-sm font-bold flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#1B5E3F] dark:text-emerald-400" />
            Quick Shelter Queries
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Click any prompt to query your current local shelter records in real time.
          </p>
          <div className="space-y-2 pt-1">
            {SUGGESTED_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => void sendMessage(q)}
                className="w-full text-left p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-[#1B5E3F] dark:hover:border-emerald-500 text-xs text-neutral-700 dark:text-neutral-300 leading-snug transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </aside>

        {/* Main Chat Thread */}
        <section className="lg:col-span-8 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col h-[580px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#1B5E3F] text-white'
                      : msg.error
                      ? 'bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                      : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 border border-neutral-200/70 dark:border-neutral-800'
                  }`}
                >
                  {msg.error && (
                    <div className="flex items-center gap-1.5 font-semibold text-xs mb-1">
                      <AlertCircle className="h-3.5 w-3.5" />
                      AI Service Notice
                    </div>
                  )}
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs text-neutral-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1B5E3F] dark:text-emerald-400" />
                  Analyzing live shelter records with Gemini...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center gap-2.5 bg-neutral-50/70 dark:bg-neutral-900/40"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder="Ask AnimalCare AI about animals, vaccinations, stock, adoptions, or care..."
              className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-sm font-medium disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
