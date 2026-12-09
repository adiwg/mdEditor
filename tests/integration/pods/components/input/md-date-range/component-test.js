import { find, findAll, render } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import hbs from 'htmlbars-inline-precompile';

module('Integration | Component | input/md date range', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders', async function (assert) {
    // Set any properties with this.set('myProperty', 'value');
    this.set('start', new Date('2016-01-01'));
    this.set('end', new Date('2017-01-01'));
    // Handle any actions with this.on('myAction', function(val) { ... });

    await render(
      hbs`{{input/md-date-range class="testme" startDateTime=this.start endDateTime=this.end profilePath="foobar"}}`
    );

    assert.equal(
      find('.testme')
        .textContent.replace(/[ \n]+/g, '|')
        .trim(),
      'Dates|Precision|Year|Start|Date|End|Date|Pick|Fiscal|Year|Pick|a|Fiscal|Year|'
    );

    assert.equal(
      new Date(findAll('.md-datetime input')[0].value).toISOString(),
      this.start.toISOString(),
      'set start'
    );
    assert.equal(
      new Date(findAll('.md-datetime input')[1].value).toISOString(),
      this.end.toISOString(),
      'set end'
    );
    // Template block usage:
    await render(hbs`
      <Input::MdDateRange @class="testme" @startDateTime={{this.start}} @endDateTime={{this.end}} @profilePath="foobar">
        template block text
      </Input::MdDateRange>
    `);

    assert.equal(
      find('.testme')
        .textContent.replace(/[ \n]+/g, '|')
        .trim(),
      'Dates|Precision|Year|Start|Date|End|Date|Pick|Fiscal|Year|Pick|a|Fiscal|Year|template|block|text|',
      'block'
    );
  });

  test('detects Time precision and displays ISO date-times verbatim without local conversion', async function (assert) {
    this.set('start', '2003-04-05T11:25:30-09:00');
    this.set('end', '2003-04-05T20:25:30');

    await render(
      hbs`{{input/md-date-range startDateTime=this.start endDateTime=this.end profilePath="foobar"}}`
    );

    assert.strictEqual(
      find(
        '.md-date-range-precision .ember-power-select-selected-item'
      ).textContent.trim(),
      'Time',
      'precision is detected as Time for ISO date-time strings'
    );

    const inputs = findAll('.md-datetime input');
    assert.strictEqual(
      inputs[0].value,
      '2003-04-05T11:25:30-09:00',
      'start date displays full offset ISO timestamp verbatim'
    );
    assert.strictEqual(
      inputs[1].value,
      '2003-04-05T20:25:30',
      'end date displays raw ISO timestamp without local-time conversion'
    );
  });

  test('detects Time precision when only endDateTime has an ISO date-time with Z', async function (assert) {
    this.set('start', null);
    this.set('end', '2003-04-05T11:25:30Z');

    await render(
      hbs`{{input/md-date-range startDateTime=this.start endDateTime=this.end profilePath="foobar"}}`
    );

    assert.strictEqual(
      find(
        '.md-date-range-precision .ember-power-select-selected-item'
      ).textContent.trim(),
      'Time',
      'precision falls back to endDateTime when startDateTime is null'
    );
    assert.strictEqual(
      findAll('.md-datetime input')[1].value,
      '2003-04-05T11:25:30Z',
      'displays full Z timestamp verbatim'
    );
  });
});
