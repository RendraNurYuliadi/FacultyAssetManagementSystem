const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('famsDesktop', {
    retry: () => ipcRenderer.send('fams:retry'),
});

document.addEventListener(
    'dblclick',
    (event) => {
        if (event.clientY > 40 || !(event.target instanceof Element)) return;
        if (event.target.closest('a, button, input, select, textarea')) return;
        ipcRenderer.send('fams:toggle-fullscreen');
    },
    true,
);
