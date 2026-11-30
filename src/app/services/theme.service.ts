import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { ThemeMode } from '../models/portfolio.model';

const STORAGE_KEY = 'portfolio_theme';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  readonly theme = signal<ThemeMode>(this.detectInitialTheme());

  constructor() {
    effect(() => {
      const mode = this.theme();
      this.document.documentElement.setAttribute('data-theme', mode);

      const metaTheme = this.document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', mode === 'dark' ? '#081419' : '#0F5264');
      }

      try {
        localStorage.setItem(STORAGE_KEY, mode);
      } catch {
        // Ignore storage restrictions
      }
    });
  }

  toggleTheme(): void {
    this.theme.update((current) => (current === 'light' ? 'dark' : 'light'));
  }

  private detectInitialTheme(): ThemeMode {
    const existing = this.document.documentElement.getAttribute('data-theme');
    if (existing === 'dark' || existing === 'light') {
      return existing;
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'dark' || stored === 'light') {
        return stored;
      }
    } catch {
      // Ignore storage restrictions
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }

    return 'light';
  }
}
