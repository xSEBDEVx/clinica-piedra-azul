import { ComponentFixture, TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { CitaDTO } from '../../core/models/scheduling.model';
import { TablaCitas } from './tabla-citas';

registerLocaleData(localeEsCo);

describe('TablaCitas', () => {
  let fixture: ComponentFixture<TablaCitas>;

  const citas: CitaDTO[] = [
    {
      id: 1,
      pacienteId: 7,
      pacienteNombre: 'Ana Paciente',
      profesionalId: 12,
      profesionalNombre: 'Dra. Laura Profesional',
      fechaHora: '2026-09-20T09:00:00-05:00',
      estado: 'programada',
    },
    {
      id: 2,
      pacienteId: 8,
      pacienteNombre: 'Luis Paciente',
      profesionalId: 12,
      profesionalNombre: 'Dr. Carlos Profesional',
      fechaHora: '2026-09-21T10:30:00-05:00',
      estado: 'completada',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TablaCitas],
    }).compileComponents();

    fixture = TestBed.createComponent(TablaCitas);
    fixture.componentRef.setInput('citas', citas);
  });

  it('muestra las columnas configuradas, las citas y sus estados', () => {
    fixture.componentRef.setInput('columnas', ['fecha', 'paciente', 'profesional', 'estado']);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const encabezados = Array.from(host.querySelectorAll('th')).map((th) => th.textContent?.trim());
    const filas = host.querySelectorAll('tbody tr');

    expect(encabezados).toEqual(['Fecha', 'Paciente', 'Médico/Terapista', 'Estado']);
    expect(filas.length).toBe(2);
    expect(host.textContent).toContain('20/09/2026');
    expect(host.textContent).toContain('Ana Paciente');
    expect(host.textContent).toContain('Dra. Laura Profesional');
    expect(host.textContent).toContain('Programada');
    expect(host.textContent).toContain('Luis Paciente');
    expect(host.textContent).toContain('Completada');
  });

  it('usa todas las columnas cuando no se especifica una selección', () => {
    fixture.detectChanges();

    const encabezados = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('th'),
    ).map((th) => th.textContent?.trim());

    expect(encabezados).toEqual(['Fecha', 'Hora', 'Paciente', 'Médico/Terapista', 'Estado']);
  });
});
