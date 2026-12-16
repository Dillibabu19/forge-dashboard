import { useState } from "react";
import { PasswordField } from "./ui/PasswordField";

const MIN_LENGTH = 8; // the API enforces the same minimum

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** A password being chosen. The browser won't submit the form until it is long enough. */
export function NewPasswordField({ label, value, onChange }: Props) {
  const [tooShort, setTooShort] = useState(false);
  return (
    <PasswordField
      label={label}
      name="new-password"
      autoComplete="new-password"
      required
      minLength={MIN_LENGTH}
      value={value}
      onChange={(event) => {
        setTooShort(false);
        onChange(event.target.value);
      }}
      onInvalid={(event) => {
        if (!event.currentTarget.validity.tooShort) return;
        event.preventDefault(); // shows the message below instead of the browser's own
        event.currentTarget.focus();
        setTooShort(true);
      }}
      error={tooShort ? `Use at least ${MIN_LENGTH} characters.` : undefined}
      hint={`At least ${MIN_LENGTH} characters`}
    />
  );
}
