/**
 * Labelled form control with inline validation message.
 * `as` can be "input" (default), "select" or "textarea". Props not used here go to the control.
 */
export default function Field({ label, name, error, hint, as = 'input', required, className = '', children, ...props }) {
  const Control = as;
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={name} className="label">
          {label}
          {required && <span className="text-coral-500"> *</span>}
        </label>
      )}
      <Control
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`input ${as === 'textarea' ? 'min-h-[88px] resize-y' : ''} ${error ? 'input-error' : ''}`}
        {...props}
      >
        {children}
      </Control>
      {error ? (
        <p id={`${name}-error`} role="alert" className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p id={`${name}-hint`} className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
