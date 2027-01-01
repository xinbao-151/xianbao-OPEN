const MOBILE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 14_3 like Mac OS X) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30';

/**
 * Ported from Listen 1 desktop (MIT): some providers reject requests whose
 * Referer/Origin does not match the web player they impersonate.
 */
function hackRefererHeader(details) {
  let replaceReferer = true;
  let replaceOrigin = true;
  let addReferer = true;
  let addOrigin = true;
  let referer = '';
  let origin = '';
  let ua = '';

  const url = details.url;

  if (url.includes('://music.163.com/') || url.includes('://interface3.music.163.com/')) {
    referer = 'http://music.163.com/';
  }
  if (url.includes('.xiami.com/')) {
    addOrigin = false;
    replaceOrigin = false;
    referer = 'https://www.xiami.com/';
  }
  if (url.includes('c.y.qq.com/') || url.includes('u.y.qq.com/') || url.includes('y.qq.com/')) {
    referer = 'https://y.qq.com/';
    origin = 'https://y.qq.com';
  }
  if (url.includes('qqmusic.qq.com/') || url.includes('music.qq.com/') || url.includes('imgcache.qq.com/')) {
    referer = 'https://y.qq.com/';
  }
  if (url.includes('.kugou.com/')) {
    referer = 'https://www.kugou.com/';
    ua = MOBILE_UA;
  }
  if (url.includes('m.kugou.com/')) {
    ua = MOBILE_UA;
  }
  if (url.includes('.kuwo.cn/')) {
    referer = 'https://www.kuwo.cn/';
    origin = 'https://www.kuwo.cn';
  }
  if (url.includes('.bilibili.com/') || url.includes('.bilivideo.com/')) {
    referer = 'https://www.bilibili.com/';
    replaceOrigin = false;
    addOrigin = false;
  }
  if (url.includes('.bilivideo.cn')) {
    referer = 'https://www.bilibili.com/';
    origin = 'https://www.bilibili.com/';
    addReferer = true;
    addOrigin = true;
  }
  if (url.includes('.hdslb.com')) {
    referer = 'https://www.bilibili.com/';
    replaceOrigin = false;
    addOrigin = false;
  }
  if (url.includes('.taihe.com') || url.includes('music.91q.com')) {
    referer = 'https://music.taihe.com/';
  }
  if (url.includes('.migu.cn')) {
    referer = 'https://music.migu.cn/v3/music/player/audio?from=migu';
    replaceOrigin = false;
  }
  if (url.includes('m.music.migu.cn')) {
    referer = 'https://m.music.migu.cn/';
  }
  if (url.includes('app.c.nf.migu.cn') || url.includes('d.musicapp.migu.cn') || url.includes('app.u.nf.migu.cn')) {
    ua = MOBILE_UA;
    addOrigin = false;
    addReferer = false;
  }
  if (url.includes('jadeite.migu.cn')) {
    ua = 'okhttp/3.12.12';
    addOrigin = false;
    addReferer = false;
  }

  if (origin === '') origin = referer;

  let refererSet = false;
  let originSet = false;
  let uaSet = false;
  const headers = details.requestHeaders;

  for (const key of Object.keys(headers)) {
    const lower = key.toLowerCase();
    if (replaceReferer && lower === 'referer' && referer !== '') {
      headers[key] = referer;
      refererSet = true;
    }
    if (replaceOrigin && lower === 'origin' && origin !== '') {
      headers[key] = origin;
      originSet = true;
    }
    if (lower === 'user-agent' && ua !== '') {
      headers[key] = ua;
      uaSet = true;
    }
  }

  if (addReferer && !refererSet && referer !== '') headers.Referer = referer;
  if (addOrigin && !originSet && origin !== '') headers.Origin = origin;
  if (!uaSet && ua !== '') headers['User-Agent'] = ua;

  details.requestHeaders = headers;
}

const FILTER_URLS = [
  '*://music.163.com/*',
  '*://*.music.163.com/*',
  '*://*.xiami.com/*',
  '*://*.qq.com/*',
  '*://*.kugou.com/*',
  '*://*.kuwo.cn/*',
  '*://*.bilibili.com/*',
  '*://*.bilivideo.com/*',
  '*://*.bilivideo.cn/*',
  '*://*.hdslb.com/*',
  '*://*.migu.cn/*',
  '*://*.taihe.com/*',
  '*://music.91q.com/*',
];

function installRefererRewrite(session) {
  session.webRequest.onBeforeSendHeaders({ urls: FILTER_URLS }, (details, callback) => {
    try {
      hackRefererHeader(details);
    } catch (error) {
      console.warn('[listen-lite] referer rewrite failed', error);
    }
    callback({ cancel: false, requestHeaders: details.requestHeaders });
  });
}

module.exports = { installRefererRewrite, FILTER_URLS };
