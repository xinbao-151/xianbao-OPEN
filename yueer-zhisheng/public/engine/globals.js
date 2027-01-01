/* global cookieGet cookieSet cookieRemove */
/*
 * Listen Lite runtime shims for the reused Listen 1 engine.
 *
 * The upstream providers (js/provider/*.js) are framework-free classes, but a
 * few helpers come from lowebutil.js which assumes either a Chrome extension
 * (chrome.cookies) or Electron with @electron/remote. We never enable node
 * integration in the renderer, so the cookie helpers are re-implemented on top
 * of the preload bridge (session cookie jar in the main process).
 *
 * This file must load AFTER engine/lowebutil.js and BEFORE the providers.
 */

(function () {
  // Resolve lazily: the Android/web bridge is installed by the Vue entry point,
  // after this classic script has loaded.
  const getBridge = () => window.l1;

  function toChromeCookie(cookie) {
    if (!cookie) return null;
    return {
      name: cookie.name,
      value: cookie.value,
      domain: cookie.domain,
      path: cookie.path,
      secure: cookie.secure,
      httpOnly: cookie.httpOnly,
      expirationDate: cookie.expirationDate,
    };
  }

  // Upstream signature: cookieGet(request, callback(cookie|null))
  window.cookieGet = function (request, callback) {
    if (!getBridge() || !getBridge().cookies) {
      callback(null);
      return;
    }
    getBridge().cookies
      .get(request.url, request.name)
      .then((cookie) => callback(toChromeCookie(cookie)))
      .catch(() => callback(null));
  };

  // Upstream signature: cookieSet(cookie, callback(arg1, arg2))
  window.cookieSet = function (cookie, callback) {
    if (!getBridge() || !getBridge().cookies) {
      callback(null);
      return;
    }
    getBridge().cookies
      .set(cookie)
      .then((ok) => callback(ok ? null : 'cookie-set-failed', ok ? undefined : undefined))
      .catch((err) => callback(String(err)));
  };

  window.cookieRemove = function (cookie, callback) {
    if (!getBridge() || !getBridge().cookies) {
      callback(null);
      return;
    }
    getBridge().cookies
      .remove(cookie.url, cookie.name)
      .then(() => callback(null))
      .catch((err) => callback(String(err)));
  };

  // The engine reads these two keys when a track URL cannot be resolved. They
  // are the upstream defaults; the Settings screen keeps them in sync.
  try {
    if (localStorage.getItem('enable_auto_choose_source') === null) {
      localStorage.setItem('enable_auto_choose_source', 'true');
    }
    if (localStorage.getItem('auto_choose_source_list') === null) {
      localStorage.setItem('auto_choose_source_list', JSON.stringify(['kuwo', 'qq', 'migu']));
    }
    if (localStorage.getItem('playerlists') === null) {
      localStorage.setItem('playerlists', '[]');
    }
    if (localStorage.getItem('favoriteplayerlists') === null) {
      localStorage.setItem('favoriteplayerlists', '[]');
    }
  } catch (error) {
    // localStorage is always available in the renderer, but never let a shim
    // failure take the whole app down.
    console.warn('[listen-lite] settings bootstrap failed', error);
  }
})();
