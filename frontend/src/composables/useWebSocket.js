import { ref, readonly } from 'vue';

export function useWebSocket() {
  const connected = ref(false);
  const error = ref(null);
  let ws = null;
  let handlers = {};
  let reconnectTimer = null;

  function on(eventType, handler) {
    if (!handlers[eventType]) handlers[eventType] = [];
    handlers[eventType].push(handler);
  }

  function emit(eventType, data) {
    const list = handlers[eventType] || [];
    list.forEach(fn => fn(data));
  }

  function connect() {
    if (ws && ws.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      connected.value = true;
      error.value = null;
      emit('connected');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        emit(data.type, data);
        emit('message', data);
      } catch (err) {
        console.error('[WS] Parse error:', err);
      }
    };

    ws.onclose = () => {
      connected.value = false;
      emit('disconnected');
      // Auto-reconnect after 2s
      reconnectTimer = setTimeout(() => {
        if (!connected.value) connect();
      }, 2000);
    };

    ws.onerror = (e) => {
      error.value = 'WebSocket connection error';
      console.error('[WS] Error:', e);
    };
  }

  function send(data) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  function disconnect() {
    clearTimeout(reconnectTimer);
    if (ws) {
      ws.onclose = null; // Prevent auto-reconnect
      ws.close();
      ws = null;
    }
    connected.value = false;
  }

  return {
    connected: readonly(connected),
    error: readonly(error),
    connect,
    disconnect,
    send,
    on,
  };
}
