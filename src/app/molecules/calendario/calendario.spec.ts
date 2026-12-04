import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Calendario } from './calendario';

describe('Calendario', () => {
  let component: Calendario;
  let fixture: ComponentFixture<Calendario>;

  function dia(numero: number): HTMLButtonElement {
    const host = fixture.nativeElement as HTMLElement;
    const botones = Array.from(host.querySelectorAll<HTMLButtonElement>('.dia:not(.otroMes)'));
    const boton = botones.find((b) => b.textContent?.trim() === String(numero));
    if (!boton) {
      throw new Error(`No se encontró el día ${numero} en el calendario`);
    }
    return boton;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Calendario],
    }).compileComponents();

    fixture = TestBed.createComponent(Calendario);
    component = fixture.componentInstance;
  });

  it('deshabilita los días fuera de [min, max] y habilita exactamente los límites', () => {
    fixture.componentRef.setInput('min', '2026-01-10');
    fixture.componentRef.setInput('max', '2026-01-20');
    component.elegirMes('0');
    component.elegirAnio('2026');
    fixture.detectChanges();

    expect(dia(9).disabled).toBeTrue();
    expect(dia(9).classList).toContain('deshabilitado');

    expect(dia(10).disabled).toBeFalse();
    expect(dia(10).classList).not.toContain('deshabilitado');

    expect(dia(20).disabled).toBeFalse();
    expect(dia(20).classList).not.toContain('deshabilitado');

    expect(dia(21).disabled).toBeTrue();
    expect(dia(21).classList).toContain('deshabilitado');
  });
});
