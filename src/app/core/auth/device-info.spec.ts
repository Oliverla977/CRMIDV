import { getDeviceInfo } from './device-info';

describe('getDeviceInfo', () => {
  it('returns exactly the fields allowed by the Firestore rules, within size limits', () => {
    const info = getDeviceInfo();

    expect(Object.keys(info).sort()).toEqual([
      'browser', 'deviceType', 'language', 'os', 'pixelRatio', 'platform',
      'screen', 'timezone', 'touch', 'userAgent', 'viewport'
    ]);
    expect(info.userAgent.length).toBeLessThanOrEqual(500);
    expect(info.browser.length).toBeLessThanOrEqual(50);
    expect(info.os.length).toBeLessThanOrEqual(50);
    expect(info.platform.length).toBeLessThanOrEqual(50);
    expect(info.language.length).toBeLessThanOrEqual(20);
    expect(info.timezone.length).toBeLessThanOrEqual(60);
    expect(info.screen).toMatch(/^\d+x\d+$/);
    expect(info.viewport).toMatch(/^\d+x\d+$/);
    expect(['mobile', 'tablet', 'desktop']).toContain(info.deviceType);
    expect(info.pixelRatio).toBeGreaterThan(0);
    expect(info.pixelRatio).toBeLessThanOrEqual(10);
    expect(typeof info.touch).toBe('boolean');
  });
});
