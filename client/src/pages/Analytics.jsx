import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line
} from 'recharts';
import { getAnalyticsOverview, getAnalyticsEvents } from '../api';
import './Analytics.css';

const CHART_COLORS = ['#f59e0b', '#3b82f6', '#22c55e', '#a855f7', '#ef4444'];

export default function Analytics() {
  const [overview, setOverview] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chartDays, setChartDays] = useState(7);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [ov, ev] = await Promise.all([
          getAnalyticsOverview({ days: chartDays }),
          getAnalyticsEvents({ limit: 50 })
        ]);
        if (!cancelled) {
          setOverview(ov);
          setEvents(ev);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [chartDays]);

  const formatDate = (d) => (d ? new Date(d).toLocaleString() : '—');

  if (loading) return <div className="analytics-loading">Loading analytics...</div>;
  if (error) return <div className="analytics-error">Error: {error}. Make sure the backend is running on port 5000.</div>;

  const sourceData = overview?.responsesBySource
    ? Object.entries(overview.responsesBySource).map(([name, value]) => ({ name: name.replace('_', ' '), value }))
    : [];
  const eventsByTypeData = overview?.eventsByType
    ? Object.entries(overview.eventsByType).map(([name, value]) => ({ name, count: value }))
    : [];

  return (
    <div className="analytics-page">
      <header className="analytics-header">
        <h1>Analytics Dashboard</h1>
        <p>Overview of conversations and bot usage.</p>
      </header>

      <div className="analytics-cards">
        <div className="analytics-card">
          <span className="analytics-card-label">Total Conversations</span>
          <span className="analytics-card-value">{overview?.totalConversations ?? 0}</span>
        </div>
        <div className="analytics-card">
          <span className="analytics-card-label">Total Messages</span>
          <span className="analytics-card-value">{overview?.totalMessages ?? 0}</span>
        </div>
        <div className="analytics-card">
          <span className="analytics-card-label">Conversations Started</span>
          <span className="analytics-card-value">{overview?.eventsByType?.conversation_started ?? 0}</span>
        </div>
        <div className="analytics-card">
          <span className="analytics-card-label">Messages Sent (events)</span>
          <span className="analytics-card-value">{overview?.eventsByType?.message_sent ?? 0}</span>
        </div>
      </div>

      <section className="analytics-section">
        <div className="analytics-section-head">
          <h2>Activity Over Time</h2>
          <select value={chartDays} onChange={(e) => setChartDays(Number(e.target.value))} className="analytics-select">
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </div>
        <div className="analytics-chart-wrap">
          {(overview?.messagesPerDay?.length > 0 || overview?.conversationsPerDay?.length > 0) ? (
            (() => {
              const msgMap = new Map((overview?.messagesPerDay || []).map((d) => [d.date, d.count]));
              const convMap = new Map((overview?.conversationsPerDay || []).map((d) => [d.date, d.count]));
              const dates = [...new Set([...(overview?.messagesPerDay || []).map((d) => d.date), ...(overview?.conversationsPerDay || []).map((d) => d.date)])].sort();
              const lineData = dates.map((date) => ({
                date,
                messages: msgMap.get(date) ?? 0,
                conversations: convMap.get(date) ?? 0
              }));
              return (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={lineData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}
                  labelStyle={{ color: 'var(--text)' }}
                />
                <Legend />
                <Line type="monotone" dataKey="messages" stroke="#f59e0b" name="Messages" strokeWidth={2} dot={{ fill: '#f59e0b' }} />
                <Line type="monotone" dataKey="conversations" stroke="#3b82f6" name="Conversations" strokeWidth={2} dot={{ fill: '#3b82f6' }} />
              </LineChart>
            </ResponsiveContainer>
              );
            })()
          ) : (
            <p className="analytics-empty">No time-series data yet. Send some messages to see activity.</p>
          )}
        </div>
      </section>

      <div className="analytics-charts-row">
        <section className="analytics-section analytics-section-half">
          <h2>Responses by Source</h2>
          <div className="analytics-chart-wrap analytics-chart-pie">
            {sourceData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={sourceData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {sourceData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="analytics-empty">No response source data yet.</p>
            )}
          </div>
        </section>
        <section className="analytics-section analytics-section-half">
          <h2>Events by Type</h2>
          <div className="analytics-chart-wrap">
            {eventsByTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={eventsByTypeData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} />
                  <Tooltip
                    contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}
                  />
                  <Bar dataKey="count" name="Count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="analytics-empty">No event data yet.</p>
            )}
          </div>
        </section>
      </div>

      <section className="analytics-section">
        <h2>Summary Table</h2>
        <div className="analytics-table-wrap">
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Total conversations</td>
                <td>{overview?.totalConversations ?? 0}</td>
              </tr>
              <tr>
                <td>Total messages</td>
                <td>{overview?.totalMessages ?? 0}</td>
              </tr>
              {overview?.responsesBySource &&
                Object.entries(overview.responsesBySource).map(([source, count]) => (
                  <tr key={source}>
                    <td>Responses from {source.replace('_', ' ')}</td>
                    <td>{count}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="analytics-section">
        <h2>Recent Events</h2>
        <div className="analytics-events">
          {events.length === 0 ? (
            <p className="analytics-empty">No events yet.</p>
          ) : (
            <div className="analytics-table-wrap">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Session ID</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((e) => (
                    <tr key={e._id}>
                      <td>{e.type}</td>
                      <td className="analytics-table-mono">{e.sessionId || '—'}</td>
                      <td>{formatDate(e.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
