const {
  app,
  BrowserWindow,
  session,
  desktopCapturer,
  Tray,
  Menu,
  nativeImage
} = require('electron');

const fs = require('fs');
const path = require('path');
const os = require('os');

const ONYX_URL = 'https://onyx-clips.de/panel';
const TRUSTED_ORIGIN = 'https://onyx-clips.de';
const APP_ID = 'io.github.onyxclips.OnyxChat.Electron';
const AUTOSTART_FILE = path.join(
  os.homedir(),
  '.config',
  'autostart',
  `${APP_ID}.desktop`
);

let mainWindow = null;
let tray = null;
let isQuitting = false;
let settings = {
  autostart: false,
  startMinimized: false
};

function loadSettings() {
  try {
    const file = path.join(app.getPath('userData'), 'settings.json');
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));

    settings = {
      autostart: Boolean(saved.autostart),
      startMinimized: Boolean(saved.startMinimized)
    };
  } catch (error) {
    // Beim ersten Start gibt es noch keine Einstellungen.
  }
}

function saveSettings() {
  const file = path.join(app.getPath('userData'), 'settings.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(settings, null, 2));
}

function updateAutostartFile() {
  if (!settings.autostart) {
    if (fs.existsSync(AUTOSTART_FILE)) {
      fs.unlinkSync(AUTOSTART_FILE);
    }
    return;
  }

  fs.mkdirSync(path.dirname(AUTOSTART_FILE), { recursive: true });

  const hiddenOption = settings.startMinimized
    ? ' --env=ONYX_START_HIDDEN=1'
    : '';

  const desktopFile = `[Desktop Entry]
Type=Application
Name=ONYX Chat
Comment=ONYX Chat automatisch starten
Exec=flatpak run${hiddenOption} ${APP_ID}
Icon=${APP_ID}
Terminal=false
X-GNOME-Autostart-enabled=true
`;

  fs.writeFileSync(AUTOSTART_FILE, desktopFile);
}

function showWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow(false);
    return;
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }

  mainWindow.show();
  mainWindow.focus();
}

function createTray() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"
         viewBox="0 0 64 64">
      <rect x="5" y="5" width="54" height="54" rx="13"
            fill="#171717"/>
      <path d="M32 12 L51 32 L32 52 L13 32 Z"
            fill="none" stroke="#ffffff" stroke-width="5"/>
      <circle cx="32" cy="32" r="6" fill="#ffffff"/>
    </svg>
  `;

  const icon = nativeImage.createFromDataURL(
    'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
  );

  tray = new Tray(icon);
  tray.setToolTip('ONYX Chat');

  updateTrayMenu();

  tray.on('click', showWindow);
  tray.on('double-click', showWindow);
}

function updateTrayMenu() {
  if (!tray) return;

  const menu = Menu.buildFromTemplate([
    {
      label: 'ONYX Chat öffnen',
      click: showWindow
    },
    { type: 'separator' },
    {
      label: 'Mit Debian starten',
      type: 'checkbox',
      checked: settings.autostart,
      click: (item) => {
        try {
          settings.autostart = item.checked;
          updateAutostartFile();
          saveSettings();
          updateTrayMenu();
        } catch (error) {
          console.error('[AUTOSTART] Fehler:', error);
          settings.autostart = !item.checked;
          updateTrayMenu();
        }
      }
    },
    {
      label: 'Beim Start minimiert',
      type: 'checkbox',
      checked: settings.startMinimized,
      click: (item) => {
        try {
          settings.startMinimized = item.checked;
          updateAutostartFile();
          saveSettings();
          updateTrayMenu();
        } catch (error) {
          console.error('[AUTOSTART] Fehler:', error);
          settings.startMinimized = !item.checked;
          updateTrayMenu();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Beenden',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(menu);
}

function createWindow(startHidden = false) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    showWindow();
    return mainWindow;
  }

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 800,
    minHeight: 600,
    title: 'ONYX Chat',
    center: true,
    show: !startHidden,
    backgroundColor: '#111111',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  mainWindow.loadURL(ONYX_URL);

  mainWindow.webContents.on('enter-html-full-screen', () => {
    console.log('[FULLSCREEN] Vollbild aktiviert');
    mainWindow.setFullScreen(true);
  });

  mainWindow.webContents.on('leave-html-full-screen', () => {
    console.log('[FULLSCREEN] Vollbild beendet');
    mainWindow.setFullScreen(false);
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  return mainWindow;
}

app.whenReady().then(() => {
  loadSettings();

  const ses = session.defaultSession;

  ses.setPermissionRequestHandler(
    (webContents, permission, callback, details) => {
      const origin = details.requestingUrl || webContents.getURL();

      let trustedOrigin = false;

      try {
        trustedOrigin = new URL(origin).origin === TRUSTED_ORIGIN;
      } catch (error) {
        trustedOrigin = false;
      }

      if (
        trustedOrigin &&
        (permission === 'media' ||
         permission === 'display-capture')
      ) {
        callback(true);
        return;
      }

      callback(false);
    }
  );

  ses.setDisplayMediaRequestHandler(
    (request, callback) => {
      console.log('[SCREEN] Anfrage erhalten:', request.securityOrigin);

      let requestOrigin = '';

      try {
        requestOrigin = new URL(request.securityOrigin).origin;
      } catch (error) {
        console.error('[SCREEN] Ungültige Herkunft:', error);
        callback(null);
        return;
      }

      console.log(
        '[SCREEN] Herkunftsvergleich:',
        JSON.stringify({ requestOrigin, TRUSTED_ORIGIN })
      );

      if (requestOrigin !== TRUSTED_ORIGIN) {
        console.log('[SCREEN] Abgelehnt: falsche Herkunft');
        callback(null);
        return;
      }

      console.log('[SCREEN] PipeWire-Auswahl wird geöffnet');

      desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 0, height: 0 }
      }).then((sources) => {
        console.log('[SCREEN] Quellen erhalten:', sources.length);

        if (sources.length === 0) {
          console.log('[SCREEN] Keine Bildschirmquelle gefunden');
          callback(null);
          return;
        }

        console.log('[SCREEN] Übergabe der Quelle:', sources[0].name);

        callback({
          video: sources[0]
        });

        console.log('[SCREEN] Quelle an Chromium übergeben');

      }).catch((error) => {
        console.error('[SCREEN] Fehler:', error);
        callback(null);
      });
    }
  );

  createTray();

  const startHidden = process.env.ONYX_START_HIDDEN === '1';
  createWindow(startHidden);

  app.on('activate', () => {
    showWindow();
  });
});

app.on('second-instance', () => {
  showWindow();
});

app.on('before-quit', () => {
  isQuitting = true;
});
