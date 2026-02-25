import WebSocket from 'ws';
import config from './config.js';
import { displayFileTool, listFilesTool } from './tools.js';
import { listFiles, fileExists } from './fileService.js';

/**
 * Build the Azure OpenAI Realtime API WebSocket URL.
 */
function buildAzureWsUrl() {
  let base = config.azure.endpoint.replace(/\/$/, '');
  // Strip /openai/realtime suffix if already present in the endpoint
  base = base.replace(/\/openai\/realtime$/, '');
  const deployment = config.azure.deployment;
  return `${base.replace('https://', 'wss://')}/openai/realtime?api-version=2025-04-01-preview&deployment=${deployment}`;
}

/**
 * Handle a single client WebSocket connection.
 */
export function handleClientConnection(clientWs) {
  console.log('[WS] Client connected');

  let azureWs = null;
  let sessionConfigured = false;

  // Open connection to Azure OpenAI Realtime API
  const azureUrl = buildAzureWsUrl();
  console.log('[Azure] Connecting to:', azureUrl);

  azureWs = new WebSocket(azureUrl, {
    headers: {
      'api-key': config.azure.apiKey,
    },
  });

  azureWs.on('open', () => {
    console.log('[Azure] Connected');

    // Configure the session
    const sessionConfig = {
      type: 'session.update',
      session: {
        modalities: ['text', 'audio'],
        instructions: `You are a helpful voice assistant. You can display files (PDFs, images, videos, audio) to the user when they ask. 
When the user asks to see or show a file, use the display_file function. 
If you're unsure which file to show, use list_available_files first to see what's available, then pick the best match.
Keep your spoken responses concise and natural.`,
        voice: 'alloy',
        input_audio_format: 'pcm16',
        output_audio_format: 'pcm16',
        input_audio_transcription: {
          model: 'whisper-1',
        },
        turn_detection: {
          type: 'server_vad',
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 500,
        },
        tools: [displayFileTool, listFilesTool],
        tool_choice: 'auto',
      },
    };

    azureWs.send(JSON.stringify(sessionConfig));
    sessionConfigured = true;
    clientWs.send(JSON.stringify({ type: 'session.ready' }));

    // Trigger a greeting so the AI speaks first
    azureWs.send(JSON.stringify({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{ type: 'input_text', text: 'Hello! Please greet me briefly and let me know what you can help with.' }],
      },
    }));
    azureWs.send(JSON.stringify({ type: 'response.create' }));
  });

  azureWs.on('message', (data) => {
    try {
      const event = JSON.parse(data.toString());
      handleAzureEvent(event, clientWs, azureWs);
    } catch (err) {
      console.error('[Azure] Failed to parse message:', err);
    }
  });

  azureWs.on('error', (err) => {
    console.error('[Azure] WebSocket error:', err.message);
    clientWs.send(JSON.stringify({ type: 'error', message: 'Azure connection error' }));
  });

  azureWs.on('close', (code, reason) => {
    console.log(`[Azure] Connection closed: ${code} ${reason}`);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ type: 'session.closed' }));
    }
  });

  // Handle messages from the client
  clientWs.on('message', (data) => {
    if (!azureWs || azureWs.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      const message = JSON.parse(data.toString());

      if (message.type === 'input_audio_buffer.append') {
        // Forward audio data to Azure
        azureWs.send(JSON.stringify({
          type: 'input_audio_buffer.append',
          audio: message.audio,
        }));
      } else if (message.type === 'input_audio_buffer.commit') {
        azureWs.send(JSON.stringify({ type: 'input_audio_buffer.commit' }));
      } else if (message.type === 'response.cancel') {
        azureWs.send(JSON.stringify({ type: 'response.cancel' }));
      }
    } catch (err) {
      console.error('[WS] Failed to parse client message:', err);
    }
  });

  clientWs.on('close', () => {
    console.log('[WS] Client disconnected');
    if (azureWs && azureWs.readyState === WebSocket.OPEN) {
      azureWs.close();
    }
  });

  clientWs.on('error', (err) => {
    console.error('[WS] Client error:', err.message);
  });
}

