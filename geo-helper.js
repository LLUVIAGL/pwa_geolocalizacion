// geo-helper.js - Módulo reutilizable para Geolocalización con Promesas puras

/**
 * Consulta el estado actual del permiso de ubicación ('granted', 'prompt', 'denied' o 'no-soportado')
 * @returns {Promise<string>}
 */
function consultarEstadoPermisoGeo() {
  if (!navigator.permissions || !navigator.permissions.query) {
    // Safari en versiones anteriores no expone permissions.query para geolocation
    return Promise.resolve('no-soportado');
  }

  return navigator.permissions.query({ name: 'geolocation' })
    .then((permiso) => permiso.state)
    .catch(() => 'no-soportado');
}

/**
 * Envuelve navigator.geolocation.getCurrentPosition en una Promesa reutilizable
 * @param {Object} opcionesPersonalizadas
 * @returns {Promise<Object>}
 */
function obtenerUbicacionActual(opcionesPersonalizadas) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject({
        codigo: 'NO_SOPORTADO',
        mensaje: 'Este navegador no soporta la API de Geolocalización.'
      });
      return;
    }

    const opciones = Object.assign({
      enableHighAccuracy: true,
      timeout: 8000,       // 8 segundos máximo para evitar esperas infinitas en laptops sin GPS
      maximumAge: 0        // No usar lecturas viejas en caché del sistema
    }, opcionesPersonalizadas);

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        const { latitude, longitude, accuracy } = posicion.coords;
        resolve({
          latitud: latitude,
          longitud: longitude,
          precisionMetros: accuracy,
          timestamp: posicion.timestamp,
          origen: 'GPS / Red del Dispositivo'
        });
      },
      (error) => {
        let tipoError = 'DESCONOCIDO';
        let mensajeUsuario = 'No se pudo obtener la ubicación.';

        if (error.code === error.PERMISSION_DENIED) {
          tipoError = 'PERMISSION_DENIED';
          mensajeUsuario = 'Permiso de ubicación denegado por el usuario o bloqueado en el navegador.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          tipoError = 'POSITION_UNAVAILABLE';
          mensajeUsuario = 'La información de ubicación no está disponible en este momento.';
        } else if (error.code === error.TIMEOUT) {
          tipoError = 'TIMEOUT';
          mensajeUsuario = 'Se agotó el tiempo de espera intentando triangular tu posición (común en equipos sin GPS).';
        }

        reject({
          codigo: tipoError,
          mensaje: mensajeUsuario
        });
      },
      opciones
    );
  });
}

/**
 * Evalúa el margen de error (coords.accuracy) para diagnosticar el hardware que respondió
 * @param {number} metros
 * @returns {Object}
 */
function diagnosticarPrecision(metros) {
  if (metros <= 35) {
    return {
      nivel: 'ALTA PRECISIÓN (Chip GPS Satelital)',
      clase: 'badge-alta',
      detalle: `Margen de error de ±${metros.toFixed(1)} m. Lectura obtenida mediante hardware GPS dedicado.`
    };
  }
  if (metros <= 250) {
    return {
      nivel: 'PRECISIÓN MEDIA (Triangulación Wi-Fi / Torres Celulares)',
      clase: 'badge-media',
      detalle: `Margen de error de ±${Math.round(metros)} m. Común en interiores o laptops conectadas a Wi-Fi.`
    };
  }
  return {
    nivel: 'BAJA PRECISIÓN (Aproximación por Dirección IP / Red)',
    clase: 'badge-baja',
    detalle: `Margen de error de ±${Math.round(metros)} m. El equipo carece de GPS activo y estima la zona por proveedor de internet.`
  };
}