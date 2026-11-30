export type LanguageCode = 'pt' | 'en' | 'fr';

export type ThemeMode = 'light' | 'dark';

export interface ProfileMetadata {
  readonly fullName: string;
  readonly shortName: string;
  readonly initials: string;
  readonly photoUrl: string;
  readonly email: string;
  readonly social: {
    readonly linkedin: string;
    readonly instagram: string;
    readonly github?: string;
  };
  readonly cvPdfPaths: Record<LanguageCode, string>;
}

export interface ExperienceItem {
  readonly id: string;
  readonly role: string;
  readonly company: string;
  readonly location: string;
  readonly period: string;
  readonly highlights: readonly string[];
  readonly tags: readonly string[];
}

export interface ProjectItem {
  readonly id: string;
  readonly title: string;
  readonly context: string;
  readonly category: string;
  readonly summary: string;
  readonly impact: string;
  readonly tags: readonly string[];
  readonly icon: 'hardware' | 'pipeline' | 'integration' | 'iot';
}

export interface EducationItem {
  readonly id: string;
  readonly institution: string;
  readonly degree: string;
  readonly location: string;
  readonly period: string;
  readonly current?: boolean;
  readonly details: readonly string[];
}

export interface SkillGroup {
  readonly id: string;
  readonly title: string;
  readonly items: readonly string[];
}

export interface SpokenLanguage {
  readonly name: string;
  readonly level: string;
  readonly percent: number;
}

export interface CertificationItem {
  readonly code: string;
  readonly name: string;
  readonly issuer: string;
}

export interface HighlightMetric {
  readonly value: string;
  readonly label: string;
}

export type MilestoneIconType = 'code' | 'cap' | 'briefcase' | 'database' | 'globe';

export interface GameMilestone {
  readonly id: string;
  readonly year: string;
  readonly title: string;
  readonly subtitle: string;
  readonly stageLabel: string;
  readonly icon: MilestoneIconType;
}

export interface JourneyGameContent {
  readonly title: string;
  readonly subtitle: string;
  readonly startPrompt: string;
  readonly controlsHint: string;
  readonly nextLabel: string;
  readonly collectedLabel: string;
  readonly initialStageLabel: string;
  readonly progressLabel: string;
  readonly gameOverTitle: string;
  readonly gameOverHint: string;
  readonly restart: string;
  readonly victoryTitle: string;
  readonly victorySubtitle: string;
  readonly playAgain: string;
  readonly close: string;
  readonly milestones: readonly GameMilestone[];
}

export interface PortfolioContent {
  readonly meta: {
    readonly pageTitle: string;
    readonly description: string;
    readonly langName: string;
  };
  readonly nav: {
    readonly about: string;
    readonly experience: string;
    readonly projects: string;
    readonly education: string;
    readonly skills: string;
    readonly contact: string;
    readonly viewCv: string;
    readonly toggleThemeLight: string;
    readonly toggleThemeDark: string;
    readonly openMenu: string;
    readonly closeMenu: string;
    readonly languageLabel: string;
  };
  readonly hero: {
    readonly badge: string;
    readonly greeting: string;
    readonly role: string;
    readonly subtitle: string;
    readonly locationTag: string;
    readonly degreeTag: string;
    readonly ctaPdf: string;
    readonly ctaContact: string;
    readonly photoAlt: string;
  };
  readonly about: {
    readonly eyebrow: string;
    readonly title: string;
    readonly paragraphs: readonly string[];
    readonly focusTitle: string;
    readonly focusAreas: readonly string[];
    readonly metrics: readonly HighlightMetric[];
  };
  readonly experience: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly items: readonly ExperienceItem[];
  };
  readonly projects: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly items: readonly ProjectItem[];
  };
  readonly education: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly currentBadge: string;
    readonly certificationsTitle: string;
    readonly languagesTitle: string;
    readonly items: readonly EducationItem[];
    readonly certifications: readonly CertificationItem[];
    readonly spokenLanguages: readonly SpokenLanguage[];
  };
  readonly skills: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly groups: readonly SkillGroup[];
  };
  readonly contact: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly emailLabel: string;
    readonly copyEmail: string;
    readonly copied: string;
    readonly sendEmail: string;
    readonly linkedinLabel: string;
    readonly instagramLabel: string;
    readonly githubLabel: string;
    readonly privacyNote: string;
  };
  readonly footer: {
    readonly roleSummary: string;
    readonly backToTop: string;
    readonly builtWith: string;
    readonly easterEggLabel: string;
  };
  readonly pdfModal: {
    readonly title: string;
    readonly description: string;
    readonly expectedPathLabel: string;
    readonly printFallback: string;
    readonly close: string;
  };
  readonly game: JourneyGameContent;
}
