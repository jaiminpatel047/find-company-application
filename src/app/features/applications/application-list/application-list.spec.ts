import Swal, { SweetAlertResult } from 'sweetalert2';
import { query, render, setupApp, textOf } from '../../../testing/setup';
import { ApplicationList } from './application-list';

async function renderBoard() {
  const { supabase } = await setupApp();
  const fixture = await render(ApplicationList);
  const column = (status: string) =>
    query<HTMLElement>(fixture, `[aria-label="${status} applications"]`).textContent;
  const choose = async (status: string) => {
    const select = query<HTMLSelectElement>(fixture, 'select');
    select.value = status;
    select.dispatchEvent(new Event('change'));
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  return { supabase, fixture, column, choose };
}

describe('ApplicationList', () => {
  it('shows applications in the column of their status', async () => {
    const { column } = await renderBoard();
    expect(column('Applied')).toContain('Engineer');
    expect(column('Hired')).not.toContain('Engineer');
  });

  it('saves a new status and moves the card', async () => {
    const { supabase, column, choose } = await renderBoard();
    await choose('Interview');
    expect(supabase.find('upsert', 'applications')?.payload).toMatchObject({ status: 'Interview' });
    expect(column('Interview')).toContain('Engineer');
    expect(column('Applied')).not.toContain('Engineer');
  });

  it('keeps the card and its status when saving fails', async () => {
    const { supabase, fixture, column, choose } = await renderBoard();
    supabase.failures.set('upsert applications', { message: 'offline' });
    const popup = vi.spyOn(Swal, 'fire').mockResolvedValue({} as SweetAlertResult);
    await choose('Hired');
    expect(column('Applied')).toContain('Engineer');
    expect(query<HTMLSelectElement>(fixture, 'select').value).toBe('Applied');
    expect(popup).toHaveBeenCalledOnce();
    popup.mockRestore();
  });

  it('does not let other users change the status', async () => {
    const { supabase, fixture } = await renderBoard();
    supabase.userRole.set('user');
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('Engineer');
    expect((fixture.nativeElement as HTMLElement).querySelector('select')).toBeNull();
  });
});
