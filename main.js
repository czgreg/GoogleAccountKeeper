const { app, BrowserWindow, Tray, nativeImage, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// ============ 单实例锁 ============
// 防止多开导致菜单栏图标残留
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
    console.log('已有实例在运行，退出');
    app.quit();
    // 用 process.exit 确保立即退出
    process.exit(0);
}

// 数据存储路径
const DATA_DIR = path.join(app.getPath('userData'), 'GoogleAccountKeeper');
const DATA_FILE = path.join(DATA_DIR, 'accounts.json');

let tray = null;
let mainWindow = null;

// ============ 全局错误处理 ============
// 防止未捕获异常导致崩溃后 Tray 图标残留

process.on('uncaughtException', (error) => {
    console.error('未捕获异常:', error);
    cleanup();
    app.exit(1);
});

process.on('unhandledRejection', (reason) => {
    console.error('未处理 Promise 拒绝:', reason);
});

function cleanup() {
    try {
        if (tray) {
            tray.destroy();
            tray = null;
        }
        if (mainWindow) {
            mainWindow.destroy();
            mainWindow = null;
        }
    } catch (e) {
        // 清理阶段不要再抛异常
    }
}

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

    // 关闭时隐藏而非退出
    mainWindow.on('close', (e) => {
        if (!app.isQuiting) {
            e.preventDefault();
            mainWindow.hide();
        }
    });

    // 渲染进程崩溃时的处理
    mainWindow.webContents.on('render-process-gone', (event, details) => {
        console.error('渲染进程崩溃:', details.reason);
        // 尝试重新加载
        try {
            mainWindow.loadFile('index.html');
        } catch (e) {
            console.error('重新加载失败:', e);
        }
    });
}

// ============ Tray 图标 ============

function createTray() {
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
    if (!mainWindow) return;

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
    app.isQuiting = true;
    cleanup();
    app.quit();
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

// 第二个实例尝试启动时，显示已有窗口
app.on('second-instance', () => {
    if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
    }
});

app.on('window-all-closed', (e) => {
    e.preventDefault();
});

// 正常退出前清理 Tray
app.on('before-quit', () => {
    app.isQuiting = true;
    cleanup();
});

// 收到 SIGTERM/SIGINT 信号时清理
process.on('SIGTERM', () => {
    cleanup();
    app.exit(0);
});

process.on('SIGINT', () => {
    cleanup();
    app.exit(0);
});
