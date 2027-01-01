/* eslint-disable no-unused-vars */
/* global getParameterByName axios */

// Listen Lite provider: Audius (https://audius.co), public API v1.
class audius {
  static convert(item) {
    const artwork = item.artwork || {};
    const user = item.user || {};
    return {
      id: `autrack_${item.id}`,
      title: item.title || '未知曲目',
      artist: user.name || 'Audius',
      artist_id: `auartist_${user.id || ''}`,
      album: item.genre || 'Audius',
      album_id: '',
      source: 'audius',
      source_url: item.permalink ? `https://audius.co${item.permalink}` : `https://audius.co/tracks/${item.id}`,
      img_url: artwork['480x480'] || artwork['150x150'] || '',
      duration: item.duration,
    };
  }

  static search(url) {
    const keyword = getParameterByName('keywords', url);
    const curpage = parseInt(getParameterByName('curpage', url) || '1', 10);
    const searchType = getParameterByName('type', url);
    if (searchType === '1') {
      return {
        success: (fn) => fn({ result: [], total: 0, type: searchType }),
      };
    }
    const offset = (Math.max(1, curpage) - 1) * 20;
    const target_url =
      'https://api.audius.co/v1/tracks/search?app_name=ListenLite' +
      `&query=${encodeURIComponent(keyword)}&limit=20&offset=${offset}`;
    return {
      success: (fn) => {
        axios
          .get(target_url)
          .then((response) => {
            const data = (response.data && response.data.data) || [];
            const result = data
              .filter((item) => item && item.is_streamable !== false && item.id)
              .map((item) => this.convert(item));
            return fn({ result, total: result.length, type: searchType });
          })
          .catch(() =>
            fn({
              result: [],
              total: 0,
              type: searchType,
            })
          );
      },
    };
  }

  static bootstrap_track(track, success, failure) {
    const id = track.id.slice('autrack_'.length);
    if (!id) {
      failure({});
      return;
    }
    // The API endpoint redirects to a signed CDN URL and follows the current
    // signature automatically, so it can be handed straight to <audio>.
    success({
      url: `https://api.audius.co/v1/tracks/${id}/stream?app_name=ListenLite`,
      bitrate: '',
      platform: 'audius',
    });
  }

  // eslint-disable-next-line no-unused-vars
  static lyric(url) {
    return {
      success: (fn) => fn({ lyric: '' }),
    };
  }

  static get_playlist() {
    return {
      success: (fn) =>
        fn({
          info: { id: '', title: '', cover_img_url: '', source_url: '' },
          tracks: [],
        }),
    };
  }

  static show_playlist() {
    return {
      success: (fn) => fn({ result: [] }),
    };
  }

  static get_playlist_filters() {
    return {
      success: (fn) => fn({ recommend: [], all: [] }),
    };
  }

  static get_user() {
    return {
      success: (fn) => fn({ status: 'fail', data: {} }),
    };
  }

  static get_login_url() {
    return 'https://audius.co';
  }

  static logout() {}

  static parse_url() {
    return {
      success: (fn) => fn(undefined),
    };
  }
}
