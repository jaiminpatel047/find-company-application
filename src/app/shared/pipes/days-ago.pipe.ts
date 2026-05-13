import { Pipe, PipeTransform } from '@angular/core';
import { daysAgo }             from '../utils/color.util';

@Pipe({ name: 'daysAgo', standalone: true, pure: true })
export class DaysAgoPipe implements PipeTransform {
  transform(v: string): number { return daysAgo(v); }
}