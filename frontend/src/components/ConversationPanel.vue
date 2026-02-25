<template>
  <div class="conversation-panel">
    <h2>Conversation</h2>
    <div class="messages" ref="messagesContainer">
      <div
        v-for="(msg, i) in messages"
        :key="i"
        :class="['message', msg.role]"
      >
        <span class="role-label">{{ msg.role === 'user' ? '🎤 You' : '🤖 Assistant' }}</span>
        <p class="text">{{ msg.text }}</p>
      </div>
      <div v-if="pendingText" class="message assistant pending">
        <span class="role-label">🤖 Assistant</span>
        <p class="text">{{ pendingText }}<span class="cursor">▋</span></p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue';

const props = defineProps({
  messages: { type: Array, default: () => [] },
  pendingText: { type: String, default: '' },
});

const messagesContainer = ref(null);

watch(
  () => [props.messages.length, props.pendingText],
  async () => {
    await nextTick();
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  },
);
</script>

<style scoped>
.conversation-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #1a1a2e;
  border-radius: 12px;
  overflow: hidden;
}

h2 {
  margin: 0;
  padding: 16px 20px;
  font-size: 16px;
  color: #e0e0e0;
  border-bottom: 1px solid #2a2a4a;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.message {
  padding: 12px 16px;
  border-radius: 12px;
  max-width: 85%;
}

.message.user {
  background: #2d3a5e;
  align-self: flex-end;
  border-bottom-right-radius: 4px;
}

.message.assistant {
  background: #2a2a4a;
  align-self: flex-start;
  border-bottom-left-radius: 4px;
}

.role-label {
  font-size: 11px;
  color: #8888aa;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.text {
  margin: 4px 0 0;
  color: #e0e0e0;
  line-height: 1.5;
  white-space: pre-wrap;
}

.cursor {
  animation: blink 1s infinite;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}
</style>
