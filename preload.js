const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    getAccounts: () => ipcRenderer.invoke('get-accounts'),
    saveAccounts: (accounts) => ipcRenderer.invoke('save-accounts', accounts),
    openURL: (url) => ipcRenderer.invoke('open-url', url),
    quitApp: () => ipcRenderer.invoke('quit-app')
});
