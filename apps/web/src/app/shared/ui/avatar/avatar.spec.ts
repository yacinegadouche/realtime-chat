import { TestBed } from '@angular/core/testing';
import { Avatar, initialsOf } from './avatar';

describe('initialsOf', () => {
  it.each([
    ['Sarah Chen', 'SC'],
    ['Léa Marie Martin', 'LM'],
    ['karim', 'KA'],
    ['  thomas   nguyen ', 'TN'],
    ['', ''],
  ])('turns "%s" into "%s"', (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });
});

describe('Avatar', () => {
  function render(name: string, status: 'online' | 'away' | 'offline' | null = null) {
    const fixture = TestBed.createComponent(Avatar);
    fixture.componentRef.setInput('name', name);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the initials and labels the image with the name', () => {
    const element = render('Sarah Chen');

    const image = element.querySelector('[role="img"]');
    expect(image?.textContent.trim()).toBe('SC');
    expect(image?.getAttribute('aria-label')).toBe('Sarah Chen');
  });

  it('announces the presence status', () => {
    const element = render('Sarah Chen', 'away');

    expect(element.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
      'Sarah Chen, Away',
    );
    expect(element.querySelector('.bg-away')).not.toBeNull();
  });

  it('hides the status dot when no status is given', () => {
    const element = render('Sarah Chen');

    expect(element.querySelector('.bg-brand, .bg-away, .bg-offline')).toBeNull();
  });
});
