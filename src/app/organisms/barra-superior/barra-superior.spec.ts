import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, SesionUsuario } from '../../core/services/auth.service';
import { RolUsuario } from '../../core/models/auth.model';
import { BarraSuperior } from './barra-superior';

class AuthServiceStub {
  readonly sesion = signal<SesionUsuario | null>(null);
  readonly estaAutenticado = computed(() => this.sesion() !== null);
  readonly rolActual = computed(() => this.sesion()?.rol ?? null);
  readonly logout = jasmine.createSpy('logout').and.resolveTo(undefined);

  tieneRol(...roles: RolUsuario[]): boolean {
    const rol = this.rolActual();
    return rol !== null && roles.includes(rol);
  }
}

describe('BarraSuperior', () => {
  let fixture: ComponentFixture<BarraSuperior>;
  let authService: AuthServiceStub;

  beforeEach(async () => {
    authService = new AuthServiceStub();

    await TestBed.configureTestingModule({
      imports: [BarraSuperior],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }],
    }).compileComponents();

    fixture = TestBed.createComponent(BarraSuperior);
    fixture.detectChanges();
  });

  it('abre el menú público y presenta sus destinos principales', () => {
    const host = fixture.nativeElement as HTMLElement;
    const botonMenu = host.querySelector('.btnHamburguesa') as HTMLButtonElement;

    expect(host.querySelector('.menuDesplegable')).toBeNull();
    botonMenu.click();
    fixture.detectChanges();

    expect(botonMenu.getAttribute('aria-expanded')).toBe('true');
    expect(host.textContent).toContain('Regístrate');
    expect(host.textContent).toContain('Agenda tu cita');
    expect(host.textContent).toContain('Iniciar sesión');
  });

  it('muestra la guía de inicio de sesión antes de solicitar una cita', () => {
    const host = fixture.nativeElement as HTMLElement;
    (host.querySelector('.btnAyuda') as HTMLButtonElement).click();
    fixture.detectChanges();
    (
      Array.from(host.querySelectorAll('.opcionAyuda')).find((button) =>
        button.textContent?.includes('Para sacar una cita'),
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(host.textContent).toContain('Para reservar necesitas una cuenta de paciente');
    expect(host.querySelector('a[href="/registro"]')?.textContent).toContain('Registrarme');
    expect(host.querySelector('a[href="/login"]')?.textContent).toContain('Iniciar sesión');
  });

  it('permite pedir una cita por WhatsApp y usa el mismo contacto de la clínica', () => {
    const host = fixture.nativeElement as HTMLElement;
    (host.querySelector('.btnAyuda') as HTMLButtonElement).click();
    fixture.detectChanges();
    (
      Array.from(host.querySelectorAll('.opcionAyuda')).find((button) =>
        button.textContent?.includes('Sacar cita por WhatsApp'),
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Escríbenos por WhatsApp para solicitar una cita');

    const citaWhatsapp = host.querySelector(
      'a[href="https://wa.me/573005702055"]',
    ) as HTMLAnchorElement;
    expect(citaWhatsapp.textContent).toContain('Solicitar cita por WhatsApp');
    expect(citaWhatsapp.target).toBe('_blank');
    (host.querySelector('.volverAyuda') as HTMLButtonElement).click();
    fixture.detectChanges();
    (
      Array.from(host.querySelectorAll('.opcionAyuda')).find((button) =>
        button.textContent?.includes('contactar'),
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    const whatsapp = host.querySelector(
      'a[href="https://wa.me/573005702055"]',
    ) as HTMLAnchorElement;
    expect(whatsapp.textContent).toContain('Abrir WhatsApp');
    expect(whatsapp.getAttribute('href')).toBe(citaWhatsapp.getAttribute('href'));
    expect(whatsapp.target).toBe('_blank');
    expect(whatsapp.rel).toContain('noopener');
  });

  it('inicia la guía de agendamiento para un paciente autenticado', () => {
    authService.sesion.set({
      usuarioId: 7,
      login: 'paciente-prueba',
      nombreCompleto: 'Paciente de Prueba',
      rol: 'paciente',
    });
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navegar = spyOn(router, 'navigate').and.resolveTo(true);
    const host = fixture.nativeElement as HTMLElement;
    (host.querySelector('.btnAyuda') as HTMLButtonElement).click();
    fixture.detectChanges();
    (
      Array.from(host.querySelectorAll('.opcionAyuda')).find((button) =>
        button.textContent?.includes('Para sacar una cita'),
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Te guiaremos por el formulario real de agendamiento');
    const agenda = host.querySelector('.tutorialDestacado') as HTMLAnchorElement;
    expect(agenda.textContent).toContain('Haz clic aquí');
    expect(agenda.getAttribute('href')).toContain('guia=cita');

    (host.querySelector('.accionPrincipal') as HTMLButtonElement).click();
    expect(navegar).toHaveBeenCalledWith(['/agendar-cita'], { queryParams: { guia: 'cita' } });
  });

  it('muestra opciones de paciente, filtra el menú y cierra sesión', () => {
    authService.sesion.set({
      usuarioId: 7,
      login: 'paciente-prueba',
      nombreCompleto: 'Paciente de Prueba',
      rol: 'paciente',
    });
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance.inicioSegunRol).toBe('/agendar-cita');
    expect(host.textContent).toContain('Agendar cita');
    expect(host.textContent).toContain('Mis citas');
    expect(host.textContent).not.toContain('Configurar agenda');

    const buscador = host.querySelector('input[type="search"]') as HTMLInputElement;
    buscador.value = 'mis citas';
    buscador.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.textContent).toContain('Mis citas');
    expect(host.textContent).not.toContain('Agendar cita');

    (host.querySelector('[aria-label="Cerrar sesión"]') as HTMLButtonElement).click();
    expect(authService.logout).toHaveBeenCalled();
  });

  it('elige destinos iniciales y opciones de acuerdo con el rol operativo', () => {
    authService.sesion.set({
      usuarioId: 11,
      login: 'profesional-prueba',
      nombreCompleto: 'Profesional de Prueba',
      rol: 'profesional',
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.inicioSegunRol).toBe('/consulta-citas');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Historial de paciente');

    authService.sesion.set({
      usuarioId: 1,
      login: 'admin-prueba',
      nombreCompleto: 'Admin de Prueba',
      rol: 'administrador',
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.inicioSegunRol).toBe('/admin/configuracion-agenda');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Configurar agenda');
  });
});
