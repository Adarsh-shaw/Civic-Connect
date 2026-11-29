import { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { type AppPage, TopNav } from '../components/TopNav.tsx';
import { WorkspaceShell } from '../components/WorkspaceShell.tsx';
import { civicApi } from '../lib/api.ts';
import type { ChatMessage, UserProfile } from '../types/civic.ts';

interface AIAssistantPageProps {
  user: UserProfile | null;
  onNavigate: (page: AppPage) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

const STARTER_PROMPTS = [
  'Check status of CC-2026-1002',
  'How does automatic escalation work?',
  'Which department handles blocked storm drains?',
  'What SLA applies to Critical water supply leaks?',
];

export function AIAssistantPage({
  user,
  onNavigate,
  onOpenAuth,
  onLogout,
}: AIAssistantPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-welcome',
      role: 'assistant',
      content:
        'Hello, I am the Civic Connect Assistant. Ask me about reporting municipal issues, SLA deadlines, automatic escalation levels, or check the live status of any Complaint ID (such as CC-2026-1002).',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);
    setNotice(null);

    try {
      const res = await civicApi.chatWithAssistant({
        message: trimmed,
        history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
      });
      if (res.notice) setNotice(res.notice);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toISOString(),
          mode: res.mode,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to reach assistant service.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const chatBody = (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0B1F3A] text-cyan-400 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-display font-bold text-[#0B1F3A]">
              Civic Connect Citizen Support Assistant
            </h1>
            <p className="text-xs text-slate-500">
              Powered by Gemini · Grounded in live complaint records &amp; municipal SLA policies
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="px-4 py-2 text-xs font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg cursor-pointer"
        >
          Report New Issue
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-cyan-600 rounded-lg transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-[500px]">
        <div className="flex-1 p-5 space-y-4 overflow-y-auto">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-900 border border-slate-200'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                {m.mode && (
                  <p className="text-[10px] mt-1.5 text-slate-500 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {m.mode === 'gemini-live' ? 'Gemini Live Response' : 'Demo Fallback'}
                    </span>
                  </p>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="px-4 py-3 rounded-xl bg-slate-100 text-xs text-slate-600">
                Checking municipal records...
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3 border-t border-slate-200 bg-slate-50 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about complaint status (e.g. CC-2026-1002) or SLA rules..."
            className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-cyan-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );

  if (user) {
    return (
      <WorkspaceShell
        user={user}
        currentPage="assistant"
        breadcrumb="AI Citizen Assistant"
        onNavigate={onNavigate}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
      >
        {chatBody}
      </WorkspaceShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <TopNav currentPage="assistant" user={user} onNavigate={onNavigate} onOpenAuth={onOpenAuth} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">{chatBody}</main>
    </div>
  );
}
