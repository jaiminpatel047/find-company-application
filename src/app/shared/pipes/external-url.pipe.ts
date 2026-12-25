import { Pipe, PipeTransform } from '@angular/core';
import { externalUrl } from '../utils/url.util';

@Pipe({ name: 'externalUrl' })
export class ExternalUrlPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return externalUrl(value);
  }
}
