const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('nabd', {
  saveVideo: (buffer, name, opts) => ipcRenderer.invoke('save-video', buffer, name, opts),
  startOffline: (audio, name, opts) => ipcRenderer.invoke('offline-start', audio, name, opts),
  sendFrame: (id, buffer) => ipcRenderer.invoke('offline-frame', id, buffer),
  finishOffline: (id) => ipcRenderer.invoke('offline-finish', id),
  cancelOffline: (id) => ipcRenderer.invoke('offline-cancel', id)
});
