'use strict';

const EmberApp = require('ember-cli/lib/broccoli/ember-app');
// eslint-disable-next-line node/no-extraneous-require
const Funnel = require('broccoli-funnel');

module.exports = function (defaults) {
  let app = new EmberApp(defaults, {
    hinting: false,
    // Add options here
    sassOptions: {
      includePaths: [
        'node_modules/bootstrap-sass/assets/stylesheets',
        'node_modules/bootstrap-3-card/sass',
        // 'node_modules/select2/src/scss',
        // 'node_modules/select2-bootstrap-theme/src',
        'node_modules/jquery-jsonview/src',
      ],
      silenceDeprecations: [
        'import',
        'global-builtin',
        'color-functions',
        'slash-div',
        // 'mixed-decls' was retired by Dart Sass (as of sass@1.98.0) - it's
        // no longer a silenceable deprecation ID, and passing it now emits
        // its own "deprecation is obsolete" warning instead.
        'if-function',
      ],
    },

    'ember-math-helpers': {
      only: ['round'],
    },

    'ember-composable-helpers': {
      except: ['array'],
    },

    fingerprint: {
      exclude: [
        'images/layers-2x.png',
        'images/layers.png',
        'images/marker-icon-2x.png',
        'images/marker-icon.png',
        'images/marker-shadow.png',
        'images/spritesheet-2x.png',
        'images/spritesheet.png',
        'worker',
      ],
    },

    autoImport: {
      webpack: {
        resolve: {
          alias: {
            http: 'stream-http',
            https: 'https-browserify',
            path: 'path-browserify',
            util: 'util',
          },
        },
      },
    },

    'ember-models-table': {
      includeDefaultCss: true,
    },
  });

  // public/dev-fixtures/ is real (if old/semi-public) FWS test data, used
  // by app/utils/dev-seed-data.js (gated to the development environment)
  // and tests/helpers/seed-sample-data.js (used during `ember test` runs)
  // - but ember-cli copies the whole public/ tree into every build's
  // dist/ output regardless of environment, so without this the file
  // would still ship as a publicly-downloadable static asset on
  // staging/production even though no app code there ever fetches it.
  if (!['development', 'test'].includes(process.env.EMBER_ENV)) {
    app.trees.public = new Funnel(app.trees.public, {
      exclude: ['dev-fixtures/**'],
    });
  }

  // Use `app.import` to add additional libraries to the generated
  // output files.
  //
  // If you need to use different assets in different
  // environments, specify an object as the first parameter. That
  // object's keys should be the environment name and the values
  // should be the asset to use in that environment.
  //
  // If the library that you are including contains AMD or ES6
  // modules that you would like to import into your application
  // please specify an object with the list of modules as keys
  // along with the exports of each module as its value.

  //bootstrap js
  app.import(
    'node_modules/bootstrap-sass/assets/javascripts/bootstrap/transition.js'
  );
  app.import(
    'node_modules/bootstrap-sass/assets/javascripts/bootstrap/collapse.js'
  );
  app.import(
    'node_modules/bootstrap-sass/assets/javascripts/bootstrap/dropdown.js'
  );
  app.import('node_modules/bootstrap-sass/assets/javascripts/bootstrap/tab.js');
  app.import(
    'node_modules/bootstrap-sass/assets/javascripts/bootstrap/scrollspy.js'
  );
  //jquery-jsonview
  app.import('node_modules/jquery-jsonview/dist/jquery.jsonview.js');
  //papaparse for worker
  app.import('node_modules/papaparse/papaparse.js', {
    outputFile: 'assets/workers/worker_papaparse.js',
  });
  //marked
  app.import('node_modules/marked/marked.min.js');

  return app.toTree();
};
