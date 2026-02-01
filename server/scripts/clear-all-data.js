/**
 * One-time script: deletes all conversations, messages, and analytics events.
 * Run from server folder: node scripts/clear-all-data.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Conversation = require('../src/models/Conversation');
const Message = require('../src/models/Message');
const AnalyticsEvent = require('../src/models/AnalyticsEvent');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chatbot-support';

async function clearAll() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const [messagesDeleted, conversationsDeleted, eventsDeleted] = await Promise.all([
      Message.deleteMany({}),
      Conversation.deleteMany({}),
      AnalyticsEvent.deleteMany({})
    ]);

    console.log('Deleted:', {
      messages: messagesDeleted.deletedCount,
      conversations: conversationsDeleted.deletedCount,
      analyticsEvents: eventsDeleted.deletedCount
    });
    console.log('All conversations, messages, and analytics are now 0.');
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected.');
    process.exit(0);
  }
}

clearAll();
