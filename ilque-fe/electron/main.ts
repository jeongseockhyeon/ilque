import { app, BrowserWindow, Notification } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const API_BASE_URL = (process.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api').replace(/\/+$/, '');
const REMINDER_POLL_INTERVAL_MS = 60_000;

interface CalendarReminder {
  calendarEventId: number;
  title: string;
  description: string | null;
  startAt: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
}

let reminderPollTimer: NodeJS.Timeout | null = null;
let isPollingReminders = false;
const displayedReminderIds = new Set<number>();
const pendingReminderAcks = new Set<number>();

async function fetchDueReminders(): Promise<CalendarReminder[]> {
  const response = await fetch(`${API_BASE_URL}/calendar/reminders/due`);
  if (!response.ok) throw new Error(`알림 대상 조회 실패: HTTP ${response.status}`);
  const envelope = await response.json() as ApiEnvelope<CalendarReminder[]>;
  if (!envelope.success || !Array.isArray(envelope.data)) throw new Error('알림 대상 응답이 올바르지 않습니다.');
  return envelope.data;
}

async function markReminderProcessed(calendarEventId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/calendar/events/${calendarEventId}/reminder/processed`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error(`알림 처리 기록 실패: HTTP ${response.status}`);
}

async function pollCalendarReminders(): Promise<void> {
  if (isPollingReminders || !Notification.isSupported()) return;
  isPollingReminders = true;
  try {
    for (const calendarEventId of pendingReminderAcks) {
      try {
        await markReminderProcessed(calendarEventId);
        pendingReminderAcks.delete(calendarEventId);
      } catch {
        // 알림은 이미 표시됐으므로 재표시하지 않고 처리 기록만 재시도합니다.
      }
    }
    const reminders = await fetchDueReminders();
    for (const reminder of reminders) {
      if (displayedReminderIds.has(reminder.calendarEventId)) continue;
      displayedReminderIds.add(reminder.calendarEventId);
      const notification = new Notification({
        title: reminder.title,
        body: reminder.description?.trim() || new Date(reminder.startAt).toLocaleString(),
      });
      notification.once('show', () => {
        void markReminderProcessed(reminder.calendarEventId).catch(() => {
          pendingReminderAcks.add(reminder.calendarEventId);
        });
      });
      notification.once('failed', () => displayedReminderIds.delete(reminder.calendarEventId));
      notification.show();
    }
  } catch {
    // 백엔드 준비 전 또는 일시적인 연결 오류는 다음 주기에 재시도합니다.
  } finally {
    isPollingReminders = false;
  }
}

function startCalendarReminderPolling(): void {
  if (reminderPollTimer !== null) return;
  void pollCalendarReminders();
  reminderPollTimer = setInterval(() => void pollCalendarReminders(), REMINDER_POLL_INTERVAL_MS);
}

function stopCalendarReminderPolling(): void {
  if (reminderPollTimer === null) return;
  clearInterval(reminderPollTimer);
  reminderPollTimer = null;
}

function resolveRendererEntry(): string {
  // 빌드 결과: dist-electron/main.js 기준 ../dist/index.html
  return path.join(dirname, '../dist/index.html');
}

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (DEV_SERVER_URL !== undefined && DEV_SERVER_URL !== '') {
    void win.loadURL(DEV_SERVER_URL);
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    void win.loadFile(resolveRendererEntry());
  }

  return win;
}

void app.whenReady().then(() => {
  createWindow();
  startCalendarReminderPolling();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', stopCalendarReminderPolling);
