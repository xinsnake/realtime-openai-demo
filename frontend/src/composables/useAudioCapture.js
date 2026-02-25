import { ref, readonly } from 'vue';

export function useAudioCapture() {
  const capturing = ref(false);
  const muted = ref(false);
  let mediaStream = null;
  let audioContext = null;
  let workletNode = null;
  let sourceNode = null;
  let onAudioChunk = null;

  // PCM16 audio at 24kHz mono — required by Azure OpenAI Realtime API
  const SAMPLE_RATE = 24000;

  async function start(chunkCallback) {
    onAudioChunk = chunkCallback;

    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: SAMPLE_RATE,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });

    audioContext = new AudioContext({ sampleRate: SAMPLE_RATE });

    // Use ScriptProcessorNode for broad browser compatibility
    sourceNode = audioContext.createMediaStreamSource(mediaStream);
    const processorNode = audioContext.createScriptProcessor(4096, 1, 1);

    processorNode.onaudioprocess = (e) => {
      if (!capturing.value || muted.value) return;
      const float32 = e.inputBuffer.getChannelData(0);
      const pcm16 = float32ToPcm16(float32);
      const base64 = arrayBufferToBase64(pcm16.buffer);
      if (onAudioChunk) onAudioChunk(base64);
    };

    sourceNode.connect(processorNode);
    processorNode.connect(audioContext.destination);
    workletNode = processorNode;

    capturing.value = true;
  }

  function stop() {
    capturing.value = false;

    if (workletNode) {
      workletNode.disconnect();
      workletNode = null;
    }
    if (sourceNode) {
      sourceNode.disconnect();
      sourceNode = null;
    }
    if (audioContext) {
      audioContext.close();
      audioContext = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
  }

  function setMuted(value) {
    muted.value = value;
  }

  return {
    capturing: readonly(capturing),
    muted: readonly(muted),
    start,
    stop,
    setMuted,
  };
}

function float32ToPcm16(float32Array) {
  const pcm16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return pcm16;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
