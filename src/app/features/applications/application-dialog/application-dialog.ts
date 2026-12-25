import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { APP_STATUSES, AppStatus, Application } from '../../../core/models/application.model';
import { Company } from '../../../core/models/company.model';
import { toDateInput, todayIso } from '../../../shared/utils/date.util';

export interface ApplicationDialogData {
  application: Application | null;
  companies: Company[];
}

@Component({
  selector: 'app-application-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './application-dialog.html',
})
export class ApplicationDialog {
  private readonly ref = inject<MatDialogRef<ApplicationDialog, Application>>(MatDialogRef);
  protected readonly data = inject<ApplicationDialogData>(MAT_DIALOG_DATA);

  protected readonly statuses = APP_STATUSES;
  protected readonly isEdit = !!this.data.application;

  private readonly application = this.data.application;
  protected readonly form = inject(NonNullableFormBuilder).group({
    cid: [this.application?.cid ?? '', Validators.required],
    pos: [this.application?.pos ?? '', [Validators.required, Validators.pattern(/\S/)]],
    date: [this.application ? toDateInput(this.application.date) : todayIso(), Validators.required],
    status: [this.application?.status ?? ('Applied' as AppStatus)],
    hr: [this.application?.hr ?? ''],
    url: [this.application?.url ?? ''],
    notes: [this.application?.notes ?? ''],
  });

  protected hrOptions: string[] = this.hrNames(this.form.controls.cid.value);

  protected loadHrOptions(cid: string): void {
    this.form.controls.hr.setValue('');
    this.hrOptions = this.hrNames(cid);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.ref.close({
      ...value,
      pos: value.pos.trim(),
      id: this.application?.id ?? Date.now().toString(),
      created_at: this.application?.created_at ?? todayIso(),
    });
  }

  private hrNames(cid: string): string[] {
    const company = this.data.companies.find((c) => c.id === cid);
    return [...new Set((company?.hrs ?? []).map((hr) => hr.name).filter(Boolean))];
  }
}
