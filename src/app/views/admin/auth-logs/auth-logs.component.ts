import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import {
  AlertComponent,
  AvatarComponent,
  BadgeComponent,
  ButtonDirective,
  ButtonGroupComponent,
  CardBodyComponent,
  CardComponent,
  CardFooterComponent,
  CardHeaderComponent,
  ColComponent,
  FormControlDirective,
  InputGroupComponent,
  InputGroupTextDirective,
  RowComponent,
  SpinnerComponent,
  TableDirective
} from '@coreui/angular';
import { IconDirective } from '@coreui/icons-angular';
import { AdminDataService, AuthLogEntry } from '../admin-data.service';
import { deviceIcon, initialOf, normalize } from '../admin-ui';

type EventFilter = 'all' | 'login' | 'logout';

const PAGE_SIZE = 50;

@Component({
  selector: 'app-auth-logs',
  templateUrl: './auth-logs.component.html',
  imports: [
    DatePipe, IconDirective, CardComponent, CardHeaderComponent, CardBodyComponent, CardFooterComponent,
    RowComponent, ColComponent, TableDirective, AvatarComponent, BadgeComponent, ButtonDirective,
    ButtonGroupComponent, InputGroupComponent, InputGroupTextDirective, FormControlDirective,
    SpinnerComponent, AlertComponent
  ]
})
export class AuthLogsComponent implements OnInit {

  readonly #data = inject(AdminDataService);
  #cursor: QueryDocumentSnapshot | null = null;

  readonly logs = signal<AuthLogEntry[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly hasMore = signal(false);
  readonly error = signal<string | null>(null);

  readonly search = signal('');
  readonly eventFilter = signal<EventFilter>('all');
  readonly filters: { value: EventFilter; label: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'login', label: 'Inicios' },
    { value: 'logout', label: 'Cierres' }
  ];

  readonly filtered = computed(() => {
    const term = normalize(this.search().trim());
    const event = this.eventFilter();
    return this.logs().filter(log =>
      (event === 'all' || log.event === event) &&
      (!term || normalize(`${log.displayName} ${log.email} ${log.device?.browser} ${log.device?.os}`).includes(term))
    );
  });

  readonly stats = computed(() => {
    const logs = this.logs();
    return {
      total: logs.length,
      logins: logs.filter(l => l.event === 'login').length,
      logouts: logs.filter(l => l.event === 'logout').length,
      users: new Set(logs.map(l => l.uid)).size
    };
  });

  readonly deviceIcon = deviceIcon;
  readonly initialOf = initialOf;

  ngOnInit(): void {
    void this.reload();
  }

  async reload(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const page = await this.#data.getAuthLogs(PAGE_SIZE);
      this.logs.set(page.items);
      this.#cursor = page.next;
      this.hasMore.set(page.next !== null);
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo cargar la bitácora. Verifica que tu usuario tenga rol de Administrador.');
    } finally {
      this.loading.set(false);
    }
  }

  async loadMore(): Promise<void> {
    if (!this.#cursor || this.loadingMore()) {
      return;
    }
    this.loadingMore.set(true);
    try {
      const page = await this.#data.getAuthLogs(PAGE_SIZE, this.#cursor);
      this.logs.update(current => [...current, ...page.items]);
      this.#cursor = page.next;
      this.hasMore.set(page.next !== null);
    } catch (err) {
      console.error(err);
      this.error.set('No se pudieron cargar más registros.');
    } finally {
      this.loadingMore.set(false);
    }
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }
}
