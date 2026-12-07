import { ComponentFixture, TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localeEsCO from '@angular/common/locales/es-CO';
import localeEsCOExtra from '@angular/common/locales/extra/es-CO';
import { of } from 'rxjs';
import { CitaDTO } from '../../../core/models/scheduling.model';
import { AuthService } from '../../../core/services/auth.service';
import { CitaService } from '../../../core/services/cita.service';
import { MisCitas } from './mis-citas';

describe('MisCitas', () => {
  let fixture: ComponentFixture<MisCitas>;
  let citaService: jasmine.SpyObj<CitaService>;

  beforeAll(() => registerLocaleData(localeEsCO, 'es-CO', localeEsCOExtra));

  beforeEach(async () => {
    citaService = jasmine.createSpyObj<CitaService>('CitaService', ['listarPorPaciente']);
    citaService.listarPorPaciente.and.returnValue(
      of([
        {
          id: 21,
          pacienteId: 7,
          profesionalId: 12,
          profesionalNombre: 'Dra. Laura Profesional',
          fechaHora: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
          estado: 'programada',
        } satisfies CitaDTO,
      ]),
    );

    await TestBed.configureTestingModule({
      imports: [MisCitas],
      providers: [
        { provide: CitaService, useValue: citaService },
        { provide: AuthService, useValue: { sesion: () => ({ usuarioId: 7 }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MisCitas);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('enfoca la justificación al seleccionar una cita para cancelar', async () => {
    const host = fixture.nativeElement as HTMLElement;
    const botonCancelar = host.querySelector('.btnCancelar') as HTMLButtonElement;

    botonCancelar.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const motivo = host.querySelector('#motivo') as HTMLTextAreaElement;
    expect(document.activeElement).toBe(motivo);
  });
});
