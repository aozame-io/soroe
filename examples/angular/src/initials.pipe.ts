import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'initials', standalone: false })
export class InitialsPipe implements PipeTransform {
  transform(name: string): string {
    return name
      .split(/\s+/u)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }
}
