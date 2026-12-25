import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { UserProfile } from '../../../core/models/user-profile.model';

export interface UserDialogData {
  user: UserProfile | null;
}

export interface UserDialogResult {
  profile: Omit<UserProfile, 'id'>;
  password: string;
}

const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

@Component({
  selector: 'app-user-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    TitleCasePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatSelectModule,
    MatDividerModule,
    MatCheckboxModule,
  ],
  templateUrl: './user-dialog.html',
  styleUrl: './user-dialog.scss',
})
export class UserDialog {
  private readonly user = inject<UserDialogData>(MAT_DIALOG_DATA).user;
  protected readonly dialogRef = inject<MatDialogRef<UserDialog, UserDialogResult>>(MatDialogRef);

  protected readonly roles = ['user', 'admin'];
  protected readonly isEdit = !!this.user;

  protected readonly firstName = signal(this.user?.first_name ?? '');
  protected readonly lastName = signal(this.user?.last_name ?? '');
  protected readonly email = signal(this.user?.email ?? '');
  protected readonly address = signal(this.user?.address ?? '');
  protected readonly linkedinUrl = signal(this.user?.linkedin_url ?? '');
  protected readonly role = signal(this.user?.role ?? 'user');
  protected readonly password = signal('');
  protected readonly autoGenPassword = signal(false);

  protected readonly isValid = computed(
    () =>
      !!(
        this.firstName().trim() &&
        this.lastName().trim() &&
        this.email().trim() &&
        (this.isEdit || this.password().trim())
      ),
  );

  protected toggleGeneratedPassword(enabled: boolean): void {
    this.autoGenPassword.set(enabled);
    this.password.set(enabled ? generatePassword() : '');
  }

  protected save(): void {
    if (!this.isValid()) return;

    this.dialogRef.close({
      profile: {
        ...(this.user?.created_at ? { created_at: this.user.created_at } : {}),
        first_name: this.firstName().trim(),
        last_name: this.lastName().trim(),
        email: this.email().trim(),
        address: this.address().trim(),
        linkedin_url: this.linkedinUrl().trim(),
        role: this.role(),
      },
      password: this.password().trim(),
    });
  }
}

function generatePassword(length = 16): string {
  const values = crypto.getRandomValues(new Uint32Array(length));
  return (
    Array.from(values, (value) => PASSWORD_CHARS[value % PASSWORD_CHARS.length]).join('') + '!'
  );
}
