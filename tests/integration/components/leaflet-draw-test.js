import { find, render } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import hbs from 'htmlbars-inline-precompile';
import createMapLayer from 'mdeditor/tests/helpers/create-map-layer';

module('Integration | Component | leaflet draw', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders', async function (assert) {
    // Set any properties with this.set('myProperty', 'value');
    // Handle any actions with this.on('myAction', function(val) { ... });

    this.set('layers', createMapLayer(2));

    // Template block usage:
    await render(hbs`
      <LeafletDraw @lat={{0}} @lng={{0}} @zoom={{2}}>
        {{!-- Specify child layer components here --}}
        <LayerGroup @name="Terrain" @baselayer={{true}} @default={{true}}>
          {{tile-layer url="http://{s}.tile.stamen.com/terrain/{z}/{x}/{y}.png" attribution=this.mapAttribution}}
        </LayerGroup>

        {{layer-control}}
      </LeafletDraw>
    `);

    assert.equal(
      find('.leaflet-container').innerText.trim().replace(/\n/g, '|'),
      '+|-|Draw a polyline|Draw a polygon|Draw a rectangle|Draw a marker|3000 km|2000 mi|Leaflet'
    );
  });

  test('removes empty drawControl via map.removeControl on editstop and deletestop', function (assert) {
    const component = this.owner.factoryFor('component:leaflet-draw').create();

    ['_draw:editstop', '_draw:deletestop'].forEach((eventName) => {
      let removedControl = null;
      let drawControl = {
        _map: true,
        options: {
          edit: {
            featureGroup: {
              getLayers: () => [],
            },
          },
        },
      };
      let map = {
        drawControl,
        removeControl(ctrl) {
          removedControl = ctrl;
          ctrl._map = null;
        },
      };

      component[eventName]({ target: map });

      assert.strictEqual(
        removedControl,
        drawControl,
        `${eventName} removes control via map.removeControl`
      );
      assert.strictEqual(
        map.drawControl,
        null,
        `${eventName} clears map.drawControl`
      );

      // Subsequent event with null drawControl should not throw
      component[eventName]({ target: map });
      assert.strictEqual(
        map.drawControl,
        null,
        `${eventName} safely ignores null drawControl`
      );
    });

    component.destroy();
  });
});
