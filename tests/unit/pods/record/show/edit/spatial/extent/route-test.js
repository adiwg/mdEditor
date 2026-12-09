import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import EmberObject from '@ember/object';
import { A } from '@ember/array';

module('Unit | Route | record/show/edit/extent/spatial', function (hooks) {
  setupTest(hooks);

  test('it exists', function (assert) {
    let route = this.owner.lookup('route:record/show/edit/extent/spatial');
    assert.ok(route);
  });

  test('deleteAllFeatures removes drawControl via map.removeControl and clears it', function (assert) {
    let route = this.owner.lookup('route:record/show/edit/extent/spatial');
    let removedControl = null;
    let removedLayers = [];

    let drawControl = { _map: true };
    let map = {
      drawControl,
      removeControl(ctrl) {
        removedControl = ctrl;
        ctrl._map = null;
      },
    };
    let featureGroup = {
      _map: map,
      removeLayer(layer) {
        removedLayers.push(layer);
      },
    };

    let layer1 = { id: 'l1' };
    let layer2 = { id: 'l2' };
    let features = A([
      EmberObject.create({ _layer: layer1 }),
      EmberObject.create({ _layer: layer2 }),
    ]);

    route.set('layers', features);
    route.controller = EmberObject.create({ featureGroup });

    route.send('deleteAllFeatures');

    assert.strictEqual(
      removedControl,
      drawControl,
      'removes drawControl via map.removeControl instead of control.remove()'
    );
    assert.strictEqual(map.drawControl, null, 'clears map.drawControl');
    assert.strictEqual(features.length, 0, 'clears all features');
    assert.ok(removedLayers.length > 0, 'removes layers from featureGroup');
  });

  test('toList transitions back to record.show.edit.extent.index', function (assert) {
    let route = this.owner.lookup('route:record/show/edit/extent/spatial');
    let transitionedTo = null;

    route.router = {
      transitionTo(target) {
        transitionedTo = target;
      },
    };

    route.send('toList');

    assert.strictEqual(
      transitionedTo,
      'record.show.edit.extent.index',
      'transitions to extent index list'
    );
  });
});
