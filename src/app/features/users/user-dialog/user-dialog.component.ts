import { Component, Inject } from '@angular/core';
import { CommonModule }      from '@angular/common';
import { FormsModule }       from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule }      from '@angular/material/button';
import { MatFormFieldModule }   from '@angular/material/form-field';
import { MatInputModule }       from '@angular/material/input';
import { MatIconModule }        from '@angular/material/icon';
import { MatSelectModule }      from '@angular/material/select';
import { MatDividerModule }     from '@angular/material/divider';
import { MatCheckboxModule }    from '@angular/material/checkbox';
import { UserProfile }          from '../../../core/models/user-profile.model';

export interface UserDialogData {
  user: UserProfile | null;
}

@Component({
  selector: 'app-user-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatIconModule, MatSelectModule, MatDividerModule, MatCheckboxModule
  ],
  templateUrl: './user-dialog.component.html',
  styleUrl:    './user-dialog.component.scss',
})
export class UserDialogComponent {

  firstName   = '';
  lastName    = '';
  email       = '';
  address     = '';
  linkedinUrl = '';
  role        = 'user';
  password    = '';
  autoGenPassword = false;

  readonly roles = ['user', 'admin'];

  get isEdit(): boolean { return !!this.data.user; }

  constructor(
    public dialogRef: MatDialogRef<UserDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: UserDialogData,
  ) {
    if (data.user) {
      this.firstName   = data.user.first_name;
      this.lastName    = data.user.last_name;
      this.email       = data.user.email;
      this.address     = data.user.address   ?? '';
      this.linkedinUrl = data.user.linkedin_url ?? '';
      this.role        = data.user.role;
    }
  }

  generatePassword(): void {
    if (this.autoGenPassword) {
      this.password = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8).toUpperCase() + '!';
    } else {
      this.password = '';
    }
  }

  save(): void {
    if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim()) return;
    if (!this.isEdit && !this.password.trim()) return;

    const result: UserProfile & { password?: string } = {
      ...(this.data.user?.id         ? { id: this.data.user.id }                 : { id: crypto.randomUUID() }),
      ...(this.data.user?.created_at ? { created_at: this.data.user.created_at } : {}),
      first_name:   this.firstName.trim(),
      last_name:    this.lastName.trim(),
      email:        this.email.trim(),
      address:      this.address.trim() || undefined,
      linkedin_url: this.linkedinUrl.trim() || undefined,
      role:         this.role,
    };

    if (!this.isEdit) {
      result.password = this.password.trim();
    }

    this.dialogRef.close(result);
  }
}
