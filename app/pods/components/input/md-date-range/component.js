/**
 * @module mdeditor
 * @submodule components-input
 */

import { notEmpty, alias } from '@ember/object/computed';

import classic from 'ember-classic-decorator';
import Component from '@ember/component';
import { set, observer } from '@ember/object';
import { once } from '@ember/runloop';
import {
  PRECISION_FORMATS,
  detectDateRangePrecision,
  formatDateForPrecision,
} from 'mdeditor/utils/date-precision';

import { validator, buildValidations } from 'ember-cp-validations';

const Validations = buildValidations({
  start: [
    validator('presence', {
      presence: true,
      disabled: notEmpty('model.end'),
      ignoreBlank: true,
    }),
  ],
  end: [
    validator('date', {
      onOrAfter: alias('model.start'),
      isWarning: true,
    }),
    validator('presence', {
      presence: true,
      disabled: notEmpty('model.start'),
      ignoreBlank: true,
    }),
  ],
});

@classic
export default class MdDateRangeComponent extends Component.extend(
  Validations
) {
  /**
   * Date range with start date and end date fields.
   *
   * ```handlebars
   * \{{input/md-date-range
   *   startDateTime
   *   endDateTime=false
   * }}
   * ```
   *
   * @class md-date-range
   * @extends Ember.Component
   * @constructor
   */

  classNameBindings = ['formInline'];

  /**
   * If true, render the fields inline
   *
   * @property startDateTime
   * @type {Boolean}
   * @default true
   */
  formInline = true;

  selectedPrecision = null;
  selectedFormat = 'YYYY-MM-DDTHH:mm:ssZ';

  selectedPrecisionChanged = observer('selectedPrecision', function () {
    const format =
      PRECISION_FORMATS[this.selectedPrecision] || PRECISION_FORMATS.Time;
    set(this, 'selectedFormat', format);

    const startDate = this.start;
    const endDate = this.end;

    if (startDate) {
      const newStartDate = formatDateForPrecision(
        startDate,
        this.selectedPrecision
      );
      if (newStartDate !== startDate) {
        this.start = newStartDate;
      }
    }

    if (endDate) {
      const newEndDate = formatDateForPrecision(
        endDate,
        this.selectedPrecision
      );
      if (newEndDate !== endDate) {
        this.end = newEndDate;
      }
    }
  });

  setPrecisionBasedOnDate() {
    const precision = detectDateRangePrecision(this.start, this.end);
    this.selectedPrecision = precision;
    this.selectedFormat = PRECISION_FORMATS[precision];
  }

  /**
   * The value for the start datetime
   *
   * @property startDateTime
   * @type {String|Date|moment}
   * @default moment().hour(0).second(0).minute(0)
   * @required
   */
  get start() {
    let dt = this.startDateTime;
    return dt === undefined ? null : dt;
  }

  set start(value) {
    once(this, function () {
      set(this, 'startDateTime', value);
      return value;
    });
  }

  /**
   * The value for the end datetime
   *
   * @property endDateTime
   * @type {String|Date|moment}
   * @default moment().hour(0).second(0).minute(0)
   * @required
   */
  get end() {
    let dt = this.endDateTime;
    return dt === undefined ? null : dt;
  }

  set end(value) {
    once(this, function () {
      set(this, 'endDateTime', value);
      return value;
    });
  }

  init() {
    super.init(...arguments);

    this.precisionOptions = [
      { value: 'Year', name: 'Year' },
      { value: 'Month', name: 'Month' },
      { value: 'Day', name: 'Day' },
      { value: 'Time', name: 'Time' },
    ];

    this.setPrecisionBasedOnDate();
  }
}
