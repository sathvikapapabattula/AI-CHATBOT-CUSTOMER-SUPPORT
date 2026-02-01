const express = require('express');
const router = express.Router();
const AnalyticsEvent = require('../models/AnalyticsEvent');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

router.get('/overview', async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = {};
    if (from) filter.timestamp = filter.timestamp || {};
    if (from) filter.timestamp.$gte = new Date(from);
    if (to) {
      filter.timestamp = filter.timestamp || {};
      filter.timestamp.$lte = new Date(to);
    }

    const [totalConversations, totalMessages, byType, recentEvents] = await Promise.all([
      Conversation.countDocuments(),
      Message.countDocuments(),
      AnalyticsEvent.aggregate([
        { $match: filter },
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ]),
      AnalyticsEvent.find(filter).sort({ timestamp: -1 }).limit(50).lean()
    ]);

    const bySource = await Message.aggregate([
      { $match: { role: 'assistant' } },
      { $group: { _id: '$source', count: { $sum: 1 } } }
    ]);

    const days = parseInt(req.query.days) || 7;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);
    const messagesPerDay = await Message.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    const conversationsPerDay = await Conversation.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      totalConversations,
      totalMessages,
      eventsByType: byType.reduce((acc, { _id, count }) => ({ ...acc, [_id]: count }), {}),
      responsesBySource: bySource.reduce((acc, { _id, count }) => ({ ...acc, [_id]: count }), {}),
      recentEvents,
      messagesPerDay: messagesPerDay.map((d) => ({ date: d._id, count: d.count })),
      conversationsPerDay: conversationsPerDay.map((d) => ({ date: d._id, count: d.count }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/events', async (req, res) => {
  try {
    const { type, limit = 100 } = req.query;
    const filter = type ? { type } : {};
    const events = await AnalyticsEvent.find(filter).sort({ timestamp: -1 }).limit(Math.min(500, parseInt(limit))).lean();
    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
