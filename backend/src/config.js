import 'dotenv/config';

const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  azure: {
    endpoint: process.env.AZURE_OPENAI_ENDPOINT,
    apiKey: process.env.AZURE_OPENAI_API_KEY,
    deployment: process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-4o-realtime-preview',
  },
  mediaDir: process.env.MEDIA_DIR || '../media',
};

// Validate required config
if (!config.azure.endpoint || !config.azure.apiKey) {
  console.error('Missing required environment variables: AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY');
  console.error('Copy .env.example to backend/.env and fill in your Azure OpenAI credentials.');
  process.exit(1);
}

export default config;
