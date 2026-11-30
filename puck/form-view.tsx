"use client";
// Renders a Form block. In the editor it never submits. On the live site it posts
// the values to /api/forms, which checks them against the published form definition.
import { useState, type ComponentType } from "react";

type SlotLike = ComponentType<{ className?: string }>;

export function FormView(props: {
  formId: string;
  pageId?: string;
  editing: boolean;
  className: string;
  anchor?: string;
  fieldsClassName: string;
  Fields: SlotLike;
  submitLabel: string;
  buttonClassName: string;
  buttonWidth: string;
  successMessage: string;
}) {
  const { Fields } = props;
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [errors, setErrors] = useState<string[]>([]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (props.editing) return;
    if (!props.pageId) {
      setErrors(["This form can only be sent from the published site."]);
      return;
    }
    const form = e.currentTarget;
    const fd = new FormData(form);
    const values: Record<string, string | string[]> = {};
    for (const key of new Set(fd.keys())) {
      const all = fd.getAll(key).map(String);
      const multi = form.querySelector(`[name="${CSS.escape(key)}"][data-multi]`);
      values[key] = multi ? all : all[0] ?? "";
    }
    setState("sending");
    setErrors([]);
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pageId: props.pageId, formId: props.formId, values }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(body.errors ?? [body.error ?? "The form couldn't be sent. Try again."]);
        setState("idle");
        return;
      }
      setState("sent");
    } catch {
      setErrors(["Can't reach the server. Check your connection and try again."]);
      setState("idle");
    }
  };

  return (
    <form id={props.anchor} className={props.className} onSubmit={onSubmit} noValidate={props.editing}>
      {state === "sent" ? (
        <div className="blk-form-success" role="status">
          {props.successMessage}
        </div>
      ) : (
        <>
          <Fields className={props.fieldsClassName} />
          {errors.length > 0 && (
            <div className="blk-form-errors" role="alert">
              {errors.map((er, i) => (
                <p key={i}>{er}</p>
              ))}
            </div>
          )}
          <div className={`blk-form-actions w-${props.buttonWidth}`}>
            <button type="submit" className={props.buttonClassName} disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : props.submitLabel}
            </button>
          </div>
          {props.editing && <p className="blk-form-note">Forms send on the published site. Submissions appear on the home page.</p>}
        </>
      )}
    </form>
  );
}
