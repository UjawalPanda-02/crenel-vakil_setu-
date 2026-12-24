"use client";
import { useState } from "react";

const fields = [
  { id: "name", label: "Full name", type: "text", hint: "Enter your name." },
  {
    id: "email",
    label: "Professional email",
    type: "email",
    hint: "Enter a valid email address.",
  },
  { id: "city", label: "City", type: "text", hint: "Enter your city." },
];
export function PilotForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <form
      autoComplete="off"
      className="panel"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="notice">
        Registration hasn’t opened yet. You can check the fields locally.
        Nothing is sent or saved. Please leave out client details.
      </p>
      {fields.map(({ id, label, type, hint }) => (
        <div className="field" key={id}>
          <label htmlFor={id}>{label}</label>
          <input
            id={id}
            type={type}
            required
            maxLength={150}
            aria-invalid={!!errors[id]}
            aria-describedby={errors[id] ? id + "-error" : undefined}
            onBlur={(event) => {
              const input = event.currentTarget;
              setErrors({
                ...errors,
                [id]: input.validity.valid && input.value.trim() ? "" : hint,
              });
            }}
            onChange={() => {
              if (errors[id]) setErrors({ ...errors, [id]: "" });
            }}
          />
          {errors[id] && (
            <span role="alert" id={id + "-error"}>
              {errors[id]}
            </span>
          )}
        </div>
      ))}
      <label>
        Practice type
        <select defaultValue="" required>
          <option value="" disabled>
            Select practice type
          </option>
          <option>Individual advocate</option>
          <option>Chambers</option>
          <option>Law firm</option>
        </select>
      </label>
      <label className="check">
        <input type="checkbox" required />I agree to be contacted about the
        pilot.
      </label>
      <button className="button primary" type="submit" disabled>
        Request access
      </button>
    </form>
  );
}
