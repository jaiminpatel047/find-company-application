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
import { MatDatepickerModule }        from '@angular/material/datepicker';
import { MatNativeDateModule }        from '@angular/material/core';
import { Application, AppStatus }     from '../../../core/models/application.model';
import { Company }                    from '../../../core/models/company.model';
import { todayIso }                   from '../../../shared/utils/color.util';

export interface ApplicationDialogData {
  application: Application | null;
  companies:   Company[];
  /** Pre-select a company (from "Apply" button on company card) */
  preselectedCid?: string;
}

@Component({
  selector: 'app-application-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatDialogModule,
    MatInputModule, MatFormFieldModule,
    MatSelectModule, MatButtonModule, MatIconModule,
    MatDatepickerModule, MatNativeDateModule,
  ],
  templateUrl: './application-dialog.component.html',
})
export class ApplicationDialogComponent implements OnInit {
  form!: ReturnType<typeof this.buildForm>;

  readonly statuses: AppStatus[] = ['Applied', 'Interview', 'Offered', 'Rejected', 'Hired'];

  get isEdit(): boolean { return !!this.data.application; }

  /** HR contacts of the currently selected company */
  get hrOptions(): string[] {
    const cid = this.form?.get('cid')?.value;
    const company = this.data.companies.find(c => c.id === cid);
    return (company?.hrs ?? []).map(h => h.name);
  }

  constructor(
    private fb:  FormBuilder,
    public  ref: MatDialogRef<ApplicationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ApplicationDialogData,
  ) {}

  private buildForm() {
    return this.fb.nonNullable.group({
      cid:    ['', Validators.required],
      pos:    ['', Validators.required],
      date:   [todayIso(), Validators.required],
      status: ['Applied' as AppStatus],
      hr:     [''],
      url:    [''],
      notes:  [''],
    });
  }

  ngOnInit(): void {
    this.form = this.buildForm();

    const a = this.data.application;
    if (a) {
      // Edit mode — populate with existing values
      this.form.setValue({
        cid:    a.cid,
        pos:    a.pos,
        date:   a.date,
        status: a.status,
        hr:     a.hr    ?? '',
        url:    a.url   ?? '',
        notes:  a.notes ?? '',
      });
    } else if (this.data.preselectedCid) {
      // Pre-select company from "Apply" button
      this.form.patchValue({ cid: this.data.preselectedCid });
    }
  }

  onCompanyChange(): void {
    // Reset HR when company changes
    this.form.patchValue({ hr: '' });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const result: Application = {
      id:         this.data.application?.id ?? Date.now().toString(),
      created_at: this.data.application?.created_at ?? todayIso(),
      cid:    v.cid,
      pos:    v.pos,
      date:   v.date,
      status: v.status,
      hr:     v.hr,
      url:    v.url,
      notes:  v.notes,
    };
    this.ref.close(result);
  }
}