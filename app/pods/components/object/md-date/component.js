import { alias } from '@ember/object/computed';
import Component from '@ember/component';
import classic from 'ember-classic-decorator';
import { validator, buildValidations } from 'ember-cp-validations';
import { observer, set } from '@ember/object';
import {
  PRECISION_FORMATS,
  detectDatePrecision,
  formatDateForPrecision,
} from 'mdeditor/utils/date-precision';

const Validations = buildValidations({
  date: validator('presence', {
    presence: true,
    ignoreBlank: true,
  }),
  dateType: validator('presence', {
    presence: true,
    ignoreBlank: true,
  }),
});

@classic
export default class MdDateComponent extends Component.extend(Validations) {
  tagName = '';
  selectedPrecision = null;

  selectedPrecisionChanged = observer('selectedPrecision', function () {
    const format =
      PRECISION_FORMATS[this.selectedPrecision] || PRECISION_FORMATS.Time;
    this.set('selectedFormat', format);

    const date = this.model?.date;
    if (!date) return;

    const newDate = formatDateForPrecision(date, this.selectedPrecision);
    if (newDate !== date) {
      set(this.model, 'date', newDate);
    }
  });

  setPrecisionBasedOnDate() {
    this.selectedPrecision = detectDatePrecision(this.model?.date);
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

MdDateComponent.reopen({
  date: alias('model.date'),
  dateType: alias('model.dateType'),
});
