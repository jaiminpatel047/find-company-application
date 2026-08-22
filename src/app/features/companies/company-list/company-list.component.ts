import { Component, inject }           from '@angular/core';
import { FormsModule }                 from '@angular/forms';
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
import { Application }                 from '../../../core/models/application.model';
import { CompanyDialogComponent, CompanyDialogData }           from '../company-dialog/company-dialog.component';
import { ApplyDialogComponent, ApplyDialogData, ApplyDialogResult } from '../apply-dialog/apply-dialog.component';
import { InitialsPipe }                from '../../../shared/pipes/initials.pipe';
import { TimeAgoPipe }               from '../../../shared/pipes/time-ago.pipe';
import { colorFromName, initialsFromName } from '../../../shared/utils/color.util';
import { confirmDelete, showError, showSuccess } from '../../../shared/utils/alert.util';

@Component({
  selector: 'app-company-list',
  standalone: true,
  imports: [FormsModule, InitialsPipe, TimeAgoPipe, MatTableModule, MatButtonModule, MatIconModule,MatSelectModule, MatFormFieldModule, MatInputModule,
    MatDialogModule, MatCardModule, MatTooltipModule,
    MatChipsModule, MatPaginatorModule,
  ],
  templateUrl: './company-list.component.html',
  styleUrl: './company-list.component.css',
})
export class CompanyListComponent {
  private readonly dialog = inject(MatDialog);
  private readonly sb     = inject(SupabaseService);

  readonly companySvc = inject(CompanyService);
  readonly appSvc     = inject(ApplicationService);
  readonly techSvc    = inject(TechnologyService);
  readonly locSvc     = inject(LocationService);
  readonly hrSvc      = inject(HrService);

  readonly colorFromName    = colorFromName;
  readonly initialsFromName = initialsFromName;

  search         = '';
  isSearchLoading = false;

  industryFilter = '';
  cityFilter     = '';
  areaFilter     = '';
  view: 'grid' | 'list' = 'list';
  pageIndex      = 0;
  pageSize       = 9;

  get userRole(): string { return this.sb.userRole(); }
  get displayedColumns(): string[] {
    return this.userRole === 'admin'
      ? ['name', 'industry', 'location', 'hr', 'status', 'actions']
      : ['name', 'industry', 'location', 'hr', 'status'];
  }

  onSearch(val: string): void {
    this.search = val;
    this.pageIndex = 0;
    this.isSearchLoading = false;
  }

  get filtered(): Company[] {
    const q = this.search.toLowerCase();
    return this.companySvc.companies().filter(c => {
      const loc = (c.location ?? '').toLowerCase();
      
      let matchesIndustry = !this.industryFilter;
      if (this.industryFilter) {
        // 1. Check tech_ids (ID match)
        const hasId = c.tech_ids?.includes(this.industryFilter);
        
        // 2. Check legacy industry name (Name match)
        const techName = this.techSvc.getById(this.industryFilter)?.name || '';
        const hasName = c.industry?.toLowerCase() === techName.toLowerCase();
        
        matchesIndustry = hasId || hasName;
      }

      return (c.name.toLowerCase().includes(q) || loc.includes(q))
        && matchesIndustry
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

  techNamesList(company: Company): string[] {
    return (company.tech_ids ?? []).map(id => this.techSvc.getById(id)?.name).filter(Boolean) as string[];
  }

  appCount(cid: string): number { return this.appSvc.apps().filter(a => a.cid === cid).length; }

  hasHrEmail(company: Company): boolean {
    return (company.hrs ?? []).some(h => !!h.email?.trim());
  }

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
            // 1. Save company first (to ensure company_id exists for HR rows)
            await this.companySvc.upsert(result);

            // 2. Save HR rows — must happen BEFORE the next load() so the
            //    company signal picks up the linked hrs in one go
            await this.hrSvc.replaceForCompany(result.id, result.hrs ?? []);

            // 3. Reload companies so the grid reflects the freshly saved HRs
            await this.companySvc.load();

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

  onApply(c: Company): void {
    const data: ApplyDialogData = { company: c };
    this.dialog
      .open(ApplyDialogComponent, {
        width: '900px',
        maxWidth: '96vw',
        panelClass: 'apply-dialog-panel',
        data,
      })
      .afterClosed()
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

  toggleView(): void { this.view = this.view === 'grid' ? 'list' : 'grid'; }
}
