import { Company } from '../../core/models/company.model';
import { Technology } from '../../core/models/technology.model';

/** Company locations are stored as "Area, City" or just "City". */
export function splitLocation(location: string | null | undefined): { city: string; area: string } {
  const parts = locationParts(location);
  return { city: parts.at(-1) ?? '', area: parts.slice(0, -1).join(', ') };
}

export function matchesLocation(
  location: string | null | undefined,
  city: string,
  area = '',
): boolean {
  const parts = locationParts(location).map((part) => part.toLowerCase());
  const wantedArea = area.trim().toLowerCase();
  const cityOk = !city || parts.includes(city.trim().toLowerCase());
  const areaOk =
    !area || parts.includes(wantedArea) || parts.slice(0, -1).join(', ') === wantedArea;
  return cityOk && areaOk;
}

/** Older companies only have the `industry` name, newer ones have linked technology ids. */
export function usesTechnology(
  company: Pick<Company, 'industry' | 'tech_ids'> | undefined,
  tech: Technology | undefined,
): boolean {
  if (!company || !tech) return false;
  return (
    !!company.tech_ids?.includes(tech.id) ||
    company.industry?.toLowerCase() === tech.name.toLowerCase()
  );
}

function locationParts(location: string | null | undefined): string[] {
  return (location ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}
