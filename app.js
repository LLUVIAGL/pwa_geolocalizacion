// 1. Registro del Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => console.log('[PWA] Service Worker activo'))
    .catch((err) => console.error('[PWA] Error registrando SW:', err));
}

// Referencias al DOM
const pillPermiso = document.getElementById('estado-permiso');
const btnIniciarFlujo = document.getElementById('btn-iniciar-flujo');
const tarjetaPrepermiso = document.getElementById('tarjeta-prepermiso');
const btnAutorizarGeo = document.getElementById('btn-autorizar-geo');
const btnRechazarPrepermiso = document.getElementById('btn-rechazar-prepermiso');

const panelResultado = document.getElementById('panel-resultado');
const badgePrecision = document.getElementById('badge-precision');
const datoOrigen = document.getElementById('dato-origen');
const datoLat = document.getElementById('dato-lat');
const datoLng = document.getElementById('dato-lng');
const datoAcc = document.getElementById('dato-acc');
const enlaceMapa = document.getElementById('enlace-mapa');

const panelPlanB = document.getElementById('panel-plan-b');
const motivoPlanB = document.getElementById('motivo-plan-b');
const selectZona = document.getElementById('select-zona');
const btnConfirmarZona = document.getElementById('btn-confirmar-zona');

// Actualizar etiqueta visual del estado del permiso
function refrescarBadgePermiso() {
  consultarEstadoPermisoGeo().then((estado) => {
    pillPermiso.textContent = `Permiso: ${estado}`;
  });
}

// Muestra en pantalla las coordenadas obtenidas (ya sea por GPS/Red o por Plan B manual)
function mostrarUbicacionEnUI(ubicacion) {
  panelPlanB.hidden = true;
  panelResultado.hidden = false;

  datoOrigen.textContent = ubicacion.origen;
  datoLat.textContent = ubicacion.latitud.toFixed(6);
  datoLng.textContent = ubicacion.longitud.toFixed(6);

  if (ubicacion.precisionMetros !== null) {
    const diag = diagnosticarPrecision(ubicacion.precisionMetros);
    datoAcc.textContent = `±${ubicacion.precisionMetros.toFixed(1)} metros`;
    badgePrecision.className = `precision-box ${diag.clase}`;
    badgePrecision.innerHTML = `<strong>${diag.nivel}</strong><br>${diag.detalle}`;
  } else {
    datoAcc.textContent = 'No aplica (Selección manual)';
    badgePrecision.className = 'precision-box badge-media';
    badgePrecision.innerHTML = '<strong>UBICACIÓN MANUAL (Plan B)</strong><br>Coordenadas establecidas por elección directa del usuario.';
  }

  enlaceMapa.href = `https://www.openstreetmap.org/?mlat=${ubicacion.latitud}&mlon=${ubicacion.longitud}#map=16/${ubicacion.latitud}/${ubicacion.longitud}`;
}

// Activa el selector manual de zona si hay rechazo o falla técnica
function activarPlanB(motivo) {
  panelResultado.hidden = true;
  panelPlanB.hidden = false;
  motivoPlanB.textContent = motivo;
}

// Paso 1: Clic inicial del usuario -> Evaluar si ya hay permiso o mostrar Pre-Permiso
btnIniciarFlujo.addEventListener('click', () => {
  consultarEstadoPermisoGeo().then((estado) => {
    if (estado === 'denied') {
      // Si ya está bloqueado en el navegador, no perdemos tiempo y abrimos directo el Plan B
      activarPlanB('El permiso de ubicación está bloqueado en los ajustes de tu navegador. Usa el selector manual:');
      return;
    }
    if (estado === 'granted') {
      // Si el usuario ya había dado permiso antes, solicitamos coordenadas directo desde su clic
      ejecutarLocalizacion();
      return;
    }
    // Si es 'prompt' o 'no-soportado' (Safari/iOS), mostramos primero la tarjeta ética
    tarjetaPrepermiso.hidden = false;
  });
});

// Paso 2A: Usuario acepta en el Pre-Permiso -> Se dispara getCurrentPosition() directo desde el clic (compatible con iOS)
btnAutorizarGeo.addEventListener('click', () => {
  tarjetaPrepermiso.hidden = true;
  ejecutarLocalizacion();
});

// Paso 2B: Usuario prefiere no compartir GPS -> Se activa Plan B sin molestar con diálogo nativo
btnRechazarPrepermiso.addEventListener('click', () => {
  tarjetaPrepermiso.hidden = true;
  activarPlanB('Elegiste no compartir tu GPS. Selecciona tu zona manualmente:');
});

function ejecutarLocalizacion() {
  btnIniciarFlujo.disabled = true;
  btnIniciarFlujo.textContent = ' Triangularizando posición...';

  obtenerUbicacionActual({ enableHighAccuracy: true, timeout: 8000 })
    .then((ubicacion) => {
      mostrarUbicacionEnUI(ubicacion);
    })
    .catch((errorGeo) => {
      console.warn('[Geo] Fallo al obtener ubicación:', errorGeo);
      activarPlanB(`${errorGeo.mensaje} Puedes continuar seleccionando tu zona manualmente:`);
    })
    .finally(() => {
      btnIniciarFlujo.disabled = false;
      btnIniciarFlujo.textContent = ' Obtener Mi Ubicación';
      refrescarBadgePermiso();
    });
}

// Confirmación del Plan B manual
btnConfirmarZona.addEventListener('click', () => {
  if (!selectZona.value) {
    alert('Por favor selecciona una zona de la lista.');
    return;
  }
  const partes = selectZona.value.split(',');
  mostrarUbicacionEnUI({
    latitud: parseFloat(partes[0]),
    longitud: parseFloat(partes[1]),
    precisionMetros: null,
    origen: `Manual (${partes[2]})`
  });
});

// Inicializar badge al cargar
refrescarBadgePermiso();