import { Component, inject, OnInit }          from '@angular/core';
import { FormsModule }                from '@angular/forms';
import { MatTableModule }             from '@angular/material/table';
import { MatButtonModule }            from '@angular/material/button';
import { MatIconModule }              from '@angular/material/icon';
import { MatFormFieldModule }         from '@angular/material/form-field';
import { MatInputModule }             from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule }           from '@angular/material/tooltip';
import { MatPaginatorModule,
         PageEvent }                  from '@angular/material/paginator';
import { LocationService }            from '../../core/services/location.service';
import { Location }                   from '../../core/models/location.model';
import { LocationDialogComponent,
         LocationDialogData }         from './location-dialog.component';
import { confirmDelete, showError, showSuccess } from '../../shared/utils/alert.util';
import { Subject }                       from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-location-list',
  standalone: true,
  imports: [
    FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatDialogModule, MatTooltipModule, MatPaginatorModule,
  ],
  templateUrl: './location-list.component.html',
})
export class LocationListComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  readonly locSvc         = inject(LocationService);

  readonly displayedColumns = ['city', 'area', 'state', 'country', 'actions'];

  search    = '';
  private searchSubject = new Subject<string>();

  pageIndex = 0;
  pageSize  = 9;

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

  get filtered(): Location[] {
    const q = this.search.toLowerCase();
    return this.locSvc.locations()
      .filter(l =>
        l.city.toLowerCase().includes(q) ||
        (l.area ?? '').toLowerCase().includes(q)
      )
      .sort((a, b) => a.city.localeCompare(b.city) || (a.area ?? '').localeCompare(b.area ?? ''));
  }

  get pageSlice(): Location[] {
    const s = this.pageIndex * this.pageSize;
    return this.filtered.slice(s, s + this.pageSize);
  }

  onPage(e: PageEvent): void { this.pageIndex = e.pageIndex; this.pageSize = e.pageSize; }

  openDialog(location?: Location): void {
    const isEdit = !!location;
    const data: LocationDialogData = { location: location ?? null };
    this.dialog.open(LocationDialogComponent, { width: '480px', data })
      .afterClosed()
      .subscribe(async (result: Location | undefined) => {
        if (!result) return;

        // Duplicate check
        if (this.locSvc.isDuplicate(result.city, result.area, result.id)) {
          await showError('Location not saved', `"${result.area}, ${result.city}" already exists.`);
          return;
        }

        try {
          await this.locSvc.upsert(result);
          await showSuccess(
            isEdit ? 'Location updated' : 'Location added',
            isEdit ? 'Location data updated successfully.' : 'Location data inserted successfully.'
          );
        } catch (error) {
          await showError(
            isEdit ? 'Location not updated' : 'Location not added',
            error
          );
        }
      });
  }

  async onDelete(l: Location): Promise<void> {
    const confirmed = await confirmDelete(`Delete "${l.area}, ${l.city}"?`, 'This location will be removed.');
    if (!confirmed) return;

    try {
      await this.locSvc.delete(l.id);
      await showSuccess('Location deleted', 'Location data deleted successfully.');
    } catch (error) {
      await showError('Location not deleted', error);
    }
  }
}
