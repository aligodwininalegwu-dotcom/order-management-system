import { useId, useState } from 'react';
import Icon from './Icon';

const RULES = [
  ['8 or more characters', (v) => v.length >= 8],
  ['A letter', (v) => /[A-Za-z]/.test(v)],
  ['A number', (v) => /\d/.test(v)],
];

export const passwordIsStrong = (v) => RULES.every(([, test]) => test(v));

// Password input with a show/hide toggle and an optional live checklist of the password rules.
export default function PasswordField({ label, value, onChange, autoComplete = 'current-password', showRules = false, ...rest }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const rulesId = useId();

  return (
    <div className="password-field">
      <label htmlFor={id}>{label}</label>
      <span className="input-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          aria-describedby={showRules ? rulesId : undefined}
          required
          {...rest}
        />
        <button type="button" className="input-toggle" onClick={() => setVisible((v) => !v)} aria-pressed={visible} aria-label={visible ? 'Hide password' : 'Show password'}>
          <Icon name={visible ? 'eyeOff' : 'eye'} size={20} />
        </button>
      </span>
      {showRules && (
        <ul id={rulesId} className="rules" aria-live="polite">
          {RULES.map(([text, test]) => (
            <li key={text} className={test(value) ? 'is-met' : ''}>
              <Icon name="check" size={14} />
              <span>{text}</span>
              <span className="visually-hidden">{test(value) ? ' (met)' : ' (not met yet)'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
