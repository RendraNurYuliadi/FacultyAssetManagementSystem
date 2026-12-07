const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('node:path');

const FAMS_URL =
    'https://faculty-asset-management-system.vercel.app/splash-login';
const FAMS_HOST = new URL(FAMS_URL).hostname;
const OFFLINE_PAGE = path.join(__dirname, 'offline.html');
const NETWORK_ERROR_CODES = new Set([
    -2, // ERR_FAILED
    -6, // ERR_FILE_NOT_FOUND
    -7, // ERR_TIMED_OUT
    -21, // ERR_NETWORK_CHANGED
    -106, // ERR_INTERNET_DISCONNECTED
    -109, // ERR_ADDRESS_UNREACHABLE
    -118, // ERR_CONNECTION_TIMED_OUT
    -130, // ERR_PROXY_CONNECTION_FAILED
    -137, // ERR_NAME_RESOLUTION_FAILED
    -105, // ERR_NAME_NOT_RESOLVED
    -102, // ERR_CONNECTION_REFUSED
    -101, // ERR_CONNECTION_RESET
    -100, // ERR_CONNECTION_CLOSED
]);

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
    app.quit();
} else {
    let mainWindow;
    let showingOfflinePage = false;

    function isFamsUrl(rawUrl) {
        try {
            const url = new URL(rawUrl);
            return url.protocol === 'https:' && url.hostname === FAMS_HOST;
        } catch {
            return false;
        }
    }

    function isLandingUrl(rawUrl) {
        try {
            return isFamsUrl(rawUrl) && new URL(rawUrl).pathname === '/';
        } catch {
            return false;
        }
    }

    function openExternal(rawUrl) {
        try {
            const url = new URL(rawUrl);
            if (url.protocol === 'http:' || url.protocol === 'https:') {
                shell.openExternal(url.href).catch((error) => {
                    console.error('Tidak dapat membuka tautan eksternal:', error);
                });
            }
        } catch (error) {
            console.error('Tautan eksternal tidak valid:', error);
        }
    }

    async function showOfflinePage() {
        if (!mainWindow || mainWindow.isDestroyed() || showingOfflinePage) return;
        showingOfflinePage = true;
        try {
            await mainWindow.loadFile(OFFLINE_PAGE);
        } catch (error) {
            console.error('Tidak dapat menampilkan halaman offline:', error);
        }
    }

    async function loadFams() {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        showingOfflinePage = false;
        try {
            await mainWindow.loadURL(FAMS_URL);
        } catch (error) {
            console.error('Tidak dapat memuat FAMS:', error);
            await showOfflinePage();
        }
    }

    function handleNavigation(event, rawUrl) {
        if (isFamsUrl(rawUrl)) {
            if (isLandingUrl(rawUrl)) {
                event.preventDefault();
                loadFams();
            }
            return;
        }
        event.preventDefault();
        openExternal(rawUrl);
    }

    function createWindow() {
        mainWindow = new BrowserWindow({
            width: 1280,
            height: 800,
            minWidth: 1024,
            minHeight: 700,
            title: 'FAMS',
            autoHideMenuBar: true,
            webPreferences: {
                partition: 'persist:fams-desktop',
                preload: path.join(__dirname, 'preload.js'),
                contextIsolation: true,
                nodeIntegration: false,
                sandbox: true,
            },
        });

        mainWindow.removeMenu();
        mainWindow.on('page-title-updated', (event) => {
            event.preventDefault();
            mainWindow.setTitle('FAMS');
        });
        mainWindow.webContents.setWindowOpenHandler(({ url }) => {
            if (isFamsUrl(url)) {
                const destination = isLandingUrl(url) ? FAMS_URL : url;
                mainWindow.loadURL(destination).catch((error) => {
                    console.error('Tidak dapat membuka halaman FAMS:', error);
                    showOfflinePage();
                });
            } else {
                openExternal(url);
            }
            return { action: 'deny' };
        });
        mainWindow.webContents.on('will-navigate', handleNavigation);
        mainWindow.webContents.on('will-redirect', handleNavigation);
        mainWindow.webContents.on('before-input-event', (event, input) => {
            if (input.type !== 'keyDown') return;
            if (input.key === 'F11') {
                event.preventDefault();
                mainWindow.setFullScreen(!mainWindow.isFullScreen());
            } else if (input.key === 'Escape' && mainWindow.isFullScreen()) {
                event.preventDefault();
                mainWindow.setFullScreen(false);
            }
        });
        mainWindow.webContents.on(
            'did-fail-load',
            (_event, errorCode, errorDescription, _validatedURL, isMainFrame) => {
                if (!isMainFrame || errorCode === -3) return;
                if (NETWORK_ERROR_CODES.has(errorCode)) {
                    console.warn(`FAMS tidak dapat dijangkau: ${errorDescription}`);
                    showOfflinePage();
                }
            },
        );
        mainWindow.webContents.on('did-finish-load', () => {
            if (!mainWindow.webContents.getURL().startsWith('file://')) {
                showingOfflinePage = false;
            }
        });
        mainWindow.on('closed', () => {
            mainWindow = null;
        });

        loadFams();
    }

    ipcMain.on('fams:retry', loadFams);
    ipcMain.on('fams:toggle-fullscreen', () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
    });

    app.on('second-instance', () => {
        if (!mainWindow) return;
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
    });

    app.whenReady().then(() => {
        Menu.setApplicationMenu(null);
        createWindow();

        app.on('activate', () => {
            if (BrowserWindow.getAllWindows().length === 0) createWindow();
        });
    });

    app.on('window-all-closed', () => {
        if (process.platform !== 'darwin') app.quit();
    });
}
