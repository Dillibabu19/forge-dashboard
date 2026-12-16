import { useState, type ComponentProps } from "react";
import { Field } from "./Field";

export function PasswordField(props: Omit<ComponentProps<typeof Field>, "type" | "action">) {
  const [visible, setVisible] = useState(false);
  return (
    <Field
      {...props}
      type={visible ? "text" : "password"}
      action={
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="h-7 rounded px-2 text-ink-2 hover:text-ink"
        >
          {visible ? "Hide" : "Show"}
        </button>
      }
    />
  );
}
