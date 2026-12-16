type EventCallback = (data: any) => void;

class EventBus {
  private events: Map<string, EventCallback[]> = new Map();

  on(event: string, callback: EventCallback) {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(callback);
  }

  off(event: string, callback: EventCallback) {
    if (!this.events.has(event)) return;
    const callbacks = this.events.get(event)!;
    const index = callbacks.indexOf(callback);
    if (index !== -1) {
      callbacks.splice(index, 1);
    }
  }

  emit(event: string, data: any) {
    if (!this.events.has(event)) return;
    const callbacks = this.events.get(event)!;
    callbacks.forEach(callback => callback(data));
  }

  clear() {
    this.events.clear();
  }
}

export const eventBus = new EventBus();
export default eventBus;
