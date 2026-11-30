import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { I18nService } from './services/i18n.service';
import { ThemeService } from './services/theme.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should switch languages between pt, en, and fr', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.setLanguage('pt');
    expect(i18n.content().nav.contact).toBe('Contato');

    i18n.setLanguage('en');
    expect(i18n.content().nav.contact).toBe('Contact');
    expect(i18n.currentPdfPath()).toBe('assets/cv/cv-en.pdf');

    i18n.setLanguage('fr');
    expect(i18n.content().nav.about).toBe('À propos');
    expect(i18n.currentPdfPath()).toBe('assets/cv/cv-fr.pdf');
  });

  it('should toggle between light and dark theme', () => {
    const theme = TestBed.inject(ThemeService);
    const initial = theme.theme();
    theme.toggleTheme();
    expect(theme.theme()).not.toBe(initial);
  });

  it('should provide localized Journey Game milestones and victory messages in PT, EN, and FR', () => {
    const i18n = TestBed.inject(I18nService);

    i18n.setLanguage('pt');
    expect(i18n.content().game.milestones.length).toBe(5);
    expect(i18n.content().game.victoryTitle).toBe('Você venceu!');
    expect(i18n.content().game.victorySubtitle).toBe('... mas a jornada continua');

    i18n.setLanguage('en');
    expect(i18n.content().game.victoryTitle).toBe('You won!');
    expect(i18n.content().game.victorySubtitle).toBe('... but the journey continues');

    i18n.setLanguage('fr');
    expect(i18n.content().game.victoryTitle).toBe('Vous avez gagné !');
    expect(i18n.content().game.victorySubtitle).toBe('... mais le voyage continue');
  });
});
