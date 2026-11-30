import { Component, inject, signal } from '@angular/core';
import { PROFILE_METADATA } from '../../data/profile.data';
import { LanguageCode } from '../../models/portfolio.model';
import { I18nService } from '../../services/i18n.service';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class NavbarComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly theme = inject(ThemeService);
  protected readonly profile = PROFILE_METADATA;
  protected readonly menuOpen = signal(false);

  protected selectLanguage(lang: LanguageCode): void {
    this.i18n.setLanguage(lang);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected openCv(): void {
    this.closeMenu();
    this.i18n.openCurrentCvPdf();
  }
}
