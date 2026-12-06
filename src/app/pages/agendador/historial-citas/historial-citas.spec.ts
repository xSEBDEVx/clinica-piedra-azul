import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { CitaDTO, HistorialCitasPacienteDTO } from '../../../core/models/scheduling.model';
import { CitaService } from '../../../core/services/cita.service';
import { HistorialCitas } from './historial-citas';

describe('HistorialCitas', () => {
  let component: HistorialCitas;
  let fixture: ComponentFixture<HistorialCitas>;
  let citaService: jasmine.SpyObj<CitaService>;

  beforeEach(async () => {
    citaService = jasmine.createSpyObj<CitaService>('CitaService', ['consultarHistorialPorCedula']);

    await TestBed.configureTestingModule({
      imports: [HistorialCitas],
      providers: [{ provide: CitaService, useValue: citaService }],
    }).compileComponents();

    fixture = TestBed.createComponent(HistorialCitas);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function llenarCedula(cedula = '1234567890'): void {
    component.form.get('cedula')?.setValue(cedula);
  }

  function historialConCitas(citas: CitaDTO[]): HistorialCitasPacienteDTO {
    return {
      pacienteId: 7,
      pacienteNombre: 'Ana Paciente',
      cedulaIdentidad: '1234567890',
      citas,
    };
  }

  it('crea el componente', () => {
    expect(component).toBeTruthy();
  });

  it('no consulta con cédula inválida y marca el campo para mostrar validación', () => {
    component.buscar();
    fixture.detectChanges();

    expect(component.form.get('cedula')?.touched).toBeTrue();
    expect(citaService.consultarHistorialPorCedula).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Ingresa una cédula válida',
    );
  });

  it('consulta y presenta el historial junto con las citas del paciente', () => {
    const cita: CitaDTO = {
      id: 3,
      pacienteId: 7,
      pacienteNombre: 'Ana Paciente',
      profesionalId: 12,
      profesionalNombre: 'Dra. Laura Profesional',
      fechaHora: '2026-09-20T09:00:00-05:00',
      estado: 'programada',
    };
    citaService.consultarHistorialPorCedula.and.returnValue(of(historialConCitas([cita])));
    llenarCedula('1234567890');

    component.buscar();
    fixture.detectChanges();

    expect(citaService.consultarHistorialPorCedula).toHaveBeenCalledOnceWith('1234567890');
    expect(component.cargando()).toBeFalse();
    expect(component.consultaRealizada()).toBeTrue();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Ana Paciente');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Dra. Laura Profesional');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Programada');
  });

  it('informa cuando el paciente no tiene citas registradas', () => {
    citaService.consultarHistorialPorCedula.and.returnValue(of(historialConCitas([])));
    llenarCedula();

    component.buscar();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'El paciente aún no tiene citas registradas.',
    );
    expect(fixture.nativeElement.querySelector('app-tabla-citas')).toBeNull();
  });

  it('presenta el mensaje específico cuando el paciente no existe', () => {
    citaService.consultarHistorialPorCedula.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );
    llenarCedula();

    component.buscar();
    fixture.detectChanges();

    expect(component.errorMensaje()).toBe('No se encontró un paciente con la cédula ingresada.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No se encontró un paciente con la cédula ingresada.',
    );
    expect(component.cargando()).toBeFalse();
  });

  it('muestra el estado de permisos denegados', () => {
    citaService.consultarHistorialPorCedula.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );
    llenarCedula();

    component.buscar();

    expect(component.errorMensaje()).toBe(
      'No tienes permisos para consultar el historial de citas.',
    );
  });

  it('muestra el mensaje de validación devuelto por la API', () => {
    citaService.consultarHistorialPorCedula.and.returnValue(
      throwError(
        () => new HttpErrorResponse({ status: 400, error: { mensaje: 'Cédula inválida' } }),
      ),
    );
    llenarCedula();

    component.buscar();

    expect(component.errorMensaje()).toBe('Cédula inválida');
  });

  it('usa el mensaje genérico ante un error inesperado', () => {
    citaService.consultarHistorialPorCedula.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    llenarCedula();

    component.buscar();

    expect(component.errorMensaje()).toBe(
      'No fue posible consultar el historial. Intenta nuevamente.',
    );
  });
});
