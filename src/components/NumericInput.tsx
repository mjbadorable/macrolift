"use client";

import { useState, useEffect } from "react";

interface NumericInputProps {
  value: number;
  onChange: (value: number) => void;
  allowDecimal?: boolean;
  min?: number;
  max?: number;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Clean numeric input that lets users backspace all the way to empty ""
 * instead of snapping to "0" mid-edit.
 */
export function NumericInput({
  value,
  onChange,
  allowDecimal = false,
  min = 0,
  max,
  placeholder = "0",
  ariaLabel,
  className = "",
}: NumericInputProps) {
  const [text, setText] = useState<string>(String(value));
  const [focused, setFocused] = useState(false);

  // Sync external value updates when not actively editing
  useEffect(() => {
    if (!focused) {
      setText(String(value));
    }
  }, [value, focused]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const pattern = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
    if (!pattern.test(raw)) return;

    setText(raw);
    if (raw === "" || raw === ".") {
      onChange(0);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      const clamped =
        max !== undefined ? Math.min(max, Math.max(min, parsed)) : Math.max(min, parsed);
      onChange(clamped);
    }
  }

  function handleBlur() {
    setFocused(false);
    if (text === "" || text === ".") {
      setText(String(value));
    } else {
      const parsed = Number(text);
      const clamped =
        max !== undefined
          ? Math.min(max, Math.max(min, parsed))
          : Math.max(min, parsed);
      setText(String(clamped));
      onChange(clamped);
    }
  }

  return (
    <input
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
      onChange={handleChange}
      className={className}
    />
  );
}
