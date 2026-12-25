import React, { useEffect, useState } from 'react';

interface CutoutImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  autoCrop?: boolean;
  maxDimension?: number;
}

const processedCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string>>();

function isNearWhite(r: number, g: number, b: number, a: number): boolean {
  if (a < 24) return true;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  return min >= 230 && chroma <= 30;
}

async function stripWhiteBackground(
  src: string,
  autoCrop: boolean,
  maxDimension: number
): Promise<string> {
  const cacheKey = `${src}::${autoCrop ? 'crop' : 'full'}::${maxDimension}`;
  const hit = processedCache.get(cacheKey);
  if (hit) return hit;

  const existingPromise = inFlightCache.get(cacheKey);
  if (existingPromise) return existingPromise;

  const task = new Promise<string>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !src) {
      resolve(src);
      return;
    }

    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          resolve(src);
          return;
        }

        const scale = Math.min(1, maxDimension / Math.max(natW, natH));
        const w = Math.max(1, Math.round(natW * scale));
        const h = Math.max(1, Math.round(natH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const totalPixels = w * h;
        const visited = new Uint8Array(totalPixels);
        const queue = new Int32Array(totalPixels);
        let head = 0;
        let tail = 0;

        const trySeed = (x: number, y: number) => {
          const p = y * w + x;
          if (visited[p]) return;
          const idx = p * 4;
          if (isNearWhite(data[idx], data[idx + 1], data[idx + 2], data[idx + 3])) {
            visited[p] = 1;
            queue[tail++] = p;
          }
        };

        for (let x = 0; x < w; x += 1) {
          trySeed(x, 0);
          trySeed(x, h - 1);
        }
        for (let y = 1; y < h - 1; y += 1) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        while (head < tail) {
          const p = queue[head++];
          const px = p % w;
          const py = (p - px) / w;

          if (px > 0) {
            const np = p - 1;
            if (!visited[np]) {
              const ni = np * 4;
              if (isNearWhite(data[ni], data[ni + 1], data[ni + 2], data[ni + 3])) {
                visited[np] = 1;
                queue[tail++] = np;
              }
            }
          }
          if (px + 1 < w) {
            const np = p + 1;
            if (!visited[np]) {
              const ni = np * 4;
              if (isNearWhite(data[ni], data[ni + 1], data[ni + 2], data[ni + 3])) {
                visited[np] = 1;
                queue[tail++] = np;
              }
            }
          }
          if (py > 0) {
            const np = p - w;
            if (!visited[np]) {
              const ni = np * 4;
              if (isNearWhite(data[ni], data[ni + 1], data[ni + 2], data[ni + 3])) {
                visited[np] = 1;
                queue[tail++] = np;
              }
            }
          }
          if (py + 1 < h) {
            const np = p + w;
            if (!visited[np]) {
              const ni = np * 4;
              if (isNearWhite(data[ni], data[ni + 1], data[ni + 2], data[ni + 3])) {
                visited[np] = 1;
                queue[tail++] = np;
              }
            }
          }
        }

        // Apply alpha=0 to flooded outer background and soft-feather adjacent light anti-aliased fringe
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;

        for (let p = 0; p < totalPixels; p += 1) {
          const idx = p * 4;
          if (visited[p]) {
            data[idx + 3] = 0;
            continue;
          }
          const px = p % w;
          const py = (p - px) / w;
          const touchesBg =
            (px > 0 && visited[p - 1]) ||
            (px + 1 < w && visited[p + 1]) ||
            (py > 0 && visited[p - w]) ||
            (py + 1 < h && visited[p + w]);
          if (touchesBg) {
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            if (minC >= 205 && maxC - minC <= 36) {
              const fade = Math.max(0, Math.min(1, (242 - minC) / 38));
              data[idx + 3] = Math.round(data[idx + 3] * fade);
            }
          }
          if (data[idx + 3] > 18) {
            if (px < minX) minX = px;
            if (py < minY) minY = py;
            if (px > maxX) maxX = px;
            if (py > maxY) maxY = py;
          }
        }

        ctx.putImageData(imageData, 0, 0);

        let outUrl: string;
        if (autoCrop && maxX >= minX && maxY >= minY) {
          const pad = 2;
          const cx = Math.max(0, minX - pad);
          const cy = Math.max(0, minY - pad);
          const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
          const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);
          const cropCanvas = document.createElement('canvas');
          cropCanvas.width = cw;
          cropCanvas.height = ch;
          const cropCtx = cropCanvas.getContext('2d');
          if (cropCtx) {
            cropCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
            outUrl = cropCanvas.toDataURL('image/png');
          } else {
            outUrl = canvas.toDataURL('image/png');
          }
        } else {
          outUrl = canvas.toDataURL('image/png');
        }

        processedCache.set(cacheKey, outUrl);
        resolve(outUrl);
      } catch {
        resolve(src);
      }
    };

    img.onerror = () => resolve(src);
    img.src = src;
  }).finally(() => {
    inFlightCache.delete(cacheKey);
  });

  inFlightCache.set(cacheKey, task);
  return task;
}

export const CutoutImage: React.FC<CutoutImageProps> = ({
  src,
  alt,
  autoCrop = false,
  maxDimension = 960,
  className = '',
  ...rest
}) => {
  const cacheKey = `${src}::${autoCrop ? 'crop' : 'full'}::${maxDimension}`;
  const [resolvedSrc, setResolvedSrc] = useState<string>(
    () => processedCache.get(cacheKey) || src
  );

  useEffect(() => {
    let active = true;
    const cached = processedCache.get(cacheKey);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }
    setResolvedSrc(src);
    void stripWhiteBackground(src, autoCrop, maxDimension).then((out) => {
      if (active) setResolvedSrc(out);
    });
    return () => {
      active = false;
    };
  }, [src, autoCrop, maxDimension, cacheKey]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      {...rest}
    />
  );
};
