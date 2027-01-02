import * as React from 'react';

import { cn } from '@openzeppelin/ui-utils';

/** Where a {@link Stat}'s note sits relative to its value. */
export type StatNotePlacement = 'beside' | 'under';

export interface StatProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** What the figure measures. Also names the stat for assistive technology. */
  label: React.ReactNode;
  /**
   * The measured value. `0` is a measured value. When it is left out (`undefined`, `null`,
   * `false` or `''`) the stat is unmeasured: it shows a dash and `unmeasuredReason` instead.
   */
  value?: React.ReactNode;
  /** Optional short note about the value, such as a unit, a change or a time window. */
  note?: React.ReactNode;
  /**
   * `beside` puts the note on the value's line (it wraps under it when there is no room);
   * `under` puts it on its own line below the value.
   * @default 'under'
   */
  notePlacement?: StatNotePlacement;
  /**
   * Short reason shown next to the dash when there is no value. It takes the note's place,
   * and the note is not shown, since it would describe a value that does not exist.
   * @default 'Not measured yet'
   */
  unmeasuredReason?: React.ReactNode;
}

const isPresent = (node: React.ReactNode): boolean =>
  node !== undefined && node !== null && node !== false && node !== '';

/**
 * A single figure: a label, a large value and an optional note beside or under it. With no
 * value it is unmeasured and shows a dash and a short reason, never a placeholder number.
 * The stat is a group named by its label and described by its note (or reason).
 */
export const Stat = React.forwardRef<HTMLDivElement, StatProps>(
  (
    {
      label,
      value,
      note,
      notePlacement = 'under',
      unmeasuredReason = 'Not measured yet',
      className,
      ...props
    },
    ref
  ) => {
    const id = React.useId();
    const labelId = `${id}-label`;
    const noteId = `${id}-note`;

    const measured = isPresent(value);
    const noteContent = measured ? note : unmeasuredReason;
    const hasNote = isPresent(noteContent);
    const beside = notePlacement === 'beside';

    const noteElement = hasNote ? (
      <div id={noteId} data-slot="stat-note" className="text-sm text-muted-foreground">
        {noteContent}
      </div>
    ) : null;

    return (
      <div
        ref={ref}
        role="group"
        aria-labelledby={labelId}
        aria-describedby={hasNote ? noteId : undefined}
        data-slot="stat"
        data-state={measured ? 'measured' : 'unmeasured'}
        data-note-placement={notePlacement}
        className={cn('flex min-w-0 flex-col gap-1', className)}
        {...props}
      >
        <div id={labelId} data-slot="stat-label" className="text-sm text-muted-foreground">
          {label}
        </div>
        <div
          data-slot="stat-body"
          className={beside ? 'flex flex-wrap items-baseline gap-x-2' : undefined}
        >
          {measured ? (
            <div
              data-slot="stat-value"
              className="min-w-0 break-words text-2xl font-semibold tabular-nums"
            >
              {value}
            </div>
          ) : (
            <div
              data-slot="stat-unmeasured"
              aria-hidden="true"
              className="text-2xl font-semibold text-muted-foreground"
            >
              —
            </div>
          )}
          {beside ? noteElement : null}
        </div>
        {beside ? null : noteElement}
      </div>
    );
  }
);
Stat.displayName = 'Stat';
