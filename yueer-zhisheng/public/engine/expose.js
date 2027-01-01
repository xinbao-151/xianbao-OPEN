/* global MediaService myplaylist PROVIDERS getProviderNameByItemId getProviderByItemId getAllProviders */
/*
 * The engine is written as classic scripts, so its top-level bindings live in
 * the global lexical environment and are not exposed as window properties.
 * This file (loaded last) hands a single explicit handle to the Vue app.
 */
(function () {
  window.__L1_ENGINE__ = {
    MediaService,
    myplaylist,
    PROVIDERS,
    getProviderNameByItemId,
    getProviderByItemId,
    getAllProviders,
    ready: true,
  };
  window.dispatchEvent(new CustomEvent('l1-engine-ready'));
})();
