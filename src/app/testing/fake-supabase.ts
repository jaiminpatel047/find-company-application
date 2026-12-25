import { computed, signal } from '@angular/core';
import { UserProfile } from '../core/models/user-profile.model';

type Row = Record<string, unknown>;

export interface Call {
  table: string;
  action: 'select' | 'insert' | 'upsert' | 'update' | 'delete';
  payload?: unknown;
  columns?: string;
  filters: [string, unknown][];
}

/** In-memory stand-in for SupabaseService: returns `tables` rows, records writes and can fail them. */
export class FakeSupabase {
  readonly calls: Call[] = [];
  readonly failures = new Map<string, { message: string; code?: string }>();
  readonly userRole = signal('admin');
  readonly isAdmin = computed(() => this.userRole() === 'admin');
  readonly userEmail = signal('asha@example.test');
  readonly userProfile = signal<UserProfile | null>({
    id: 'u1',
    first_name: 'Asha',
    last_name: 'Rao',
    email: 'asha@example.test',
    phone: '99',
    role: 'admin',
  });
  signedOut = false;
  /** Set to false to act as a visitor. */
  signedIn = true;

  constructor(readonly tables: Record<string, Row[]> = {}) {}

  readonly client = {
    auth: { getSession: async () => ({ data: { session: this.signedIn ? {} : null } }) },
    from: (table: string) => this.query(table),
  };

  async ensureUserRole(): Promise<string> {
    return this.userRole();
  }

  async signOut(): Promise<void> {
    this.signedOut = true;
  }

  writes(): string[] {
    return this.calls
      .filter((call) => call.action !== 'select')
      .map((call) => `${call.action} ${call.table}`);
  }

  find(action: Call['action'], table: string): Call | undefined {
    return this.calls.find((call) => call.action === action && call.table === table);
  }

  private query(table: string) {
    const call: Call = { table, action: 'select', filters: [] };
    const start = (action: Call['action']) => (payload?: unknown) => {
      call.action = action;
      call.payload = action === 'select' ? undefined : payload;
      return builder;
    };
    const filter = (column: string, value: unknown) => {
      call.filters.push([column, value]);
      return builder;
    };
    const builder = {
      select: (columns: string) => {
        call.columns = columns;
        return builder;
      },
      insert: start('insert'),
      upsert: start('upsert'),
      update: start('update'),
      delete: start('delete'),
      eq: filter,
      in: filter,
      order: () => builder,
      then: (resolve: (result: { data: Row[] | null; error: unknown }) => unknown) => {
        this.calls.push(call);
        const error = this.failures.get(`${call.action} ${table}`) ?? null;
        return Promise.resolve({ data: error ? null : (this.tables[table] ?? []), error }).then(
          resolve,
        );
      },
    };
    return builder;
  }
}
