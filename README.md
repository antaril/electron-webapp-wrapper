# ONYX Chat for Linux

An unofficial Linux desktop wrapper for ONYX Chat, built with Electron and packaged as a Flatpak.

> **Disclaimer:** This is an independent, unofficial project. It is not affiliated with, endorsed by, maintained by, or officially supported by ONYX Clips. ONYX and related trademarks belong to their respective owners.

## Features

- Dedicated desktop application window
- System tray integration
- Minimize to tray
- Optional automatic startup
- Linux desktop integration
- Flatpak packaging
- Wayland and X11 support

## Installation

### Download

Download the latest `ONYX-Chat-Electron.flatpak` file from the [GitHub Releases](https://github.com/antaril/electron-webapp-wrapper/releases) page.

### Install

Open a terminal in the download directory and run:

```bash
flatpak install --user ./ONYX-Chat-Electron.flatpak
```

Start the application from your desktop application menu or run:

```bash
flatpak run io.github.onyxclips.OnyxChat.Electron
```

## Requirements

- Linux with Flatpak support
- A compatible desktop environment
- Internet connection

The application uses the Freedesktop Flatpak runtime and Electron.

## Building from Source

Clone the repository:

```bash
git clone https://github.com/antaril/electron-webapp-wrapper.git
cd electron-webapp-wrapper
```

Install the Node.js dependencies:

```bash
npm install
```

Build the Flatpak:

```bash
flatpak-builder --force-clean --user --install build-dir io.github.onyxclips.OnyxChat.Electron.yml
```

## Screenshots

### Main Window

![ONYX Chat main window](screenshots/main-window.png)

## Project Information

- Developer: Antaril
- Platform: Linux
- Framework: Electron
- Packaging: Flatpak
- License: Proprietary / All rights reserved

## Disclaimer

This project is an independently developed desktop wrapper. It does not contain or claim ownership of the ONYX Clips service.

All product names, logos, and trademarks are the property of their respective owners.

Use of this unofficial application is at your own discretion.
