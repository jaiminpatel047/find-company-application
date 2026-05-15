import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Company } from '../../../core/models/company.model';
import { Technology } from '../../../core/models/technology.model';
import { Location } from '../../../core/models/location.model';
import { todayIso, colorFromName, initialsFromName } from '../../../shared/utils/color.util';

export interface CompanyDialogData {
  company: Company | null;
  techs: Technology[];
  locations: Location[];
  isViewOnly?: boolean;
}

@Component({
  selector: 'app-company-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatInputModule, MatFormFieldModule, MatSelectModule, MatButtonModule, MatIconModule],
  templateUrl: './company-dialog.component.html',
  styleUrl: './company-dialog.component.scss'
})
export class CompanyDialogComponent implements OnInit {
  form!: FormGroup;
  cities: string[] = [];
  areas: string[] = [];

  readonly color = colorFromName;
  readonly initials = initialsFromName;

  get isEdit(): boolean { return !!this.data.company; }
  get isViewOnly(): boolean { return !!this.data.isViewOnly; }
  get hrs(): FormArray { return this.form.get('hrs') as FormArray; }

  constructor(private fb: FormBuilder, public ref: MatDialogRef<CompanyDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: CompanyDialogData,) { }

  ngOnInit(): void {
    const c = this.data.company;
    const parts = (c?.location ?? '').split(',').map(s => s.trim());
    const city = parts.length >= 2 ? parts[parts.length - 1] : parts[0] ?? '';
    const area = parts.length >= 2 ? parts.slice(0, -1).join(', ') : '';

    this.form = this.fb.group({
      name: [c?.name ?? '', Validators.required],
      tech_ids: [c?.tech_ids ?? [], Validators.required],
      city: [city, Validators.required],
      area: [area],
      website: [c?.website ?? '', Validators.required],
      linkedin_url: [c?.linkedin_url ?? ''],
      address: [c?.address ?? ''],
      notes: [c?.notes ?? ''],
      hrs: this.fb.array((c?.hrs ?? []).map(h => this.hrGroup(h))),
    });

    if (this.isViewOnly) {
      this.form.disable();
    }

    this.cities = [...new Set(this.data.locations.map(l => l.city))].sort();
    this.refreshAreas(city);
  }

  refreshAreas(city: string): void {
    this.areas = [...new Set(
      this.data.locations.filter(l => l.city === city).map(l => l.area).filter(Boolean)
    )].sort();
  }

  onCityChange(city: string): void { this.form.get('area')?.setValue(''); this.refreshAreas(city); }

  onAddressInput(val: string): void {
    if (!val || this.isViewOnly) return;
    const lower = val.toLowerCase();

    // 1. Detect City
    const matchedCity = this.cities.find(c => lower.includes(c.toLowerCase()));
    if (matchedCity) {
      const currentCity = this.form.get('city')?.value;
      if (currentCity !== matchedCity) {
        this.form.get('city')?.setValue(matchedCity);
        this.refreshAreas(matchedCity);
      }

      // 2. Detect Area (searching within the newly refreshed areas for this city)
      const matchedArea = this.areas.find(a => lower.includes(a.toLowerCase()));
      if (matchedArea) {
        this.form.get('area')?.setValue(matchedArea);
      }
    }
  }

  techName(id: string): string {
    return this.data.techs.find(t => t.id === id)?.name || 'Unknown';
  }

  hrGroup(hr?: any): FormGroup {
    return this.fb.group({
      name: [hr?.name ?? ''],
      email: [hr?.email ?? ''],
      phone: [hr?.phone ?? ''],
      role: [hr?.role ?? ''],
      linkedin_url: [hr?.linkedin_url ?? ''],
    });
  }

  addHr(): void { this.hrs.push(this.hrGroup()); }

  removeHr(i: number): void { this.hrs.removeAt(i); }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    const { name, tech_ids, city, area, website, linkedin_url, address, notes, hrs } = this.form.getRawValue();

    // Derive primary industry from first tech for display
    const industry = this.data.techs.find(t => t.id === tech_ids[0])?.name || '';

    const result: Company = {
      id: this.data.company?.id ?? Date.now().toString(),
      created_at: this.data.company?.created_at ?? todayIso(),
      name, industry, tech_ids, website, linkedin_url, address, notes,
      location: area ? `${area}, ${city}` : city,
      hrs: hrs.filter((h: any) => h.name),
      status: this.data.company?.status ?? 'pending',
      applied_at: this.data.company?.applied_at,
    };

    this.ref.close(result);
  }

  onLinkedinUrlInput(index: number): void {
    const hrGroup = this.hrs.at(index) as FormGroup
    const linkedinUrl = hrGroup.get('linkedin_url')?.value || ''; console.log('LinkedIn URL:', linkedinUrl);
    const extractedName = this.extractNameFromLinkedInUrl(linkedinUrl);
    console.log('Extracted Name:', extractedName);
    if (extractedName) { hrGroup.get('name')?.setValue(extractedName); }
  }

  extractNameFromLinkedInUrl(url: string): string {
    if (!url) return '';
    url = url.trim(); console.log('Clean URL:', url);
    const match = url.match(/linkedin\.com\/in\/([^\/\?\s]+)/i); console.log('Match:', match); if (!match || !match[1]) { return ''; } let slug = match[1]; console.log('Slug:', slug);
    slug = slug.replace(/-\d+.*$/, '');
    slug = slug.replace(/-/g, ' ');
    return slug.split(' ').filter(Boolean).map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
  }
}