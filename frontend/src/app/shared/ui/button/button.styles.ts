export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-ghost'
  | 'link';

export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 text-white shadow-xs hover:bg-brand-700 active:bg-brand-800',
  secondary: 'bg-ink text-white shadow-xs hover:bg-ink-soft active:bg-ink',
  outline:
    'border border-line-strong bg-surface text-ink-soft shadow-xs hover:bg-surface-subtle hover:text-ink',
  ghost: 'text-ink-soft hover:bg-line/50 hover:text-ink',
  danger: 'bg-danger-600 text-white shadow-xs hover:bg-danger-700 active:bg-danger-700',
  'danger-ghost': 'text-danger-600 hover:bg-danger-50',
  link: 'text-brand-600 underline-offset-4 hover:text-brand-700 hover:underline',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-sm',
};

const ICON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-11 w-11',
};

export function buttonClasses(
  variant: ButtonVariant,
  size: ButtonSize,
  iconOnly = false,
  block = false,
): string {
  return [
    BASE,
    VARIANTS[variant],
    iconOnly ? `${ICON_SIZES[size]} px-0` : SIZES[size],
    block ? 'w-full' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function buttonIconSize(size: ButtonSize): number {
  return size === 'sm' ? 14 : size === 'lg' ? 18 : 16;
}
