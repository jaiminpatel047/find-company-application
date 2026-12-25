import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Company, HrContact } from '../../../core/models/company.model';
import { Technology } from '../../../core/models/technology.model';
import { Location } from '../../../core/models/location.model';
import { splitLocation } from '../../../shared/utils/company.util';
import { todayIso } from '../../../shared/utils/date.util';

export interface CompanyDialogData {
  company: Company | null;
  techs: Technology[];
  locations: Location[];
}

@Component({
  selector: 'app-company-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './company-dialog.html',
  styleUrl: './company-dialog.scss',
})
export class CompanyDialog {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly ref = inject<MatDialogRef<CompanyDialog, Company>>(MatDialogRef);
  protected readonly data = inject<CompanyDialogData>(MAT_DIALOG_DATA);

  private readonly company = this.data.company;
  private readonly savedLocation = splitLocation(this.company?.location);

  protected readonly isEdit = !!this.company;
  protected readonly cities = [...new Set(this.data.locations.map((l) => l.city))].sort();
  private readonly suggestedNames = new WeakMap<object, string>();
  protected areas = this.areasOf(this.savedLocation.city);

  protected readonly form = this.fb.group({
    name: [this.company?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    tech_ids: [this.company?.tech_ids ?? [], Validators.required],
    city: [this.savedLocation.city, Validators.required],
    area: [this.savedLocation.area],
    website: [this.company?.website ?? '', [Validators.required, Validators.pattern(/\S/)]],
    linkedin_url: [this.company?.linkedin_url ?? ''],
    address: [this.company?.address ?? ''],
    notes: [this.company?.notes ?? ''],
    hrs: this.fb.array((this.company?.hrs ?? []).map((hr) => this.hrGroup(hr))),
  });

  protected get hrs() {
    return this.form.controls.hrs;
  }

  protected selectCity(city: string): void {
    this.form.controls.area.setValue('');
    this.areas = this.areasOf(city);
  }

  /** Picks the city and area when the typed address mentions a known one. */
  protected detectLocation(address: string): void {
    const text = address.toLowerCase();
    const city = this.cities.find((c) => text.includes(c.toLowerCase()));
    if (!city) return;

    if (this.form.controls.city.value !== city) {
      this.form.controls.city.setValue(city);
      this.selectCity(city);
    }
    const area = this.areas.find((a) => text.includes(a.toLowerCase()));
    if (area) this.form.controls.area.setValue(area);
  }

  protected addHr(): void {
    this.hrs.push(this.hrGroup());
  }

  protected removeHr(index: number): void {
    this.hrs.removeAt(index);
  }

  /** Suggests a name from the profile link, without replacing one that is already filled in. */
  protected suggestHrName(index: number): void {
    const group = this.hrs.at(index);
    const { name, linkedin_url } = group.controls;
    if (name.value && name.value !== this.suggestedNames.get(group)) return;
    const suggestion = nameFromLinkedInUrl(linkedin_url.value);
    if (!suggestion) return;
    name.setValue(suggestion);
    this.suggestedNames.set(group, suggestion);
  }

  protected save(): void {
    // The name rule depends on the other fields of the row, so check it again now
    this.hrs.controls.forEach(({ controls }) => controls.name.updateValueAndValidity());
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { city, area, hrs, name, website, tech_ids, ...rest } = this.form.getRawValue();
    this.ref.close({
      ...rest,
      id: this.company?.id ?? Date.now().toString(),
      created_at: this.company?.created_at ?? todayIso(),
      name: name.trim(),
      website: website.trim(),
      tech_ids,
      industry: this.data.techs.find((t) => t.id === tech_ids[0])?.name ?? '',
      location: area ? `${area}, ${city}` : city,
      hrs: hrs
        .filter((hr) => hr.name.trim())
        .map((hr) => ({ ...hr, name: hr.name.trim(), email: hr.email.trim() })),
      status: this.company?.status ?? 'pending',
      applied_at: this.company?.applied_at,
    });
  }

  private areasOf(city: string): string[] {
    return [
      ...new Set(
        this.data.locations
          .filter((l) => l.city === city)
          .map((l) => l.area)
          .filter(Boolean),
      ),
    ].sort();
  }

  private hrGroup(hr?: HrContact) {
    return this.fb.group({
      id: [hr?.id ?? ''],
      name: [hr?.name ?? '', nameRequiredWithDetails],
      email: [hr?.email ?? ''],
      phone: [hr?.phone ?? ''],
      role: [hr?.role ?? ''],
      linkedin_url: [hr?.linkedin_url ?? ''],
    });
  }
}

/** Empty rows are ignored on save; a row with any detail needs a name. */
function nameRequiredWithDetails(control: AbstractControl<string>): ValidationErrors | null {
  if (control.value.trim() || !control.parent) return null;
  const { email, phone, role, linkedin_url }: Partial<HrContact> = control.parent.value;
  return [email, phone, role, linkedin_url].some((value) => value?.trim())
    ? { required: true }
    : null;
}

export function nameFromLinkedInUrl(url: string): string {
  const slug = url.trim().match(/linkedin\.com\/in\/([^/?\s]+)/i)?.[1];
  if (!slug) return '';
  return slug
    .replace(/-\d+.*$/, '')
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
