import { Component, Inject, OnInit }  from '@angular/core';
import { ReactiveFormsModule,
         FormBuilder, Validators }    from '@angular/forms';
import { MAT_DIALOG_DATA,
         MatDialogRef,
         MatDialogModule }            from '@angular/material/dialog';
import { MatInputModule }             from '@angular/material/input';
import { MatFormFieldModule }         from '@angular/material/form-field';
import { MatSelectModule }            from '@angular/material/select';
import { MatButtonModule }            from '@angular/material/button';
import { MatIconModule }              from '@angular/material/icon';
import { Technology,
         TechCategory }                from '../../core/models/technology.model';
import { todayIso }                   from '../../shared/utils/color.util';

export interface TechDialogData {
  tech: Technology | null;
}

@Component({
  selector: 'app-technology-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatDialogModule,
    MatInputModule, MatFormFieldModule,
    MatSelectModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit technology' : 'Add technology' }}</h2>

    <mat-dialog-content style="min-width:480px;padding-top:8px;">
      <form [formGroup]="form" style="display:flex;flex-direction:column;gap:4px;">

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <mat-form-field appearance="outline">
            <mat-label>Technology name *</mat-label>
            <input matInput formControlName="name" placeholder="e.g. React">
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

    <mat-dialog-actions align="end" style="padding:12px 24px 20px;">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
})
export class TechnologyDialogComponent implements OnInit {
  readonly categories: TechCategory[]  = ['Language','Framework','Database','Tool','Cloud','Other'];

  form!: ReturnType<typeof this.buildForm>;

  get isEdit(): boolean { return !!this.data.tech; }

  constructor(
    private fb:  FormBuilder,
    public  ref: MatDialogRef<TechnologyDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TechDialogData,
  ) {}

  private buildForm() {
    return this.fb.nonNullable.group({
      name:        ['', Validators.required],
      category:    ['Language' as TechCategory, Validators.required],
    });
  }

  ngOnInit(): void {
    this.form = this.buildForm();
    if (this.data.tech) {
      const t = this.data.tech;
      this.form.setValue({
        name:        t.name,
        category:    t.category,
      });
    }
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const result: Technology = {
      id:          this.data.tech?.id ?? Date.now().toString(),
      created_at:  this.data.tech?.created_at ?? todayIso(),
      name:        v.name,
      category:    v.category,
    };
    this.ref.close(result);
  }
}