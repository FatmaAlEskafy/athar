import { Component, DestroyRef, HostListener, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { DcMobileFooter } from './design/gen/mobile-footer/mobile-footer';
import { DcMobileHeader } from './design/gen/mobile-header/mobile-header';
import { DcSiteFooter } from './design/gen/site-footer/site-footer';
import { DcSiteHeader } from './design/gen/site-header/site-header';

/** Header settings each page sets in its route data (from the design file of that page). */
interface HeaderData {
  active?: string;
  overlay?: boolean;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, DcSiteHeader, DcMobileHeader, DcSiteFooter, DcMobileFooter],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly header = signal<HeaderData>({});
  private readonly isHome = signal(false);
  /** Only the home page has an English version; every other page stays Arabic. */
  private readonly lang = signal<'ar' | 'en'>(readLang());

  protected readonly headerProps = computed(() => {
    const signedIn = this.auth.isLoggedIn();
    const authority = signedIn && this.auth.isAuthority();
    return {
      ...this.header(),
      signedIn,
      // An authority account goes to its review queue instead of «بلاغاتي».
      ctaHref: authority ? '/authority' : null,
      ctaLabel: authority ? 'بلاغات الجهة المختصة' : null,
      lang: this.isHome() ? this.lang() : 'ar',
      onLang: (l: 'ar' | 'en') => this.lang.set(l),
      onLogout: () => {
        this.auth.logout();
        void this.router.navigateByUrl('/');
      }
    };
  });

  protected readonly footerProps = computed(() => ({ lang: this.isHome() ? this.lang() : 'ar' }));

  constructor() {
    const sub = this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      let r = this.route.snapshot;
      while (r.firstChild) {
        r = r.firstChild;
      }
      this.header.set((r.data['header'] as HeaderData) ?? {});
      this.isHome.set(r.routeConfig?.path === '');
      // The design scales the 1280px desktop layout down on narrower screens; the header
      // re-measures on resize, so nudge it after each page change.
      setTimeout(() => window.dispatchEvent(new Event('resize')));
      window.dispatchEvent(new Event('athar-nav'));
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
    window.addEventListener('athar-lang', (e: Event) => {
      const l = (e as CustomEvent).detail;
      if (l === 'ar' || l === 'en') {
        this.lang.set(l);
      }
    });
  }

  /**
   * The design pages link with plain <a href="/missing"> and <a href="#section">.
   * Send those through the router (no full page reload) and scroll in-page anchors.
   */
  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = (event.target as Element | null)?.closest?.('a');
    const href = link?.getAttribute('href');
    if (!link || !href || link.hasAttribute('target') || link.hasAttribute('download')) {
      return;
    }
    if (href.startsWith('#')) {
      const el = href.length > 1 ? document.getElementById(decodeURIComponent(href.slice(1))) : null;
      if (el) {
        event.preventDefault();
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
      return;
    }
    if (href.startsWith('/') && !href.startsWith('//')) {
      event.preventDefault();
      void this.router.navigateByUrl(href);
    }
  }
}

function readLang(): 'ar' | 'en' {
  try {
    return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}
