import { useState, type ReactNode } from "react";
import { Dialog as Radix } from "radix-ui";
import { Button } from "./Button";
import { inputClass } from "./Field";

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
          className="fixed inset-x-4 top-[16vh] z-50 mx-auto max-w-md animate-pop-in rounded-xl bg-raised p-5 shadow-overlay focus:outline-none"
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

interface ConfirmProps extends Omit<DialogProps, "children" | "sticky"> {
  action: string;
  danger?: boolean;
  pending: boolean;
  /** The user has to type this before the action is enabled. */
  typeToConfirm?: string;
  onConfirm: () => void;
}

export function ConfirmDialog({ typeToConfirm, ...props }: ConfirmProps) {
  return (
    <Dialog {...props}>
      {/* Mounted with the dialog, so the typed text is gone the next time it opens. */}
      <ConfirmForm typeToConfirm={typeToConfirm} {...props} />
    </Dialog>
  );
}

function ConfirmForm({
  action,
  danger = true,
  pending,
  typeToConfirm,
  onConfirm,
  onOpenChange,
}: ConfirmProps) {
  const [typed, setTyped] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onConfirm();
      }}
    >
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
