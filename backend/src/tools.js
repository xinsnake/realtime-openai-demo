export const displayFileTool = {
  type: 'function',
  name: 'display_file',
  description: 'Display a file (PDF, image, video, or audio) to the user in the browser. Call this when the user asks to see, view, show, open, or play a file. Available files can be listed first.',
  parameters: {
    type: 'object',
    properties: {
      filename: {
        type: 'string',
        description: 'The name of the file to display, e.g. "report.pdf" or "photo.png"',
      },
    },
    required: ['filename'],
  },
};

export const listFilesTool = {
  type: 'function',
  name: 'list_available_files',
  description: 'List all available files that can be displayed to the user. Call this when you need to know what files are available before displaying one.',
  parameters: {
    type: 'object',
    properties: {},
    required: [],
  },
};
