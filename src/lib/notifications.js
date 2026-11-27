/**
 * Browser Notification helpers with permission management and safe fallbacks.
 */

export function isNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch {
    return Notification.permission || "denied";
  }
}

export function sendTimerNotification(title, options = {}) {
  if (!isNotificationSupported() || Notification.permission !== "granted") {
    return null;
  }

  try {
    const notification = new Notification(title, {
      icon: "/timer/icon.svg",
      badge: "/timer/icon.svg",
      silent: false,
      ...options,
    });

    notification.onclick = () => {
      window.focus?.();
      notification.close();
    };

    return notification;
  } catch {
    return null;
  }
}
