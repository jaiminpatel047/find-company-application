import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule } from '@angular/material/paginator';
import { LocationService } from '../../core/services/location.service';
import { Location } from '../../core/models/location.model';
import { LocationDialog, LocationDialogData } from './location-dialog';
import { paginate } from '../../shared/utils/paginate.util';
import { confirmDelete, showError, showSuccess } from '../../shared/utils/alert.util';

@Component({
  selector: 'app-location-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    MatPaginatorModule,
  ],
  templateUrl: './location-list.html',
})
export class LocationList {
  private readonly dialog = inject(MatDialog);
  private readonly locSvc = inject(LocationService);

  protected readonly displayedColumns = ['city', 'area', 'state', 'country', 'actions'];

  protected readonly search = signal('');

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.locSvc
      .locations()
      .filter(
        (l) => l.city.toLowerCase().includes(query) || (l.area ?? '').toLowerCase().includes(query),
      )
      .sort((a, b) => a.city.localeCompare(b.city) || (a.area ?? '').localeCompare(b.area ?? ''));
  });

  protected readonly page = paginate(this.filtered, this.search);

  protected openDialog(location?: Location): void {
    const isEdit = !!location;
    const data: LocationDialogData = { location: location ?? null };
    this.dialog
      .open(LocationDialog, { width: '480px', data })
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
            isEdit ? 'Location data updated successfully.' : 'Location data inserted successfully.',
          );
        } catch (error) {
          await showError(isEdit ? 'Location not updated' : 'Location not added', error);
        }
      });
  }

  protected async deleteLocation(l: Location): Promise<void> {
    const confirmed = await confirmDelete(
      `Delete "${l.area}, ${l.city}"?`,
      'This location will be removed.',
    );
    if (!confirmed) return;

    try {
      await this.locSvc.delete(l.id);
      await showSuccess('Location deleted', 'Location data deleted successfully.');
    } catch (error) {
      await showError('Location not deleted', error);
    }
  }
}
