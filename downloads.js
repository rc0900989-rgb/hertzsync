// Fills the download buttons from the release's signed update manifest, so a new release never
// requires editing this page. The manifest is same-origin on the public release asset URL:
// https://github.com/<repo>/releases/latest/download/latest.json
(function () {
  'use strict';

  var MANIFEST = 'https://github.com/rc0900989-rgb/hertzsync/releases/latest/download/latest.json';
  var RELEASES = 'https://github.com/rc0900989-rgb/hertzsync/releases/latest';
  var PLATFORMS = {
    // The Windows updater artifact IS the NSIS setup installer, so its signed hash is the web hash.
    windows: { key: 'windows-x86_64', pattern: /setup.*\.exe$/i, command: 'certutil -hashfile {file} SHA256' },
    // The macOS updater artifact is .app.tar.gz, not the .dmg offered here. Derive the DMG URL from
    // the signed version and never display the tar.gz hash as if it were the DMG's.
    mac: { key: 'darwin-aarch64', dmg: true }
  };

  function setText(selector, value) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = value;
  }

  function fileName(url) {
    try {
      return decodeURIComponent(String(url).split('/').pop() || '');
    } catch (e) {
      return '';
    }
  }

  function showFallback() {
    setText('[data-download-version]', 'Latest release');
    setText('[data-download-sha]', 'see the release page for SHA-256');
    var links = document.querySelectorAll('[data-download]');
    for (var i = 0; i < links.length; i++) links[i].href = RELEASES;
  }

  fetch(MANIFEST, { cache: 'no-store' })
    .then(function (response) {
      if (!response.ok) throw new Error('manifest HTTP ' + response.status);
      return response.json();
    })
    .then(function (manifest) {
      if (!manifest || typeof manifest.version !== 'string' || !manifest.platforms) {
        throw new Error('manifest has no version/platforms');
      }
      Object.keys(PLATFORMS).forEach(function (name) {
        var config = PLATFORMS[name];
        var platform = manifest.platforms[config.key];
        if (!platform || typeof platform.url !== 'string') return;
        var file = fileName(platform.url);

        var link = document.querySelector('[data-download="' + name + '"]');
        if (config.dmg) {
          var dmg = 'HertzSync-' + manifest.version + '-macOS-AppleSilicon.dmg';
          if (link) link.href = 'https://github.com/rc0900989-rgb/hertzsync/releases/latest/download/' + dmg;
          setText('[data-download-version="' + name + '"]', 'Version ' + manifest.version);
          setText('[data-download-sha="' + name + '"]', 'see the DMG entry on the release page');
          return;
        }

        if (!config.pattern.test(file)) return;
        if (link) link.href = platform.url;
        setText('[data-download-version="' + name + '"]', 'Version ' + manifest.version);

        var sha = manifest.hertz_manifest &&
          manifest.hertz_manifest.platforms &&
          manifest.hertz_manifest.platforms[config.key] &&
          manifest.hertz_manifest.platforms[config.key].sha256;
        if (typeof sha === 'string' && /^[a-f0-9]{64}$/i.test(sha)) {
          setText('[data-download-sha="' + name + '"]', sha.toLowerCase());
          setText('[data-hash-command="' + name + '"]', config.command.replace('{file}', file));
        }
      });
    })
    .catch(showFallback);
})();
