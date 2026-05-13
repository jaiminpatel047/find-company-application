import { Injectable, signal, computed } from '@angular/core';

export interface SearchQuery {
  text:       string;
  city:       string;
  technology: string;
  status:     string;          // 'Applied' | 'Interested' | 'Not Applied' | ''
  sort:       'recent' | 'name' | 'distance';
}

const DEFAULT: SearchQuery = {
  text: '', city: '', technology: '', status: '', sort: 'recent',
};

@Injectable({ providedIn: 'root' })

export class LandingSearchService {
  private readonly _query = signal<SearchQuery>({ ...DEFAULT });
  readonly query = this._query.asReadonly();

  set(patch: Partial<SearchQuery>): void {
    this._query.update(q => ({ ...q, ...patch }));
  }

  reset(): void { this._query.set({ ...DEFAULT }); }
}