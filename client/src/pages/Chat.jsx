import React, { useState, useRef, useEffect } from 'react';
import { sendMessage, getConversations, getConversation, deleteConversation } from '../api';
import './Chat.css';

function newSessionId() {
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const IconPencil = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
  </svg>
);
const IconSearch = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);
const IconMenu = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="6" y2="6" />
    <line x1="4" x2="20" y1="18" y2="18" />
  </svg>
);
const IconChevronLeft = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m15 18-6-6 6-6" />
  </svg>
);
const IconTelescope = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
    <path d="m8.5 8.5 7 7" />
  </svg>
);
const IconShopping = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
);
const IconLightbulb = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
    <path d="M9 18h6" />
    <path d="M10 22h4" />
  </svg>
);
const IconPlus = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);
const IconChatBubble = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);
const IconX = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);
const IconGlobe = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    <path d="M2 12h20" />
  </svg>
);

function groupConversationsByDate(conversations, conversationTitle) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterdayStart = new Date(todayStart);
  yesterdayStart.setDate(yesterdayStart.getDate() - 1);
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 7);

  const today = [];
  const yesterday = [];
  const previous7 = [];

  conversations.forEach((c) => {
    const date = c.metadata?.lastActivityAt ? new Date(c.metadata.lastActivityAt) : (c.createdAt ? new Date(c.createdAt) : now);
    const title = conversationTitle(c);
    const entry = { ...c, title };
    if (date >= todayStart) today.push(entry);
    else if (date >= yesterdayStart) yesterday.push(entry);
    else if (date >= weekStart) previous7.push(entry);
  });

  return { today, yesterday, previous7 };
}

