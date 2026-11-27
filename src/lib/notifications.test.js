import { describe, it, expect, afterEach, vi } from "vitest";
import {
  isNotificationSupported,
  getNotificationPermission,
  requestNotificationPermission,
  sendTimerNotification,
} from "./notifications.js";

describe("notifications helper", () => {
  const originalNotification = window.Notification;

  afterEach(() => {
    window.Notification = originalNotification;
    vi.restoreAllMocks();
  });

  it("detects when notifications are supported", () => {
    window.Notification = class MockNotification {};
    expect(isNotificationSupported()).toBe(true);
  });

  it("returns unsupported when window.Notification is missing", () => {
    delete window.Notification;
    expect(isNotificationSupported()).toBe(false);
    expect(getNotificationPermission()).toBe("unsupported");
  });

  it("requests permission successfully", async () => {
    const requestPermissionMock = vi.fn().mockResolvedValue("granted");
    window.Notification = class MockNotification {
      static permission = "default";
      static requestPermission = requestPermissionMock;
    };

    const res = await requestNotificationPermission();
    expect(res).toBe("granted");
    expect(requestPermissionMock).toHaveBeenCalled();
  });

  it("does not send notification if permission is not granted", () => {
    window.Notification = class MockNotification {
      static permission = "denied";
    };

    const res = sendTimerNotification("Focus session complete!");
    expect(res).toBeNull();
  });

  it("sends notification if permission is granted", () => {
    let created = null;
    class MockNotification {
      static permission = "granted";
      constructor(title, options) {
        this.title = title;
        this.options = options;
        created = this;
      }
      close() {}
    }
    window.Notification = MockNotification;

    const res = sendTimerNotification("Time's up!", { body: "Take a break" });
    expect(res).toBe(created);
    expect(created.title).toBe("Time's up!");
    expect(created.options.body).toBe("Take a break");
  });
});
