import React from 'react';
import { useSettings } from '../contexts/SettingsContext';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
  label?: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, id, label }) => {
  const { settings } = useSettings();

  const handleToggle = () => {
    onChange(!checked);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={handleToggle}
      id={id}
      className={`relative inline-flex h-8 w-14 flex-shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900/50 ${
        !checked ? 'bg-slate-300 dark:bg-slate-700' : ''
      }`}
      style={{
        backgroundColor: checked ? settings.primaryColor : undefined,
      }}
    >
      <span className="sr-only">{label || 'Toggle'}</span>
      {/* 
        In RTL, the flex item starts on the right.
        Container width (w-14) is 3.5rem (56px).
        Thumb width (w-7) is 1.75rem (28px).
        The distance to move the thumb from the right edge to the left edge is container width - thumb width.
        56px - 28px = 28px = 1.75rem.
        We use a negative translateX to move it left.
      */}
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition-transform duration-200 ease-in-out ${
          checked ? '-translate-x-[1.75rem]' : 'translate-x-0'
        }`}
      />
    </button>
  );
};

export default ToggleSwitch;
