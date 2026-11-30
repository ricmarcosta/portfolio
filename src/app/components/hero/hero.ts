import { Component, inject } from '@angular/core';
import { PROFILE_METADATA } from '../../data/profile.data';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-hero',
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class HeroComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly profile = PROFILE_METADATA;
}
