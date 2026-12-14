import React from 'react';
import { Controller, FieldValues } from 'react-hook-form';

import {
  AMOUNT_REQUIRED_MESSAGE,
  formatAmountText,
  isEmptyAmountValue,
  stepAmountText,
  validateExactAmount,
} from './utils/decimalValidation';
import { FieldLabelRow } from './utils/FieldLabelRow';
import { getReadOnlyState } from './utils/readOnlyState';

import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { AmountFieldExactInput } from './AmountFieldExactInput';
import { AmountFieldGroupedExactInput } from './AmountFieldGroupedExactInput';
import { BaseFieldProps, LabelEndProps, ReadOnlyModeProps, ValidStateProps } from './BaseField';
import {
  ErrorMessage,
  getAccessibilityProps,
  getActiveMessages,
  getRequiredMessage,
  getValidationStateClasses,
  handleEscapeKey,
  runCustomCheck,
  type AccessibilityProps,
} from './utils';

/**
 * Props shared by both AmountField modes.
 */
interface AmountFieldCommonProps<TFieldValues extends FieldValues = FieldValues>
  extends BaseFieldProps<TFieldValues>,
    ReadOnlyModeProps,
    LabelEndProps,
    ValidStateProps {
  /**
   * Default mode: decimal places the value is formatted to on blur, exactly, rounding
   * half away from zero.
   * Exact-entry mode: the most decimal places allowed. More is a validation error,
   * never a rounding. Counted on the text as typed (`1.500` has 3).
   * @default 2
   */
  decimals?: number;

  /**
   * Currency/token symbol shown inside the input's border, in the theme's muted text
   * colour. The text is padded clear of it, and it is announced as the first part of
   * the input's description (`{id}-symbol`). Never part of the value. Switching between
   * an empty and a non-empty symbol remounts the input; switching between two non-empty
   * symbols, or between prefix and suffix, keeps focus and the typed text.
   */
  symbol?: string;

  /**
   * Position of the symbol (before or after the amount)
   */
  symbolPosition?: 'prefix' | 'suffix';
}

/**
 * AmountField component properties (default mode: the value is formatted to
 * `decimals` places on blur).
 */
export interface AmountFieldProps<TFieldValues extends FieldValues = FieldValues>
  extends AmountFieldCommonProps<TFieldValues> {
  /**
   * Omit, or pass `true`, for format-on-blur. Pass `false` for exact-entry mode
   * (see `AmountFieldExactProps`).
   * @default true
   */
  formatOnBlur?: true;

  /**
   * Grouping is only available in exact-entry mode (`formatOnBlur={false}`).
   */
  allowGrouping?: false;

  /**
   * Grouped display is only available in exact-entry mode (`formatOnBlur={false}`).
   */
  groupedDisplay?: false;

  /**
   * Minimum value validation
   */
  min?: number;

  /**
   * Maximum value validation
   */
  max?: number;

  /**
   * Step value for increment/decrement. Added exactly, as a decimal, with no float.
   */
  step?: number;

  /**
   * Custom validation function for amount values. Receives the parsed number. A string
   * result is the error; `true` and `false` both pass. In exact-entry mode `false` fails
   * instead, so return a message rather than `false` if you may switch modes.
   */
  validateAmount?: (value: number) => boolean | string;
}

/**
 * AmountField properties in exact-entry mode (`formatOnBlur={false}`). The text is
 * never rewritten. Every value the user types reaches the form as a decimal `string`
 * (grouping commas removed) that never passes through a float. A `number` or `bigint`
 * written by `defaultValues`, `reset` or `setValue` is shown exactly but stays as it is
 * until the user edits the field, so seed the form with strings.
 */
