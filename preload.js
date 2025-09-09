const { contextBridge, ipcRenderer } = require('electron/renderer')

contextBridge.exposeInMainWorld('electronAPI', {
    printInvoice: (invoice_id) => ipcRenderer.send('print-invoice', invoice_id)
})