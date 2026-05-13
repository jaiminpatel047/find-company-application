import { Component, inject, OnInit }          from '@angular/core';
import { FormsModule }                from '@angular/forms';
import { MatTableModule }             from '@angular/material/table';
import { MatButtonModule }            from '@angular/material/button';
import { MatIconModule }              from '@angular/material/icon';
import { MatSelectModule }            from '@angular/material/select';
import { MatFormFieldModule }         from '@angular/material/form-field';
import { MatInputModule }             from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatChipsModule }             from '@angular/material/chips';
import { MatTooltipModule }           from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { TechnologyService }          from '../../core/services/technology.service';
import { Technology, TechCategory }   from '../../core/models/technology.model';
import { TechnologyDialogComponent, TechDialogData } from './technology-dialog.component';
import { colorFromName }              from '../../shared/utils/color.util';
import { confirmDelete, showError, showSuccess } from '../../shared/utils/alert.util';
import { Subject }                       from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-technology-list',
  standalone: true,
  imports: [
    FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatInputModule,
    MatDialogModule, MatChipsModule, MatTooltipModule,
    MatPaginatorModule,
  ],
  templateUrl: './technology-list.component.html',
})
export class TechnologyListComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  readonly techSvc        = inject(TechnologyService);

  readonly colorFromName = colorFromName;

  readonly categories: TechCategory[] = ['Language','Framework','Database','Tool','Cloud','Other'];
  readonly displayedColumns = ['name','category','actions'];

  search         = '';
  private searchSubject = new Subject<string>();

  categoryFilter = '';
  pageIndex      = 0;
  pageSize       = 9;

  ngOnInit(): void {
    this.searchSubject.pipe(
      debounceTime(350),
      distinctUntilChanged()
    ).subscribe(val => {
      this.search = val;
      this.pageIndex = 0;
    });
  }

  onSearch(val: string): void {
    this.searchSubject.next(val);
  }

  get filtered(): Technology[] {
    const q = this.search.toLowerCase();
    return this.techSvc.techs()
      .filter(t =>
        t.name.toLowerCase().includes(q) &&
        (!this.categoryFilter || t.category === this.categoryFilter)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  get pageSlice(): Technology[] {
    const s = this.pageIndex * this.pageSize;
    return this.filtered.slice(s, s + this.pageSize);
  }

  onPage(e: PageEvent): void { this.pageIndex = e.pageIndex; this.pageSize = e.pageSize; }

  openDialog(tech?: Technology): void {
    const isEdit = !!tech;
    const data: TechDialogData = { tech: tech ?? null };
    this.dialog.open(TechnologyDialogComponent, { width: '480px', data })
      .afterClosed()
      .subscribe(async (result: Technology | undefined) => {
        if (!result) return;

        if (this.techSvc.isDuplicate(result.name, result.id)) {
          await showError('Technology not saved', `"${result.name}" already exists.`);
          return;
        }

        try {
          await this.techSvc.upsert(result);
          await showSuccess(
            isEdit ? 'Technology updated' : 'Technology added',
            isEdit ? 'Technology data updated successfully.' : 'Technology data inserted successfully.'
          );
        } catch (error) {
          await showError(
            isEdit ? 'Technology not updated' : 'Technology not added',
            error
          );
        }
      });
  }

  async onDelete(t: Technology): Promise<void> {
    const confirmed = await confirmDelete(`Delete "${t.name}"?`, 'This technology will be removed.');
    if (!confirmed) return;

    try {
      await this.techSvc.delete(t.id);
      await showSuccess('Technology deleted', 'Technology data deleted successfully.');
    } catch (error) {
      await showError('Technology not deleted', error);
    }
  }
}
