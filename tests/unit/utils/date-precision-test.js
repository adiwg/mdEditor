import { module, test } from 'qunit';
import {
  detectDatePrecision,
  detectDateRangePrecision,
  formatDateForPrecision,
} from 'mdeditor/utils/date-precision';

module('Unit | Utility | date-precision', function () {
  test('detectDatePrecision recognizes ISO date-time, day, month, and year strings', function (assert) {
    assert.strictEqual(
      detectDatePrecision('2003-04-05T11:25:30-09:00'),
      'Time',
      'ISO date-time with offset'
    );
    assert.strictEqual(
      detectDatePrecision('2003-04-05T11:25:30Z'),
      'Time',
      'ISO date-time with Z'
    );
    assert.strictEqual(
      detectDatePrecision('2003-04-05T20:25:30'),
      'Time',
      'ISO date-time without offset or Z'
    );
    assert.strictEqual(
      detectDatePrecision('2003-04-05T20:25'),
      'Time',
      'ISO date-time without seconds'
    );
    assert.strictEqual(
      detectDatePrecision('2003-04-05 20:25:30'),
      'Time',
      'space-separated date-time'
    );
    assert.strictEqual(detectDatePrecision('2003-04-05'), 'Day', 'ISO date');
    assert.strictEqual(detectDatePrecision('2003-04'), 'Month', 'ISO month');
    assert.strictEqual(detectDatePrecision('2003'), 'Year', 'ISO year');
    assert.strictEqual(
      detectDatePrecision(null),
      'Year',
      'null defaults to Year'
    );
    assert.strictEqual(
      detectDatePrecision(''),
      'Year',
      'empty defaults to Year'
    );
  });

  test('detectDateRangePrecision handles single endpoint and picks highest precision across endpoints', function (assert) {
    assert.strictEqual(
      detectDateRangePrecision(
        '2003-04-05T11:25:30-09:00',
        '2003-04-06T11:25:30Z'
      ),
      'Time'
    );
    assert.strictEqual(
      detectDateRangePrecision('2003-04-05', '2003-04-06T20:25:30'),
      'Time',
      'uses higher precision when end has Time'
    );
    assert.strictEqual(
      detectDateRangePrecision(null, '2003-04-06T11:25:30Z'),
      'Time',
      'falls back to end date when start is empty'
    );
  });

  test('formatDateForPrecision preserves timezone and raw values without shifting dates', function (assert) {
    assert.strictEqual(
      formatDateForPrecision('2003-04-05T11:25:30-09:00', 'Time'),
      '2003-04-05T11:25:30-09:00',
      'preserves offset when precision is Time'
    );
    assert.strictEqual(
      formatDateForPrecision('2003-04-05T20:25:30', 'Time'),
      '2003-04-05T20:25:30',
      'preserves raw no-offset timestamp when precision is Time'
    );
    assert.strictEqual(
      formatDateForPrecision('2003-04-05T23:59:59+09:00', 'Day'),
      '2003-04-05',
      'formats to Day without shifting across day boundary'
    );
    assert.strictEqual(
      formatDateForPrecision('2003-04-05T23:59:59+09:00', 'Month'),
      '2003-04',
      'formats to Month without shifting'
    );
    assert.strictEqual(
      formatDateForPrecision('2003-04-05T23:59:59+09:00', 'Year'),
      '2003',
      'formats to Year without shifting'
    );
  });
});
