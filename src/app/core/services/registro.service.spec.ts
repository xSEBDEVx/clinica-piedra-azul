import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RegistroService } from './registro.service';
import { environment } from '../../../environments/environment';
import { PacienteDTO, UsuarioDTO } from '../models/usuario.model';

describe('RegistroService', () => {
  let service: RegistroService;
  let httpMock: HttpTestingController;

  const urlRegistroPaciente = `${environment.apiUrl}/users/registro/paciente`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(RegistroService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('envía el registro del paciente a la API y completa sin devolver datos', () => {
    const usuario: UsuarioDTO = {
      nombreCompleto: 'Ana Pérez',
      login: 'ana',
      rol: 'paciente',
    };
    const paciente: PacienteDTO = {
      nombreCompleto: 'Ana Pérez',
      cedulaIdentidad: '123456789',
      telefono: '3001234567',
      email: 'ana@piedrazul.local',
      direccion: 'Calle 1 # 2-34',
    };
    const siguiente = jasmine.createSpy('siguiente');
    const error = jasmine.createSpy('error');

    service.registrarPaciente(usuario, paciente, 'Secreta123').subscribe({ next: siguiente, error });

    const peticion = httpMock.expectOne(urlRegistroPaciente);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      usuario: { ...usuario, password: 'Secreta123' },
      paciente,
    });

    peticion.flush({ id: 1, ...usuario });

    expect(siguiente).toHaveBeenCalledWith(undefined);
    expect(error).not.toHaveBeenCalled();
  });
});
