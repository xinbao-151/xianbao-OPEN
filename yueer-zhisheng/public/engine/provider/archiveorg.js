/* eslint-disable no-unused-vars */
/* global getParameterByName axios */

// Listen Lite provider: Internet Archive audio collection.
class archiveorg {
  static convert(doc) {
    const creator = Array.isArray(doc.creator) ? doc.creator[0] : doc.creator;
    return {
      id: `iatrack_${doc.identifier}`,
      title: doc.title || doc.identifier,
      artist: creator || 'Internet Archive',
      artist_id: '',
      album: 'Internet Archive',
      album_id: '',
      source: 'archiveorg',
      source_url: `https://archive.org/details/${doc.identifier}`,
      img_url: `https://archive.org/services/img/${doc.identifier}`,
    };
  }

  static search(url) {
    const keyword = getParameterByName('keywords', url) || '';
    const curpage = parseInt(getParameterByName('curpage', url) || '1', 10);
    const searchType = getParameterByName('type', url);
    if (searchType === '1') {
      return {
        success: (fn) => fn({ result: [], total: 0, type: searchType }),
      };
    }

    const query = `title:(${keyword.replace(/[\\"]/g, ' ')}) AND mediatype:(audio)`;
    const params = new URLSearchParams({
      q: query,
      rows: '20',
      page: String(Math.max(1, curpage)),
      output: 'json',
    });
    params.append('fl[]', 'identifier');
    params.append('fl[]', 'title');
    params.append('fl[]', 'creator');
    params.append('sort[]', 'downloads desc');

    return {
      success: (fn) => {
        axios
          .get(`https://archive.org/advancedsearch.php?${params.toString()}`)
          .then((response) => {
            const body = (response.data && response.data.response) || {};
            const docs = body.docs || [];
            const result = docs
              .filter((doc) => doc && doc.identifier && doc.title)
              .map((doc) => this.convert(doc));
            fn({ result, total: body.numFound || result.length, type: searchType });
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
    const identifier = track.id.slice('iatrack_'.length);
    axios
      .get(`https://archive.org/metadata/${encodeURIComponent(identifier)}`)
      .then((response) => {
        const files = (response.data && response.data.files) || [];
        const audio = files.find((file) => /\.mp3$/i.test(file.name))
          || files.find((file) => /\.(m4a|ogg|flac)$/i.test(file.name));
        if (!audio) {
          failure({});
          return;
        }
        success({
          url: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(audio.name)}`,
          bitrate: '',
          platform: 'archiveorg',
        });
      })
      .catch(() => failure({}));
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
    return 'https://archive.org';
  }

  static logout() {}

  static parse_url() {
    return {
      success: (fn) => fn(undefined),
    };
  }
}
