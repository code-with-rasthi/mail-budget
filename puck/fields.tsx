"use client";
// Custom field editors shown in the right-hand settings panel.
import { useRef, useState } from "react";
import { FieldLabel, type CustomField } from "@puckeditor/core";

export const BRAND_SWATCHES = ["#1d5f86", "#0f2a3d", "#2f6f4f", "#8a3b25", "#6b4bb5", "#c2410c", "#111827", "#f4efe9", "#ffffff"];

/** Color picker limited to brand swatches, plus a custom hex value. */
export function colorField(label: string, opts: { allowNone?: boolean } = {}): CustomField<string> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, id }) => (
      <FieldLabel label={label} el="div" readOnly={readOnly}>
        <div className="pf-color">
          <div className="pf-swatches">
            {opts.allowNone && (
              <button
                type="button"
                className={`pf-swatch none ${!value ? "on" : ""}`}
                title="No color"
                onClick={() => onChange("")}
                disabled={readOnly}
              />
            )}
            {BRAND_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                className={`pf-swatch ${value?.toLowerCase() === c ? "on" : ""}`}
                style={{ background: c }}
                title={c}
                onClick={() => onChange(c)}
                disabled={readOnly}
              />
            ))}
          </div>
          <div className="pf-row">
            <input
              id={id}
              type="color"
              value={value || "#ffffff"}
              onChange={(e) => onChange(e.target.value)}
              disabled={readOnly}
              aria-label={`${label} picker`}
            />
            <input
              className="pf-input mono"
              value={value ?? ""}
              placeholder={opts.allowNone ? "none" : "#000000"}
              onChange={(e) => onChange(e.target.value)}
              disabled={readOnly}
              aria-label={`${label} hex value`}
            />
          </div>
        </div>
      </FieldLabel>
    ),
  };
}

/** Image picker: upload a file (stored as a data URL here; S3 presigned upload in production) or paste a URL. */
export function imageField(label: string): CustomField<string> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, id }) => <ImagePicker id={id} label={label} value={value} onChange={onChange} readOnly={readOnly} />,
  };
}

export function ImagePicker({
  id,
  label,
  value,
  onChange,
  readOnly,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  readOnly?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const onFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose an image file (PNG, JPG, SVG or WebP).");
    if (file.size > 1.5 * 1024 * 1024) return setError("Image is over 1.5 MB. Use a smaller file.");
    setError("");
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.readAsDataURL(file);
  };
  return (
    <FieldLabel label={label} el="div" readOnly={readOnly}>
      <div className="pf-image">
        {value ? <img src={value} alt="" className="pf-thumb" /> : <div className="pf-thumb empty">No image</div>}
        <div className="pf-row">
          <button type="button" className="pf-btn" onClick={() => fileRef.current?.click()} disabled={readOnly}>
            Upload
          </button>
          {value && (
            <button type="button" className="pf-btn ghost" onClick={() => onChange("")} disabled={readOnly}>
              Remove
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        <input
          id={id}
          className="pf-input"
          placeholder="or paste an image URL"
          value={value?.startsWith("data:") ? "" : value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={readOnly}
        />
        {error && <p className="pf-error">{error}</p>}
      </div>
    </FieldLabel>
  );
}

/** Code editor for the Custom HTML block. */
export function codeField(label: string): CustomField<string> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, id }) => (
      <FieldLabel label={label} el="div" readOnly={readOnly}>
        <textarea
          id={id}
          className="pf-code"
          spellCheck={false}
          rows={12}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={readOnly}
        />
        <p className="pf-hint">Scripts, iframes and event handlers are removed when you save.</p>
      </FieldLabel>
    ),
  };
}

/** A list of checkboxes stored as an array of the checked values. */
export function togglesField(label: string, options: { label: string; value: string }[]): CustomField<string[]> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly }) => {
      const on = new Set(Array.isArray(value) ? value : []);
      return (
        <FieldLabel label={label} el="div" readOnly={readOnly}>
          <div className="pf-toggles">
            {options.map((o) => (
              <label key={o.value}>
                <input
                  type="checkbox"
                  checked={on.has(o.value)}
                  disabled={readOnly}
                  onChange={(e) => {
                    const next = new Set(on);
                    if (e.target.checked) next.add(o.value);
                    else next.delete(o.value);
                    onChange(options.map((x) => x.value).filter((v) => next.has(v)));
                  }}
                />
                {o.label}
              </label>
            ))}
          </div>
        </FieldLabel>
      );
    },
  };
}
