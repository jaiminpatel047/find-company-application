import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { TECH_CATEGORIES, TechCategory, Technology } from '../../core/models/technology.model';
import { todayIso } from '../../shared/utils/date.util';

export interface TechDialogData {
  tech: Technology | null;
}

@Component({
  selector: 'app-technology-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit technology' : 'Add technology' }}</h2>

    <mat-dialog-content class="dialog-form-content">
      <form class="dialog-form" [formGroup]="form">
        <div class="dialog-form-row">
          <mat-form-field appearance="outline">
            <mat-label>Technology name *</mat-label>
            <input matInput formControlName="name" placeholder="e.g. React" />
            <mat-error>Required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Category *</mat-label>
            <mat-select formControlName="category">
              @for (c of categories; track c) {
                <mat-option [value]="c">{{ c }}</mat-option>
              }
            </mat-select>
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
export class TechnologyDialog {
  private readonly ref = inject<MatDialogRef<TechnologyDialog, Technology>>(MatDialogRef);
  private readonly tech = inject<TechDialogData>(MAT_DIALOG_DATA).tech;

  protected readonly categories = TECH_CATEGORIES;
  protected readonly isEdit = !!this.tech;
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: [this.tech?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    category: [this.tech?.category ?? ('Language' as TechCategory), Validators.required],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, category } = this.form.getRawValue();
    this.ref.close({
      id: this.tech?.id ?? Date.now().toString(),
      created_at: this.tech?.created_at ?? todayIso(),
      name: name.trim(),
      category,
    });
  }
}
