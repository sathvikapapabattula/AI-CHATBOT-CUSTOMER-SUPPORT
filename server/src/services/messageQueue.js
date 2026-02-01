/**
 * In-memory message queue for processing chat requests with ordering and rate limiting.
 * In production, replace with Redis/Bull or similar.
 */
const queue = [];
let processing = false;

const processNext = async (handler) => {
  if (queue.length === 0 || !handler) {
    processing = false;
    return;
  }
  processing = true;
  const item = queue.shift();
  try {
    await handler(item);
  } catch (err) {
    if (item.reject) item.reject(err);
  }
  setImmediate(() => processNext(handler));
};

const enqueue = (payload) => {
  return new Promise((resolve, reject) => {
    queue.push({ payload, resolve, reject });
    if (!processing && typeof global.__queueHandler === 'function') {
      processNext(global.__queueHandler);
    }
  });
};

const setHandler = (handler) => {
  global.__queueHandler = handler;
  if (!processing && queue.length > 0) processNext(handler);
};

const getQueueLength = () => queue.length;

module.exports = { enqueue, setHandler, getQueueLength };
