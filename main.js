const { app, BrowserWindow, Tray, nativeImage, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// 数据存储路径
const DATA_DIR = path.join(app.getPath('userData'), 'GoogleAccountKeeper');
const DATA_FILE = path.join(DATA_DIR, 'accounts.json');

let tray = null;
let mainWindow = null;

// ============ 数据持久化 ============

function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
}

function loadAccounts() {
    ensureDataDir();
    if (fs.existsSync(DATA_FILE)) {
        try {
            return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        } catch (e) {
            console.error('加载数据失败:', e);
            return [];
        }
    }
    return [];
}

function saveAccounts(accounts) {
    ensureDataDir();
    fs.writeFileSync(DATA_FILE, JSON.stringify(accounts, null, 2), 'utf8');
}

// ============ 创建窗口 ============

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 400,
        height: 560,
        show: false,
        frame: false,
        resizable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        transparent: false,
        backgroundColor: '#1a1a2e',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    mainWindow.loadFile('index.html');

    mainWindow.on('blur', () => {
        if (mainWindow && mainWindow.isVisible()) {
            mainWindow.hide();
        }
    });

    mainWindow.on('close', (e) => {
        e.preventDefault();
        mainWindow.hide();
    });
}

// ============ Tray 图标 ============

function createTray() {
    // 创建一个简洁的 16x16 菜单栏图标
    const iconSize = 18;
    const canvas = nativeImage.createEmpty();

    // 使用 template 图标（macOS 风格，自动适配暗色/亮色模式）
    // 创建一个简单的 PNG 图标
    tray = new Tray(createTrayIcon());
    tray.setToolTip('Google 账号管家');

    tray.on('click', (event, bounds) => {
        toggleWindow(bounds);
    });
}

function createTrayIcon() {
    // 生成一个简洁的 "G" 图标作为 template image
    const size = 22;
    const buf = Buffer.alloc(size * size * 4, 0);

    // 画一个简化的圆 + G 形状
    const cx = size / 2, cy = size / 2, r = 8;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const dx = x - cx, dy = y - cy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const offset = (y * size + x) * 4;

            // 外圆
            if (dist >= r - 2.2 && dist <= r) {
                // 留一个 G 的开口（右上部分）
                const angle = Math.atan2(dy, dx);
                if (!(angle > -Math.PI / 3 && angle < Math.PI / 4)) {
                    buf[offset] = 0;     // R
                    buf[offset + 1] = 0; // G
                    buf[offset + 2] = 0; // B
                    buf[offset + 3] = 255; // A
                }
            }

            // G 的横线
            if (y >= cy - 1 && y <= cy + 1 && x >= cx && x <= cx + r - 2) {
                buf[offset] = 0;
                buf[offset + 1] = 0;
                buf[offset + 2] = 0;
                buf[offset + 3] = 255;
            }
        }
    }

    const img = nativeImage.createFromBuffer(buf, { width: size, height: size, scaleFactor: 2.0 });
    img.setTemplateImage(true);
    return img;
}

function toggleWindow(trayBounds) {
    if (mainWindow.isVisible()) {
        mainWindow.hide();
        return;
    }

    // 定位到 Tray 图标正下方
    const windowBounds = mainWindow.getBounds();
    const x = Math.round(trayBounds.x + trayBounds.width / 2 - windowBounds.width / 2);
    const y = Math.round(trayBounds.y + trayBounds.height);

    mainWindow.setPosition(x, y, false);
    mainWindow.show();
    mainWindow.focus();
}

// ============ IPC 通信 ============

ipcMain.handle('get-accounts', () => {
    return loadAccounts();
});

ipcMain.handle('save-accounts', (_, accounts) => {
    saveAccounts(accounts);
    return true;
});

ipcMain.handle('quit-app', () => {
    app.exit(0);
});

ipcMain.handle('open-url', (_, url) => {
    shell.openExternal(url);
});

// ============ App 生命周期 ============

app.whenReady().then(() => {
    // macOS: 隐藏 Dock 图标
    app.dock?.hide();

    createWindow();
    createTray();
});

app.on('window-all-closed', (e) => {
    e.preventDefault();
});
