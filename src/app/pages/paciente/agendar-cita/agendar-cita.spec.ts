import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { CitaService } from '../../../core/services/cita.service';
import { ConfiguracionAgendamientoService } from '../../../core/services/configuracion-agendamiento.service';
import { ProfesionalService } from '../../../core/services/profesional.service';
import { AgendarCita } from './agendar-cita';

describe('AgendarCita guide', () => {
  let fixture: ComponentFixture<AgendarCita>;
  let route: { queryParamMap: BehaviorSubject<ReturnType<typeof convertToParamMap>> };
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    route = {
      queryParamMap: new BehaviorSubject(convertToParamMap({ guia: 'cita' })),
    };
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [AgendarCita],
      providers: [
        { provide: ActivatedRoute, useValue: route },
        { provide: Router, useValue: router },
        { provide: AuthService, useValue: { sesion: () => null } },
        { provide: CitaService, useValue: {} },
        {
          provide: ConfiguracionAgendamientoService,
          useValue: { obtenerFechaMaxima: () => of(null) },
        },
        { provide: ProfesionalService, useValue: { listar: () => of([]) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AgendarCita);
    fixture.detectChanges();
  });

  it('resalta cada control de cita al avanzar por los pasos', () => {
    const host = fixture.nativeElement as HTMLElement;

    expect(host.textContent).toContain('Selecciona un especialista');
    expect(host.querySelector('#profesionalId.objetivoGuia')).not.toBeNull();

    (host.querySelector('.controlesGuia button:nth-child(2)') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Elige una fecha');
    expect(host.querySelector('.bloqueFecha.objetivoGuia')).not.toBeNull();
  });

  it('cierra la guía y elimina el parámetro de la URL', () => {
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('.cerrarGuia') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(host.querySelector('.guiaCita')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(
      [],
      jasmine.objectContaining({
        relativeTo: route,
        queryParams: { guia: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      }),
    );
  });
});
