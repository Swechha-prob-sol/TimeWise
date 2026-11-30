const VARIANTS = {
  default: '',
  lavender: 'clay-lavender',
  blue: 'clay-blue',
  mint: 'clay-mint',
  peach: 'clay-peach',
};

export default function Card({
  title,
  action,
  icon: Icon,
  variant = 'default',
  interactive = false,
  children,
  className = '',
  bodyClass = 'p-4 sm:p-5',
  as: Tag = 'section',
}) {
  const variantCls = VARIANTS[variant] || '';
  const base = interactive ? 'clay-card-interactive' : 'clay-card';

  return (
    <Tag className={`${base} ${variantCls} animate-rise ${className}`}>
      {(title || action || Icon) && (
        <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
          <div className="flex items-center gap-2.5">
            {Icon && (
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-600 dark:from-indigo-900/40 dark:to-violet-900/40 dark:text-indigo-400">
                <Icon className="h-4.5 w-4.5" />
              </div>
            )}
            {title && <h2 className="section-title">{title}</h2>}
          </div>
          {action}
        </div>
      )}
      <div className={title || action || Icon ? `${bodyClass} ${bodyClass.includes('pt-') ? '' : 'pt-3 sm:pt-3'}` : bodyClass}>{children}</div>
    </Tag>
  );
}
