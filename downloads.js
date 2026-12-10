// Fills the download buttons from downloads.json published next to this page, so a click saves
// the installer directly instead of opening GitHub. Regenerate downloads.json for every release
// (version + each installer's file name and SHA-256); no other edit to this page is needed.
(function () {
  'use strict';

  var DATA = 'downloads.json';
  var RELEASES = 'https://github.com/rc0900989-rgb/hertzsync/releases/latest';
  var ASSET = 'https://github.com/rc0900989-rgb/hertzsync/releases/download/v';
  var COMMANDS = {
    windows: 'certutil -hashfile {file} SHA256',
    mac: 'shasum -a 256 {file}'
  };
  var SHA = /^[a-f0-9]{64}$/i;
  var VERSION = /^(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)$/;

  function setText(selector, value) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = value;
  }

  function fileName(value) {
    return typeof value === 'string' && /^[A-Za-z0-9._ -]+$/.test(value) ? value : '';
  }

  function showFallback() {
    setText('[data-download-version]', 'Latest release');
    setText('[data-download-sha]', 'see the release page for SHA-256');
    var links = document.querySelectorAll('[data-download]');
    for (var i = 0; i < links.length; i++) links[i].href = RELEASES;
  }

  fetch(DATA, { cache: 'no-store' })
    .then(function (response) {
      if (!response.ok) throw new Error('downloads HTTP ' + response.status);
      return response.json();
    })
    .then(function (data) {
      if (!data || !VERSION.test(data.version || '')) throw new Error('downloads.json has no version');
      ['windows', 'mac'].forEach(function (name) {
        var entry = data[name];
        var file = entry && fileName(entry.file);
        if (!file || !SHA.test(entry.sha256 || '')) return;
        var link = document.querySelector('[data-download="' + name + '"]');
        if (link) link.href = ASSET + data.version + '/' + encodeURIComponent(file);
        setText('[data-download-version="' + name + '"]', 'Version ' + data.version);
        setText('[data-download-sha="' + name + '"]', entry.sha256.toLowerCase());
        setText('[data-hash-command="' + name + '"]', COMMANDS[name].replace('{file}', file));
      });
    })
    .catch(showFallback);
})();
