<template>
  <div class="file-viewer" v-if="file">
    <div class="viewer-header">
      <span class="filename">{{ file.filename }}</span>
      <button class="close-btn" @click="$emit('close')">✕</button>
    </div>
    <div class="viewer-content">
      <!-- Image -->
      <img
        v-if="file.fileType === 'image'"
        :src="file.url"
        :alt="file.filename"
        class="media-image"
      />

      <!-- PDF -->
      <iframe
        v-else-if="file.fileType === 'pdf'"
        :src="file.url"
        class="media-pdf"
        frameborder="0"
      />

      <!-- Video -->
      <video
        v-else-if="file.fileType === 'video'"
        ref="mediaRef"
        :src="file.url"
        controls
        autoplay
        class="media-video"
        @play="onPlay"
        @pause="onPause"
        @ended="onEnded"
      />

      <!-- Audio file (not realtime audio) -->
      <div v-else-if="file.fileType === 'audio'" class="media-audio-container">
        <div class="audio-icon">🎵</div>
        <p class="audio-filename">{{ file.filename }}</p>
        <audio ref="mediaRef" :src="file.url" controls autoplay class="media-audio" @play="onPlay" @pause="onPause" @ended="onEnded" />
      </div>

      <!-- Unknown -->
      <div v-else class="unsupported">
        <p>Unsupported file type</p>
        <a :href="file.url" target="_blank">Download {{ file.filename }}</a>
      </div>
    </div>
  </div>
  <div class="file-viewer empty" v-else>
    <div class="placeholder">
      <span class="placeholder-icon">📁</span>
      <p>Ask the assistant to show a file</p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  file: { type: Object, default: null },
  aiSpeaking: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'media-playing']);

const mediaRef = ref(null);
const mediaPlaying = ref(false);

function onPlay() {
  mediaPlaying.value = true;
  emit('media-playing', true);
}

function onPause() {
  mediaPlaying.value = false;
  emit('media-playing', false);
}

function onEnded() {
  mediaPlaying.value = false;
  emit('media-playing', false);
}

// Pause media when AI speaks, resume after
watch(() => props.aiSpeaking, (speaking) => {
  const el = mediaRef.value;
  if (!el) return;
  if (speaking && !el.paused) {
    el.pause();
    el.dataset.pausedByAi = 'true';
  } else if (!speaking && el.dataset.pausedByAi === 'true') {
    el.play();
    el.dataset.pausedByAi = '';
  }
});
</script>

<style scoped>
.file-viewer {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #1a1a2e;
  border-radius: 12px;
  overflow: hidden;
}

.file-viewer.empty {
  display: flex;
  align-items: center;
  justify-content: center;
}

.viewer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  border-bottom: 1px solid #2a2a4a;
}

.filename {
  color: #e0e0e0;
  font-size: 14px;
  font-weight: 500;
}

.close-btn {
  background: none;
  border: 1px solid #444;
  color: #aaa;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.close-btn:hover {
  background: #333;
  color: #fff;
}

.viewer-content {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  overflow: auto;
}

.media-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 8px;
}

.media-pdf {
  width: 100%;
  height: 100%;
  border-radius: 8px;
}

.media-video {
  max-width: 100%;
  max-height: 100%;
  border-radius: 8px;
}

.media-audio-container {
  text-align: center;
}

.audio-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.audio-filename {
  color: #e0e0e0;
  margin-bottom: 16px;
}

.media-audio {
  width: 300px;
}

.unsupported {
  text-align: center;
  color: #888;
}

.unsupported a {
  color: #6c8cff;
}

.placeholder {
  text-align: center;
  color: #555;
}

.placeholder-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 12px;
}

.placeholder p {
  font-size: 14px;
}
</style>
