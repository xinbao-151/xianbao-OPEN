const { ipcMain, session } = require('electron');

function serialize(cookie) {
  if (!cookie) return null;
  return {
    name: cookie.name,
    value: cookie.value,
    domain: cookie.domain,
    hostOnly: cookie.hostOnly,
    path: cookie.path,
    secure: cookie.secure,
    httpOnly: cookie.httpOnly,
    session: cookie.session,
    expirationDate: cookie.expirationDate,
    sameSite: cookie.sameSite,
  };
}

/**
 * The renderer runs with contextIsolation and no Node integration. The reused
 * Listen 1 providers need to read/write provider cookies (netease anti-abuse
 * cookies, bilibili buvid3, kuwo csrf token), so expose the Electron session
 * cookie jar through a narrow IPC surface.
 */
function registerCookieHandlers(defaultSession = session.defaultSession) {
  ipcMain.handle('l1:cookies-get', async (_event, url, name) => {
    try {
      const query = { url };
      if (name) query.name = name;
      const cookies = await defaultSession.cookies.get(query);
      return serialize(cookies[0]);
    } catch (error) {
      console.warn('[listen-lite] cookies.get failed', error);
      return null;
    }
  });

  ipcMain.handle('l1:cookies-set', async (_event, cookie) => {
    try {
      const details = {
        url: cookie.url,
        name: cookie.name,
        value: cookie.value,
        path: cookie.path || '/',
        secure: Boolean(cookie.secure),
        httpOnly: Boolean(cookie.httpOnly),
      };
      if (cookie.domain) details.domain = cookie.domain;
      if (typeof cookie.expirationDate === 'number') details.expirationDate = cookie.expirationDate;
      if (cookie.sameSite) details.sameSite = cookie.sameSite;
      // Chromium rejects SameSite=None unless the cookie is also Secure. The
      // reused providers ask for "no_restriction" on https domains, so upgrade
      // the flag instead of silently dropping the cookie.
      if (details.sameSite === 'no_restriction' && /^https:/i.test(cookie.url)) {
        details.secure = true;
      }
      await defaultSession.cookies.set(details);
      return true;
    } catch (error) {
      console.warn('[listen-lite] cookies.set failed', error);
      return false;
    }
  });

  ipcMain.handle('l1:cookies-remove', async (_event, url, name) => {
    try {
      await defaultSession.cookies.remove(url, name);
      return true;
    } catch (error) {
      console.warn('[listen-lite] cookies.remove failed', error);
      return false;
    }
  });
}

module.exports = { registerCookieHandlers };
