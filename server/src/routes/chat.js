const express = require('express');
const multer = require('multer');
const router = express.Router();
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const { getResponse } = require('../services/aiService');
const { processFiles } = require('../services/fileProcessor');
const { enqueue } = require('../services/messageQueue');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(pdf|docx?|txt|jpe?g|png|gif|webp)$/i.test(file.originalname) ||
      /^(image\/|application\/pdf|application\/vnd\.openxmlformats|text\/plain)/.test(file.mimetype);
    cb(null, !!allowed);
  }
});

const withFiles = upload.array('files', 6);

router.post('/message', (req, res, next) => {
  if (req.is('multipart/form-data')) {
    return withFiles(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message || 'File upload failed' });
      next();
    });
  }
  next();
}, async (req, res) => {
  try {
    const sessionId = req.body?.sessionId ?? req.body?.sessionId;
    const content = (req.body?.content ?? req.body?.content ?? '').trim();
    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId required' });
    }
    if (!content && (!req.files || req.files.length === 0)) {
      return res.status(400).json({ error: 'content or files required' });
    }

    let conversation = await Conversation.findOne({ sessionId });
    if (!conversation) {
      conversation = await Conversation.create({
        sessionId,
        messages: [],
        metadata: { userAgent: req.headers['user-agent'], startedAt: new Date(), lastActivityAt: new Date() }
      });
      await AnalyticsEvent.create({ type: 'conversation_started', sessionId, conversationId: conversation._id });
    }

    const userContentForDb = content || '(attached files)';
    const userMessage = await Message.create({
      conversationId: conversation._id,
      role: 'user',
      content: userContentForDb
    });
    conversation.messages.push(userMessage._id);
    conversation.metadata.lastActivityAt = new Date();
    await conversation.save();

    let result;

    if (req.files && req.files.length > 0) {
      const { imageParts, extractedText } = await processFiles(req.files);
      const messages = await Message.find({ conversationId: conversation._id }).sort({ createdAt: 1 }).lean();
      const history = messages.slice(0, -1).map((m) => ({ role: m.role, content: m.content }));
      result = await getResponse(history, content || 'Please describe the attached file(s).', { imageParts, extractedText });
    } else {
      result = await enqueue({
        conversationId: conversation._id,
        sessionId,
        userMessageId: userMessage._id,
        content: content,
        resolve: (data) => data
      });
    }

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
      payload: { source: result.source, hasResponse: true }
    });

    res.json({
      userMessage: { id: userMessage._id, role: 'user', content: userMessage.content, createdAt: userMessage.createdAt },
      assistantMessage: {
        id: assistantMessage._id,
        role: 'assistant',
        content: assistantMessage.content,
        source: assistantMessage.source,
        createdAt: assistantMessage.createdAt
      }
    });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message || 'Failed to process message' });
  }
});

module.exports = router;
