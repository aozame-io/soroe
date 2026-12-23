import { Inject, Injectable, InjectionToken } from '@angular/core';

/** The greeting word, provided app-wide (see the stories' `applicationConfig`). */
export const GREETING = new InjectionToken<string>('GREETING');

@Injectable({ providedIn: 'root' })
export class GreeterService {
  constructor(@Inject(GREETING) private readonly greeting: string) {}

  greet(name: string): string {
    return `${this.greeting}, ${name}!`;
  }
}
