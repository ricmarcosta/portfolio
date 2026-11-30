import { Component, inject, signal } from '@angular/core';
import { PROFILE_METADATA } from '../../data/profile.data';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-contact-section',
  templateUrl: './contact-section.html',
  styleUrl: './contact-section.scss',
})
export class ContactSectionComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly profile = PROFILE_METADATA;
  protected readonly copied = signal(false);

  protected async copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.profile.email);
      this.copied.set(true);
      window.setTimeout(() => this.copied.set(false), 2400);
    } catch {
      window.location.href = `mailto:${this.profile.email}`;
    }
  }
}
