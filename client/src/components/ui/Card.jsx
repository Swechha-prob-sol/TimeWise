export default function Card({ title, action, children, className = '', bodyClass = 'p-4 sm:p-5', as: Tag = 'section' }) {
  return (
    <Tag className={`card animate-rise ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
          <h2 className="section-title">{title}</h2>
          {action}
        </div>
      )}
      <div className={title || action ? `${bodyClass} ${bodyClass.includes('pt-') ? '' : 'pt-3 sm:pt-3'}` : bodyClass}>{children}</div>
    </Tag>
  );
}
