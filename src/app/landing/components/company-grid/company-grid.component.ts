import { Component, inject, computed, signal, OnInit, effect } from '@angular/core';
import { FormsModule }              from '@angular/forms';
import { MatIconModule }            from '@angular/material/icon';
import { MatButtonModule }          from '@angular/material/button';
import { MatCardModule }            from '@angular/material/card';
import { MatTooltipModule }         from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CompanyService }           from '../../../core/services/company.service';
import { TechnologyService }        from '../../../core/services/technology.service';
import { LocationService }          from '../../../core/services/location.service';
import { colorFromName, initialsFromName } from '../../../shared/utils/color.util';
import { CardGridComponent } from '../../../shared/components/card/card.component';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { CompanyDetailDialogComponent } from '../../../features/companies/company-detail-dialog/company-detail-dialog.component';
import { ApplyDialogComponent, ApplyDialogData, ApplyDialogResult } from '../../../features/companies/apply-dialog/apply-dialog.component';
import { Company } from '../../../core/models/company.model';
import { Application } from '../../../core/models/application.model';
import { ApplicationService } from '../../../core/services/application.service';
import { showSuccess, showError } from '../../../shared/utils/alert.util';

const GRID_SIZE = 20;
const LIST_SIZE = 8;

@Component({
  selector: 'app-company-grid',
  standalone: true,
  imports: [ FormsModule, MatIconModule,MatButtonModule, MatCardModule, MatTooltipModule, MatProgressSpinnerModule, CardGridComponent, MatDialogModule ],
  templateUrl: './company-grid.component.html',
  styleUrl:    './company-grid.component.scss',
})
export class CompanyGridComponent implements OnInit {
  readonly companySvc = inject(CompanyService);
  readonly techSvc    = inject(TechnologyService);
  readonly locSvc     = inject(LocationService);
  readonly appSvc     = inject(ApplicationService);
  readonly dialog     = inject(MatDialog);

  readonly color    = colorFromName;
  readonly initials = initialsFromName;

  // ── Local filter state (no external service needed) ────────────────────
  searchText  = signal('');
  activeTech  = signal('');
  activeCity  = signal('');
  view        = signal<'grid' | 'list'>('list');
  pageIndex   = signal(0);

  get hasActive(): boolean {
    return !!(this.searchText() || this.activeTech() || this.activeCity());
  }

  loading = signal(true);

  // ── Derived: filtered + sorted list ────────────────────────────────────
  readonly filtered = computed(() => {
    const txt  = this.searchText().toLowerCase().trim();
    const tech = this.activeTech();
    const city = this.activeCity();

    return this.companySvc.companies()
      .filter(c => {
        const loc = (c.location ?? '').toLowerCase();
        const techNames = (c.tech_ids ?? []).map(tid => this.techSvc.getById(tid)?.name || '').join(' ').toLowerCase();
        const textOk = !txt ||
          c.name.toLowerCase().includes(txt) ||
          loc.includes(txt) ||
          (c.industry ?? '').toLowerCase().includes(txt) ||
          techNames.includes(txt);
        const techOk = !tech || 
          c.industry === tech || 
          (c.tech_ids ?? []).some(tid => this.techSvc.getById(tid)?.name === tech);
        const cityOk = !city || loc.includes(city.toLowerCase());
        return textOk && techOk && cityOk;
      })
      .sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  });

  constructor() {
    // Auto-reset to page 1 whenever filter changes OR view changes
    effect(() => {
      this.filtered(); // track filters
      this.view();     // track view
      this.pageIndex.set(0);
    }, { allowSignalWrites: true });
  }

  readonly pageSize = computed(() => this.view() === 'grid' ? GRID_SIZE : LIST_SIZE);

