import { Component, Inject, OnInit }  from '@angular/core';
import { ReactiveFormsModule,
         FormBuilder, Validators }    from '@angular/forms';
import { MAT_DIALOG_DATA,
         MatDialogRef,
         MatDialogModule }            from '@angular/material/dialog';
import { MatInputModule }             from '@angular/material/input';
import { MatFormFieldModule }         from '@angular/material/form-field';
import { MatButtonModule }            from '@angular/material/button';
import { MatIconModule }              from '@angular/material/icon';
import { Location }                   from '../../core/models/location.model';
import { todayIso }                   from '../../shared/utils/color.util';

export interface LocationDialogData {
  location: Location | null;
}

@Component({
  selector: 'app-location-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatDialogModule,
    MatInputModule, MatFormFieldModule,
    MatButtonModule, MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit location' : 'Add location' }}</h2>

    <mat-dialog-content style="min-width:440px;padding-top:8px;">
      <form [formGroup]="form" style="display:flex;flex-direction:column;gap:4px;">

        <!-- Country & State — read-only, always India / Gujarat -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <mat-form-field appearance="outline">
            <mat-label>Country</mat-label>
            <input matInput value="India" disabled>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>State</mat-label>
            <input matInput value="Gujarat" disabled>
          </mat-form-field>
        </div>

        <!-- City & Area — editable -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <mat-form-field appearance="outline">
            <mat-label>City name *</mat-label>
            <input matInput formControlName="city" placeholder="e.g. Ahmedabad">
            <mat-error>Required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Area name *</mat-label>
            <input matInput formControlName="area" placeholder="e.g. Prahlad Nagar">
            <mat-error>Required</mat-error>
          </mat-form-field>
        </div>

      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" style="padding:12px 24px 20px;">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
})
export class LocationDialogComponent implements OnInit {
  form!: ReturnType<typeof this.buildForm>;

  get isEdit(): boolean { return !!this.data.location; }

  constructor(
    private fb:  FormBuilder,
    public  ref: MatDialogRef<LocationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: LocationDialogData,
  ) {}

  private buildForm() {
    return this.fb.nonNullable.group({
      city: ['', Validators.required],
      area: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.form = this.buildForm();
    if (this.data.location) {
      this.form.setValue({
        city: this.data.location.city,
        area: this.data.location.area ?? '',
      });
    }
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { city, area } = this.form.getRawValue();
    const result: Location = {
      id:         this.data.location?.id ?? Date.now().toString(),
      created_at: this.data.location?.created_at ?? todayIso(),
      country:    'India',
      state:      'Gujarat',
      city:       city.trim(),
      area:       area.trim(),
    };
    this.ref.close(result);
  }
}