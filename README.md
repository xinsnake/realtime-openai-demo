# Real-Time OpenAI Voice Chat Demo

A full-stack application for real-time voice conversations with Azure OpenAI's Realtime model. Features live audio streaming, conversation transcripts, and AI-triggered file display (PDFs, images, video, audio).

## Architecture

- **Frontend**: Vue 3 + Vite — voice capture, audio playback, transcript display, file viewer
- **Backend**: Node.js + Express + WebSocket — relays audio to/from Azure OpenAI Realtime API
- **AI Tools**: The model can display local files via function calling (`display_file`)

## Prerequisites

- Node.js 18+
- An Azure OpenAI resource with a **Realtime** model deployment (e.g., `gpt-4o-realtime-preview`)

## Setup

1. **Clone and install**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example backend/.env
   ```
   Edit `backend/.env` with your Azure OpenAI credentials:
   ```
   AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
   AZURE_OPENAI_API_KEY=your-api-key
   AZURE_OPENAI_DEPLOYMENT=gpt-4o-realtime-preview
   ```

3. **Add media files** (optional):
   Place PDFs, images, videos, or audio files in the `media/` directory. The AI can display these on request.

4. **Run**:
   ```bash
   npm run dev
   ```
   This starts both the backend (port 3001) and frontend (port 5173).

5. **Open** http://localhost:5173 in your browser.

## Usage

1. Click **Start Conversation** and grant microphone permission
2. Speak naturally — the AI will respond with voice and text
3. Ask the AI to "show me [filename]" to display files from the `media/` directory
4. Interrupt the AI at any time by speaking (barge-in)
5. Click **Stop** to end the session

## Project Structure

```
├── frontend/          # Vue 3 + Vite app
│   └── src/
│       ├── components/    # ConversationPanel, FileViewer, MicControls
│       └── composables/   # useWebSocket, useAudioCapture, useAudioPlayback
├── backend/           # Node.js + Express + WebSocket
│   └── src/
│       ├── index.js           # Server entry point
│       ├── wsHandler.js       # WebSocket connection handler
│       ├── azureRealtimeClient.js  # Azure OpenAI client
│       ├── fileService.js     # Media file listing
│       └── tools.js           # Function tool definitions
├── media/             # Local files for AI to display
└── .env.example       # Environment config template
```
