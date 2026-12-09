import {
  click,
  fillIn,
  find,
  findAll,
  render,
  settled,
} from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import hbs from 'htmlbars-inline-precompile';
import { A } from '@ember/array';
import createMapLayer from 'mdeditor/tests/helpers/create-map-layer';

module('Integration | Component | leaflet table', function (hooks) {
  setupRenderingTest(hooks);

  // flashMessages was never explicitly injected on this component (relying
  // on ember-cli-flash's implicit-injection, which has been a no-op since
  // Ember 4.0 - see app/app.js/config/environment.js's flashMessageDefaults).
  // These tests stub it directly on the instance since real DI can't reach
  // it without the fix below.
  test('readData flashes success with the imported feature count for valid GeoJSON', async function (assert) {
    let flashed = null;
    const component = this.owner.factoryFor('component:leaflet-table').create({
      flashMessages: {
        success: (msg) => {
          flashed = msg;
        },
        danger: () => {},
      },
    });

    const geojson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: {},
        },
      ],
    };
    const file = {
      name: 'test.geojson',
      data: new TextEncoder().encode(JSON.stringify(geojson)).buffer,
    };

    component.readData(file);
    await settled();

    assert.strictEqual(flashed, '1 features imported!');
    component.destroy();
  });

  test('readData flashes a danger message when the file fails to parse', async function (assert) {
    let flashed = null;
    const component = this.owner.factoryFor('component:leaflet-table').create({
      flashMessages: {
        success: () => {},
        danger: (msg) => {
          flashed = msg;
        },
      },
    });

    component.readData({
      name: 'bad.json',
      data: new TextEncoder().encode('not valid json').buffer,
    });
    await settled();

    assert.strictEqual(
      flashed,
      'Failed to parse file: bad.json. Is it valid JSON?'
    );
    component.destroy();
  });

  test('updateProgressFlash starts a flash message once progress begins', async function (assert) {
    let enqueued = null;
    const component = this.owner.factoryFor('component:leaflet-table').create({
      flashMessages: {
        _newFlashMessage: (options) => ({ ...options, set() {} }),
        _enqueue: (fm) => {
          enqueued = fm;
        },
      },
    });

    component.set('progress', 42);
    await settled();

    assert.ok(enqueued, 'a flash message was enqueued');
    assert.strictEqual(enqueued.message, 'Import Started.');
    component.destroy();
  });

  test('flashMessages is injected on the component (not relying on implicit injection)', function (assert) {
    const component = this.owner.factoryFor('component:leaflet-table').create();

    assert.ok(
      component.flashMessages,
      'flashMessages should be available without manual stubbing'
    );
    component.destroy();
  });

  test('it renders', async function (assert) {
    // Set any properties with this.set('myProperty', 'value');
    // Handle any actions with this.on('myAction', function(val) { ... });
    this.set('layers', createMapLayer(2));

    await render(hbs`{{leaflet-table layers=this.layers.features
      resizeDebouncedEventsEnabled=true}}`);

    assert.equal(
      find('.feature-table')
        .textContent.replace(/[\s\t]/g, '\n')
        .trim()
        .replace(/[ \n]+/g, '|'),
      'ID|Name|Description|Actions|ID|Name|Description|1|Feature|1|2|Feature|2|Show|1|-|2|of|2|Clear|all|filters|Rows:|10|25|50|Page:|1'
    );
  });

  test('can edit multiple features sequentially via the table edit button and persists name and description', async function (assert) {
    let featureCollection = createMapLayer(2);
    this.set('layers', A(featureCollection.features));

    await render(hbs`{{leaflet-table layers=this.layers}}`);

    // Edit first feature via the table Edit button
    let editButtons = findAll('button[title="Edit Properties"]');
    assert.strictEqual(
      editButtons.length,
      2,
      'renders edit buttons for both features'
    );

    await click(editButtons[0]);

    assert.ok(find('.md-feature-form'), 'opens feature form for first feature');
    let map = this.layers[0]._layer._map;
    assert.ok(map.drawControl, 'attaches drawControl to map for first feature');
    assert.strictEqual(
      map.drawControl.options.edit.featureGroup,
      this.layers[0]._layer,
      'drawControl targets first feature layer'
    );

    // Update name and description and save via the Leaflet.draw edit Save action
    let nameInput = find('.md-feature-form .md-input:nth-of-type(2) input');
    let descTextarea = find('.md-feature-form textarea');
    await fillIn(nameInput, 'Updated Feature 1');
    await fillIn(descTextarea, 'First feature description');

    let saveLink = find('.leaflet-draw-actions a[title="Save changes"]');
    assert.ok(saveLink, 'renders Leaflet.draw Save changes button');
    await click(saveLink);

    assert.notOk(find('.md-feature-form'), 'closes form after saving on map');
    let tableText = find('.feature-table').textContent;
    assert.ok(
      tableText.includes('Updated Feature 1'),
      'table displays updated name'
    );
    assert.ok(
      tableText.includes('First feature description'),
      'table displays updated description'
    );

    // Edit second feature in the same session (regression for Leaflet 0.7.7 existing.remove TypeError)
    editButtons = findAll('button[title="Edit Properties"]');
    await click(editButtons[1]);

    assert.ok(
      find('.md-feature-form'),
      'opens feature form for second feature'
    );
    assert.strictEqual(
      map.drawControl.options.edit.featureGroup,
      this.layers[1]._layer,
      'replaces drawControl to target second feature layer'
    );
    assert.strictEqual(
      this.layers[1].state,
      'edit',
      'second feature enters edit state'
    );
  });

  test('can edit multiple features sequentially via double-clicking layers on the map', async function (assert) {
    let featureCollection = createMapLayer(2);
    this.set('layers', A(featureCollection.features));

    await render(hbs`{{leaflet-table layers=this.layers}}`);

    let firstLayer = this.layers[0]._layer;
    let secondLayer = this.layers[1]._layer;
    let map = firstLayer._map;

    // Double-click first feature
    firstLayer.fire('dblclick', { target: firstLayer });
    await settled();

    assert.ok(find('.md-feature-form'), 'opens form on first feature dblclick');
    assert.strictEqual(
      map.drawControl.options.edit.featureGroup,
      firstLayer,
      'drawControl targets first feature'
    );
    assert.strictEqual(
      this.layers[0].state,
      'edit',
      'first feature is in edit state'
    );

    // Save first feature via map toolbar
    await click('.leaflet-draw-actions a[title="Save changes"]');
    assert.notOk(find('.md-feature-form'), 'form closes after save');
    assert.strictEqual(
      this.layers[0].state,
      '',
      'first feature exits edit state'
    );

    // Double-click second feature (previously threw TypeError: existing.remove is not a function)
    secondLayer.fire('dblclick', { target: secondLayer });
    await settled();

    assert.ok(
      find('.md-feature-form'),
      'opens form on second feature dblclick'
    );
    assert.strictEqual(
      map.drawControl.options.edit.featureGroup,
      secondLayer,
      'drawControl switches to second feature'
    );
    assert.strictEqual(
      this.layers[1].state,
      'edit',
      'second feature is in edit state'
    );

    // Switch directly back to first feature via dblclick without saving first
    firstLayer.fire('dblclick', { target: firstLayer });
    await settled();

    assert.strictEqual(
      map.drawControl.options.edit.featureGroup,
      firstLayer,
      'drawControl switches back to first feature'
    );
    assert.strictEqual(
      this.layers[1].state,
      '',
      'previous feature state is cleared when switching directly'
    );
    assert.strictEqual(
      this.layers[0].state,
      'edit',
      'first feature re-enters edit state'
    );
  });

  test('can delete a previously edited feature from the table without Leaflet 0.7.7 remove errors', async function (assert) {
    let featureCollection = createMapLayer(2);
    this.set('layers', A(featureCollection.features));

    await render(hbs`{{leaflet-table layers=this.layers}}`);

    let firstLayer = this.layers[0]._layer;
    let map = firstLayer._map;

    // Put first feature into edit mode, then close the form via OK so drawControl still targets it
    await click(findAll('button[title="Edit Properties"]')[0]);
    assert.strictEqual(map.drawControl.options.edit.featureGroup, firstLayer);

    await click('button[title="Close Form"]');
    assert.notOk(find('.md-feature-form'), 'form closes via OK button');

    // Delete the edited feature (previously threw draw.remove / layer.clearLayers().remove TypeErrors)
    await click(findAll('button[title="Delete Feature"]')[0]);

    assert.strictEqual(this.layers.length, 1, 'removes feature from layers');
    assert.strictEqual(
      map.drawControl,
      null,
      'clears map.drawControl after removing active feature'
    );
    assert.notOk(map.hasLayer(firstLayer), 'removes feature layer from map');
  });
});
