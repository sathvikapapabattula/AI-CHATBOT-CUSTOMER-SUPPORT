const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, index: true },
  messages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Message' }],
  context: { type: mongoose.Schema.Types.Mixed, default: {} },
  metadata: {
    userAgent: String,
    startedAt: { type: Date, default: Date.now },
    lastActivityAt: { type: Date, default: Date.now }
  }
}, { timestamps: true });

module.exports = mongoose.model('Conversation', conversationSchema);
