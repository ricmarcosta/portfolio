import { Component, inject, signal } from '@angular/core';
import { ContactSectionComponent } from '../../components/contact-section/contact-section';
import { EducationSectionComponent } from '../../components/education-section/education-section';
import { ExperienceSectionComponent } from '../../components/experience-section/experience-section';
import { HeroComponent } from '../../components/hero/hero';
import { JourneyGameModalComponent } from '../../components/journey-game-modal/journey-game-modal';
import { NavbarComponent } from '../../components/navbar/navbar';
import { PdfNoticeModalComponent } from '../../components/pdf-notice-modal/pdf-notice-modal';
import { ProjectsSectionComponent } from '../../components/projects-section/projects-section';
import { SkillsSectionComponent } from '../../components/skills-section/skills-section';
import { PROFILE_METADATA } from '../../data/profile.data';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-portfolio-page',
  imports: [
    NavbarComponent,
    HeroComponent,
    ExperienceSectionComponent,
    ProjectsSectionComponent,
    EducationSectionComponent,
    SkillsSectionComponent,
    ContactSectionComponent,
    PdfNoticeModalComponent,
    JourneyGameModalComponent,
  ],
  templateUrl: './portfolio-page.html',
  styleUrl: './portfolio-page.scss',
})
export class PortfolioPage {
  protected readonly i18n = inject(I18nService);
  protected readonly profile = PROFILE_METADATA;
  protected readonly currentYear = new Date().getFullYear();
  protected readonly gameOpen = signal(false);

  protected openGame(): void {
    this.gameOpen.set(true);
  }

  protected closeGame(): void {
    this.gameOpen.set(false);
  }
}
