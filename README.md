# PlugReply 🚀

An elegant, AI-powered desktop utility that generates authentic, context-aware replies directly from conversation screenshots. 

Crop any part of your screen containing chat messages, and PlugReply will automatically extract the text using local OCR and draft the perfect response matching the conversation's tone.

---

## 🌟 Key Features

* **📸 Multi-Monitor Screen Snapping**: Trigger screen selection overlay across all active monitors instantly.
* **🔍 Offline OCR Engine**: Instantly extracts conversation text from your screen crops on-device using Tesseract.js.
* **🤖 Multi-Provider AI Support**: Seamlessly configure and query **Gemini**, **Claude**, **OpenAI**, or **OpenRouter** with custom model names and endpoints.
* **⚡ Ultra-fast Clipboard Workflow**: Generated responses are automatically cleaned and copied straight to your clipboard.
* **⚙️ Background Tray Execution**: Keep the app running quietly in your Windows tray and trigger the overlay anytime using a customizable global hotkey (default: `Ctrl+Shift+Space`).
* **🎨 Modern UI**: Vibrant dark and light themes with micro-animations built with React and TailwindCSS.

---

## 🛠️ Tech Stack

* **Shell / Container**: [Electron](https://www.electronjs.org/)
* **Frontend**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), [TailwindCSS](https://tailwindcss.com/)
* **OCR**: [Tesseract.js](https://tesseract.projectnaptha.com/) (Local, on-device OCR)
* **Configuration Storage**: [Electron Store](https://github.com/sindresorhus/electron-store) (Persisted local preferences)

---

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v18 or higher recommended).

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/avish-mittal/plug-reply.git
   cd plug-reply
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Download offline OCR training data:
   * PlugReply will automatically download required Tesseract language training files on the first launch, or you can run:
     ```bash
     npm run download-tesseract  # if a setup script is configured
     ```

### Run in Development
Start Vite and run the Electron app concurrently:
```bash
npm run electron:dev
```

### Build & Package
To compile TypeScript and compile/package the app for distribution (Windows Installer and Portable builds):
```bash
npm run dist
```
The packaged assets will be located in the `dist-package/` directory.

---

## ⚙️ Configuration & Setup

1. Open the application and click on the **Settings** gear icon (or use the Tray Menu).
2. Choose your preferred **AI Provider** (Gemini is selected by default).
3. Paste your **API Key** (stored locally on your device).
4. Configure preferences such as **Auto-Copy**, **Launch on Startup**, or a custom global **Keyboard Shortcut**.

---

## 📄 License

This project is open-source and licensed under the [MIT License](LICENSE).
