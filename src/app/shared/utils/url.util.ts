/** Adds https:// when the scheme is missing, so the link does not resolve inside this site. */
export function externalUrl(url: string | null | undefined): string {
  const value = (url ?? '').trim();
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}
