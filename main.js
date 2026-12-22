const { app, BrowserWindow, dialog, session, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

function ffmpegPath() {
  const candidates = [
    process.env.NABD_FFMPEG,
    process.resourcesPath && path.join(process.resourcesPath, 'ffmpeg.exe'),
    path.join(__dirname, 'bin', 'ffmpeg.exe')
  ].filter(Boolean);
  return candidates.find(p => fs.existsSync(p)) || 'ffmpeg';
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 980, minHeight: 640,
    backgroundColor: '#0b0f0d',
    title: 'NabdEffect',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true, nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  // أمان: البرنامج محلي بالكامل — منع أي اتصال شبكة أو تنقّل خارجي أو نوافذ جديدة،
  // ورفض كل طلبات الأذونات (كاميرا/مايك/موقع...). الصوت لا يغادر الجهاز أبدًا.
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (details, callback) => callback({ cancel: true }));
  session.defaultSession.setPermissionRequestHandler((wc, permission, callback) => callback(false));
  win.webContents.on('will-navigate', (event, url) => { if (!url.startsWith('file://')) event.preventDefault(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  session.defaultSession.on('will-download', (event, item) => {
    const target = dialog.showSaveDialogSync(win, {
      title: 'حفظ الملف المصدّر',
      defaultPath: path.join(app.getPath('downloads'), item.getFilename())
    });
    if (target) item.setSavePath(target); else event.preventDefault();
  });
  return win;
}

ipcMain.handle('save-video', async (event, buffer, suggestedName, opts) => {
  const o = (typeof opts === 'number') ? { duration: opts } : (opts || {});
  const duration = Math.max(0, +o.duration || 0);
  const fps = [30,60,120].includes(+o.fps) ? +o.fps : 30;
  const crf = Math.min(23, Math.max(10, +o.crf || 16));
  const audioKbps = [128,160,192,256,320].includes(+o.audioKbps) ? +o.audioKbps : 192;
  const preset = ['veryfast','faster','fast','medium','slow'].includes(o.preset) ? o.preset : 'medium';
  const win = BrowserWindow.fromWebContents(event.sender);
  let target = process.env.NABD_TEST_OUT || null;
  if (!target) {
    target = dialog.showSaveDialogSync(win, {
      title: 'حفظ الفيديو',
      defaultPath: path.join(app.getPath('downloads'), suggestedName),
      filters: [{ name: 'MP4', extensions: ['mp4'] }]
    });
  }
  if (!target) return { ok: false, canceled: true };
  if (!/\.mp4$/i.test(target)) target += '.mp4';
  const tmp = path.join(os.tmpdir(), 'nabd-export-' + Date.now() + '.webm');
  fs.writeFileSync(tmp, Buffer.from(buffer));
  try {
    await new Promise((resolve, reject) => {
      const ff = spawn(ffmpegPath(), ['-y', '-i', tmp, ...(duration > 0 ? ['-t', String(duration)] : []),
        '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-preset', preset,
        '-r', String(fps), '-g', String(fps*2), '-c:a', 'aac', '-b:a', audioKbps + 'k', '-movflags', '+faststart', target]);
      let err = '';
      ff.stderr.on('data', d => { err += d; });
      ff.on('error', reject);
      ff.on('close', code => code === 0 ? resolve() : reject(new Error((err.split('\n').filter(l=>/error|invalid|failed|unable/i.test(l)).slice(-3).join(' | ') || err.slice(-400)))));
    });
    return { ok: true, path: target };
  } catch (e) {
    return { ok: false, error: String(e && e.message || e) };
  } finally {
    if (!process.env.NABD_KEEP_TMP) fs.rmSync(tmp, { force: true }); else console.log('TMPKEPT', tmp);
  }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());

/* تصدير غير لحظي (4K أو 120 إطارًا): إطارات مرسومة بدقة تُمرَّر مباشرة إلى FFmpeg،
   فلا إطارات ضائعة مهما كان ضغط المعالج، والجودة من ترميز واحد فقط. */
const offlineSessions = new Map();
ipcMain.handle('offline-start', async (event, audio, suggestedName, opts) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  let target = process.env.NABD_TEST_OUT || null;
  if (!target) {
    target = dialog.showSaveDialogSync(win, {
      title: 'حفظ الفيديو',
      defaultPath: path.join(app.getPath('downloads'), suggestedName),
      filters: [{ name: 'MP4', extensions: ['mp4'] }]
    });
  }
  if (!target) return { ok: false, canceled: true };
  if (!/\.mp4$/i.test(target)) target += '.mp4';
  const o = opts || {};
  const fps = [30,60,120].includes(+o.fps) ? +o.fps : 30;
  const crf = Math.min(23, Math.max(10, +o.crf || 14));
  const audioKbps = [128,160,192,256,320].includes(+o.audioKbps) ? +o.audioKbps : 256;
  const preset = ['veryfast','faster','fast','medium','slow'].includes(o.preset) ? o.preset : 'fast';
  const start = Math.max(0, +o.start || 0), duration = Math.max(0.1, +o.duration || 0);
  const ext = ['mp3','m4a','wav','aac','ogg','flac','mp4','mov','webm'].includes(String(o.audioExt||'').toLowerCase()) ? o.audioExt.toLowerCase() : 'wav';
  const tmpAudio = path.join(os.tmpdir(), 'nabd-audio-' + Date.now() + '.' + ext);
  fs.writeFileSync(tmpAudio, Buffer.from(audio));
  const ff = spawn(ffmpegPath(), ['-y',
    '-f', 'image2pipe', '-framerate', String(fps), '-i', 'pipe:0',
    '-ss', String(start), '-t', String(duration), '-i', tmpAudio,
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-preset', preset,
    '-r', String(fps), '-g', String(fps*2), '-c:a', 'aac', '-b:a', audioKbps + 'k',
    '-movflags', '+faststart', target]);
  const id = 'off-' + Date.now();
  const sess = { ff, target, tmpAudio, err: '', frames: 0 };
  ff.stderr.on('data', d => { sess.err = (sess.err + d).slice(-4000); });
  sess.done = new Promise(resolve => {
    ff.on('error', e => resolve({ ok: false, error: String(e.message || e) }));
    ff.on('close', code => resolve(code === 0 ? { ok: true, path: target, frames: sess.frames }
      : { ok: false, error: (sess.err.split('\n').filter(l=>/error|invalid|failed/i.test(l)).slice(-2).join(' | ') || 'ffmpeg code ' + code) }));
  });
  offlineSessions.set(id, sess);
  return { ok: true, id };
});
ipcMain.handle('offline-frame', async (event, id, buffer) => {
  const sess = offlineSessions.get(id); if (!sess) return { ok: false };
  sess.frames++;
  if (!sess.ff.stdin.write(Buffer.from(buffer))) {
    await new Promise(r => sess.ff.stdin.once('drain', r));
  }
  return { ok: true, frames: sess.frames };
});
ipcMain.handle('offline-finish', async (event, id) => {
  const sess = offlineSessions.get(id); if (!sess) return { ok: false, error: 'no session' };
  offlineSessions.delete(id);
  sess.ff.stdin.end();
  const r = await sess.done;
  fs.rmSync(sess.tmpAudio, { force: true });
  return r;
});
ipcMain.handle('offline-cancel', async (event, id) => {
  const sess = offlineSessions.get(id); if (!sess) return { ok: true };
  offlineSessions.delete(id);
  try { sess.ff.stdin.destroy(); sess.ff.kill(); } catch (e) {}
  await sess.done;
  fs.rmSync(sess.tmpAudio, { force: true });
  fs.rmSync(sess.target, { force: true });
  return { ok: true, canceled: true };
});
