import { Component, OnInit, inject }   from '@angular/core';
import { FormsModule }                 from '@angular/forms';
import { Router, RouterLink }          from '@angular/router';
import { MatTableModule }              from '@angular/material/table';
import { MatButtonModule }             from '@angular/material/button';
import { MatIconModule }               from '@angular/material/icon';
import { MatSelectModule }             from '@angular/material/select';
import { MatFormFieldModule }          from '@angular/material/form-field';
import { MatInputModule }              from '@angular/material/input';
import { MatDialog, MatDialogModule }  from '@angular/material/dialog';
import { MatCardModule }               from '@angular/material/card';
import { MatTooltipModule }            from '@angular/material/tooltip';
import { MatChipsModule }              from '@angular/material/chips';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { CompanyService }              from '../../../core/services/company.service';
import { ApplicationService }          from '../../../core/services/application.service';
import { TechnologyService }           from '../../../core/services/technology.service';
import { LocationService }             from '../../../core/services/location.service';
import { SupabaseService }             from '../../../core/services/supabase.service';
import { HrService }                   from '../../../core/services/hr.service';
import { Company }                     from '../../../core/models/company.model';
import { CompanyDialogComponent, CompanyDialogData }           from '../company-dialog/company-dialog.component';
import { InitialsPipe }                from '../../../shared/pipes/initials.pipe';
import { DaysAgoPipe }               from '../../../shared/pipes/days-ago.pipe';
import { TimeAgoPipe }               from '../../../shared/pipes/time-ago.pipe';
import { colorFromName, initialsFromName } from '../../../shared/utils/color.util';
import { confirmDelete, confirmApply, showError, showSuccess } from '../../../shared/utils/alert.util';

@Component({
  selector: 'app-company-list',
  standalone: true,
  imports: [FormsModule, RouterLink, InitialsPipe, TimeAgoPipe, DaysAgoPipe, MatTableModule, MatButtonModule, MatIconModule,MatSelectModule, MatFormFieldModule, MatInputModule,
    MatDialogModule, MatCardModule, MatTooltipModule,
    MatChipsModule, MatPaginatorModule,
  ],
  templateUrl: './company-list.component.html',
  styleUrl: './company-list.component.css',
})
export class CompanyListComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  private readonly sb     = inject(SupabaseService);
  private readonly router = inject(Router);

  readonly companySvc = inject(CompanyService);
  readonly appSvc     = inject(ApplicationService);
  readonly techSvc    = inject(TechnologyService);
  readonly locSvc     = inject(LocationService);
  readonly hrSvc      = inject(HrService);

  readonly colorFromName    = colorFromName;
  readonly initialsFromName = initialsFromName;

  search         = '';
  industryFilter = '';
  cityFilter     = '';
  areaFilter     = '';
  view: 'grid' | 'list' = 'list';
  pageIndex      = 0;
  pageSize       = 9;

  async ngOnInit(): Promise<void> {
    const { data } = await this.sb.client.auth.getSession();
  }

  get filtered(): Company[] {
    const q = this.search.toLowerCase();
    return this.companySvc.companies().filter(c => {
      const loc = (c.location ?? '').toLowerCase();
      return (c.name.toLowerCase().includes(q) || loc.includes(q))
        && (!this.industryFilter || c.industry === this.industryFilter)
        && (!this.cityFilter     || loc.includes(this.cityFilter.toLowerCase()))
        && (!this.areaFilter     || loc.includes(this.areaFilter.toLowerCase()));
    });
  }

  get pageSlice(): Company[] {
    const s = this.pageIndex * this.pageSize;
    return this.filtered.slice(s, s + this.pageSize);
  }

  onPage(e: PageEvent): void { this.pageIndex = e.pageIndex; this.pageSize = e.pageSize; }

  onCityChange(city: string): void { this.cityFilter = city; this.areaFilter = ''; this.pageIndex = 0; }

  appCount(cid: string): number { return this.appSvc.apps().filter(a => a.cid === cid).length; }

  hrNames(company: Company): string {
    const names = (company.hrs ?? []).map(hr => hr.name).filter(Boolean);
    return names.length ? names.join(', ') : '-';
  }

  areasForCity(): string[] { return this.locSvc.areasForCity(this.cityFilter); }

  openDialog(company?: Company): void {

    const isEdit = !!company;
    const data: CompanyDialogData = {
      company:   company ?? null,
      techs:     this.techSvc.techs(),
      locations: this.locSvc.locations(),
    };
    this.dialog.open(CompanyDialogComponent, { width: '640px', data })
      .afterClosed()
      .subscribe(async (result: Company | undefined) => {
        if (result) {
          try {
            await this.companySvc.upsert(result);
            await this.hrSvc.replaceForCompany(result.id, result.hrs ?? []);
            await showSuccess(
              isEdit ? 'Company updated' : 'Company added',
              isEdit ? 'Company data updated successfully.' : 'Company data inserted successfully.'
            );
          } catch (error) {
            await showError(
              isEdit ? 'Company not updated' : 'Company not added',
              error
            );
          }
        }
      });
  }

  async onDelete(c: Company): Promise<void> {

    const confirmed = await confirmDelete(
      `Delete "${c.name}"?`,
      'This will delete the company and all its applications.'
    );
    if (!confirmed) return;

    try {
      await this.hrSvc.deleteByCompany(c.id);
      await this.appSvc.deleteByCompany(c.id);
      await this.companySvc.delete(c.id);
      await showSuccess('Company deleted', 'Company data deleted successfully.');
    } catch (error) {
      await showError('Company not deleted', error);
    }
  }

  async onApply(c: Company): Promise<void> {
    const confirmed = await confirmApply(c.name);
    if (!confirmed) return;

    try {
      const updated = { ...c, status: 'applied' as const, applied_at: new Date().toISOString() };
      await this.companySvc.upsert(updated);
      await showSuccess('Applied!', `Successfully marked "${c.name}" as applied.`);
    } catch (error) {
      await showError('Failed to apply', error);
    }
  }

  toggleView(): void { this.view = this.view === 'grid' ? 'list' : 'grid'; }
}
