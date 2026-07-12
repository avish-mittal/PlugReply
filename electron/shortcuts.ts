import { globalShortcut } from 'electron';

export function registerGlobalShortcuts(shortcut: string, onTrigger: () => void) {
  // Unregister existing first to avoid duplicate bindings
  globalShortcut.unregisterAll();
  
  try {
    const accelerator = shortcut
      .replace(/Ctrl/i, 'CommandOrControl')
      .replace(/Alt/i, 'Alt')
      .replace(/Shift/i, 'Shift')
      .replace(/Space/i, 'Space');
      
    const isRegistered = globalShortcut.register(accelerator, () => {
      console.log(`Global shortcut ${shortcut} triggered!`);
      onTrigger();
    });
    
    if (!isRegistered) {
      console.error(`Failed to register global shortcut: ${shortcut}`);
    } else {
      console.log(`Global shortcut registered successfully: ${shortcut}`);
    }
  } catch (err) {
    console.error(`Error registering global shortcut ${shortcut}:`, err);
  }
}

export function unregisterGlobalShortcuts() {
  globalShortcut.unregisterAll();
}
