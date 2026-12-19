import React, { useEffect, useRef, useState } from 'react';

interface NumFieldProps {
  value: number;
  /** Shown when the value is 0 and the field is empty. */
  placeholder?: string;
  decimal?: boolean;
  max: number;
  done?: boolean;
  label: string;
  onChange: (value: number) => void;
  /** Called with what was typed when it went over `max`. */
  onTooBig?: (attempted: number) => void;
}

const fmt = (n: number) => (n === 0 ? '' : String(Math.round(n * 10) / 10));

/**
 * A number box for one set. It keeps what you type as text while you type,
 * so "6" then "62.5" never jumps, and writes the number back as soon as it is valid.
 */
export const NumField: React.FC<NumFieldProps> = ({ value, placeholder = '–', decimal, max, done, label, onChange, onTooBig }) => {
  const [draft, setDraft] = useState(fmt(value));
  const focused = useRef(false);

  // Follow outside changes (copying "previous", another set changing this one) unless typing
  useEffect(() => {
    if (!focused.current) setDraft(fmt(value));
  }, [value]);

  return (
    <input
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      aria-label={label}
      value={draft}
      placeholder={placeholder}
      onFocus={(e) => {
        focused.current = true;
        e.currentTarget.select();
      }}
      onChange={(e) => {
        const text = e.target.value.replace(',', '.');
        if (!(decimal ? /^\d{0,4}(\.\d?)?$/ : /^\d{0,4}$/).test(text)) return;
        setDraft(text);
        const n = text === '' || text === '.' ? 0 : Number(text);
        if (n > max) {
          onTooBig?.(n);
          setDraft(fmt(max));
          onChange(max);
          return;
        }
        onChange(n);
      }}
      onBlur={() => {
        focused.current = false;
        setDraft(fmt(value));
      }}
      className={`h-11 w-full min-w-0 rounded-lg border text-center font-mono text-[17px] font-extrabold outline-none transition-colors focus:border-accent ${
        done ? 'border-transparent bg-transparent text-ink' : 'border-line bg-bg text-ink'
      }`}
    />
  );
};
