'use strict';

const { execSync } = require('child_process');
const pkgVersion = require('../package.json').version;

function formatAppVersion(environment) {
  let shaPart = '';
  try {
    const sha = execSync('git rev-parse --short=8 HEAD', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (sha) {
      shaPart = `+${sha}`;
    }
  } catch (e) {
    // fallback if built outside a git checkout
  }

  // Base semver (e.g. "1.4.0" from "1.4.0-dev.1")
  const baseVersion = pkgVersion.replace(/-.*$/, '');
  // Keep any numeric suffix like ".1" if present on "-dev.1"
  const prereleaseNumMatch = pkgVersion.match(
    /-(?:dev|develop|staging)(\.\d+)$/
  );
  const prereleaseNum = prereleaseNumMatch ? prereleaseNumMatch[1] : '';

  if (environment === 'staging') {
    return `${baseVersion}-staging${prereleaseNum}${shaPart}`;
  }

  if (environment === 'development' || environment === 'test') {
    return `${baseVersion}-develop${prereleaseNum}${shaPart}`;
  }

  // production / master
  return `${baseVersion}${shaPart}`;
}

// ember-cli-app-version was removed in the Ember 5.x migration because its
// initializer wouldn't resolve under the newer build. We compute the
// environment-aware version string (`1.4.0-develop+<sha>`,
// `1.4.0-staging+<sha>`, `1.4.0+<sha>`) directly at build time via
// formatAppVersion(environment) and assign it to both ENV.APP.version and
// ENV['ember-cli-app-version'].version.

module.exports = function (environment) {
  var deployTarget = process.env.DEPLOY_TARGET;
  var appVersion = formatAppVersion(environment);
  var ENV = {
    'ember-cli-app-version': {
      version: appVersion,
    },
    contentSecurityPolicy: {
      'style-src': "'self' 'unsafe-inline'",
    },
    modulePrefix: 'mdeditor',
    podModulePrefix: 'mdeditor/pods',
    environment: environment,
    rootURL: '/',
    // 'auto' is deprecated (Ember 4.x, removed in 5.0) - every other
    // environment below already overrides to 'history', so this just makes
    // the local dev-server default consistent with test/staging/production
    // for no behavior change (per the deprecation's own guidance).
    locationType: 'history',
    thesauriManifestUrl:
      'https://cdn.jsdelivr.net/gh/adiwg/mdKeywords@master/resources/manifest.json',
    profilesManifestUrl:
      'https://cdn.jsdelivr.net/gh/adiwg/mdProfiles@master/resources/manifest.json',
    EmberENV: {
      FEATURES: {
        // Here you can enable experimental features on an ember canary build
        // e.g. EMBER_NATIVE_DECORATOR_SUPPORT: true
      },
      EXTEND_PROTOTYPES: {
        // Prevent Ember Data from overriding Date.parse.
        Date: false,
      },
    },
    'ember-local-storage': {
      fileExport: true,
    },

    emberPouch: {
      eventuallyConsistent: false,
    },

    APP: {
      // Here you can pass flags/options to your application instance
      // when it is created
      repository: 'https://github.com/adiwg/mdEditor',
      defaultProfileId: 'org.adiwg.profile.full',
      version: appVersion,
    },
    'ember-load': {
      loadingIndicatorClass: 'md-load-indicator',
    },

    'ember-toggle': {
      includedThemes: [],
      //excludedThemes: ['flip'],
      // defaultShowLabels: true, // defaults to false
      defaultTheme: 'light', // defaults to 'default'
      //defaultSize: 'small', // defaults to 'medium'
      // defaultOffLabel: 'False', // defaults to 'Off'
      // defaultOnLabel: 'True' // defaults to 'On'
    },
    flashMessageDefaults: {
      // flash message defaults
      timeout: 5000,
      extendedTimeout: 1500,
      preventDuplicates: true,
      //sticky: true
      // ember-cli-flash's automatic `application.inject(factory, 'flashMessages', ...)`
      // has been a no-op since Ember 4.0 (owner.inject no longer injects into resolved
      // instances) - it was only producing 4 deprecation warnings per page load and
      // masking routes/controllers that never declared `@service flashMessages`
      // explicitly. Disable it; inject the service explicitly everywhere it's used.
      injectionFactories: [],
    },
    resizeServiceDefaults: {
      debounceTimeout: 200,
      heightSensitive: true,
      widthSensitive: true,
      // Same dead application.inject() situation as flashMessageDefaults above.
      // Every current consumer (md-nav-secondary, leaflet-table) already injects
      // `@service('resize') resizeService` explicitly.
      injectionFactories: [],
    },
  };

  console.log('environment', environment);

  if (environment === 'development') {
    ENV.keycloakConfig = {
      realm: 'ScienceBase-B',
      clientId: 'catalog',
      url: 'https://www.sciencebase.gov/auth',
    };
  }

  if (environment === 'test') {
    // Testem prefers this...
    ENV.rootURL = '/';
    ENV.locationType = 'history';

    ENV['ember-local-storage'] = {
      namespace: 'test',
    };

    // keep test console output quieter
    ENV.APP.LOG_ACTIVE_GENERATION = false;
    ENV.APP.LOG_VIEW_LOOKUPS = false;

    ENV.APP.rootElement = '#ember-testing';
    ENV.APP.autoboot = false;
  }

  if (environment === 'staging') {
    ENV.rootURL = '/';
    ENV.locationType = 'history';
  }

  if (environment === 'production') {
    ENV.locationType = 'history';
    ENV.keycloakConfig = {
      realm: 'ScienceBase',
      clientId: 'catalog',
      url: 'https://www.sciencebase.gov/auth',
    };
  }

  if (deployTarget === 'dev') {
    ENV.rootURL = '/';
    ENV.locationType = 'history';
  }
  return ENV;
};
