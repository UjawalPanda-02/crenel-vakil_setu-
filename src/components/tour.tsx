"use client";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Play, X } from "lucide-react";
import { steps } from "./steps";
import { PilotLink } from "./shared";

export function Tour() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const { icon: Icon, heading, body } = steps[index];
  return (
    <>
      <button
        className="button secondary"
        onClick={() => {
          setIndex(0);
          dialog.current?.showModal();
        }}
      >
        <span className="play">
          <Play size={10} fill="currentColor" aria-hidden />
        </span>
        See how it works
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="tour-name"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="guide">
          <div className="line">
            <strong id="tour-name">Pilot walkthrough</strong>
            <button
              className="close"
              aria-label="Close walkthrough"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div className="slide" key={heading}>
              <Icon size={52} strokeWidth={1.25} aria-hidden />
              <small>
                Step {index + 1} of {steps.length}
              </small>
              <h2>{heading}</h2>
              <p>{body}</p>
            </div>
          </div>
          <div className="line">
            <button
              className="button secondary"
              disabled={!index}
              onClick={() => setIndex(index - 1)}
            >
              <ArrowLeft size={16} />
              Back
            </button>
            {index < steps.length - 1 ? (
              <button
                className="button primary"
                onClick={() => setIndex(index + 1)}
              >
                Next <ArrowRight size={16} />
              </button>
            ) : (
              <PilotLink />
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
