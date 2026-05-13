import { Component, Inject, OnInit }  from '@angular/core';
import { ReactiveFormsModule,
         FormBuilder }                from '@angular/forms';
import { MAT_DIALOG_DATA,
         MatDialogRef,
         MatDialogModule }            from '@angular/material/dialog';
import { MatInputModule }             from '@angular/material/input';
import { MatFormFieldModule }         from '@angular/material/form-field';
import { MatSelectModule }            from '@angular/material/select';
import { MatButtonModule }            from '@angular/material/button';
import { Application, AppStatus }     from '../../../core/models/application.model';

export interface StatusUpdateDialogData {
  application: Application;
}

@Component({
  selector: 'app-status-update-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatDialogModule,
    MatInputModule, MatFormFieldModule,
    MatSelectModule, MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Update status</h2>

    <mat-dialog-content style="min-width:340px;padding-top:8px;">
      <form [formGroup]="form" style="display:flex;flex-direction:column;gap:4px;">

        <mat-form-field appearance="outline">
          <mat-label>Status</mat-label>
          <mat-select formControlName="status">
            @for (s of statuses; track s) {
              <mat-option [value]="s">{{ s }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Note (optional)</mat-label>
          <textarea matInput formControlName="note" rows="3"
                    placeholder="Add context…"></textarea>
        </mat-form-field>

      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" style="padding:12px 24px 20px;">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button (click)="save()">Update</button>
    </mat-dialog-actions>
  `,
})
export class StatusUpdateDialogComponent implements OnInit {
  form!: ReturnType<typeof this.buildForm>;

  readonly statuses: AppStatus[] = ['Applied', 'Interview', 'Offered', 'Rejected', 'Hired'];

  constructor(
    private fb:  FormBuilder,
    public  ref: MatDialogRef<StatusUpdateDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: StatusUpdateDialogData,
  ) {}

  private buildForm() {
    return this.fb.nonNullable.group({
      status: ['Applied' as AppStatus],
      note:   [''],
    });
  }

  ngOnInit(): void {
    this.form = this.buildForm();
    this.form.patchValue({ status: this.data.application.status });
  }

  save(): void {
    const { status, note } = this.form.getRawValue();
    this.ref.close({ status, note });
  }
}