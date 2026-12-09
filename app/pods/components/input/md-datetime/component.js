/**
 * @module mdeditor
 * @submodule components-input
 */

import Component from '@ember/component';
import classic from 'ember-classic-decorator';
import { isBlank } from '@ember/utils';
import { set, computed, defineProperty, action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { once } from '@ember/runloop';
import { assert, debug } from '@ember/debug';
import moment from 'moment';
import dayjs from 'dayjs';

const YEAR_GRID_SIZE = 12;
const ISO_TZ_SUFFIX_RE = /(Z|[+-]\d{2}:?\d{2})$/i;

function parseDateValue(val, formats) {
  if (!val) {
    return null;
  }
  if (val instanceof Date) {
    return moment.utc(val);
  }
  if (typeof val === 'string') {
    const zoned = moment.parseZone(val, moment.ISO_8601, true);
    if (zoned.isValid()) {
      return zoned;
    }
    if (formats.length) {
      const parsed = moment.parseZone(val, formats);
      if (parsed.isValid()) {
        return parsed;
      }
    }
  }
  return moment(val, formats.length ? formats : null);
}

/**
 * Native HTML input[type] to use for a given dayjs/moment format string.
 * Checked in order: a time token wins over date/month/year tokens since
 * the format strings used in this app always combine them (e.g.
 * 'YYYY-MM-DDTHH:mm:ssZ').
 */
function inputTypeForFormat(format) {
  const fmt = format || '';
  if (/[Hhms]/.test(fmt)) return 'datetime-local';
  if (/D/.test(fmt)) return 'date';
  if (/M/.test(fmt)) return 'month';
  if (/Y/.test(fmt)) return 'number';
  return 'datetime-local';
}

@classic
export default class MdDatetimeComponent extends Component {
  /**
   * Datetime control with dropdown calendar.
   * Based on Bootstrap datetime picker.
   *
   * @class md-datetime
   * @constructor
   */

  classNames = ['md-datetime', 'md-input-input'];
  classNameBindings = [
    'label:form-group',
    'required',
    'isTimeInput:md-datetime-time',
  ];

  date = null;
  format = 'YYYY-MM-DDTHH:mm:ssZ';
  placeholder = 'Enter date and time';
  label = null;
  showClear = true;

  // Year precision has no native HTML input type, so a small custom
  // year-grid popover restores the picker UX the old bootstrap
  // datetimepicker gave for this case.
  @tracked isYearPickerOpen = false;
  @tracked _yearGridStart = null;

  init() {
    super.init(...arguments);

    let model = this.model;
    let valuePath = this.valuePath;

    if (isBlank(model) !== isBlank(valuePath)) {
      assert(
        `You must supply both model and valuePath to ${this.toString()} or neither.`
      );
    }

    if (!isBlank(model)) {
      if (this.model?.[valuePath] === undefined) {
        debug(`model.${valuePath} is undefined in ${this.toString()}.`);
      }

      defineProperty(
        this,
        '_date',
        computed(
          `model.${valuePath}`,
          'altFormat',
          'extraFormats.[]',
          'format',
          'model',
          {
            get() {
              let val = this.model?.[valuePath];
              let formats = [
                this.altFormat,
                this.format,
                ...(this.extraFormats || []),
              ].filter(Boolean);
              return parseDateValue(val, formats);
            },
            set(key, value) {
              let formatted = this.formatValue(value, `model.${valuePath}`);
              return formatted;
            },
          }
        )
      );
    } else {
      defineProperty(
        this,
        '_date',
        computed('altFormat', 'date', 'extraFormats.[]', 'format', {
          get() {
            let val = this.date;
            let formats = [
              this.altFormat,
              this.format,
              ...(this.extraFormats || []),
            ].filter(Boolean);
            return parseDateValue(val, formats);
          },
          set(key, value) {
            let formatted = this.formatValue(value, 'date');
            return formatted;
          },
        })
      );
    }
  }

  didInsertElement() {
    super.didInsertElement(...arguments);

    this._handleOutsideClick = (event) => {
      if (this.isYearPickerOpen && !this.element.contains(event.target)) {
        set(this, 'isYearPickerOpen', false);
      }
    };
    document.addEventListener('click', this._handleOutsideClick, true);
  }

  willDestroyElement() {
    document.removeEventListener('click', this._handleOutsideClick, true);
    if (this._activeTimePicker && this._activeTimePicker.parentNode) {
      this._activeTimePicker.parentNode.removeChild(this._activeTimePicker);
      this._activeTimePicker = null;
    }
    super.willDestroyElement(...arguments);
  }

  get rawValue() {
    if (!isBlank(this.model)) {
      return this.model?.[this.valuePath];
    }
    return this.date;
  }

  get inputType() {
    return inputTypeForFormat(this.format);
  }

  /**
   * The actual `type` attribute rendered on the native input. Both Year
   * and Time precision use 'text': Year has no native HTML input type,
   * and native `datetime-local` cannot display ISO-8601 timezone offsets,
   * 'Z' designators, or raw timestamps without local-time conversion.
   */
  get htmlInputType() {
    return this.isYearInput || this.isTimeInput ? 'text' : this.inputType;
  }

  get isYearInput() {
    return this.inputType === 'number';
  }

  get isTimeInput() {
    return this.inputType === 'datetime-local';
  }

  get selectedYear() {
    const date = this._date;
    return date && date.isValid?.() ? date.year() : null;
  }

  get yearGridStart() {
    if (this._yearGridStart !== null) {
      return this._yearGridStart;
    }

    const year = this.selectedYear ?? new Date().getFullYear();

    return year - 5;
  }

  get yearGridEnd() {
    return this.yearGridStart + YEAR_GRID_SIZE - 1;
  }

  get yearGridYears() {
    const start = this.yearGridStart;

    return Array.from({ length: YEAR_GRID_SIZE }, (_, i) => start + i);
  }

  @action
  toggleYearPicker() {
    set(this, 'isYearPickerOpen', !this.isYearPickerOpen);
  }

  @action
  prevYearDecade() {
    set(this, '_yearGridStart', this.yearGridStart - YEAR_GRID_SIZE);
  }

  @action
  nextYearDecade() {
    set(this, '_yearGridStart', this.yearGridStart + YEAR_GRID_SIZE);
  }

  @action
  selectYear(year) {
    set(this, '_date', String(year));
    set(this, 'isYearPickerOpen', false);
  }

  @action
  openTimePicker() {
    const picker = document.createElement('input');
    picker.type = 'datetime-local';
    picker.step = '1';
    picker.style.position = 'fixed';
    picker.style.opacity = '0';
    picker.style.pointerEvents = 'none';
    picker.style.width = '0';
    picker.style.height = '0';

    const date = this._date;
    if (date && date.isValid?.()) {
      picker.value = date.format('YYYY-MM-DDTHH:mm:ss');
    }

    const cleanup = () => {
      if (picker.parentNode) {
        picker.parentNode.removeChild(picker);
      }
      if (this._activeTimePicker === picker) {
        this._activeTimePicker = null;
      }
    };

    picker.addEventListener('change', () => {
      if (picker.value) {
        this.applyPickedTimeValue(picker.value);
      }
      cleanup();
    });

    picker.addEventListener('blur', cleanup);

    this._activeTimePicker = picker;
    this.element.appendChild(picker);

    if (typeof picker.showPicker === 'function') {
      try {
        picker.showPicker();
      } catch (e) {
        picker.focus();
        picker.click();
      }
    } else {
      picker.focus();
      picker.click();
    }
  }

  applyPickedTimeValue(picked) {
    const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(picked)
      ? `${picked}:00`
      : picked;

    const raw = this.rawValue;
    let nextValue;

    if (typeof raw === 'string' && raw.trim()) {
      const tzMatch = raw.trim().match(ISO_TZ_SUFFIX_RE);
      nextValue = tzMatch ? `${normalized}${tzMatch[1]}` : normalized;
    } else {
      nextValue = dayjs(normalized).format(this.altFormat || this.format);
    }

    set(this, '_date', nextValue);
  }

  /**
   * Value formatted for the rendered input. For Time precision, string
   * values are displayed verbatim so ISO-8601 offsets, 'Z', seconds, and
   * raw no-offset timestamps are preserved without local-time conversion.
   */
  get nativeValue() {
    const date = this._date;
    const raw = this.rawValue;

    if (this.isTimeInput) {
      if (typeof raw === 'string') {
        return raw;
      }
      if (!date || !date.isValid?.()) {
        return '';
      }
      return date.format(this.altFormat || this.format);
    }

    if (!date || !date.isValid?.()) {
      return '';
    }

    switch (this.inputType) {
      case 'date':
        return date.format('YYYY-MM-DD');
      case 'month':
        return date.format('YYYY-MM');
      case 'number':
        return date.format('YYYY');
      default:
        return date.format('YYYY-MM-DDTHH:mm');
    }
  }

  @action
  handleInput(event) {
    set(this, '_date', event.target.value);
  }

  @action
  clear() {
    set(this, '_date', null);
    set(this, '_yearGridStart', null);
    set(this, 'isYearPickerOpen', false);
  }

  formatValue(value, target) {
    if (isBlank(value)) {
      once(this, 'setTargetToNull', target);
      return value;
    }

    let formattedDate;
    if (this.isTimeInput && typeof value === 'string') {
      formattedDate = value;
    } else if (this.precision === 'Time') {
      formattedDate = dayjs(value).format('YYYY-MM-DDTHH:mm:ss[Z]');
    } else {
      formattedDate = dayjs(value).format(this.altFormat || this.format);
    }

    let currentValue = target.includes('.')
      ? target.split('.').reduce((obj, key) => obj?.[key], this)
      : this[target];

    if (formattedDate !== currentValue) {
      once(this, 'updateFormattedDate', formattedDate, target);
    }

    return formattedDate;
  }

  setTargetToNull(target) {
    set(this, target, null);
  }

  updateFormattedDate(formattedDate, target) {
    set(this, target, formattedDate);
  }
}
