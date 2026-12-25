import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
const STATE_FILE = path.join(DATA_DIR, 'atelier-state.json');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

// Keep every HTTP request/response chunk well under Cloud Run's 32 MB HTTP/1.1 limit
const CHUNK_SIZE_BYTES = 4 * 1024 * 1024;
const MAX_UPLOAD_CHUNKS = 60; // up to ~240 MB
const STALE_UPLOAD_MS = 15 * 60 * 1000;
const UPLOAD_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

function resolvePort(): number {
  const portArgIndex = process.argv.findIndex((arg) => arg === '--port' || arg === '-p');
  if (portArgIndex >= 0 && process.argv[portArgIndex + 1]) {
    const cliPort = Number(process.argv[portArgIndex + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0) return cliPort;
  }
  const envPort = Number(process.env.PORT);
  // In the dev container nginx listens on 8080 and proxies to 3000
  if (process.env.NODE_ENV !== 'production' && (!envPort || envPort === 8080)) {
    return 3000;
  }
  return Number.isInteger(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolvePort();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function ensureUploadDir(): void {
  ensureDataDir();
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function cleanupStaleUploads(): void {
  try {
    if (!fs.existsSync(UPLOAD_DIR)) return;
    const now = Date.now();
    for (const entry of fs.readdirSync(UPLOAD_DIR)) {
      const fullPath = path.join(UPLOAD_DIR, entry);
      try {
        const st = fs.statSync(fullPath);
        if (now - st.mtimeMs > STALE_UPLOAD_MS) {
          fs.rmSync(fullPath, { recursive: true, force: true });
        }
      } catch {
        // ignore per-entry error
      }
    }
  } catch {
    // ignore cleanup error
  }
}

function getSafeUploadSessionDir(uploadId: string): string | null {
  if (!UPLOAD_ID_RE.test(uploadId)) return null;
  const dir = path.resolve(UPLOAD_DIR, uploadId);
  if (!dir.startsWith(UPLOAD_DIR + path.sep)) return null;
  return dir;
}

function removeUploadSession(uploadId: string): void {
  const dir = getSafeUploadSessionDir(uploadId);
  if (!dir) return;
  try {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  } catch {
    // ignore
  }
}

function readStoredState(): unknown | null {
  try {
    if (!fs.existsSync(STATE_FILE)) return null;
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    if (!raw.trim()) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function isValidStatePayload(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const rec = body as Record<string, unknown>;
  return Array.isArray(rec.skins) && Boolean(rec.gachaState);
}

function writeStoredStateAtomic(data: unknown): void {
  ensureDataDir();
  const tmpFile = `${STATE_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data), 'utf8');
  fs.renameSync(tmpFile, STATE_FILE);
}

async function startServer(): Promise<void> {
  const app = express();

  app.use('/api/state/upload/:uploadId/chunk/:index', express.raw({ type: '*/*', limit: '8mb' }));
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/state/meta', (_req, res) => {
    try {
      if (!fs.existsSync(STATE_FILE)) {
        res.json({ exists: false, totalBytes: 0, totalChunks: 0, chunkSize: CHUNK_SIZE_BYTES });
        return;
      }
      const st = fs.statSync(STATE_FILE);
      if (st.size <= 0) {
        res.json({ exists: false, totalBytes: 0, totalChunks: 0, chunkSize: CHUNK_SIZE_BYTES });
        return;
      }
      res.json({
        exists: true,
        totalBytes: st.size,
        totalChunks: Math.ceil(st.size / CHUNK_SIZE_BYTES),
        chunkSize: CHUNK_SIZE_BYTES,
      });
    } catch (err) {
      console.error('Failed to read state metadata:', err);
      res.status(500).json({ exists: false, error: 'Không thể kiểm tra dữ liệu lưu trữ.' });
    }
  });

  app.get('/api/state/chunk/:index', (req, res) => {
    const idx = Number(req.params.index);
    if (!Number.isInteger(idx) || idx < 0) {
      res.status(400).json({ ok: false, error: 'Chỉ số đoạn dữ liệu không hợp lệ.' });
      return;
    }
    try {
      if (!fs.existsSync(STATE_FILE)) {
        res.status(404).json({ ok: false, error: 'Chưa có dữ liệu lưu trữ.' });
        return;
      }
      const st = fs.statSync(STATE_FILE);
      const start = idx * CHUNK_SIZE_BYTES;
      if (start >= st.size) {
        res.status(416).json({ ok: false, error: 'Vượt quá kích thước tệp.' });
        return;
      }
      const length = Math.min(CHUNK_SIZE_BYTES, st.size - start);
      const fd = fs.openSync(STATE_FILE, 'r');
      const buf = Buffer.allocUnsafe(length);
      try {
        const bytesRead = fs.readSync(fd, buf, 0, length, start);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-store');
        res.send(bytesRead === length ? buf : buf.subarray(0, bytesRead));
      } finally {
        fs.closeSync(fd);
      }
    } catch (err) {
      console.error('Failed to read state chunk:', err);
      res.status(500).json({ ok: false, error: 'Không thể đọc đoạn dữ liệu lưu trữ.' });
    }
  });

  app.post('/api/state/upload/start', (_req, res) => {
    try {
      ensureUploadDir();
      cleanupStaleUploads();
      const uploadId = crypto.randomBytes(12).toString('base64url');
      const sessionDir = getSafeUploadSessionDir(uploadId);
      if (!sessionDir) {
        res.status(500).json({ ok: false, error: 'Không tạo được phiên lưu.' });
        return;
      }
      fs.mkdirSync(sessionDir, { recursive: true });
      res.json({ ok: true, uploadId, chunkSize: CHUNK_SIZE_BYTES, maxChunks: MAX_UPLOAD_CHUNKS });
    } catch (err) {
      console.error('Failed to start chunked upload:', err);
      res.status(500).json({ ok: false, error: 'Không thể khởi tạo phiên lưu dữ liệu.' });
    }
  });

  app.put('/api/state/upload/:uploadId/chunk/:index', (req, res) => {
    const uploadId = String(req.params.uploadId || '');
    const index = Number(req.params.index);
    const sessionDir = getSafeUploadSessionDir(uploadId);
    if (!sessionDir || !fs.existsSync(sessionDir)) {
      res.status(404).json({ ok: false, error: 'Phiên lưu dữ liệu không tồn tại hoặc đã hết hạn.' });
      return;
    }
    if (!Number.isInteger(index) || index < 0 || index >= MAX_UPLOAD_CHUNKS) {
      res.status(400).json({ ok: false, error: 'Chỉ số phần tải lên không hợp lệ.' });
      return;
    }
    const rawBuf = Buffer.isBuffer(req.body)
      ? req.body
      : typeof req.body === 'string'
        ? Buffer.from(req.body, 'utf8')
        : null;
    if (!rawBuf || rawBuf.length === 0) {
      res.status(400).json({ ok: false, error: 'Đoạn dữ liệu rỗng.' });
      return;
    }
    try {
      fs.writeFileSync(path.join(sessionDir, `part-${index}`), rawBuf);
      res.json({ ok: true, index, bytes: rawBuf.length });
    } catch (err) {
      console.error('Failed to write upload chunk:', err);
      res.status(500).json({ ok: false, error: 'Không thể ghi đoạn dữ liệu.' });
    }
  });

  app.post('/api/state/upload/:uploadId/commit', (req, res) => {
    const uploadId = String(req.params.uploadId || '');
    const totalChunks = Number(req.body?.totalChunks);
    const sessionDir = getSafeUploadSessionDir(uploadId);
    if (!sessionDir || !fs.existsSync(sessionDir)) {
      res.status(404).json({ ok: false, error: 'Phiên lưu dữ liệu không tồn tại.' });
      return;
    }
    if (!Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > MAX_UPLOAD_CHUNKS) {
      removeUploadSession(uploadId);
      res.status(400).json({ ok: false, error: 'Số lượng đoạn dữ liệu không hợp lệ.' });
      return;
    }

    ensureDataDir();
    const tmpFile = `${STATE_FILE}.${process.pid}.${Date.now()}.tmp`;
    try {
      const fd = fs.openSync(tmpFile, 'w');
      try {
        for (let i = 0; i < totalChunks; i += 1) {
          const partPath = path.join(sessionDir, `part-${i}`);
          if (!fs.existsSync(partPath)) {
            throw new Error(`Thiếu đoạn dữ liệu thứ ${i + 1}.`);
          }
          const partBuf = fs.readFileSync(partPath);
          fs.writeSync(fd, partBuf);
        }
      } finally {
        fs.closeSync(fd);
      }

      const assembled = JSON.parse(fs.readFileSync(tmpFile, 'utf8'));
      if (!isValidStatePayload(assembled)) {
        fs.unlinkSync(tmpFile);
        removeUploadSession(uploadId);
        res.status(400).json({ ok: false, error: 'Dữ liệu lưu trữ không hợp lệ.' });
        return;
      }

      fs.renameSync(tmpFile, STATE_FILE);
      removeUploadSession(uploadId);
      const st = fs.statSync(STATE_FILE);
      res.json({ ok: true, totalBytes: st.size });
    } catch (err) {
      try {
        if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
      } catch {
        // ignore
      }
      removeUploadSession(uploadId);
      console.error('Failed to commit chunked upload:', err);
      res.status(500).json({ ok: false, error: 'Không thể ghép và lưu tệp dữ liệu lớn.' });
    }
  });

  app.delete('/api/state/upload/:uploadId', (req, res) => {
    removeUploadSession(String(req.params.uploadId || ''));
    res.json({ ok: true });
  });

  app.get('/api/state', (_req, res) => {
    const data = readStoredState();
    if (!data) {
      res.json({ exists: false, data: null });
      return;
    }
    res.json({ exists: true, data });
  });

  app.put('/api/state', (req, res) => {
    const body = req.body;
    if (!isValidStatePayload(body)) {
      res.status(400).json({ ok: false, error: 'Dữ liệu lưu trữ không hợp lệ.' });
      return;
    }
    try {
      writeStoredStateAtomic(body);
      res.json({ ok: true });
    } catch (err) {
      console.error('Failed to write atelier state:', err);
      res.status(500).json({ ok: false, error: 'Không thể ghi dữ liệu xuống ổ đĩa.' });
    }
  });

  app.delete('/api/state', (_req, res) => {
    try {
      if (fs.existsSync(STATE_FILE)) {
        fs.unlinkSync(STATE_FILE);
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('Failed to reset atelier state:', err);
      res.status(500).json({ ok: false, error: 'Không thể xóa dữ liệu đã lưu.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const viteReadyPromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
        },
        appType: 'spa',
      })
    );
    viteReadyPromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });
    app.use((req, res, next) => {
      viteReadyPromise
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(
      express.static(distDir, {
        index: false,
      })
    );
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtml)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Ứng dụng đang được khởi tạo (thiếu dist/index.html).');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aurelle Atelier server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