/**
 * Handle events received from the Azure OpenAI Realtime API.
 */
function handleAzureEvent(event, clientWs, azureWs) {
  switch (event.type) {
    case 'session.created':
      console.log('[Azure] Session created');
      break;

    case 'session.updated':
      console.log('[Azure] Session updated');
      break;

    case 'response.audio.delta':
      // Forward audio chunk to client
      clientWs.send(JSON.stringify({
        type: 'response.audio.delta',
        delta: event.delta,
      }));
      break;

    case 'response.audio_transcript.delta':
      // Forward transcript text to client
      clientWs.send(JSON.stringify({
        type: 'response.audio_transcript.delta',
        delta: event.delta,
      }));
      break;

    case 'response.audio.done':
      clientWs.send(JSON.stringify({ type: 'response.audio.done' }));
      break;

    case 'response.audio_transcript.done':
      clientWs.send(JSON.stringify({
        type: 'response.audio_transcript.done',
        transcript: event.transcript,
      }));
      break;

    case 'conversation.item.input_audio_transcription.completed':
      // User's speech transcript
      clientWs.send(JSON.stringify({
        type: 'input_audio_transcript.done',
        transcript: event.transcript,
      }));
      break;

    case 'input_audio_buffer.speech_started':
      // User started speaking — notify client for barge-in
      clientWs.send(JSON.stringify({ type: 'speech.started' }));
      break;

    case 'input_audio_buffer.speech_stopped':
      clientWs.send(JSON.stringify({ type: 'speech.stopped' }));
      break;

    case 'response.function_call_arguments.done':
      handleFunctionCall(event, clientWs, azureWs);
      break;

    case 'response.done':
      clientWs.send(JSON.stringify({ type: 'response.done' }));
      break;

    case 'error':
      console.error('[Azure] API error:', event.error);
      clientWs.send(JSON.stringify({
        type: 'error',
        message: event.error?.message || 'Unknown Azure API error',
      }));
      break;

    default:
      // Ignore other events
      break;
  }
}

/**
 * Handle function calls from the model.
 */
function handleFunctionCall(event, clientWs, azureWs) {
  const { name, arguments: argsStr, call_id } = event;

  let args;
  try {
    args = JSON.parse(argsStr);
  } catch {
    args = {};
  }

  console.log(`[Function] ${name}(${JSON.stringify(args)})`);

  let result;

  if (name === 'display_file') {
    const { filename } = args;
    if (filename && fileExists(filename)) {
      const url = `/api/files/${encodeURIComponent(filename)}`;
      const files = listFiles();
      const fileMeta = files.find(f => f.name === filename);
      const fileType = fileMeta?.type || 'unknown';

      // Send display command to client
      clientWs.send(JSON.stringify({
        type: 'display_file',
        filename,
        url,
        fileType,
      }));

      result = JSON.stringify({ success: true, message: `Displaying ${filename}` });
    } else {
      const available = listFiles().map(f => f.name);
      result = JSON.stringify({
        success: false,
        message: `File "${filename}" not found. Available files: ${available.join(', ') || 'none'}`,
      });
    }
  } else if (name === 'list_available_files') {
    const files = listFiles();
    result = JSON.stringify({
      files: files.map(f => ({ name: f.name, type: f.type })),
    });
  } else {
    result = JSON.stringify({ error: `Unknown function: ${name}` });
  }

  // Send function call output back to the model
  azureWs.send(JSON.stringify({
    type: 'conversation.item.create',
    item: {
      type: 'function_call_output',
      call_id,
      output: result,
    },
  }));

  // Trigger the model to continue responding
  azureWs.send(JSON.stringify({ type: 'response.create' }));
}
