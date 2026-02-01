/**
 * Knowledge base for FAQ / common queries. Check here first before calling AI (fallback logic).
 */
const entries = [
  { keywords: ['hours', 'open', 'close', 'when'], answer: 'We are open Monday–Friday 9am–6pm and Saturday 10am–4pm. Sunday we are closed.' },
  { keywords: ['refund', 'return', 'money back'], answer: 'Refunds are processed within 5–7 business days. Contact support@company.com with your order ID.' },
  { keywords: ['shipping', 'delivery', 'track'], answer: 'Standard shipping is 3–5 business days. You can track your order using the link in your confirmation email.' },
  { keywords: ['password', 'reset', 'forgot'], answer: 'Use "Forgot password" on the login page. You will receive a reset link by email within a few minutes.' },
  { keywords: ['contact', 'phone', 'email', 'support'], answer: 'You can reach us at support@company.com or call 1-800-SUPPORT. Live chat is available during business hours.' },
  { keywords: ['account', 'login', 'sign in'], answer: 'Go to our website and click Sign In. If you have trouble, use "Forgot password" or contact support.' }
];

const matchQuery = (query) => {
  const lower = query.toLowerCase().trim();
  for (const entry of entries) {
    const match = entry.keywords.some((k) => lower.includes(k));
    if (match) return entry.answer;
  }
  return null;
};

module.exports = { matchQuery, entries };
