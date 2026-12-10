import React, { ReactNode } from 'react';

import { cn } from '@openzeppelin/ui-utils';

/** Where a `SidebarButton` shows its text badge. */
export type SidebarBadgePlacement = 'inline' | 'below';

export interface SidebarButtonProps {
  icon?: ReactNode;
  children: ReactNode;
  onClick?: () => void;
  size?: 'default' | 'small';
  badge?: string;
  /**
   * Where the `badge` goes.
   * - `'inline'` (default): at the end of the row, after the label. A long string label truncates
   *   to leave room for the badge.
   * - `'below'`: on its own line under the label, left-aligned with the label text (not the icon).
   *   The label keeps the full row width, so it truncates only when it alone does not fit. A
   *   `trailing` element stays at the right edge of the row, centred on both lines.
   *
   * Has no effect without a `badge`. The accessible name is the same in both placements: the
   * label followed by the badge text.
   * @default 'inline'
   */
  badgePlacement?: SidebarBadgePlacement;
  /**
   * Arbitrary element (status dot, small chip) rendered at the end of the row, after the badge.
   * It contributes to the accessible name only through its own text or label.
   */
  trailing?: ReactNode;
  disabled?: boolean;
  isSelected?: boolean;
  /** When provided, renders as an anchor element instead of a button */
  href?: string;
  target?: React.HTMLAttributeAnchorTarget;
  rel?: string;
  className?: string;
}

const BADGE_CLASS =
  'shrink-0 whitespace-nowrap text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded-full font-medium';

/** React renders nothing for `null`, `undefined` and `false`; `0` and `''` still count. */
function isRendered(node: ReactNode): boolean {
  return node != null && node !== false;
}

interface BadgeBelowContentProps {
  icon?: ReactNode;
  label: ReactNode;
  badge: string;
  trailing?: ReactNode;
}

/**
 * Row content for `badgePlacement="below"`: a two-row grid. The icon takes the first column of
 * the label row; the label and the badge share the second column, so the badge lines up with the
 * label text rather than the icon. The icon and a non-string label are wrapped so each stays one
 * grid cell even when it is a fragment.
 */
function BadgeBelowContent({
  icon,
  label,
  badge,
  trailing,
}: BadgeBelowContentProps): React.ReactElement {
  const hasIcon = isRendered(icon);

  return (
    <>
      <div
        className={cn(
          // text-left: a <button> centres its text, and the label cell spans the full column.
          'grid min-w-0 flex-1 items-center gap-x-2 gap-y-0.5 text-left',
          // No Tailwind token for an auto-width icon column next to a shrinkable 1fr column.
          hasIcon ? 'grid-cols-[auto_minmax(0,1fr)]' : 'grid-cols-1'
        )}
      >
        {hasIcon && <span className="flex items-center">{icon}</span>}
        {typeof label === 'string' ? (
          <span className="truncate">{label}</span>
        ) : (
          <span className="flex min-w-0 items-center gap-2">{label}</span>
        )}
        <span className={cn(BADGE_CLASS, 'justify-self-start', hasIcon && 'col-start-2')}>
          {badge}
        </span>
      </div>
      {isRendered(trailing) && (
        <span className="ml-auto flex shrink-0 items-center">{trailing}</span>
      )}
    </>
  );
}

/**
 * A styled button component for sidebar actions with consistent styling.
 * Can render as a button or anchor element depending on whether href is provided.
 * The label area shrinks so a long label never pushes the badge or trailing slot onto a second
 * line. A string label truncates with an ellipsis; any other node shrinks but is not clipped for
 * you, so apply `truncate` or `min-w-0` inside it if it should. A string `badge` stays on one
 * line (`shrink-0 whitespace-nowrap`) and may overflow a narrow sidebar rather than wrap.
 * Set `badgePlacement="below"` to show the badge under the label instead.
 */
export function SidebarButton({
  icon,
  children,
  onClick,
  size = 'default',
  badge,
  badgePlacement = 'inline',
  trailing,
  disabled = false,
  isSelected = false,
  href,
  target,
  rel,
  className,
}: SidebarButtonProps): React.ReactElement {
  const minHeight = size === 'small' ? 'min-h-10' : 'min-h-11';

  const commonClass = cn(
    'group relative flex items-center gap-2 px-3 py-2 rounded-lg font-semibold text-sm transition-colors',
    badge || trailing ? 'justify-between' : 'justify-start',
    disabled
      ? 'text-muted-foreground/60 cursor-not-allowed'
      : isSelected
        ? 'text-selected bg-selected/10'
        : 'text-muted-foreground hover:text-foreground cursor-pointer hover:before:content-[""] hover:before:absolute hover:before:inset-x-0 hover:before:top-1 hover:before:bottom-1 hover:before:bg-muted/80 hover:before:rounded-lg hover:before:-z-10',
    minHeight,
    className
  );

  // Only the selected, enabled item is the current page; omitted otherwise.
  const currentPage = isSelected && !disabled ? 'page' : undefined;

  const hasTrailing = isRendered(trailing);
  // shrink-0 + nowrap keep short codes (e.g. DEMO-CHK) on one line; the label truncates first.
  // A badge longer than the sidebar may overflow rather than wrap.
  const badgeElement = badge ? <span className={BADGE_CLASS}>{badge}</span> : null;

  const content =
    badge && badgePlacement === 'below' ? (
      <BadgeBelowContent icon={icon} label={children} badge={badge} trailing={trailing} />
    ) : (
      <>
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          {typeof children === 'string' ? <span className="truncate">{children}</span> : children}
        </div>
        {badge && hasTrailing ? (
          // One end group: an auto margin on the trailing slot alone would take the free space
          // and leave the badge right after the label.
          <span className="ml-auto flex shrink-0 items-center gap-2">
            {badgeElement}
            <span className="flex shrink-0 items-center">{trailing}</span>
          </span>
        ) : (
          <>
            {badgeElement}
            {hasTrailing && <span className="ml-auto flex shrink-0 items-center">{trailing}</span>}
          </>
        )}
      </>
    );

  if (href) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        className={commonClass}
        onClick={onClick}
        aria-current={currentPage}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      className={commonClass}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-current={currentPage}
    >
      {content}
    </button>
  );
}
