import React from 'react';

export function readFileAsOptimizedDataUrl(
  file: File,
  maxSide = 960,
  quality = 0.85,
  outputMime: 'image/jpeg' | 'image/webp' = 'image/jpeg'
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const raw = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const sizeLimit = maxSide > 1000 ? 550_000 : 220_000;
        const shouldReencode = scale < 1 || raw.length > sizeLimit;
        if (!shouldReencode) {
          resolve(raw);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (outputMime === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL(outputMime, quality);
        resolve(compressed.length < raw.length ? compressed : raw);
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}

export async function extractImageFromDrop(
  dt: DataTransfer,
  maxSide = 960,
  quality = 0.85,
  outputMime: 'image/jpeg' | 'image/webp' = 'image/jpeg'
): Promise<string | null> {
  if (dt.files && dt.files.length > 0) {
    const imgFile = Array.from(dt.files).find((f) => f.type.startsWith('image/'));
    if (imgFile) {
      return readFileAsOptimizedDataUrl(imgFile, maxSide, quality, outputMime);
    }
  }
  const html = dt.getData('text/html');
  if (html) {
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match && match[1]) return match[1];
  }
  const uri = dt.getData('text/uri-list') || dt.getData('text/plain');
  if (uri && (uri.startsWith('http') || uri.startsWith('data:image') || uri.startsWith('/'))) {
    return uri.trim().split('\n')[0];
  }
  return null;
}

export async function extractImageFromClipboard(
  e: React.ClipboardEvent,
  allowTextUrl = false,
  maxSide = 960,
  quality = 0.85,
  outputMime: 'image/jpeg' | 'image/webp' = 'image/jpeg'
): Promise<string | null> {
  const dt = e.clipboardData;
  if (!dt) return null;
  if (dt.items) {
    for (const item of Array.from(dt.items)) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) {
          e.preventDefault();
          return readFileAsOptimizedDataUrl(f, maxSide, quality, outputMime);
        }
      }
    }
  }
  if (dt.files && dt.files.length > 0) {
    const imgFile = Array.from(dt.files).find((f) => f.type.startsWith('image/'));
    if (imgFile) {
      e.preventDefault();
      return readFileAsOptimizedDataUrl(imgFile, maxSide, quality, outputMime);
    }
  }
  if (allowTextUrl) {
    const html = dt.getData('text/html');
    if (html) {
      const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (match && match[1]) {
        e.preventDefault();
        return match[1];
      }
    }
    const text = dt.getData('text/plain')?.trim();
    if (
      text &&
      (text.startsWith('http') || text.startsWith('data:image') || text.startsWith('/'))
    ) {
      e.preventDefault();
      return text;
    }
  }
  return null;
}
