import { Component, inject, OnInit } from '@angular/core';
import { FormsModule }               from '@angular/forms';
import { CommonModule }              from '@angular/common';
import { MatTableModule }            from '@angular/material/table';
import { MatButtonModule }           from '@angular/material/button';
import { MatIconModule }             from '@angular/material/icon';
import { MatFormFieldModule }        from '@angular/material/form-field';
import { MatInputModule }            from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule }          from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatChipsModule }            from '@angular/material/chips';
import { UserService }               from '../../../core/services/user.service';
import { SupabaseService }           from '../../../core/services/supabase.service';
import { UserProfile }               from '../../../core/models/user-profile.model';
import { UserDialogComponent, UserDialogData } from '../user-dialog/user-dialog.component';
import { colorFromName, initialsFromName }      from '../../../shared/utils/color.util';
import { confirmDelete, showError, showSuccess } from '../../../shared/utils/alert.util';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatDialogModule, MatTooltipModule,
    MatPaginatorModule, MatChipsModule,
  ],
  templateUrl: './user-list.component.html',
  styleUrl:    './user-list.component.css',
})
export class UserListComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  readonly userSvc        = inject(UserService);
  readonly sb             = inject(SupabaseService);

  readonly color    = colorFromName;
  readonly initials = initialsFromName;

  readonly displayedColumns = ['name', 'email', 'address', 'linkedin', 'role', 'actions'];

  search    = '';
  pageIndex = 0;
  pageSize  = 9;

  loading = false;

  async ngOnInit(): Promise<void> {
    // If data is already pre-loaded by ShellComponent, show it immediately without skeleton
    if (this.userSvc.users().length === 0) {
      this.loading = true;
    }
    await this.userSvc.load();
    this.loading = false;
  }

  onSearch(val: string): void {
    this.search    = val;
    this.pageIndex = 0;
  }

  get filtered(): UserProfile[] {
    const q = this.search.toLowerCase().trim();
    if (!q) return this.userSvc.users();
    return this.userSvc.users().filter(u =>
      u.first_name.toLowerCase().includes(q) ||
      u.last_name.toLowerCase().includes(q)  ||
      u.email.toLowerCase().includes(q)      ||
      (u.address   ?? '').toLowerCase().includes(q) ||
      (u.role      ?? '').toLowerCase().includes(q)
    );
  }

  get pageSlice(): UserProfile[] {
    const s = this.pageIndex * this.pageSize;
    return this.filtered.slice(s, s + this.pageSize);
  }

  fullName(u: UserProfile): string {
    return `${u.first_name} ${u.last_name}`;
  }

  roleBadgeClass(role: string): string {
    if (role === 'admin')   return 'role-admin';
    if (role === 'manager') return 'role-manager';
    return 'role-user';
  }

  onPage(e: PageEvent): void { this.pageIndex = e.pageIndex; this.pageSize = e.pageSize; }

  openDialog(user?: UserProfile): void {
    const isEdit = !!user;
    const data: UserDialogData = { user: user ?? null };

    this.dialog.open(UserDialogComponent, {
      width: '600px',
      maxWidth: '96vw',
      data,
    })
    .afterClosed()
    .subscribe(async (result: UserProfile & { password?: string } | undefined) => {
      if (!result) return;
      try {
        if (!isEdit && result.password) {
          const { data, error } = await this.sb.adminCreateAuthUser(result.email, result.password);
          if (error) throw new Error(error.message);
          
          if (!data.user) {
            throw new Error('Email is already registered or sign-up failed.');
          }
          
          result.id = data.user.id;
        }

        const { password, ...profileData } = result;
        await this.userSvc.upsert(profileData as UserProfile);

        await showSuccess(
          isEdit ? 'User updated' : 'User added',
          isEdit ? 'User details updated successfully.' : 'New user created successfully.',
        );
      } catch (error) {
        await showError(isEdit ? 'Update failed' : 'Create failed', error);
      }
    });
  }

  async onDelete(u: UserProfile): Promise<void> {
    const confirmed = await confirmDelete(
      `Delete "${this.fullName(u)}"?`,
      'This user will be permanently removed.',
    );
    if (!confirmed) return;
    try {
      await this.userSvc.delete(u.id);
      await showSuccess('User deleted', 'User removed successfully.');
    } catch (error) {
      await showError('Delete failed', error);
    }
  }
}
