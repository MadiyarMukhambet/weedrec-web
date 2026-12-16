import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => document.documentElement.classList.remove('dark'));

  it('toggles the dark class on <html> and remembers the choice', () => {
    localStorage.setItem('weedrec.theme', 'light');
    const theme = TestBed.inject(ThemeService);

    theme.toggle();
    TestBed.tick(); // let the effect run

    expect(theme.dark()).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('weedrec.theme')).toBe('dark');
  });

  it('restores a saved dark theme', () => {
    localStorage.setItem('weedrec.theme', 'dark');
    expect(TestBed.inject(ThemeService).dark()).toBe(true);
  });
});
