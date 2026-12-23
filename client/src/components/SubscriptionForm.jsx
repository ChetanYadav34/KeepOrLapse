import { useState } from 'react';
import { ErrorMessage } from './ErrorMessage.jsx';

const EMPTY_VALUES = {
  name: '',
  owner: '',
  cost: '',
  billingCycle: 'monthly',
  renewalDate: '',
  purpose: '',
};

function Field({ label, name, error, children }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

// Used for both adding a subscription and editing an existing one.
export function SubscriptionForm({ initialValues = EMPTY_VALUES, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    setValues({ ...values, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  const fieldErrors = error?.fields ?? {};
  const inputProps = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange: handleChange,
    'aria-invalid': Boolean(fieldErrors[name]),
  });

  return (
    <form className="panel form" onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={error?.message} />

      <div className="form-row">
        <Field label="Tool name" name="name" error={fieldErrors.name}>
          <input {...inputProps('name')} maxLength={80} placeholder="Figma" />
        </Field>
        <Field label="Owner (who decides)" name="owner" error={fieldErrors.owner}>
          <input {...inputProps('owner')} maxLength={60} placeholder="Asha" />
        </Field>
      </div>

      <div className="form-row form-row-three">
        <Field label="Cost in ₹" name="cost" error={fieldErrors.cost}>
          <input {...inputProps('cost')} type="number" min="1" step="any" placeholder="4200" />
        </Field>
        <Field label="Billed" name="billingCycle" error={fieldErrors.billingCycle}>
          <select {...inputProps('billingCycle')}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </Field>
        <Field label="Next renewal" name="renewalDate" error={fieldErrors.renewalDate}>
          <input {...inputProps('renewalDate')} type="date" />
        </Field>
      </div>

      <Field label="What is it used for? (optional)" name="purpose" error={fieldErrors.purpose}>
        <textarea {...inputProps('purpose')} rows={3} maxLength={500} />
      </Field>

      <div className="actions">
        <button className="button button-primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        <button type="button" className="button" onClick={onCancel} disabled={saving}>
          Go back
        </button>
      </div>
    </form>
  );
}
