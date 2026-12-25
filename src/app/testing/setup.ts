import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { ApplicationService } from '../core/services/application.service';
import { CompanyService } from '../core/services/company.service';
import { EmailTemplateService } from '../core/services/email-template.service';
import { HrService } from '../core/services/hr.service';
import { LocationService } from '../core/services/location.service';
import { SupabaseService } from '../core/services/supabase.service';
import { TechnologyService } from '../core/services/technology.service';
import { UserService } from '../core/services/user.service';
import { FakeSupabase } from './fake-supabase';
import { tables } from './fixtures';

const DATA_SERVICES = [
  CompanyService,
  ApplicationService,
  HrService,
  TechnologyService,
  LocationService,
  EmailTemplateService,
  UserService,
];

/** Provides an empty fake backend, for tests of a single service or guard. */
export function setupBackend(rows: FakeSupabase['tables'] = {}): FakeSupabase {
  const supabase = new FakeSupabase(rows);
  TestBed.configureTestingModule({ providers: [{ provide: SupabaseService, useValue: supabase }] });
  return supabase;
}

/** Provides the sample data already loaded, plus dialog data and a dialog reference. */
export async function setupApp(dialogData: unknown = {}) {
  const supabase = setupBackend({ ...tables });
  const close = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: MAT_DIALOG_DATA, useValue: dialogData },
      { provide: MatDialogRef, useValue: { close } },
    ],
  });
  await Promise.all(
    DATA_SERVICES.map((service) => TestBed.inject<{ load(): Promise<void> }>(service).load()),
  );
  return { supabase, close };
}

export async function render<T>(component: Type<T>): Promise<ComponentFixture<T>> {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  // ngOnInit loads data asynchronously; let it finish and render
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
  return fixture;
}

export function textOf(fixture: ComponentFixture<unknown>): string {
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}

export function query<E extends Element>(fixture: ComponentFixture<unknown>, selector: string): E {
  const element = (fixture.nativeElement as HTMLElement).querySelector<E>(selector);
  if (!element) throw new Error(`Nothing matches "${selector}"`);
  return element;
}

export function clickButton(fixture: ComponentFixture<unknown>, label: string): void {
  const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
  const button = buttons.find((b) => b.textContent?.trim() === label);
  if (!button) throw new Error(`No "${label}" button`);
  button.click();
}

export async function typeInto(
  fixture: ComponentFixture<unknown>,
  element: HTMLInputElement,
  value: string,
): Promise<void> {
  element.value = value;
  element.dispatchEvent(new Event('input'));
  await fixture.whenStable();
}
