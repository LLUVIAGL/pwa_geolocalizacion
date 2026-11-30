if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => console.log('[PWA] Service Worker activo'))
    .catch((err) => console.error('[PWA] Error registrando SW:', err));
}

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

const panelPlanB = document.getElementById('panel-plan-b');
const motivoPlanB = document.getElementById('motivo-plan-b');
const selectZona = document.getElementById('select-zona');
const btnConfirmarZona = document.getElementById('btn-confirmar-zona');

function refrescarBadgePermiso() {
  consultarEstadoPermisoGeo().then((estado) => {
    pillPermiso.textContent = `Permiso: ${estado}`;
  });
}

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
}

function activarPlanB(motivo) {
  panelResultado.hidden = true;
  panelPlanB.hidden = false;
  motivoPlanB.textContent = motivo;
}

btnIniciarFlujo.addEventListener('click', () => {
  consultarEstadoPermisoGeo().then((estado) => {
    if (estado === 'denied') {
      activarPlanB('El permiso de ubicación está bloqueado en tu navegador. Usa el Plan B manual:');
      return;
    }
    if (estado === 'granted') {
      ejecutarLocalizacion();
      return;
    }
    tarjetaPrepermiso.hidden = false;
  });
});

btnAutorizarGeo.addEventListener('click', () => {
  tarjetaPrepermiso.hidden = true;
  ejecutarLocalizacion();
});

btnRechazarPrepermiso.addEventListener('click', () => {
  tarjetaPrepermiso.hidden = true;
  activarPlanB('Elegiste no compartir tu ubicación. Selecciona tu zona manualmente:');
});

function ejecutarLocalizacion() {
  btnIniciarFlujo.disabled = true;
  btnIniciarFlujo.textContent = '⏳ Obteniendo coordenadas...';

  obtenerUbicacionActual()
    .then((ubicacion) => {
      mostrarUbicacionEnUI(ubicacion);
    })
    .catch((errorGeo) => {
      activarPlanB(`${errorGeo.mensaje} Puedes continuar seleccionando tu zona manualmente:`);
    })
    .finally(() => {
      btnIniciarFlujo.disabled = false;
      btnIniciarFlujo.textContent = '🧭 Obtener Mi Ubicación';
      refrescarBadgePermiso();
    });
}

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

refrescarBadgePermiso();
