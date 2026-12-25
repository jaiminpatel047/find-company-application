import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../../../core/services/supabase.service';
import { Logo } from '../../../shared/components/logo/logo';
import { errorMessage } from '../../../shared/utils/alert.util';
import { TILE_COLORS } from '../../../shared/utils/color.util';

const WALL_LETTERS = ['US', 'SC', 'SS', 'CL', 'NT', 'II', 'CS', 'SY', 'AM'];

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, Logo],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly sb = inject(SupabaseService);
  private readonly router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly hidePw = signal(true);

  protected readonly wall = WALL_LETTERS.map((text, index) => ({
    text,
    color: TILE_COLORS[(index * 2) % TILE_COLORS.length],
  }));

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected showErrors(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');
    try {
      const { error } = await this.sb.client.auth.signInWithPassword(this.form.getRawValue());
      if (error) throw error;
      await this.router.navigate(['/dashboard/companies']);
    } catch (error) {
      console.error('Login error:', error);
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
