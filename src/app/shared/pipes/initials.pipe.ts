import { Pipe, PipeTransform } from '@angular/core';
import { initialsFromName } from '../utils/color.util';

@Pipe({ name: 'initials' })
export class InitialsPipe implements PipeTransform {
  transform(value: string): string {
    return initialsFromName(value);
  }
}
