import { useMemo, useState } from 'react';

import './TimezoneCombobox.css';

interface TimezoneComboboxProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
}

const timezones = [
  'Asia/Seoul', 'UTC', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Singapore',
  'America/Los_Angeles', 'America/New_York', 'Europe/London', 'Europe/Paris',
];

export function TimezoneCombobox({ value, onChange, disabled = false, invalid = false, id }: TimezoneComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const filteredTimezones = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (query === '') return timezones;
    return timezones.filter((timezone) => timezone.toLowerCase().includes(query));
  }, [value]);

  const selectTimezone = (timezone: string) => {
    onChange(timezone);
    setIsOpen(false);
  };

  return (
    <div className="timezone-combobox">
      <input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={`${id ?? 'timezone'}-options`}
        aria-invalid={invalid}
        value={value}
        disabled={disabled}
        placeholder="예: Asia/Seoul"
        onFocus={() => setIsOpen(true)}
        onChange={(event) => { onChange(event.target.value); setIsOpen(true); }}
        onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}
      />
      {isOpen && !disabled && filteredTimezones.length > 0 && (
        <ul className="timezone-combobox__options" id={`${id ?? 'timezone'}-options`} role="listbox">
          {filteredTimezones.map((timezone) => (
            <li key={timezone} role="option" aria-selected={timezone === value}>
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => selectTimezone(timezone)}>
                {timezone}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