export default function Chat() {
  const [sessionId, setSessionId] = useState(() => {
    if (typeof sessionStorage !== 'undefined') {
      const id = sessionStorage.getItem('chatSessionId');
      if (id) return id;
      const sid = newSessionId();
      sessionStorage.setItem('chatSessionId', sid);
      return sid;
    }
    return newSessionId();
  });
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [searchModalQuery, setSearchModalQuery] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inputPlusOpen, setInputPlusOpen] = useState(false);
  const bottomRef = useRef(null);

  const loadConversations = async () => {
    try {
      const { conversations: list } = await getConversations({ limit: 50 });
      setConversations(list || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleNewChat = () => {
    const sid = newSessionId();
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('chatSessionId', sid);
    setSessionId(sid);
    setCurrentConversationId(null);
    setMessages([]);
    setError(null);
    setSearchModalOpen(false);
  };

  const handleSelectConversation = async (conv) => {
    try {
      const data = await getConversation(conv._id);
      setCurrentConversationId(conv._id);
      setSessionId(data.sessionId);
      const msgs = (data.messages || []).map((m) => ({
        id: m._id,
        role: m.role,
        content: m.content,
        source: m.source,
        createdAt: m.createdAt
      }));
      setMessages(msgs);
      setError(null);
      setSearchModalOpen(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteConversation = async (e, id) => {
    e?.stopPropagation?.();
    if (!window.confirm('Delete this conversation?')) return;
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (currentConversationId === id) handleNewChat();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    setError(null);
    setMessages((prev) => [...prev, { role: 'user', content: text, id: `u-${Date.now()}` }]);
    setLoading(true);
    try {
      const data = await sendMessage(sessionId, text);
      setMessages((prev) => [
        ...prev,
        {
          id: data.assistantMessage.id,
          role: 'assistant',
          content: data.assistantMessage.content,
          source: data.assistantMessage.source,
          createdAt: data.assistantMessage.createdAt
        }
      ]);
      await loadConversations();
      if (!currentConversationId) {
        const { conversations: list } = await getConversations({ limit: 1 });
        if (list?.[0]) setCurrentConversationId(list[0]._id);
      }
    } catch (err) {
      setError(err.message || 'Failed to send message');
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const conversationTitle = (conv) => {
    const first = conv.messages?.[0];
    if (first?.content) return first.content.slice(0, 40) + (first.content.length > 40 ? '…' : '');
    return 'New chat';
  };

  const modalFiltered = searchModalQuery.trim()
    ? conversations.filter((c) => {
        const title = conversationTitle(c).toLowerCase();
        const q = searchModalQuery.toLowerCase();
        return title.includes(q) || (c.sessionId || '').toLowerCase().includes(q);
      })
    : conversations;

  const { today, yesterday, previous7 } = groupConversationsByDate(modalFiltered, conversationTitle);

  const openSearchModal = () => setSearchModalOpen(true);
  const closeSearchModal = () => setSearchModalOpen(false);

  const triggerWebSearch = () => {
    setInputPlusOpen(false);
    setInput((prev) => {
      const s = (prev || '').trim();
      return s.startsWith('Web search:') ? s : `Web search: ${s}`.trim() || 'Web search: ';
    });
  };

  return (
    <div className="chat-gpt-layout">
      <button
        type="button"
        className={`chat-sidebar-rail ${sidebarOpen ? 'hidden' : ''}`}
        onClick={() => setSidebarOpen(true)}
        aria-label="Open sidebar"
      >
        <IconMenu />
      </button>

      <aside className={`chat-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="chat-sidebar-inner">
          <button type="button" className="chat-nav-item" onClick={handleNewChat}>
            <IconPencil />
            <span>New chat</span>
          </button>
          <div
            className="chat-nav-item chat-search-wrap"
            onClick={openSearchModal}
            onKeyDown={(e) => e.key === 'Enter' && openSearchModal()}
            role="button"
            tabIndex={0}
          >
            <IconSearch />
            <span className="chat-search-placeholder">Search chats</span>
          </div>

          <div className="chat-sidebar-sep" />

          <div className="chat-your-chats-heading">Your chats</div>
          <div className="chat-conversations-list">
            {conversations.length === 0 ? (
              <div className="chat-conv-empty">No chats yet.</div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv._id}
                  className={`chat-conv-item ${currentConversationId === conv._id ? 'active' : ''}`}
                  onClick={() => handleSelectConversation(conv)}
                >
                  <span className="chat-conv-title">{conversationTitle(conv)}</span>
                  <button
                    type="button"
                    className="chat-conv-delete"
                    onClick={(e) => handleDeleteConversation(e, conv._id)}
                    aria-label="Delete conversation"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <button
          type="button"
          className="chat-sidebar-handle"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          title="Close sidebar"
        >
          <IconChevronLeft />
        </button>
      </aside>

      {/* Search Chats Modal */}
      {searchModalOpen && (
        <div className="chat-search-modal-overlay" onClick={closeSearchModal}>
          <div className="chat-search-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="chat-search-modal-close" onClick={closeSearchModal} aria-label="Close">
              <IconX />
            </button>
            <input
              type="text"
              className="chat-search-modal-input"
              placeholder="Search chats..."
              value={searchModalQuery}
              onChange={(e) => setSearchModalQuery(e.target.value)}
              autoFocus
            />
            <button type="button" className="chat-search-modal-new" onClick={handleNewChat}>
              <IconPencil />
              <span>New chat</span>
            </button>
            <div className="chat-search-modal-list">
              {today.length > 0 && (
                <div className="chat-search-modal-group">
                  <div className="chat-search-modal-group-title">Today</div>
                  {today.map((conv) => (
                    <div
                      key={conv._id}
                      className="chat-search-modal-item"
                      onClick={() => handleSelectConversation(conv)}
                    >
                      <IconChatBubble />
                      <span>{conv.title}</span>
                    </div>
                  ))}
                </div>
              )}
              {yesterday.length > 0 && (
                <div className="chat-search-modal-group">
                  <div className="chat-search-modal-group-title">Yesterday</div>
                  {yesterday.map((conv) => (
                    <div
                      key={conv._id}
                      className="chat-search-modal-item"
                      onClick={() => handleSelectConversation(conv)}
                    >
                      <IconChatBubble />
                      <span>{conv.title}</span>
                    </div>
                  ))}
                </div>
              )}
              {previous7.length > 0 && (
                <div className="chat-search-modal-group">
                  <div className="chat-search-modal-group-title">Previous 7 Days</div>
                  {previous7.map((conv) => (
                    <div
                      key={conv._id}
                      className="chat-search-modal-item"
                      onClick={() => handleSelectConversation(conv)}
                    >
                      <IconChatBubble />
                      <span>{conv.title}</span>
                    </div>
                  ))}
                </div>
              )}
              {modalFiltered.length === 0 && (
                <div className="chat-search-modal-empty">
                  {searchModalQuery ? 'No matching chats.' : 'No chats yet.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="chat-main">
        <header className="chat-main-header">
          <button
            type="button"
            className="chat-main-menu-btn"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          >
            <IconMenu />
          </button>
          <span className="chat-main-title">AI Customer Support Chatbot</span>
          <span className="chat-main-model">GPT-4</span>
        </header>

        <div className="chat-messages-wrap">
          {messages.length === 0 && (
            <div className="chat-welcome">
              <h2>How can I help you today?</h2>
              <p>Ask about hours, refunds, shipping, or contact info.</p>
              <div className="chat-suggestions">
                <button type="button" onClick={() => setInput('What are your hours?')}>What are your hours?</button>
                <button type="button" onClick={() => setInput('How do I get a refund?')}>How do I get a refund?</button>
                <button type="button" onClick={() => setInput('How can I track my order?')}>How can I track my order?</button>
              </div>
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`chat-msg-row ${m.role}`}>
              <div className="chat-msg-avatar">{m.role === 'user' ? 'You' : 'AI'}</div>
              <div className="chat-msg-bubble">
                <div className="chat-msg-content">{m.content}</div>
                {m.source && m.role === 'assistant' && (
                  <span className="chat-msg-source">{m.source}</span>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="chat-msg-row assistant">
              <div className="chat-msg-avatar">AI</div>
              <div className="chat-msg-bubble">
                <div className="chat-msg-content typing">Thinking...</div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        {error && <div className="chat-error-bar">{error}</div>}
        <div className="chat-input-wrap">
          <form className="chat-form chat-form-ask" onSubmit={handleSubmit}>
            <div className="chat-form-plus-wrap">
              <button
                type="button"
                className="chat-form-plus-btn"
                onClick={() => setInputPlusOpen((o) => !o)}
                aria-label="Add"
                aria-expanded={inputPlusOpen}
              >
                <IconPlus />
              </button>
              {inputPlusOpen && (
                <>
                  <div className="chat-form-plus-backdrop" onClick={() => setInputPlusOpen(false)} />
                  <div className="chat-form-plus-dropdown">
                    <button type="button" className="chat-form-plus-option" onClick={triggerWebSearch}>
                      <IconGlobe />
                      <span>Web search</span>
                    </button>
                    <button type="button" className="chat-form-plus-option" onClick={() => { setInputPlusOpen(false); setInput('Deep research: '); }}>
                      <IconTelescope />
                      <span>Deep research</span>
                    </button>
                    <button type="button" className="chat-form-plus-option" onClick={() => { setInputPlusOpen(false); setInput('Shopping research: '); }}>
                      <IconShopping />
                      <span>Shopping research</span>
                    </button>
                    <button type="button" className="chat-form-plus-option" onClick={() => { setInputPlusOpen(false); setInput('Thinking: '); }}>
                      <IconLightbulb />
                      <span>Thinking</span>
                    </button>
                  </div>
                </>
              )}
            </div>
            <input
              type="text"
              className="chat-input"
              placeholder="Ask anything"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button type="submit" className="chat-send-btn" disabled={loading || !input.trim()} aria-label="Send">
              ↑
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
