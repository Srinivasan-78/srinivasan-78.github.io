"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/primitives/Icon";
import { haptic } from "@/lib/haptics";

/* The contact form (§10 footer, §7 forms). A real <form> that posts to
   Formspree without JavaScript (the free plan then shows Formspree's own
   thank-you page). With JavaScript it is enhanced to fetch, with states in
   place: idle → sending → sent, or error with the input kept and the email
   fallback.

   - Validation on blur and on submit, never per keystroke; once a field
     has shown an error it is re-checked as the visitor types.
   - A submit with errors moves focus to the first invalid field and shakes
     each invalid field once (not under reduced motion).
   - Input is forgiven before it is judged: trimmed, email lower-cased.
   - No drafts are stored: the storage rule allows five keys, none for this. */

type Field = "name" | "email" | "message";
type Status = "idle" | "sending" | "sent" | "error";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FIELDS: { id: Field; label: string; missing: string; invalid: string }[] = [
  { id: "name", label: "Name", missing: "Add your name.", invalid: "Add your full name: 2 characters or more." },
  { id: "email", label: "Email", missing: "Add your email so I can reply.", invalid: "That email looks incomplete. Check the part after the @." },
  { id: "message", label: "Message", missing: "Write a short message.", invalid: "Add a little more detail: 10 characters or more." },
];

function check(id: Field, raw: string): string | null {
  const field = FIELDS.find((f) => f.id === id)!;
  const value = raw.trim();
  if (!value) return field.missing;
  if (id === "name" && value.length < 2) return field.invalid;
  if (id === "email" && !EMAIL.test(value)) return field.invalid;
  if (id === "message" && value.length < 10) return field.invalid;
  return null;
}

export default function ContactForm({ endpoint, email }: { endpoint: string; email: string }) {
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);

  /* Native validation serves no-JS visitors; with JS the messages are ours. */
  useEffect(() => {
    if (form.current) form.current.noValidate = true;
  }, []);
  useEffect(() => {
    if (status === "sent") sent.current?.focus();
  }, [status]);

  const validate = (id: Field, value: string) =>
    setErrors((prev) => {
      const next = { ...prev };
      const error = check(id, value);
      if (error) next[id] = error;
      else delete next[id];
      return next;
    });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const data = new FormData(el);
    const found: Partial<Record<Field, string>> = {};
    for (const { id } of FIELDS) {
      const value = String(data.get(id) ?? "").trim();
      data.set(id, id === "email" ? value.toLowerCase() : value);
      const error = check(id, value);
      if (error) found[id] = error;
    }
    setErrors(found);
    setFailure(null);
    const invalid = Object.keys(found) as Field[];
    if (invalid.length) {
      el.querySelector<HTMLElement>(`[name="${invalid[0]}"]`)?.focus();
      haptic("reject");
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        invalid.forEach((id) => {
          const wrap = el.querySelector<HTMLElement>(`[data-field="${id}"]`);
          wrap?.classList.remove("is-shaking");
          void wrap?.offsetWidth; // restart the animation
          wrap?.classList.add("is-shaking");
        });
      }
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { Accept: "application/json" }, body: data });
      if (!res.ok) throw new Error(String(res.status));
      haptic("commit");
      el.reset();
      setStatus("sent");
    } catch {
      haptic("reject");
      setStatus("error");
      setFailure(`That didn’t send. Try again, or email me at ${email}.`);
    }
  }

  if (status === "sent") {
    return (
      <div className="form form--sent" ref={sent} tabIndex={-1} role="status">
        <span className="form__flag" aria-hidden="true" />
        <p className="form__sent">Message received. I’ll get back to you soon.</p>
      </div>
    );
  }

  const sending = status === "sending";
  return (
    <form className="form" ref={form} action={endpoint} method="POST" onSubmit={onSubmit}>
      {/* Honeypot: Formspree drops any submission that fills this. */}
      <input className="form__trap" type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {FIELDS.map((field) => {
        const error = errors[field.id];
        const common = {
          id: `contact-${field.id}`,
          name: field.id,
          required: true,
          readOnly: sending,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": error ? `contact-${field.id}-error` : undefined,
          onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => e.target.value && validate(field.id, e.target.value),
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => error && validate(field.id, e.target.value),
        };
        return (
          <div key={field.id} className="field" data-field={field.id} data-invalid={error ? "" : undefined}>
            <label className="field__label" htmlFor={common.id}>
              {field.label}
            </label>
            {field.id === "message" ? (
              <textarea {...common} className="field__input" rows={5} minLength={10} />
            ) : field.id === "email" ? (
              <input {...common} className="field__input" type="email" autoComplete="email" autoCapitalize="off" spellCheck={false} enterKeyHint="next" />
            ) : (
              <input {...common} className="field__input" type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" minLength={2} />
            )}
            <p className="field__error" id={`contact-${field.id}-error`} aria-live="polite">
              {error ? (
                <>
                  <Icon name="alert" size={16} /> {error}
                </>
              ) : null}
            </p>
          </div>
        );
      })}
      <div className="form__foot">
        <button type="submit" className="btn btn--primary" data-primary="" disabled={sending}>
          <span className="btn__inner">{sending ? "Sending…" : status === "error" ? "Try again" : "Send"}</span>
        </button>
        <p className="form__failure" role="alert">
          {failure ? (
            <>
              <Icon name="alert" size={16} /> {failure}
            </>
          ) : null}
        </p>
      </div>
    </form>
  );
}