export interface AmountFieldExactProps<TFieldValues extends FieldValues = FieldValues>
  extends AmountFieldCommonProps<TFieldValues> {
  /**
   * `false` turns on exact-entry mode.
   */
  formatOnBlur: false;

  /**
   * Accept `,` thousands grouping (`12,345.6`). Groups after the first must have
   * exactly three digits, and the first group must not start with `0`. The decimal
   * point is always `.`.
   * @default false
   */
  allowGrouping?: boolean;

  /**
   * Show the value with `,` thousands groups while the field is not focused
   * (`250,000.00`) and plain while it is (`250000.00`). Display only: the form value
   * is always the plain text. A validly grouped string written from outside
   * (`defaultValues`, `reset`, `setValue`) is stored plain; that write marks the form
   * dirty, so seed plain strings to stay pristine. A read-only or disabled field stays
   * grouped on focus and is never written, so seed a read-only amount plain: a grouped
   * one fails validation. Needs `allowGrouping`; without it this prop does nothing.
   * @default false
   */
  groupedDisplay?: boolean;

  /**
   * With `groupedDisplay`, refuse inserts that break the amount grammar or go past
   * `decimals`. Backspace, Delete and clearing a selection always apply. Off by
   * default; without `groupedDisplay` this prop does nothing.
   * @default false
   */
  restrictInput?: boolean;

  /**
   * With `groupedDisplay`, pad the unfocused grouped display to `decimals` places
   * (`123000` → `123,000.00`). Focused editable text stays unpadded plain. Off by
   * default; without `groupedDisplay` this prop does nothing.
   * @default false
   */
  padDecimals?: boolean;

  /**
   * Inclusive lower bound. Pass a string to keep a bound beyond float precision exact.
   */
  min?: number | string;

  /**
   * Inclusive upper bound. Pass a string to keep a bound beyond float precision exact.
   */
  max?: number | string;

  /**
   * Arrow-key stepping is not available in exact-entry mode.
   */
  step?: never;

  /**
   * Custom validation. Receives the normalized decimal string after every built-in
   * check has passed. Return `true` to pass or an error message. Any other result,
   * `false` and `''` included, fails with "Enter a valid amount". (In the default mode
   * `false` passes.)
   */
  validateAmount?: (value: string) => boolean | string;
}

/**
 * Puts `symbolId` first in `aria-describedby`, so the unit is announced right after
 * the value and before helper and error texts. Without a symbol it returns `props`
 * itself, so a field without one keeps exactly the attributes it had.
 */
function withSymbolDescription(
  props: AccessibilityProps,
  symbolId: string | undefined
): AccessibilityProps {
  if (symbolId === undefined) return props;
  const describedBy = props['aria-describedby'];
  return {
    ...props,
    'aria-describedby': describedBy ? `${symbolId} ${describedBy}` : symbolId,
  };
}

/** Default-mode props the exact branch never reads. */
const NO_DEFAULT_MODE_PROPS: Pick<AmountFieldProps, 'min' | 'max' | 'step' | 'validateAmount'> = {};

/**
 * Amount input field component specifically designed for currency/token amounts with React Hook Form integration.
 *
 * Architecture flow:
 * 1. Form schemas are generated from contract functions using adapters
 * 2. TransactionForm renders the overall form structure with React Hook Form
 * 3. DynamicFormField selects the appropriate field component based on field type
 * 4. BaseField provides consistent layout and hook form integration
 * 5. This component handles amount-specific rendering and validation
 *
 * The component includes:
 * - Integration with React Hook Form
 * - Support for currency/token symbols
 * - Numeric-specific validations (min, max, decimals)
 * - Customizable validation through adapter integration
 * - Automatic error handling and reporting
 * - Full accessibility support with ARIA attributes
 * - Keyboard navigation with arrow keys for numeric increment/decrement
 *
 * Default mode formats on blur and on arrow keys without floating-point math: the
 * typed digits are kept and padded, or rounded half away from zero, to `decimals`.
 * Text that is not a plain decimal is left as it is.
 *
 * Exact-entry mode (`formatOnBlur={false}`), for money values: the text the user types
 * is never rewritten. With `allowGrouping`, `,` thousands groups are accepted. The form
 * value is the text with grouping removed, always a `string` and never parsed to a
 * float. Too many decimals, out-of-range values and malformed text are validation
 * errors that block submit, never roundings. Arrow-key stepping is off. Convert at
 * submit with `parseUnits(value, tokenDecimals)`. Adding `groupedDisplay` shows the
 * value grouped while the field is not focused; the form value stays plain.
 * `restrictInput` and `padDecimals` are further opt-ins on that grouped input only.
 */
