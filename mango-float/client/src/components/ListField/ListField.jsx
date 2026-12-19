// File: client/src/components/ListField/ListField.jsx
// Purpose: Edits a string list as comma-separated text, or one item per line when multiline.

import { useState } from 'react';

export default function ListField({ id, value, onChange, multiline = false, placeholder }) {
  const separator = multiline ? '\n' : ',';
  const [text, setText] = useState(value.join(multiline ? '\n' : ', '));

  function handleChange(event) {
    const raw = event.target.value;
    setText(raw);
    onChange(
      raw
        .split(separator)
        .map((item) => item.trim())
        .filter(Boolean)
    );
  }

  const Field = multiline ? 'textarea' : 'input';

  return (
    <Field
      id={id}
      value={text}
      placeholder={placeholder}
      rows={multiline ? 3 : undefined}
      onChange={handleChange}
    />
  );
}