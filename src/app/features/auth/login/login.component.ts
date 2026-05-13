import { Component, ChangeDetectorRef, inject } from '@angular/core';
import {ReactiveFormsModule,FormBuilder,Validators} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { SupabaseService } from '../../../core/services/supabase.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule,RouterLink,MatInputModule,MatFormFieldModule,MatButtonModule,MatIconModule,MatProgressSpinnerModule,MatCardModule,],
  templateUrl: './login.component.html',
})

export class LoginComponent {

  form: any;

  loading = false;
  error = '';
  hidePw = true;

  private readonly cd = inject(ChangeDetectorRef);

  constructor(
    private fb: FormBuilder,
    private sb: SupabaseService,
    private router: Router,
  ) {

    this.form = this.fb.nonNullable.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });

  }

async isAdmin(): Promise<boolean> {

  const { data: { user }} = await this.sb.client.auth.getUser();

  if (!user) return false;
  const { data, error } = await this.sb.client.from('admin_users').select('*').eq('user_id', user.id).single();

  return !!data;
}

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = '';
    this.cd.detectChanges();

    try {
      const { email, password } = this.form.getRawValue();
      const { error } = await this.sb.client.auth.signInWithPassword({ email, password });

      if (error) {
        throw new Error(error.message);
      }

      const admin = await this.isAdmin();

      if (!admin) {
        await this.sb.client.auth.signOut();
        throw new Error('Admin access only');
      }

      await Swal.fire({
        toast: true, 
        position: 'top-end', 
        icon: 'success', 
        title: 'Login Successful', 
        showConfirmButton: false, 
        timer: 2000
      });

      this.router.navigate(['/dashboard/companies']);

    } catch (err: any) {
      console.error('Login error:', err);
      await Swal.fire({
        icon: err.message === 'Admin access only' ? 'warning' : 'error',
        title: err.message === 'Admin access only' ? 'Access Denied' : 'Login Failed',
        text: err.message
      });
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }
}
