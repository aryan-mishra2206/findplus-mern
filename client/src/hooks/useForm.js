import { useCallback, useMemo, useState } from 'react';

/**
 * Small form helper: controlled inputs + client-side validation + server error mapping.
 *
 * const form = useForm({ initialValues, validate, onSubmit });
 * <Field {...form.field('email')} />
 *
 * validate(values) -> { fieldName: 'message' }  (empty object = valid)
 * onSubmit(values) may throw an ApiError; its `errors` are shown under the matching fields.
 */
export default function useForm({ initialValues, validate = () => ({}), onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const clientErrors = useMemo(() => validate(values), [values]); // eslint-disable-line react-hooks/exhaustive-deps

  const setValue = useCallback((name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setServerErrors((s) => (s[name] ? { ...s, [name]: undefined } : s));
  }, []);

  const handleChange = useCallback(
    (e) => {
      const { name, type, value, checked } = e.target;
      setValue(name, type === 'checkbox' ? checked : value);
    },
    [setValue]
  );

  const handleBlur = useCallback((e) => setTouched((t) => ({ ...t, [e.target.name]: true })), []);

  const errorFor = (name) => {
    const show = touched[name] || submitted;
    return (show && clientErrors[name]) || serverErrors[name] || '';
  };

  const field = (name) => ({
    name,
    id: name,
    value: values[name] ?? '',
    onChange: handleChange,
    onBlur: handleBlur,
    error: errorFor(name),
  });

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setSubmitted(true);
    setFormError('');
    const errs = validate(values);
    if (Object.keys(errs).length) {
      // Move focus to the first invalid field so keyboard / screen-reader users notice it
      const first = Object.keys(errs)[0];
      document.getElementById(first)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      if (err.errors) setServerErrors(err.errors);
      setFormError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const reset = useCallback((next) => {
    setValues(next ?? initialValues);
    setTouched({});
    setServerErrors({});
    setSubmitted(false);
    setFormError('');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { values, setValue, setValues, field, handleSubmit, submitting, formError, setFormError, reset, errors: clientErrors };
}
