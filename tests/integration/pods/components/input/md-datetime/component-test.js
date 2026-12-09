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

module('Integration | Component | input/md datetime', function (hooks) {
  setupRenderingTest(hooks);

  test('renders and binds', async function (assert) {
    // Set any properties with this.set('myProperty', 'value');
    // Handle any actions with this.on('myAction', function(val) { ... });" + EOL + EOL +

    this.set('mydate', '1999-12-31T23:59:59.999+0900');
    await render(hbs`{{input/md-datetime
                      date=this.mydate
                      format="YYYY-MM-DD"
                      placeholder="Enter date"}}`);

    assert.equal(find('input').value, '1999-12-31', 'binding works');
  });

  test('Year precision renders a text input with a year-grid picker instead of a number spinner', async function (assert) {
    this.set('mydate', '2026');
    await render(hbs`{{input/md-datetime
                      date=this.mydate
                      format="YYYY"
                      placeholder="Enter Year"}}`);

    assert.equal(
      find('input').type,
      'text',
      'renders type=text, not type=number'
    );
    assert.equal(find('input').value, '2026', 'binding works');
    assert.notOk(find('.md-year-picker'), 'picker is closed by default');

    await click('.md-datetime-year-toggle');

    assert.ok(find('.md-year-picker'), 'picker opens on toggle click');
    assert.equal(
      findAll('.md-year-picker-grid button').length,
      12,
      'shows a 12-year grid'
    );
    assert.ok(
      find('.md-year-picker-grid button.active').textContent.trim(),
      '2026',
      'the current year is marked active'
    );

    const otherYearButton = findAll('.md-year-picker-grid button').find(
      (btn) => btn.textContent.trim() === '2030'
    );

    await click(otherYearButton);

    assert.equal(
      find('input').value,
      '2030',
      'clicking a year updates the value'
    );
    assert.notOk(
      find('.md-year-picker'),
      'picker closes after selecting a year'
    );
  });

  test('Time precision displays ISO date-time strings verbatim without local-time conversion', async function (assert) {
    const samples = [
      '2003-04-05T11:25:30-09:00',
      '2003-04-05T11:25:30Z',
      '2003-04-05T20:25:30',
    ];

    for (let i = 0; i < samples.length; i++) {
      this.set('mydate', samples[i]);
      await render(hbs`{{input/md-datetime
        date=this.mydate
        format="YYYY-MM-DDTHH:mm:ssZ"
        placeholder="Enter date and time"}}`);

      assert.strictEqual(
        find('input').type,
        'text',
        `renders type=text for ${samples[i]}`
      );
      assert.strictEqual(
        find('input').value,
        samples[i],
        `displays ${samples[i]} verbatim`
      );
      assert.ok(
        find('.md-datetime-time-toggle'),
        'renders calendar picker button for Time precision'
      );
    }
  });

  test('Time precision preserves raw value when edited directly and preserves suffix when picked', async function (assert) {
    this.set('mydate', '2003-04-05T20:25:30');
    await render(hbs`{{input/md-datetime
      date=this.mydate
      format="YYYY-MM-DDTHH:mm:ssZ"
      placeholder="Enter date and time"}}`);

    await fillIn('input', '2003-04-05T21:15:45');
    assert.strictEqual(
      this.mydate,
      '2003-04-05T21:15:45',
      'direct text edit keeps raw timestamp without appending local offset'
    );

    // Clicking the time picker button creates a temporary datetime-local input and preserves offset on change
    this.set('mydate', '2003-04-05T11:25:30-09:00');
    await settled();

    await click('.md-datetime-time-toggle');
    const picker = find('input[type="datetime-local"]');
    assert.ok(picker, 'creates temporary native datetime-local picker');
    assert.strictEqual(
      picker.value,
      '2003-04-05T11:25:30',
      'initializes picker without local-timezone shift'
    );

    picker.value = '2003-04-06T12:30:45';
    picker.dispatchEvent(new Event('change'));
    await settled();

    assert.strictEqual(
      this.mydate,
      '2003-04-06T12:30:45-09:00',
      'picker change preserves existing timezone offset'
    );
    assert.notOk(
      find('input[type="datetime-local"]'),
      'cleans up temporary picker element after change'
    );
  });
});
