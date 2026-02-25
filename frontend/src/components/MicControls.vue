<template>
  <div class="mic-controls">
    <div class="status-indicator" :class="status">
      <span class="status-dot"></span>
      <span class="status-text">{{ statusLabel }}</span>
    </div>

    <div v-if="mediaPlaying" class="mic-muted-notice">
      🔇 Mic muted during playback
      <button class="btn btn-resume" @click="$emit('stop-media')">
        ⏹ Stop Media & Resume Mic
      </button>
    </div>

    <button
      v-if="status === 'idle' || status === 'error'"
      class="btn btn-start"
      @click="$emit('start')"
    >
      🎤 Start Conversation
    </button>

    <button
      v-else
      class="btn btn-stop"
      @click="$emit('stop')"
    >
      ⏹ Stop
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  status: {
    type: String,
    default: 'idle',
    validator: v => ['idle', 'connecting', 'listening', 'ai-speaking', 'error'].includes(v),
  },
  mediaPlaying: {
    type: Boolean,
    default: false,
  },
});

defineEmits(['start', 'stop', 'stop-media']);

const statusLabel = computed(() => {
  switch (props.status) {
    case 'idle': return 'Ready';
    case 'connecting': return 'Connecting…';
    case 'listening': return 'Listening…';
    case 'ai-speaking': return 'AI Speaking…';
    case 'error': return 'Error';
    default: return '';
  }
});
</script>

<style scoped>
.mic-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 16px 24px;
  background: #1a1a2e;
  border-radius: 12px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #555;
}

.status-indicator.listening .status-dot {
  background: #4caf50;
  animation: pulse 1.5s infinite;
}

.status-indicator.ai-speaking .status-dot {
  background: #2196f3;
  animation: pulse 1s infinite;
}

.status-indicator.connecting .status-dot {
  background: #ff9800;
  animation: pulse 0.8s infinite;
}

.status-indicator.error .status-dot {
  background: #f44336;
}

.status-text {
  color: #aaa;
  font-size: 13px;
}

.mic-muted-notice {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #ff9800;
  font-size: 13px;
}

.btn-resume {
  background: #ff9800;
  color: white;
}

.btn-resume:hover {
  background: #e68900;
}

.btn {
  padding: 10px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s;
}

.btn-start {
  background: #4caf50;
  color: white;
}

.btn-start:hover {
  background: #388e3c;
}

.btn-stop {
  background: #f44336;
  color: white;
}

.btn-stop:hover {
  background: #c62828;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
