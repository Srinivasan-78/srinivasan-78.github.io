"use client";

import { type KeyboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/primitives/Icon";
import { complete, run, type Actions, type Block } from "@/lib/term/commands";
import { dismissOverlay, forgetOverlay, openOverlay } from "@/lib/shell/overlay";
import { safeStorage, setShell, STORAGE } from "@/lib/shell/store";
import { useModal } from "@/lib/shell/useModal";
import "./terminal.css";

/* The team radio: a hidden console, pit to car (EggTrigger.tsx opens it
   with ` or by typing "radio"). Loaded only on first open. It is a dialog
   like the others: the page behind is inert, focus stays inside, Esc and
   Back close it (lib/shell/overlay), and focus returns where it was.

   The caret is drawn, not native, so it can blink as a block; it holds
   still under reduced motion and while typing. */

const OVERLAY = "team-radio";
const PROMPT = "S78 >";

type Entry = { id: number; cmd?: string; blocks: Block[] };

/* Survives closing and reopening on the same page; never stored. */
const sent: string[] = [];

const GREETING: Entry = { id: 0, blocks: [{ kind: "text", lines: ["Radio check. Type help for commands."] }] };

export default function Terminal({ onClose, onBoxbox }: { onClose: () => void; onBoxbox: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const mirror = useRef<HTMLSpanElement>(null);
  const [entries, setEntries] = useState<Entry[]>([GREETING]);
  const [value, setValue] = useState("");
  const [caret, setCaret] = useState(0);
  const [typed, setTyped] = useState(0);
  const recall = useRef(sent.length);
  const nextId = useRef(1);

  useEffect(() => {
    openOverlay(OVERLAY, onClose);
    return () => forgetOverlay(OVERLAY);
  }, [onClose]);
  const close = useCallback(() => dismissOverlay(OVERLAY), []);
  useModal(true, panel, close, OVERLAY);

  /* Newest output in view. */
  useLayoutEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries]);

  /* The drawn caret follows the input's own scroll on a long line. */
  useLayoutEffect(() => {
    if (mirror.current && input.current) mirror.current.style.transform = `translateX(${-input.current.scrollLeft}px)`;
  }, [value, caret]);

  const print = (cmd: string | undefined, blocks: Block[]) => setEntries((e) => [...e, { id: nextId.current++, cmd, blocks }]);

  const submit = () => {
    const line = value;
    setValue("");
    setCaret(0);
    if (line.trim() && sent.at(-1) !== line.trim()) sent.push(line.trim());
    recall.current = sent.length;
    let cleared = false;
    const act: Actions = {
      /* Through the shell's own link handling, so the visor wipe runs and
         the new page takes over this overlay's history entry. */
      navigate: (href) => {
        const a = document.createElement("a");
        a.href = href;
        a.hidden = true;
        panel.current?.append(a);
        window.setTimeout(() => {
          a.click();
          a.remove();
        }, 0);
      },
      boxbox: () => {
        onBoxbox();
        close();
      },
      setMuted: (muted) => {
        setShell({ muted });
        const ls = safeStorage("local");
        if (muted) ls?.setItem(STORAGE.mute, "1");
        else ls?.removeItem(STORAGE.mute);
      },
      clear: () => {
        cleared = true;
        setEntries([]);
      },
      exit: close,
    };
    const blocks = run(line, act);
    if (!cleared) print(line, blocks);
  };

  const syncCaret = () => setCaret(input.current?.selectionStart ?? value.length);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      const { value: next, options } = complete(value);
      setValue(next);
      setCaret(next.length);
      if (options.length) print(value, [{ kind: "text", lines: [options.join("   ")] }]);
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!sent.length) return;
      e.preventDefault();
      recall.current = Math.max(0, Math.min(sent.length, recall.current + (e.key === "ArrowUp" ? -1 : 1)));
      const next = sent[recall.current] ?? "";
      setValue(next);
      setCaret(next.length);
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    }
  };

  /* Keep the input's caret at the end after a programmatic change. */
  useLayoutEffect(() => {
    const el = input.current;
    if (el && document.activeElement === el && el.selectionStart !== caret) el.setSelectionRange(caret, caret);
  }, [caret, value]);

  return createPortal(
    <div className="term" role="dialog" aria-modal="true" aria-label="Team radio" data-theme="dark" ref={panel}>
      <div className="term__bar">
        <p className="term__title">
          Team radio <span className="term__channel">Pit to car · #78</span>
        </p>
        <button type="button" className="icon-btn term__close" onClick={close} aria-label="Close team radio">
          <Icon name="x" size={20} />
        </button>
      </div>
      <div className="term__log" ref={log} role="log" aria-live="polite" aria-label="Radio log">
        {entries.map((entry) => (
          <div className="term__entry" key={entry.id}>
            {entry.cmd !== undefined && (
              <p className="term__echo">
                <span className="term__prompt" aria-hidden="true">
                  {PROMPT}
                </span>{" "}
                <span className="sr-only">Command: </span>
                {entry.cmd}
              </p>
            )}
            {entry.blocks.map((b, i) =>
              b.kind === "text" ? (
                b.lines.map((l, j) => (
                  <p className="term__out" key={`${i}-${j}`}>
                    {l}
                  </p>
                ))
              ) : (
                <table className="term__table" key={i} aria-label={b.label}>
                  <thead>
                    <tr>
                      {b.head.map((h) => (
                        <th scope="col" key={h}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r) => (
                      <tr key={r.join("|")}>
                        {r.map((c, k) => (
                          <td key={k}>{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ),
            )}
          </div>
        ))}
      </div>
      <form
        className="term__line"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="term__prompt" htmlFor="term-input">
          {PROMPT}
          <span className="sr-only"> Radio command</span>
        </label>
        <span className="term__field">
          <span className="term__mirror" ref={mirror} aria-hidden="true">
            {value.slice(0, caret)}
            <span className="term__caret" key={typed} />
            {value.slice(caret)}
          </span>
          <input
            id="term-input"
            className="term__input"
            ref={input}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setCaret(e.target.selectionStart ?? e.target.value.length);
              setTyped((t) => t + 1);
            }}
            onKeyDown={onKeyDown}
            onKeyUp={syncCaret}
            onSelect={syncCaret}
            onClick={syncCaret}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            tabIndex={0}
            data-autofocus
          />
        </span>
      </form>
    </div>,
    document.body,
  );
}
