import { runningInTauri } from '@/platform/storage';

export async function notifyDesktop(title: string, body: string): Promise<void> {
  if (!runningInTauri()) return;
  try {
    const { isPermissionGranted, requestPermission, sendNotification } = await import(
      '@tauri-apps/plugin-notification'
    );
    let granted = await isPermissionGranted();
    if (!granted) {
      const permission = await requestPermission();
      granted = permission === 'granted';
    }
    if (granted) {
      sendNotification({ title, body });
    }
  } catch {
    // notifications optional
  }
}