export function AmountField<TFieldValues extends FieldValues = FieldValues>(
  props: AmountFieldProps<TFieldValues> | AmountFieldExactProps<TFieldValues>
): React.ReactElement {
  const {
    id,
    label,
    labelEnd,
    placeholder,
    helperText,
    control,
    name,
    width = 'full',
    validation,
    decimals = 2,
    symbol = '',
    symbolPosition = 'suffix',
    readOnly,
    readOnlyMode,
  } = props;
  // Exact mode only on a strict `false`; omitted, `true` and type-bypass values
  // all keep the default mode.
  const exactProps = props.formatOnBlur === false ? props : undefined;
  // Reduced to a boolean once; only exact mode reads it.
  const allowGrouping = !!exactProps?.allowGrouping;
  // Only a strict `true` together with grouping picks the grouped input; anything
  // else, type-bypass values included, keeps the plain exact input.
  const groupedDisplay = allowGrouping && exactProps?.groupedDisplay === true;
  const {
    min,
    max,
    step = 0.01,
    validateAmount,
  } = props.formatOnBlur === false ? NO_DEFAULT_MODE_PROPS : props;
  const isRequired = !!validation?.required;
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;
  const symbolId = `${id}-symbol`;
  const ro = getReadOnlyState(readOnly, readOnlyMode);

  return (
    <div
      className={`flex flex-col gap-2 ${width === 'full' ? 'w-full' : width === 'half' ? 'w-1/2' : 'w-1/3'}`}
    >
      {label && (
        <FieldLabelRow labelEnd={labelEnd}>
          <Label htmlFor={id}>
            {label} {isRequired && <span className="text-destructive">*</span>}
          </Label>
        </FieldLabelRow>
      )}

      <Controller
        control={control}
        name={name}
        rules={{
          // The rules are re-registered on every render, so a runtime mode flip
          // validates with the mode now rendered.
          validate: exactProps
            ? (value) => {
                // Exact mode's bounds are its own props, so `min` / `max` messages
                // follow them and never `validation.min` / `validation.max`. Every
                // key is named explicitly: an omitted one would fall back to
                // `validation`. Read per run, so a new message or bound applies at
                // the next validation.
                const messages = getActiveMessages(validation, {
                  format: true,
                  decimals: true,
                  min: exactProps.min !== undefined,
                  max: exactProps.max !== undefined,
                });
                const result = validateExactAmount(value, {
                  required: isRequired,
                  allowGrouping,
                  decimals,
                  min: exactProps.min,
                  max: exactProps.max,
                  validateAmount: exactProps.validateAmount,
                  requiredMessage: messages.required ?? AMOUNT_REQUIRED_MESSAGE,
                  formatMessage: messages.format,
                  decimalsMessage: messages.decimals,
                  minMessage: messages.min,
                  maxMessage: messages.max,
                });
                // validateExactAmount also passes an empty optional value; the
                // custom check must never see one. It gets the stored
                // exact string, never a float.
                if (result !== true || isEmptyAmountValue(value)) return result;
                return runCustomCheck(value, validation);
              }
            : (value) => {
                // Convert to number for validation
                const numValue = typeof value === 'string' ? parseFloat(value) : value;

                // Handle required validation explicitly
                if (value === undefined || value === null || value === '' || isNaN(numValue)) {
                  return validation?.required ? getRequiredMessage(validation) : true;
                }

                // Validate min/max constraints
                if (min !== undefined && numValue < min) {
                  return `Value must be at least ${min}`;
                }

                if (max !== undefined && numValue > max) {
                  return `Value must be at most ${max}`;
                }

                // Run custom validation if provided
                if (validateAmount && !isNaN(numValue)) {
                  const validation = validateAmount(numValue);
                  if (validation !== true && typeof validation === 'string') {
                    return validation;
                  }
                }

                return runCustomCheck(value, validation);
              },
        }}
        disabled={ro.controllerDisabled}
        render={({ field, fieldState: { error, isTouched } }) => {
          const hasError = !!error?.message;
          const shouldShowError = hasError && isTouched;
          const validationClasses = getValidationStateClasses(
            error,
            isTouched,
            props.showValidState
          );

          // Get accessibility attributes
          const accessibilityProps = getAccessibilityProps({
            id,
            hasError,
            isRequired,
            isReadOnly: ro.isFocusableReadOnly,
            hasHelperText: !!helperText,
          });

          // Format display value
          const displayValue = field.value !== undefined && field.value !== null ? field.value : '';

          const inputClassName = validationClasses;

          // The symbol sits in the input's adornment slot, which pads the text clear of
          // it. The description lists the symbol id only when a slot actually renders,
          // so a position outside the union never points at a missing node.
          const symbolNode = symbol ? <span id={symbolId}>{symbol}</span> : undefined;
          const startAdornment = symbolPosition === 'prefix' ? symbolNode : undefined;
          const endAdornment = symbolPosition === 'suffix' ? symbolNode : undefined;
          const inputAccessibilityProps = withSymbolDescription(
            accessibilityProps,
            startAdornment || endAdornment ? symbolId : undefined
          );

          return (
            <>
              <div className="relative">
                {exactProps ? (
                  groupedDisplay ? (
                    <AmountFieldGroupedExactInput
                      field={field}
                      id={id}
                      placeholder={placeholder}
                      className={inputClassName}
                      accessibilityProps={inputAccessibilityProps}
                      readOnlyState={ro}
                      startAdornment={startAdornment}
                      endAdornment={endAdornment}
                      decimals={decimals}
                      restrictInput={exactProps.restrictInput === true}
                      padDecimals={exactProps.padDecimals === true}
                    />
                  ) : (
                    <AmountFieldExactInput
                      field={field}
                      id={id}
                      placeholder={placeholder}
                      allowGrouping={allowGrouping}
                      className={inputClassName}
                      accessibilityProps={inputAccessibilityProps}
                      readOnlyState={ro}
                      startAdornment={startAdornment}
                      endAdornment={endAdornment}
                    />
                  )
                ) : (
                  <Input
                    {...field}
                    id={id}
                    type="text"
                    inputMode="decimal"
                    placeholder={placeholder}
                    value={displayValue}
                    className={inputClassName}
                    data-slot="input"
                    {...inputAccessibilityProps}
                    startAdornment={startAdornment}
                    endAdornment={endAdornment}
                    onChange={(e) => {
                      // Allow numeric values and decimal point
                      const value = e.target.value;
                      if (value === '' || /^-?\d*\.?\d*$/.test(value)) {
                        field.onChange(value);
                      }
                    }}
                    onBlur={(e) => {
                      // Format on blur, never in readonly mode; blur still marks touched.
                      // An unchanged result is still written, which keeps validation timing as
                      // it was. `null` (non-plain text, unusable decimals) writes nothing.
                      // A field disabled while focused gets its blur a frame later, once it
                      // is locked, and a locked field never rewrites its value.
                      if (!ro.isFocusableReadOnly && !e.currentTarget.disabled) {
                        const formatted = formatAmountText(e.target.value, decimals);
                        if (formatted !== null) field.onChange(formatted);
                      }
                      if (field.onBlur) {
                        field.onBlur();
                      }
                    }}
                    onKeyDown={(e) => {
                      // In readonly mode Escape and the arrows never write and
                      // are not preventDefault-ed.
                      if (ro.isFocusableReadOnly) return;

                      // Handle Escape key
                      if (e.key === 'Escape') {
                        handleEscapeKey((value) => {
                          field.onChange(value === '' ? null : value);
                        }, field.value)(e);
                        return;
                      }

                      // Arrow keys step exactly. preventDefault runs even when nothing is
                      // written, so the caret never jumps on an arrow press in this field.
                      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        const next = stepAmountText(field.value, {
                          direction: e.key === 'ArrowUp' ? 1 : -1,
                          step,
                          decimals,
                          min,
                          max,
                        });
                        if (next !== null) field.onChange(next);
                      }
                    }}
                    {...ro.controlProps}
                  />
                )}
              </div>

              {/* Display helper text */}
              {helperText && (
                <div id={descriptionId} className="text-muted-foreground text-sm">
                  {helperText}
                </div>
              )}

              {/* Display error message */}
              <ErrorMessage
                error={error}
                id={errorId}
                message={shouldShowError ? error?.message : undefined}
              />
            </>
          );
        }}
      />
    </div>
  );
}

// Set displayName manually for better debugging
AmountField.displayName = 'AmountField';
