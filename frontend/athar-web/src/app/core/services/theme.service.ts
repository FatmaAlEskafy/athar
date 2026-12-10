import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'athar-theme';

/**
 * Light / dark mode for the whole site.
 *
 * The design system is built on CSS tokens, so switching themes is one attribute
 * on <html>: `data-theme="dark"` re-points the tokens and every .at- class
 * follows. The choice is remembered in localStorage, and a small inline script in
 * index.html applies it before the first paint so there is no flash of the wrong
 * theme on reload.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly current = signal<Theme>(readTheme());

  readonly theme = this.current.asReadonly();

  constructor() {
    applyTheme(this.current());
  }

  toggle(): void {
    this.set(this.current() === 'dark' ? 'light' : 'dark');
  }

  set(theme: Theme): void {
    this.current.set(theme);
    applyTheme(theme);

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Private mode or storage disabled: the theme still applies for this visit.
    }
  }
}

function applyTheme(theme: Theme): void {
  const root = document.documentElement;

  if (theme === 'dark') {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.removeAttribute('data-theme');
  }
}

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore and fall back to the light theme the site is designed in.
  }

  return 'light';
}
