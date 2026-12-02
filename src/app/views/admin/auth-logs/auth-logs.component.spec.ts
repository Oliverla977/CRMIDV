import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IconSetService } from '@coreui/icons-angular';
import { Timestamp } from 'firebase/firestore';
import { iconSubset } from '../../../icons/icon-subset';
import { AdminDataService, AuthLogEntry } from '../admin-data.service';
import { AuthLogsComponent } from './auth-logs.component';

const device = {
  userAgent: 'UA', browser: 'Chrome 149', os: 'Windows', deviceType: 'desktop' as const, platform: 'Windows',
  language: 'es-MX', timezone: 'America/Mexico_City', screen: '1920x1080', viewport: '1200x800', pixelRatio: 1, touch: false
};
const logs: AuthLogEntry[] = [
  { id: '1', event: 'login', uid: 'a', email: 'ana@gmail.com', displayName: 'Ana', photoURL: null, provider: 'google.com', sessionId: 's1', createdAt: Timestamp.now(), device },
  { id: '2', event: 'logout', uid: 'a', email: 'ana@gmail.com', displayName: 'Ana', photoURL: null, provider: 'google.com', sessionId: 's1', createdAt: Timestamp.now(), device },
  { id: '3', event: 'login', uid: 'b', email: 'beto@gmail.com', displayName: 'Beto', photoURL: null, provider: 'google.com', sessionId: 's2', createdAt: Timestamp.now(), device }
];

describe('AuthLogsComponent', () => {
  let fixture: ComponentFixture<AuthLogsComponent>;
  let component: AuthLogsComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuthLogsComponent],
      providers: [
        IconSetService,
        { provide: AdminDataService, useValue: { getAuthLogs: () => Promise.resolve({ items: logs, next: null }) } }
      ]
    }).compileComponents();
    TestBed.inject(IconSetService).icons = { ...iconSubset };
    fixture = TestBed.createComponent(AuthLogsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  const rows = () => fixture.nativeElement.querySelectorAll('tbody tr').length;

  it('renders one row per log and the summary counters', () => {
    expect(rows()).toBe(3);
    expect(component.stats()).toEqual({ total: 3, logins: 2, logouts: 1, users: 2 });
  });

  it('filters by event and by search text', () => {
    component.eventFilter.set('logout');
    fixture.detectChanges();
    expect(rows()).toBe(1);

    component.eventFilter.set('all');
    component.search.set('BETO');
    fixture.detectChanges();
    expect(rows()).toBe(1);
    expect(fixture.nativeElement.querySelector('tbody').textContent).toContain('beto@gmail.com');
  });
});
