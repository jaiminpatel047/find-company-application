import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { Location } from '../../core/models/location.model';
import { todayIso } from '../../shared/utils/date.util';

export interface LocationDialogData {
  location: Location | null;
}

@Component({
  selector: 'app-location-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit location' : 'Add location' }}</h2>

    <mat-dialog-content class="dialog-form-content">
      <form class="dialog-form" [formGroup]="form">
        <!-- Country & State — read-only, always India / Gujarat -->
        <div class="dialog-form-row">
          <mat-form-field appearance="outline">
            <mat-label>Country</mat-label>
            <input matInput value="India" disabled />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>State</mat-label>
            <input matInput value="Gujarat" disabled />
          </mat-form-field>
        </div>

        <!-- City & Area — editable -->
        <div class="dialog-form-row">
          <mat-form-field appearance="outline">
            <mat-label>City name *</mat-label>
            <input matInput formControlName="city" placeholder="e.g. Ahmedabad" />
            <mat-error>Required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Area name *</mat-label>
            <input matInput formControlName="area" placeholder="e.g. Prahlad Nagar" />
            <mat-error>Required</mat-error>
          </mat-form-field>
        </div>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions class="dialog-form-actions" align="end">
      <button type="button" mat-button mat-dialog-close>Cancel</button>
      <button type="button" mat-flat-button (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
})
export class LocationDialog {
  private readonly ref = inject<MatDialogRef<LocationDialog, Location>>(MatDialogRef);
  private readonly location = inject<LocationDialogData>(MAT_DIALOG_DATA).location;

  protected readonly isEdit = !!this.location;
  protected readonly form = inject(NonNullableFormBuilder).group({
    city: [this.location?.city ?? '', [Validators.required, Validators.pattern(/\S/)]],
    area: [this.location?.area ?? '', [Validators.required, Validators.pattern(/\S/)]],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { city, area } = this.form.getRawValue();
    this.ref.close({
      id: this.location?.id ?? Date.now().toString(),
      created_at: this.location?.created_at ?? todayIso(),
      country: 'India',
      state: 'Gujarat',
      city: city.trim(),
      area: area.trim(),
    });
  }
}
