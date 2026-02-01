const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const { getResponse } = require('../services/aiService');
const { setHandler: setQueueHandler } = require('../services/messageQueue');

function setupSocketHandlers(io) {
  setQueueHandler(async (item) => {
    const { payload, resolve } = item;
    const { conversationId, content } = payload || {};
    const messages = await Message.find({ conversationId }).sort({ createdAt: 1 }).lean();
    const history = messages.slice(0, -1).map((m) => ({ role: m.role, content: m.content }));
    const result = await getResponse(history, content);
    if (resolve) resolve(result);
  });

  io.on('connection', (socket) => {
    socket.on('join', (sessionId) => {
      if (sessionId) socket.join(`session:${sessionId}`);
    });

    socket.on('chat:message', async (data) => {
      const { sessionId, content } = data || {};
      if (!sessionId || !content?.trim()) return socket.emit('chat:error', { message: 'sessionId and content required' });

      try {
        let conversation = await Conversation.findOne({ sessionId });
        if (!conversation) {
          conversation = await Conversation.create({
            sessionId,
            messages: [],
            metadata: { startedAt: new Date(), lastActivityAt: new Date() }
          });
          await AnalyticsEvent.create({ type: 'conversation_started', sessionId, conversationId: conversation._id });
        }

        const userMessage = await Message.create({
          conversationId: conversation._id,
          role: 'user',
          content: content.trim()
        });
        conversation.messages.push(userMessage._id);
        conversation.metadata.lastActivityAt = new Date();
        await conversation.save();

        socket.emit('chat:user_message', { id: userMessage._id, role: 'user', content: userMessage.content, createdAt: userMessage.createdAt });

        const messages = await Message.find({ conversationId: conversation._id }).sort({ createdAt: 1 }).lean();
        const history = messages.map((m) => ({ role: m.role, content: m.content }));
        const result = await getResponse(history, content.trim());

        const assistantMessage = await Message.create({
          conversationId: conversation._id,
          role: 'assistant',
          content: result.content,
          source: result.source || 'ai',
          metadata: result.usage ? { tokensUsed: result.usage.total_tokens || (result.usage.input_tokens + result.usage.output_tokens), model: result.model, latencyMs: result.latencyMs } : {}
        });
        conversation.messages.push(assistantMessage._id);
        conversation.metadata.lastActivityAt = new Date();
        await conversation.save();

        await AnalyticsEvent.create({
          type: 'message_sent',
          conversationId: conversation._id,
          sessionId,
          payload: { source: result.source }
        });

        socket.emit('chat:assistant_message', {
          id: assistantMessage._id,
          role: 'assistant',
          content: assistantMessage.content,
          source: assistantMessage.source,
          createdAt: assistantMessage.createdAt
        });
      } catch (err) {
        console.error('Socket chat error:', err);
        socket.emit('chat:error', { message: err.message || 'Failed to process message' });
      }
    });
  });
}

module.exports = { setupSocketHandlers };
