const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { after, before, test } = require('node:test');
const puppeteer = require('puppeteer');

if (process.env.PIEDRAZUL_UI_E2E_DISPOSABLE !== 'true') {
  throw new Error(
    'Las pruebas UI E2E están deshabilitadas. Configura PIEDRAZUL_UI_E2E_DISPOSABLE=true solo para un entorno de prueba desechable.',
  );
}

const urlAplicacion = new URL(process.env.PIEDRAZUL_UI_E2E_APP_URL ?? 'http://localhost:4200');
const hostsPermitidos = new Set(['localhost', '127.0.0.1']);
const hostsFuentesExternas = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);
const urlRegistro = 'http://localhost:8080/api/users/registro/paciente';

if (urlAplicacion.protocol !== 'http:' || !hostsPermitidos.has(urlAplicacion.hostname)) {
  throw new Error('Las pruebas UI E2E solo permiten el servidor local de desarrollo de Angular por HTTP.');
}

let navegador;

before(async () => {
  navegador = await puppeteer.launch({ headless: true });
});

after(async () => {
  await navegador?.close();
});

async function abrirPaginaLocal(ruta) {
  const pagina = await navegador.newPage();
  pagina.setDefaultTimeout(15_000);
  const origenesBloqueados = [];

  await pagina.setRequestInterception(true);
  pagina.on('request', (solicitud) => {
    const url = new URL(solicitud.url());
    if (
      ['http:', 'https:'].includes(url.protocol) &&
      !hostsPermitidos.has(url.hostname) &&
      !hostsFuentesExternas.has(url.hostname)
    ) {
      origenesBloqueados.push(url.origin);
      void solicitud.abort();
      return;
    }
    if (hostsFuentesExternas.has(url.hostname)) {
      void solicitud.abort();
      return;
    }
    void solicitud.continue();
  });

  await pagina.goto(new URL(ruta, urlAplicacion).href, { waitUntil: 'domcontentloaded' });
  return { pagina, origenesBloqueados };
}

async function hacerClicBotonPorTexto(pagina, selector, texto) {
  await pagina.waitForFunction(
    (selectorBoton, textoEsperado) =>
      [...document.querySelectorAll(selectorBoton)].some(
        (candidato) => candidato.textContent.trim() === textoEsperado,
      ),
    {},
    selector,
    texto,
  );
  const encontrado = await pagina.$$eval(
    selector,
    (botones, textoEsperado) => {
      const boton = botones.find((candidato) => candidato.textContent.trim() === textoEsperado);
      boton?.click();
      return Boolean(boton);
    },
    texto,
  );
  assert.equal(encontrado, true, `No se pudo encontrar el botón "${texto}"`);
}

test('el menú de ayuda guía a un visitante y enlaza al contacto acordado de WhatsApp', async () => {
  const { pagina, origenesBloqueados } = await abrirPaginaLocal('/');
  try {
    await pagina.waitForSelector('button.btnAyuda');
    await pagina.click('button.btnAyuda');
    await pagina.waitForSelector('.panelAyuda');

    const opciones = await pagina.$eval('.panelAyuda', (panel) => panel.innerText);
    assert.match(opciones, /Para sacar una cita/);
    assert.match(opciones, /Sacar cita por WhatsApp/);
    assert.match(opciones, /Para contactar a la clínica/);

    await hacerClicBotonPorTexto(pagina, 'button.opcionAyuda', 'Para sacar una cita');
    const guia = await pagina.$eval('.panelAyuda', (panel) => panel.innerText);
    assert.match(guia, /necesitas una cuenta de paciente e iniciar sesión/i);
    assert.equal(
      await pagina.$eval('a[href="/registro"]', (enlace) => enlace.textContent.trim()),
      'Registrarme',
    );
    assert.equal(
      await pagina.$eval('a[href="/login"]', (enlace) => enlace.textContent.trim()),
      'Iniciar sesión',
    );

    await pagina.click('.volverAyuda');
    await hacerClicBotonPorTexto(pagina, 'button.opcionAyuda', 'Sacar cita por WhatsApp');
    const urlWhatsApp = await pagina.$eval('.panelAyuda a.accionPrincipal', (enlace) =>
      enlace.getAttribute('href'),
    );
    assert.equal(urlWhatsApp, 'https://wa.me/573005702055');
    assert.deepEqual(origenesBloqueados, []);
  } finally {
    await pagina.close();
  }
});

test('el paciente puede registrarse a través de la interfaz contra la API local y Keycloak', async () => {
  const { pagina, origenesBloqueados } = await abrirPaginaLocal('/registro');
  try {
    const sufijo = randomUUID().replaceAll('-', '').slice(0, 16);
    const usuarioLogin = `ui-${sufijo}`;

    await pagina.waitForSelector('form');
    await pagina.locator('#nombreCompleto').fill('Paciente UI de Prueba');
    await pagina.locator('#cedulaIdentidad').fill(`9${sufijo}`);
    await pagina.locator('#email').fill(`${usuarioLogin}@example.invalid`);
    await pagina.locator('#telefono').fill('3005550100');
    await pagina.locator('#login').fill(usuarioLogin);
    await pagina.locator('#password').fill('UiTest123');

    const respuestaRegistro = pagina.waitForResponse(
      (respuesta) => respuesta.url() === urlRegistro && respuesta.request().method() === 'POST',
      { timeout: 30_000 },
    );
    await pagina.click('button[type="submit"]');

    const respuesta = await respuestaRegistro;
    assert.equal(
      respuesta.status(),
      201,
      'La API de registro debería crear el paciente de prueba',
    );
    await pagina.waitForFunction(() => document.body.innerText.includes('¡Cuenta creada con éxito!'));
    assert.match(
      await pagina.$eval('.confirmacion', (confirmacion) => confirmacion.innerText),
      /Ya puedes iniciar sesión para agendar tu cita/,
    );
    assert.deepEqual(origenesBloqueados, []);
  } finally {
    await pagina.close();
  }
});