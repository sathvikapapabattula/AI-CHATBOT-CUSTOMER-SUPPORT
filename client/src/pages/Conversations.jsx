import React, { useState, useEffect } from 'react';
import { getConversations, getConversation, deleteConversation } from '../api';
import './Conversations.css';

export default function Conversations() {
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  const limit = 15;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await getConversations({ page, limit });
        if (!cancelled) {
          setList(data.conversations);
          setTotal(data.total);
        }
      } catch (err) {
        if (!cancelled) setList([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [page]);

  const openConversation = async (conv) => {
    setSelected(null);
    setDetailLoading(true);
    try {
      const data = await getConversation(conv._id);
      setSelected(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDelete = async (e, id) => {
    e?.stopPropagation?.();
    if (!window.confirm('Delete this conversation?')) return;
    try {
      await deleteConversation(id);
      setList((prev) => prev.filter((c) => c._id !== id));
      setTotal((t) => Math.max(0, t - 1));
      if (selected?._id === id) setSelected(null);
    } catch (err) {
      console.error(err);
    }
  };

  const formatDate = (d) => {
    if (!d) return '—';
    const date = new Date(d);
    return date.toLocaleString();
  };

  return (
    <div className="conversations-page">
      <header className="conversations-header">
        <h1>Conversation Logs</h1>
        <p>View and search past support conversations.</p>
      </header>
      <div className="conversations-layout">
        <div className="conversations-list-panel">
          {loading ? (
            <div className="conversations-loading">Loading...</div>
          ) : list.length === 0 ? (
            <div className="conversations-empty">No conversations yet.</div>
          ) : (
            <ul className="conversations-list">
              {list.map((conv) => (
                <li
                  key={conv._id}
                  className={`conversations-item ${selected?._id === conv._id ? 'selected' : ''}`}
                  onClick={() => openConversation(conv)}
                >
                  <div className="conversations-item-content">
                    <span className="conversations-item-id">{conv.sessionId}</span>
                    <span className="conversations-item-date">
                      {formatDate(conv.metadata?.lastActivityAt)}
                    </span>
                    <span className="conversations-item-count">
                      {Array.isArray(conv.messages) ? conv.messages.length : 0} messages
                    </span>
                  </div>
                  <button
                    type="button"
                    className="conversations-item-delete"
                    onClick={(e) => handleDelete(e, conv._id)}
                    aria-label="Delete conversation"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {total > limit && (
            <div className="conversations-pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span>Page {page} of {Math.ceil(total / limit)}</span>
              <button
                type="button"
                disabled={page >= Math.ceil(total / limit)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
        <div className="conversations-detail-panel">
          {detailLoading && <div className="conversations-loading">Loading...</div>}
          {!detailLoading && !selected && (
            <div className="conversations-empty">Select a conversation.</div>
          )}
          {!detailLoading && selected && (
            <div className="conversations-detail">
              <div className="conversations-detail-header">
                <h2>Session: {selected.sessionId}</h2>
                <button
                  type="button"
                  className="conversations-detail-delete"
                  onClick={() => handleDelete(null, selected._id)}
                >
                  Delete conversation
                </button>
              </div>
              <p className="conversations-detail-meta">
                Started: {formatDate(selected.metadata?.startedAt)} · 
                Last activity: {formatDate(selected.metadata?.lastActivityAt)}
              </p>
              <div className="conversations-messages">
                {(selected.messages || []).map((m) => (
                  <div key={m._id} className={`conversations-msg ${m.role}`}>
                    <span className="conversations-msg-role">{m.role}</span>
                    <div className="conversations-msg-content">{m.content}</div>
                    {m.source && <span className="conversations-msg-source">{m.source}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
