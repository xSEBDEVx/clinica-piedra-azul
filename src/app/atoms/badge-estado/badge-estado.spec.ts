import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeEstado } from './badge-estado';

describe('BadgeEstado', () => {
  let fixture: ComponentFixture<BadgeEstado>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BadgeEstado],
    }).compileComponents();

    fixture = TestBed.createComponent(BadgeEstado);
  });

  it('muestra la etiqueta y clase correspondientes a cada estado', () => {
    const estados = [
      { estado: 'programada', etiqueta: 'Programada', clase: 'badge-programada' },
      { estado: 'cancelada', etiqueta: 'Cancelada', clase: 'badge-cancelada' },
      { estado: 'completada', etiqueta: 'Completada', clase: 'badge-completada' },
    ] as const;

    for (const caso of estados) {
      fixture.componentRef.setInput('estado', caso.estado);
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector('span') as HTMLSpanElement;
      expect(badge.textContent?.trim()).toBe(caso.etiqueta);
      expect(badge.classList).toContain('badge');
      expect(badge.classList).toContain(caso.clase);
    }
  });

  it('muestra un guion y la clase base cuando no recibe estado', () => {
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('span') as HTMLSpanElement;
    expect(badge.textContent?.trim()).toBe('—');
    expect(badge.className).toBe('badge');
  });
});
