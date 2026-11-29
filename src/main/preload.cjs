const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("chimera", {
  beginDrag: () => ipcRenderer.invoke("pet:drag-start"),
  dragBy: (deltaX, deltaY) => ipcRenderer.invoke("pet:drag-by", deltaX, deltaY),
  previewSnap: () => ipcRenderer.invoke("pet:preview-snap"),
  endDrag: (cursorX, cursorY) => ipcRenderer.invoke("pet:drag-end", cursorX, cursorY),
  clickPet: () => ipcRenderer.invoke("pet:click"),
  showContextMenu: () => ipcRenderer.invoke("pet:show-context-menu"),
  getSnapshot: () => ipcRenderer.invoke("pet:snapshot"),
  updateSettings: (patch) => ipcRenderer.invoke("pet:settings", patch),
  listWindows: () => ipcRenderer.invoke("pet:windows"),
  onSnapshot: (callback) => {
    const listener = (_event, snapshot) => callback(snapshot);
    ipcRenderer.on("pet:snapshot", listener);
    return () => ipcRenderer.removeListener("pet:snapshot", listener);
  },
});
