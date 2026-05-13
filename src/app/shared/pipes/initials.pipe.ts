import { Pipe, PipeTransform } from '@angular/core';
import { initialsFromName }    from '../utils/color.util';

@Pipe({ name: 'initials', standalone: true, pure: true })
export class InitialsPipe implements PipeTransform {
  transform(v: string): string { return initialsFromName(v); }
}