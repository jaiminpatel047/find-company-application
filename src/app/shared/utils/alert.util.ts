import Swal from 'sweetalert2';

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Please try again.';
}

export function showSuccess(title: string, text: string): Promise<unknown> {
  return Swal.fire({
    icon: 'success',
    title,
    text,
    timer: 1800,
    showConfirmButton: false,
  });
}

export function showError(title: string, error: unknown): Promise<unknown> {
  return Swal.fire({
    icon: 'error',
    title,
    text: errorMessage(error),
    confirmButtonText: 'OK',
  });
}

export async function confirmDelete(title: string, text: string): Promise<boolean> {
  const result = await Swal.fire({
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: 'Delete',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#d33',
  });

  return result.isConfirmed;
}
export async function confirmApply(companyName: string): Promise<boolean> {
  const result = await Swal.fire({
    icon: 'question',
    title: 'Apply for company?',
    text: `Do you want to mark "${companyName}" as applied?`,
    showCancelButton: true,
    confirmButtonText: 'Yes, Apply',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#2563EB',
  });

  return result.isConfirmed;
}
