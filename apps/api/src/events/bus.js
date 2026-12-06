import { Event } from "./model.js";

// A tiny in-process event bus. Good enough for one API process; a real deployment
// would swap this for a queue (Kafka, Redis streams) behind the same two functions.
const handlers = new Map();

export function subscribe(type, handler) {
  if (!handlers.has(type)) handlers.set(type, []);
  handlers.get(type).push(handler);
}

// Stores the event, then runs its handlers one after another. We await them so a
// request that publishes txn.created gets back an already scored transaction.
// A failing handler is logged and skipped: it must not undo the event itself.
export async function publish(type, payload = {}, source = "api") {
  const event = await Event.create({ type, payload, source });
  for (const handler of handlers.get(type) ?? []) {
    try {
      await handler(payload, event);
    } catch (err) {
      console.error(`[bus] handler for ${type} failed:`, err.message);
    }
  }
  return event;
}

export function clearSubscribers() {
  handlers.clear();
}
