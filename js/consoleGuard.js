/**
 * === GUARDIA DE CONSOLA PARA PRODUCCIÓN (PORTAL ARVIC) ===
 * - En desarrollo local (localhost / 127.0.0.1): mantiene todos los logs activos normalmente.
 * - En producción: oculta los logs en DevTools por defecto y muestra un aviso anti Self-XSS.
 * - Diagnóstico bajo demanda en producción (solo para la pestaña actual):
 *     • Abrir con ?arvic_debug=1  (desactivar con ?arvic_debug=0 o cerrando la pestaña)
 *     • O ejecutar en consola: window.__arvicDebug.enable() / .disable() / .dump()
 */
(function initArvicConsoleGuard() {
  if (typeof window === 'undefined' || typeof console === 'undefined') return;
  if (window.__arvicConsoleGuardLoaded) return;
  window.__arvicConsoleGuardLoaded = true;

  const DEBUG_SESSION_KEY = 'arvic_debug_mode';
  const MAX_BUFFER = 80;

  const hostname = (window.location && window.location.hostname) || '';
  const isLocalDev =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '' ||
    /^192\.168\.\d+\.\d+$/.test(hostname) ||
    /^10\.\d+\.\d+\.\d+$/.test(hostname);

  // Leer bandera opcional ?arvic_debug=1 / ?arvic_debug=0 y limpiar URL
  try {
    const url = new URL(window.location.href);
    const debugParam = url.searchParams.get('arvic_debug');
    if (debugParam === '1' || debugParam === 'true') {
      sessionStorage.setItem(DEBUG_SESSION_KEY, '1');
      url.searchParams.delete('arvic_debug');
      window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
    } else if (debugParam === '0' || debugParam === 'false') {
      sessionStorage.removeItem(DEBUG_SESSION_KEY);
      url.searchParams.delete('arvic_debug');
      window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
    }
  } catch (e) {}

  let debugEnabled = isLocalDev;
  try {
    if (!debugEnabled && sessionStorage.getItem(DEBUG_SESSION_KEY) === '1') {
      debugEnabled = true;
    }
  } catch (e) {}

  const methodsToGuard = [
    'log',
    'info',
    'debug',
    'warn',
    'error',
    'table',
    'dir',
    'group',
    'groupCollapsed',
    'groupEnd',
    'trace'
  ];

  const nativeConsole = {};
  methodsToGuard.forEach((method) => {
    if (typeof console[method] === 'function') {
      nativeConsole[method] = console[method].bind(console);
    }
  });

  const errorBuffer = [];
  function pushBuffer(level, args) {
    try {
      const summary = Array.from(args)
        .map((item) => {
          if (item instanceof Error) return `${item.name}: ${item.message}`;
          if (typeof item === 'string') return item;
          try {
            return JSON.stringify(item);
          } catch (_) {
            return String(item);
          }
        })
        .join(' ')
        .slice(0, 500);
      errorBuffer.push({
        time: new Date().toISOString(),
        level,
        message: summary
      });
      if (errorBuffer.length > MAX_BUFFER) {
        errorBuffer.shift();
      }
    } catch (_) {}
  }

  const noop = function () {};

  function showSelfXssBanner() {
    if (!nativeConsole.log) return;
    try {
      nativeConsole.log(
        '%c¡DETENTE!',
        'color: #dc2626; font-size: 36px; font-weight: 800; text-shadow: 0 1px 0 #000;'
      );
      nativeConsole.log(
        '%cEsta función del navegador está pensada solo para desarrolladores.\nSi alguien te pidió copiar y pegar código aquí, podría ser una estafa para acceder a tu cuenta de Portal ARVIC.',
        'color: #1e293b; font-size: 14px; font-weight: 600; line-height: 1.5;'
      );
    } catch (_) {}
  }

  function applySilence() {
    methodsToGuard.forEach((method) => {
      if (method === 'error' || method === 'warn') {
        console[method] = function () {
          pushBuffer(method, arguments);
        };
      } else {
        console[method] = noop;
      }
    });
  }

  function restoreNative() {
    methodsToGuard.forEach((method) => {
      if (nativeConsole[method]) {
        console[method] = nativeConsole[method];
      }
    });
  }

  if (!debugEnabled) {
    showSelfXssBanner();
    applySilence();
  }

  const api = {
    enable: function () {
      debugEnabled = true;
      try {
        sessionStorage.setItem(DEBUG_SESSION_KEY, '1');
      } catch (_) {}
      restoreNative();
      if (nativeConsole.info) {
        nativeConsole.info('🛠️ [Portal ARVIC] Modo diagnóstico activado para esta pestaña. Recarga para ver logs iniciales.');
      }
      return true;
    },
    disable: function () {
      debugEnabled = false;
      try {
        sessionStorage.removeItem(DEBUG_SESSION_KEY);
      } catch (_) {}
      if (nativeConsole.info) {
        nativeConsole.info('🔒 [Portal ARVIC] Modo diagnóstico desactivado. Consola protegida.');
      }
      applySilence();
      return true;
    },
    status: function () {
      const info = {
        environment: isLocalDev ? 'development' : 'production',
        debugEnabled,
        bufferedEvents: errorBuffer.length
      };
      if (nativeConsole.log) nativeConsole.log(info);
      return info;
    },
    dump: function () {
      if (nativeConsole.table && errorBuffer.length > 0) {
        nativeConsole.table(errorBuffer);
      } else if (nativeConsole.log) {
        nativeConsole.log(errorBuffer.length ? errorBuffer : 'Sin advertencias/errores capturados en búfer.');
      }
      return errorBuffer.slice();
    }
  };

  try {
    Object.defineProperty(window, '__arvicDebug', {
      value: Object.freeze(api),
      writable: false,
      enumerable: false,
      configurable: false
    });
  } catch (_) {
    window.__arvicDebug = api;
  }
})();
