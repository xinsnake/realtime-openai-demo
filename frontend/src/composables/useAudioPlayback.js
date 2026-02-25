import { ref, readonly } from 'vue';

export function useAudioPlayback() {
  const playing = ref(false);
  let audioContext = null;
  let nextStartTime = 0;
  let scheduledBuffers = [];

  const SAMPLE_RATE = 24000;

  function init() {
    if (!audioContext) {
      audioContext = new AudioContext({ sampleRate: SAMPLE_RATE });
    }
    nextStartTime = 0;
    scheduledBuffers = [];
  }

  function playChunk(base64Audio) {
    if (!audioContext) init();

    const pcm16 = base64ToPcm16(base64Audio);
    const float32 = pcm16ToFloat32(pcm16);

    const buffer = audioContext.createBuffer(1, float32.length, SAMPLE_RATE);
    buffer.getChannelData(0).set(float32);

    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);

    const currentTime = audioContext.currentTime;
    const startTime = Math.max(currentTime, nextStartTime);
    source.start(startTime);
    nextStartTime = startTime + buffer.duration;

    scheduledBuffers.push(source);
    playing.value = true;

    source.onended = () => {
      scheduledBuffers = scheduledBuffers.filter(s => s !== source);
      if (scheduledBuffers.length === 0) {
        playing.value = false;
      }
    };
  }

  function stopPlayback() {
    scheduledBuffers.forEach(source => {
      try { source.stop(); } catch {}
    });
    scheduledBuffers = [];
    nextStartTime = 0;
    playing.value = false;
  }

  function cleanup() {
    stopPlayback();
    if (audioContext) {
      audioContext.close();
      audioContext = null;
    }
  }

  return {
    playing: readonly(playing),
    init,
    playChunk,
    stopPlayback,
    cleanup,
  };
}

function base64ToPcm16(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

function pcm16ToFloat32(pcm16) {
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    float32[i] = pcm16[i] / (pcm16[i] < 0 ? 0x8000 : 0x7FFF);
  }
  return float32;
}
