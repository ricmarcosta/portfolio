import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import enContent from '../data/i18n/en.json';
import frContent from '../data/i18n/fr.json';
import ptContent from '../data/i18n/pt.json';
import { PROFILE_METADATA } from '../data/profile.data';
import { LanguageCode, PortfolioContent } from '../models/portfolio.model';

const STORAGE_KEY = 'portfolio_lang';

const TRANSLATIONS: Record<LanguageCode, PortfolioContent> = {
  pt: ptContent as PortfolioContent,
  en: enContent as PortfolioContent,
  fr: frContent as PortfolioContent,
};

@Injectable({
  providedIn: 'root',
})
export class I18nService {
  private readonly document = inject(DOCUMENT);
  private readonly titleService = inject(Title);

  readonly supportedLanguages: readonly { code: LanguageCode; label: string; nativeName: string }[] = [
    { code: 'pt', label: 'PT', nativeName: 'Português' },
    { code: 'en', label: 'EN', nativeName: 'English' },
    { code: 'fr', label: 'FR', nativeName: 'Français' },
  ];

  readonly currentLang = signal<LanguageCode>(this.detectInitialLanguage());
  readonly content = computed<PortfolioContent>(() => TRANSLATIONS[this.currentLang()]);
  readonly currentPdfPath = computed<string>(() => PROFILE_METADATA.cvPdfPaths[this.currentLang()]);
  readonly pdfAvailable = signal<boolean | null>(null);
  readonly pdfModalOpen = signal<boolean>(false);

  constructor() {
    effect(() => {
      const lang = this.currentLang();
      const data = this.content();

      this.document.documentElement.lang = lang;
      this.titleService.setTitle(data.meta.pageTitle);

      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Ignore storage restrictions
      }

      void this.checkPdfAvailability(PROFILE_METADATA.cvPdfPaths[lang]);
    });
  }

  setLanguage(lang: LanguageCode): void {
    if (lang !== this.currentLang()) {
      this.currentLang.set(lang);
    }
  }

  openCurrentCvPdf(): void {
    const path = this.currentPdfPath();
    if (this.pdfAvailable() === true) {
      window.open(path, '_blank', 'noopener,noreferrer');
      return;
    }

    this.pdfModalOpen.set(true);
  }

  closePdfModal(): void {
    this.pdfModalOpen.set(false);
  }

  private async checkPdfAvailability(path: string): Promise<void> {
    this.pdfAvailable.set(null);
    try {
      const response = await fetch(path, { method: 'HEAD' });
      const contentType = response.headers.get('content-type') ?? '';
      const isPdf = response.ok && contentType.toLowerCase().includes('application/pdf');
      this.pdfAvailable.set(isPdf);
    } catch {
      this.pdfAvailable.set(false);
    }
  }

  private detectInitialLanguage(): LanguageCode {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'pt' || stored === 'en' || stored === 'fr') {
        return stored;
      }
    } catch {
      // Ignore storage restrictions
    }

    const browserLang = (typeof navigator !== 'undefined' ? navigator.language : 'pt').toLowerCase();
    if (browserLang.startsWith('fr')) {
      return 'fr';
    }
    if (browserLang.startsWith('en')) {
      return 'en';
    }
    return 'pt';
  }
}
