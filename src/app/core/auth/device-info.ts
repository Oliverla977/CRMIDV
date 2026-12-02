export interface DeviceInfo {
  userAgent: string;
  browser: string;
  os: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  platform: string;
  language: string;
  timezone: string;
  screen: string;
  viewport: string;
  pixelRatio: number;
  touch: boolean;
}

/** Recorta textos para no exceder los límites de las reglas de Firestore. */
const clip = (value: string | undefined | null, max: number): string => (value ?? '').slice(0, max);

/** Reúne información del navegador/dispositivo disponible del lado del cliente. */
export function getDeviceInfo(): DeviceInfo {
  const nav = navigator;
  const ua = nav.userAgent ?? '';
  // `userAgentData` solo existe en navegadores Chromium.
  const uaData = (nav as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } }).userAgentData;

  return {
    userAgent: clip(ua, 500),
    browser: detectBrowser(ua),
    os: detectOs(ua, uaData?.platform),
    deviceType: detectDeviceType(ua, uaData?.mobile),
    platform: clip(uaData?.platform || nav.platform, 50),
    language: clip(nav.language, 20),
    timezone: clip(Intl.DateTimeFormat().resolvedOptions().timeZone, 60),
    screen: `${screen.width}x${screen.height}`,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    pixelRatio: Math.round((window.devicePixelRatio || 1) * 100) / 100,
    touch: nav.maxTouchPoints > 0
  };
}

function detectBrowser(ua: string): string {
  const rules: [RegExp, string][] = [
    [/Edg\/([\d.]+)/, 'Edge'],
    [/OPR\/([\d.]+)/, 'Opera'],
    [/SamsungBrowser\/([\d.]+)/, 'Samsung Internet'],
    [/Firefox\/([\d.]+)/, 'Firefox'],
    [/CriOS\/([\d.]+)/, 'Chrome'],
    [/Chrome\/([\d.]+)/, 'Chrome'],
    [/Version\/([\d.]+).*Safari/, 'Safari']
  ];
  for (const [regex, name] of rules) {
    const match = ua.match(regex);
    if (match) {
      return `${name} ${match[1].split('.')[0]}`;
    }
  }
  return 'Desconocido';
}

function detectOs(ua: string, platform?: string): string {
  if (/Windows NT/.test(ua)) return 'Windows';
  if (/Android/.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
  if (/Mac OS X/.test(ua)) return navigator.maxTouchPoints > 1 ? 'iPadOS' : 'macOS';
  if (/CrOS/.test(ua)) return 'ChromeOS';
  if (/Linux/.test(ua)) return 'Linux';
  return clip(platform, 50) || 'Desconocido';
}

function detectDeviceType(ua: string, mobileHint?: boolean): DeviceInfo['deviceType'] {
  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))
    || (/Mac OS X/.test(ua) && navigator.maxTouchPoints > 1)) {
    return 'tablet';
  }
  if (mobileHint || /Mobi|iPhone|iPod/.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}