  readonly pageSlice = computed(() => {
    const s = this.pageIndex() * this.pageSize();
    return this.filtered().slice(s, s + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filtered().length / this.pageSize()));
  });

  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const cur   = this.pageIndex() + 1;
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (cur <= 3)   return [1, 2, 3, 4, 5];
    if (cur >= total - 2) return [total-4, total-3, total-2, total-1, total];
    return [cur-2, cur-1, cur, cur+1, cur+2];
  });

  async ngOnInit(): Promise<void> {
    this.loading.set(true);
    await this.companySvc.load();
    this.loading.set(false);
  }

  // ── Actions ─────────────────────────────────────────────────────────────
  onSearch(v: string): void {
    this.searchText.set(v);
  }

  onTechChip(name: string): void {
    // Toggle: click same chip again to deselect
    this.activeTech.set(this.activeTech() === name ? '' : name);
  }

  onCity(v: string): void {
    this.activeCity.set(v);
  }

  setView(v: 'grid' | 'list'): void {
    this.view.set(v);
  }

  goPage(p: number): void   { this.pageIndex.set(p - 1); }
  prevPage(): void  { if (this.pageIndex() > 0) this.pageIndex.update(p => p - 1); }
  nextPage(): void  { if (this.pageIndex() < this.totalPages() - 1) this.pageIndex.update(p => p + 1); }
  firstPage(): void { this.pageIndex.set(0); }
  lastPage(): void  { this.pageIndex.set(this.totalPages() - 1); }

  reset(): void {
    this.searchText.set('');
    this.activeTech.set('');
    this.activeCity.set('');
  }

  openDetail(company: Company): void {
    this.dialog.open(CompanyDetailDialogComponent, {
      width: '100%',
      maxWidth: '450px',
      height: '100vh',
      position: { right: '0', top: '0' },
      panelClass: 'side-dialog-panel',
      data: {
        company,
        techs: this.techSvc.techs()
      }
    });
  }

  techNamesList(c: Company): string[] {
    return (c.tech_ids ?? []).map(tid => this.techSvc.getById(tid)?.name).filter(Boolean) as string[];
  }

  favicon(website: string): string {
    const domain = website.replace(/https?:\/\//, '').replace(/\/.*/, '');
    return `https://www.google.com/s2/favicons?sz=48&domain=${domain}`;
  }

  domain(website: string): string {
    try {
      return new URL(
        website.startsWith('http') ? website : `https://${website}`
      ).hostname.replace('www.', '');
    } catch { return website; }
  }

  openSite(url: string, e: Event): void {
    e.stopPropagation();
    const full = url.startsWith('http') ? url : `https://${url}`;
    window.open(full, '_blank', 'noopener');
  }

  openApply(c: Company, event: Event): void {
    event.stopPropagation();
    const data: ApplyDialogData = { company: c };

    this.dialog.open(ApplyDialogComponent, {width: '900px',maxWidth: '96vw',panelClass: 'apply-dialog-panel',data,
      }).afterClosed()
      .subscribe(async (result: ApplyDialogResult | undefined) => {
        if (!result) return;   // user cancelled
        try {
          const now = new Date().toISOString();
          const updated = { ...c, status: 'applied' as const, applied_at: now };
          await this.companySvc.upsert(updated);

          // Create application record if none exists
          const existing = this.appSvc.apps().find(a => a.cid === c.id);
          if (!existing) {
            const app: Application = {
              id: Date.now().toString(),
              created_at: now,
              cid: c.id,
              pos: 'Job Application',
              date: now,
              status: 'Applied',
              hr: c.hrs?.length ? c.hrs[0].name : '',
              url: c.website || '',
              notes: `Applied via email to ${result.applicantEmail}.`,
            };
            await this.appSvc.upsert(app);
          }

          await showSuccess('Applied!', `Successfully marked "${c.name}" as applied.`);
        } catch (error) {
          await showError('Failed to apply', error);
        }
      });
  }

   toggleView(): void { this.view.set(this.view() === 'grid' ? 'list' : 'grid'); }
}
