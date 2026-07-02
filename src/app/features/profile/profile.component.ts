import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SupabaseService } from '../../core/services/supabase.service';
import { showError, showSuccess } from '../../shared/utils/alert.util';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule,
    MatCardModule, MatDividerModule, MatTooltipModule,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent implements OnInit {
  readonly sb = inject(SupabaseService);

  get userRole(): string { return this.sb.userRole(); }

  // Profile fields
  firstName   = '';
  lastName    = '';
  email       = '';
  address     = '';
  linkedinUrl = '';
  phone       = '';

  // Password fields
  newPassword     = '';
  confirmPassword = '';
  hideNew     = true;
  hideConfirm = true;

  savingProfile  = false;
  savingPassword = false;

  private userId = '';

  async ngOnInit(): Promise<void> {
    // Read from the cache first (instant)
    const cached = this.sb.userProfile();
    if (cached) {
      this.firstName = cached.first_name;
      this.lastName  = cached.last_name;
      this.email     = cached.email;
      this.phone     = cached.phone ?? '';
    }

    // Then fetch full profile from DB for address + linkedin
    const { data: authData } = await this.sb.client.auth.getUser();
    this.userId = authData.user?.id ?? '';
    if (this.userId) {
      const { data } = await this.sb.client.from('users').select('*').eq('id', this.userId).single();
      if (data) {
        this.firstName   = data.first_name  ?? '';
        this.lastName    = data.last_name   ?? '';
        this.email       = data.email       ?? '';
        this.address     = data.address     ?? '';
        this.linkedinUrl = data.linkedin_url ?? '';
        this.phone       = data.phone       ?? '';
      }
    }
  }

  get initials(): string {
    return ((this.firstName[0] ?? '') + (this.lastName[0] ?? '')).toUpperCase() || '??';
  }

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim() || 'Your Name';
  }

  async saveProfile(): Promise<void> {
    if (!this.firstName.trim() || !this.lastName.trim()) {
      await showError('Validation Error', 'First name and last name are required.');
      return;
    }

    this.savingProfile = true;
    try {
      const { error } = await this.sb.client.from('users').update({
        first_name:   this.firstName.trim(),
        last_name:    this.lastName.trim(),
        address:      this.address.trim(),
        linkedin_url: this.linkedinUrl.trim(),
        phone:        this.phone.trim(),
      }).eq('id', this.userId);

      if (error) throw error;

      // Update the singleton cache
      await this.sb.loadUserRole();
      this.savingProfile = false;

      await showSuccess('Profile Updated', 'Your profile has been saved successfully.');
    } catch (err) {
      this.savingProfile = false;
      await showError('Update Failed', err);
    } finally {
      this.savingProfile = false;
    }
  }

  async changePassword(): Promise<void> {
    if (this.newPassword.length < 6) {
      await showError('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      await showError('Mismatch', 'Passwords do not match.');
      return;
    }

    this.savingPassword = true;
    try {
      const { error } = await this.sb.client.auth.updateUser({ password: this.newPassword });
      if (error) throw error;

      this.newPassword     = '';
      this.confirmPassword = '';
      this.savingPassword = false;
      await showSuccess('Password Changed', 'Your password has been updated successfully.');
    } catch (err) {
      this.savingPassword = false;
      await showError('Password Change Failed', err);
    } finally {
      this.savingPassword = false;
    }
  }
}
