const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
  content: { type: String, required: true },
  source: { type: String, enum: ['knowledge_base', 'ai', 'fallback'], default: 'ai' },
  metadata: {
    tokensUsed: Number,
    model: String,
    latencyMs: Number
  }
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
