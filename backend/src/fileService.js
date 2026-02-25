import fs from 'fs';
import path from 'path';
import config from './config.js';

// Resolve relative to the backend package root (one level up from src/)
const mediaPath = path.resolve(import.meta.dirname, '..', config.mediaDir);

const SUPPORTED_EXTENSIONS = new Set([
  '.pdf', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.bmp',
  '.mp4', '.webm', '.ogg', '.mov',
  '.mp3', '.wav', '.aac', '.flac',
]);

export function listFiles() {
  if (!fs.existsSync(mediaPath)) {
    return [];
  }
  return fs.readdirSync(mediaPath)
    .filter(f => {
      const ext = path.extname(f).toLowerCase();
      return SUPPORTED_EXTENSIONS.has(ext);
    })
    .map(f => {
      const ext = path.extname(f).toLowerCase();
      let type = 'unknown';
      if (['.pdf'].includes(ext)) type = 'pdf';
      else if (['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.bmp'].includes(ext)) type = 'image';
      else if (['.mp4', '.webm', '.ogg', '.mov'].includes(ext)) type = 'video';
      else if (['.mp3', '.wav', '.aac', '.flac'].includes(ext)) type = 'audio';
      return { name: f, type, url: `/api/files/${encodeURIComponent(f)}` };
    });
}

export function getMediaPath() {
  return mediaPath;
}

export function fileExists(filename) {
  const filePath = path.join(mediaPath, path.basename(filename));
  return fs.existsSync(filePath);
}
