import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SupabaseService } from '../../core/services/supabase.service';
import { showError, showSuccess } from '../../shared/utils/alert.util';

@Component({
  selector: 'app-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTooltipModule,
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private readonly sb = inject(SupabaseService);

  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly address = signal('');
  protected readonly linkedinUrl = signal('');
  protected readonly phone = signal('');

  protected readonly newPassword = signal('');
  protected readonly confirmPassword = signal('');
  protected readonly hideNew = signal(true);
  protected readonly hideConfirm = signal(true);
  protected readonly passwordMismatch = computed(
    () => !!this.confirmPassword() && this.newPassword() !== this.confirmPassword(),
  );

  protected readonly loaded = signal(false);
  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);

  async ngOnInit(): Promise<void> {
    await this.sb.ensureUserRole();
    const profile = this.sb.userProfile();
    if (!profile) return;
    this.firstName.set(profile.first_name);
    this.lastName.set(profile.last_name);
    this.email.set(profile.email);
    this.address.set(profile.address ?? '');
    this.linkedinUrl.set(profile.linkedin_url ?? '');
    this.phone.set(profile.phone ?? '');
    this.loaded.set(true);
  }

  protected async saveProfile(): Promise<void> {
    const userId = this.sb.userProfile()?.id;
    if (!userId) return;
    if (!this.firstName().trim() || !this.lastName().trim()) {
      await showError('Validation Error', 'First name and last name are required.');
      return;
    }

    this.savingProfile.set(true);
    try {
      const { data, error } = await this.sb.client
        .from('users')
        .update({
          first_name: this.firstName().trim(),
          last_name: this.lastName().trim(),
          address: this.address().trim(),
          linkedin_url: this.linkedinUrl().trim(),
          phone: this.phone().trim(),
        })
        .eq('id', userId)
        .select('id');
      if (error) throw error;
      if (!data.length)
        throw new Error(
          'Your profile record was not found, or you do not have permission to change it.',
        );

      await this.sb.loadUserRole();
      this.savingProfile.set(false);
      await showSuccess('Profile Updated', 'Your profile has been saved successfully.');
    } catch (error) {
      this.savingProfile.set(false);
      await showError('Update Failed', error);
    }
  }

  protected async changePassword(): Promise<void> {
    if (this.newPassword().length < 6) {
      await showError('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (this.newPassword() !== this.confirmPassword()) {
      await showError('Mismatch', 'Passwords do not match.');
      return;
    }

    this.savingPassword.set(true);
    try {
      const { error } = await this.sb.client.auth.updateUser({ password: this.newPassword() });
      if (error) throw error;

      this.newPassword.set('');
      this.confirmPassword.set('');
      this.savingPassword.set(false);
      await showSuccess('Password Changed', 'Your password has been updated successfully.');
    } catch (error) {
      this.savingPassword.set(false);
      await showError('Password Change Failed', error);
    }
  }
}
