import { find, render } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import hbs from 'htmlbars-inline-precompile';

module('Integration | Component | object/md date', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders', async function (assert) {
    // Set any properties with this.set('myProperty', 'value');

    await render(
      hbs`<table><tr>{{object/md-date model=this.model profilePath="foobar"}}</tr></table>`
    );

    assert.equal(
      find('table')
        .textContent.replace(/[ \n]+/g, '|')
        .trim(),
      '|Year|Choose|date|type|'
    );

    this.set('model', {
      date: '2016-10-12',
      dateType: 'dateType',
      description: 'description',
    });

    assert.equal(
      find('table')
        .textContent.replace(/[ \n]+/g, '|')
        .trim(),
      '|Year|dateType|×|'
    );

    // Template block usage:
    await render(hbs`<table><tr>
      <Object::MdDate @profilePath="foobar">
        template block text
      </Object::MdDate>
    </tr></table>`);

    assert.equal(
      find('table')
        .textContent.replace(/[ \n]+/g, '|')
        .trim(),
      '|Year|Choose|date|type|template|block|text|'
    );
  });

  test('detects Time precision and displays full ISO date-time values verbatim', async function (assert) {
    const cases = [
      { date: '2003-04-05T11:25:30-09:00', precision: 'Time' },
      { date: '2003-04-05T11:25:30Z', precision: 'Time' },
      { date: '2003-04-05T20:25:30', precision: 'Time' },
      { date: '2003-04-05', precision: 'Day' },
      { date: '2003-04', precision: 'Month' },
      { date: '2003', precision: 'Year' },
    ];

    for (let i = 0; i < cases.length; i++) {
      const { date, precision } = cases[i];
      this.set('model', {
        date,
        dateType: 'creation',
        description: '',
      });

      await render(
        hbs`<table><tr>{{object/md-date model=this.model profilePath="foobar"}}</tr></table>`
      );

      const precisionText = find(
        'td:first-child .ember-power-select-selected-item'
      ).textContent.trim();
      assert.strictEqual(
        precisionText,
        precision,
        `sets precision to ${precision} for ${date}`
      );
      assert.strictEqual(
        find('.md-datetime input').value,
        date,
        `displays ${date} in the date input`
      );
    }
  });
});
