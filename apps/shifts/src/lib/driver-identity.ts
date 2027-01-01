/** İstemci tarafında görünen sürücü adı (auth sonrası senkron). */
export const DRIVER_NAME_KEY = 'bisicab-shift-name';
export const DRIVER_PHONE_KEY = 'bisicab-shift-phone';
export const DRIVER_REMEMBER_KEY = 'bisicab-shift-remember';
/** Şef hesabı ipucu — çıkış sonrası da menü kısıtı kalsın */
export const PANEL_ONLY_HINT_KEY = 'bisicab-panel-only-hint';

export function readStoredDriverName(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(DRIVER_NAME_KEY)?.trim() ?? '';
}

export function writeStoredDriverName(name: string): void {
  const trimmed = name.trim();
  if (!trimmed) {
    localStorage.removeItem(DRIVER_NAME_KEY);
    return;
  }
  localStorage.setItem(DRIVER_NAME_KEY, trimmed);
}

export function clearStoredDriverName(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(DRIVER_NAME_KEY);
}

export function readPanelOnlyHint(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(PANEL_ONLY_HINT_KEY)?.trim() ?? '';
}

export function writePanelOnlyHint(name: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = name.trim();
  if (!trimmed) {
    localStorage.removeItem(PANEL_ONLY_HINT_KEY);
    return;
  }
  localStorage.setItem(PANEL_ONLY_HINT_KEY, trimmed);
}

export function clearPanelOnlyHint(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(PANEL_ONLY_HINT_KEY);
}

export function readStoredDriverPhone(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(DRIVER_PHONE_KEY)?.trim() ?? '';
}

export function writeStoredDriverPhone(phone: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = phone.trim();
  if (!trimmed) {
    localStorage.removeItem(DRIVER_PHONE_KEY);
    return;
  }
  localStorage.setItem(DRIVER_PHONE_KEY, trimmed);
}

export function clearStoredDriverPhone(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(DRIVER_PHONE_KEY);
}

export function readRememberPreference(): boolean {
  if (typeof window === 'undefined') return true;
  const raw = localStorage.getItem(DRIVER_REMEMBER_KEY);
  if (raw === null) return true;
  return raw !== '0';
}

export function writeRememberPreference(remember: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DRIVER_REMEMBER_KEY, remember ? '1' : '0');
}
