import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule } from '@angular/material/paginator';
import { UserService } from '../../../core/services/user.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { UserProfile } from '../../../core/models/user-profile.model';
import { UserDialog, UserDialogData, UserDialogResult } from '../user-dialog/user-dialog';
import { ExternalUrlPipe } from '../../../shared/pipes/external-url.pipe';
import { colorFromName, initialsFromName } from '../../../shared/utils/color.util';
import { paginate } from '../../../shared/utils/paginate.util';
import { confirmDelete, showError, showSuccess } from '../../../shared/utils/alert.util';

@Component({
  selector: 'app-user-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    TitleCasePipe,
    ExternalUrlPipe,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    MatPaginatorModule,
  ],
  templateUrl: './user-list.html',
  styleUrl: './user-list.css',
})
export class UserList implements OnInit {
  private readonly dialog = inject(MatDialog);
  private readonly userSvc = inject(UserService);
  private readonly sb = inject(SupabaseService);

  protected readonly color = colorFromName;
  protected readonly initials = initialsFromName;
  protected readonly displayedColumns = ['name', 'email', 'address', 'linkedin', 'role', 'actions'];

  protected readonly search = signal('');
  protected readonly loading = signal(false);

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.userSvc
      .users()
      .filter((u) =>
        [this.fullName(u), u.email, u.address, u.role].some((value) =>
          (value ?? '').toLowerCase().includes(query),
        ),
      );
  });

  protected readonly page = paginate(this.filtered, this.search);

  async ngOnInit(): Promise<void> {
    // The shell usually has the users already; only show the skeleton when it does not
    this.loading.set(!this.userSvc.users().length);
    await this.userSvc.load();
    this.loading.set(false);
  }

  protected fullName(user: UserProfile): string {
    return `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim();
  }

  protected roleBadgeClass(role: string): string {
    if (role === 'admin') return 'role-admin';
    if (role === 'manager') return 'role-manager';
    return 'role-user';
  }

  protected openDialog(user?: UserProfile): void {
    const isEdit = !!user;
    const data: UserDialogData = { user: user ?? null };

    this.dialog
      .open(UserDialog, { width: '600px', maxWidth: '96vw', data })
      .afterClosed()
      .subscribe(async (result: UserDialogResult | undefined) => {
        if (!result) return;
        try {
          const id = user?.id ?? (await this.createLogin(result.profile.email, result.password));
          await this.userSvc.upsert({ ...result.profile, id });
          await showSuccess(
            isEdit ? 'User updated' : 'User added',
            isEdit ? 'User details updated successfully.' : 'New user created successfully.',
          );
        } catch (error) {
          await showError(isEdit ? 'Update failed' : 'Create failed', error);
        }
      });
  }

  protected async deleteUser(user: UserProfile): Promise<void> {
    const confirmed = await confirmDelete(
      `Delete "${this.fullName(user)}"?`,
      'This user will be permanently removed.',
    );
    if (!confirmed) return;
    try {
      await this.userSvc.delete(user.id);
      await showSuccess('User deleted', 'User removed successfully.');
    } catch (error) {
      await showError('Delete failed', error);
    }
  }

  private async createLogin(email: string, password: string): Promise<string> {
    const { data, error } = await this.sb.createAuthUser(email, password);
    if (error) throw error;
    // Supabase hides existing emails by returning a made-up user without identities
    if (!data.user || data.user.identities?.length === 0)
      throw new Error('This email is already registered.');
    return data.user.id;
  }
}
