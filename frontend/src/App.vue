<script setup>
import { ref, reactive, computed } from 'vue';
import ConversationPanel from './components/ConversationPanel.vue';
import FileViewer from './components/FileViewer.vue';
import MicControls from './components/MicControls.vue';
import { useWebSocket } from './composables/useWebSocket.js';
import { useAudioCapture } from './composables/useAudioCapture.js';
import { useAudioPlayback } from './composables/useAudioPlayback.js';

const ws = useWebSocket();
const audioCapture = useAudioCapture();
const audioPlayback = useAudioPlayback();

const status = ref('idle'); // idle | connecting | listening | ai-speaking | error
const messages = reactive([]);
const pendingAssistantText = ref('');
const displayedFile = ref(null);
const mediaPlaying = ref(false);

// AI is "speaking" as long as status says so OR audio buffers are still playing out
const aiSpeaking = computed(() => status.value === 'ai-speaking' || audioPlayback.playing.value);

// --- WebSocket event handlers ---

ws.on('session.ready', () => {
  status.value = 'listening';
  startAudioCapture();
});

ws.on('response.audio.delta', (data) => {
  status.value = 'ai-speaking';
  audioPlayback.playChunk(data.delta);
});

ws.on('response.audio_transcript.delta', (data) => {
  pendingAssistantText.value += data.delta;
});

ws.on('response.audio_transcript.done', (data) => {
  if (pendingAssistantText.value.trim()) {
    messages.push({ role: 'assistant', text: pendingAssistantText.value });
  }
  pendingAssistantText.value = '';
});

ws.on('response.done', () => {
  if (status.value === 'ai-speaking') {
    status.value = 'listening';
  }
});

ws.on('input_audio_transcript.done', (data) => {
  if (data.transcript?.trim()) {
    messages.push({ role: 'user', text: data.transcript });
  }
});

ws.on('speech.started', () => {
  // Barge-in: stop AI audio playback
  audioPlayback.stopPlayback();
  pendingAssistantText.value = '';
  status.value = 'listening';
});

ws.on('display_file', (data) => {
  displayedFile.value = {
    filename: data.filename,
    url: data.url,
    fileType: data.fileType,
  };
});

ws.on('error', (data) => {
  console.error('[App] Error:', data.message);
  status.value = 'error';
});

ws.on('session.closed', () => {
  status.value = 'idle';
});

// --- Actions ---

async function startConversation() {
  status.value = 'connecting';
  messages.length = 0;
  pendingAssistantText.value = '';
  displayedFile.value = null;

  audioPlayback.init();
  ws.connect();
}

function startAudioCapture() {
  audioCapture.start((base64Audio) => {
    ws.send({
      type: 'input_audio_buffer.append',
      audio: base64Audio,
    });
  }).catch((err) => {
    console.error('[App] Mic error:', err);
    status.value = 'error';
  });
}

function stopConversation() {
  audioCapture.stop();
  audioPlayback.cleanup();
  ws.disconnect();
  status.value = 'idle';
}

function closeFile() {
  displayedFile.value = null;
  onMediaPlaying(false);
}

function onMediaPlaying(isPlaying) {
  mediaPlaying.value = isPlaying;
  audioCapture.setMuted(isPlaying);
}

const fileViewerRef = ref(null);

function stopMedia() {
  const viewer = fileViewerRef.value;
  if (viewer) {
    // Access the media element via the component's exposed ref
    const el = viewer.$el?.querySelector('video, audio');
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
  }
  onMediaPlaying(false);
}
</script>

<template>
  <div class="app-container">
    <header class="app-header">
      <h1>🎙️ Real-Time AI Voice Chat</h1>
    </header>

    <main class="app-main">
      <aside class="panel-left">
        <ConversationPanel
          :messages="messages"
          :pending-text="pendingAssistantText"
        />
      </aside>

      <section class="panel-center">
        <FileViewer ref="fileViewerRef" :file="displayedFile" :ai-speaking="aiSpeaking" @close="closeFile" @media-playing="onMediaPlaying" />
      </section>
    </main>

    <footer class="app-footer">
      <MicControls
        :status="status"
        :media-playing="mediaPlaying"
        @start="startConversation"
        @stop="stopConversation"
        @stop-media="stopMedia"
      />
    </footer>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #0f0f23;
  color: #e0e0e0;
}

.app-header {
  padding: 12px 24px;
  border-bottom: 1px solid #1a1a3e;
}

.app-header h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.app-main {
  flex: 1;
  display: flex;
  gap: 16px;
  padding: 16px;
  overflow: hidden;
}

.panel-left {
  width: 360px;
  min-width: 280px;
  flex-shrink: 0;
}

.panel-center {
  flex: 1;
  min-width: 0;
}

.app-footer {
  padding: 12px 16px;
  border-top: 1px solid #1a1a3e;
}
</style>
