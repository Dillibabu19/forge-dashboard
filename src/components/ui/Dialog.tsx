import { useState, type ReactNode } from "react";
import { Dialog as Radix } from "radix-ui";
import { errorMessage, isWrongPassword } from "../../api/axios";
import { useMe } from "../../lib/hooks";
import { returnFocus } from "../../lib/focus";
import { FormError } from "../FormError";
import { Button } from "./Button";
import { CopyButton } from "./CopyButton";
import { inputClass } from "./Field";
import { PasswordField } from "./PasswordField";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  /** Ignores Escape and clicks outside, for something that can't be shown again. */
  sticky?: boolean;
}

const ignore = (event: Event) => event.preventDefault();

export function Dialog({ open, onOpenChange, title, description, children, sticky }: DialogProps) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 animate-fade-in bg-black/40" />
        <Radix.Content
          className="fixed inset-x-4 top-[min(16vh,8rem)] z-50 mx-auto max-h-[calc(100dvh-min(16vh,8rem)-1rem)] max-w-md animate-pop-in overflow-y-auto rounded-xl bg-raised p-5 shadow-overlay focus:outline-none"
          onCloseAutoFocus={returnFocus}
          {...(description ? {} : { "aria-describedby": undefined })}
          {...(sticky && { onEscapeKeyDown: ignore, onInteractOutside: ignore })}
        >
          <Radix.Title className="text-[15px] font-semibold leading-6">{title}</Radix.Title>
          {description && (
            <Radix.Description asChild>
              <div className="mt-1.5 text-ink-2">{description}</div>
            </Radix.Description>
          )}
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

interface ConfirmProps extends Omit<DialogProps, "sticky"> {
  action: string;
  danger?: boolean;
  pending: boolean;
  /** The user has to type this before the action is enabled. */
  typeToConfirm?: string;
  /** Asks for the user's own password, for changes that a stolen session must not make. */
  askPassword?: boolean;
  error?: unknown;
  onConfirm: (password: string) => void;
}

/** A question, or a short form when it has fields as children. */
export function ConfirmDialog({ children, ...props }: ConfirmProps) {
  const { open, onOpenChange, title, description } = props;
  return (
    <Dialog {...{ open, onOpenChange, title, description }}>
      {/* Mounted with the dialog, so what was typed is gone the next time it opens. */}
      <ConfirmForm {...props}>{children}</ConfirmForm>
    </Dialog>
  );
}

function ConfirmForm({
  action,
  danger = true,
  pending,
  typeToConfirm,
  askPassword = false,
  error,
  onConfirm,
  onOpenChange,
  children,
}: ConfirmProps) {
  const { data: me } = useMe();
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [rejected, setRejected] = useState<string>(); // the password that was wrong

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setRejected(password);
        onConfirm(password);
      }}
    >
      {children && <div className="mt-4 space-y-4">{children}</div>}
      {typeToConfirm && (
        <label className="mt-4 block text-ink-2">
          Type <span className="select-all font-medium text-ink">{typeToConfirm}</span> to confirm
          <input
            className={`${inputClass} mt-1.5`}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
      )}
      {askPassword && (
        <>
          {/* Tells password managers whose password this is. */}
          <input type="text" autoComplete="username" value={me?.email ?? ""} readOnly hidden />
          <PasswordField
            className="mt-4"
            label="Your password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={isWrongPassword(error) && rejected === password ? "That's not your password." : undefined}
          />
        </>
      )}
      {error && !isWrongPassword(error) ? (
        <div className="mt-4">
          <FormError>{errorMessage(error)}</FormError>
        </div>
      ) : null}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button
          type="submit"
          variant={danger ? "danger" : "primary"}
          loading={pending}
          disabled={typeToConfirm !== undefined && typed.trim() !== typeToConfirm}
        >
          {action}
        </Button>
      </div>
    </form>
  );
}

/** Shows a new key or secret, once. */
export function SecretDialog({ title, secret, onClose }: { title: string; secret: string | null; onClose: () => void }) {
  return (
    <Dialog
      sticky
      open={secret !== null}
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description="This is the only time it is shown. Store it where you keep your other secrets."
    >
      <div className="mt-4 flex items-center gap-1 rounded-md border border-line bg-panel py-1 pl-3 pr-1">
        <code className="min-w-0 flex-1 break-all font-mono text-xs">{secret}</code>
        <CopyButton value={secret ?? ""} label="Copy" />
      </div>
      <div className="mt-5 flex justify-end">
        <Button variant="primary" onClick={onClose}>
          I've stored it
        </Button>
      </div>
    </Dialog>
  );
}
