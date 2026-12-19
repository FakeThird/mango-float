// File: client/src/components/StaffField/StaffField.jsx
// Purpose: Edits staff as one "Name | Role" entry per line.

import { useState } from 'react';

const format = (staff) =>
  staff.map((member) => (member.role ? `${member.name} | ${member.role}` : member.name)).join('\n');

function parse(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, ...roleParts] = line.split('|');
      return { name: name.trim(), role: roleParts.join('|').trim() };
    })
    .filter((member) => member.name);
}

export default function StaffField({ id, value, onChange }) {
  const [text, setText] = useState(format(value));

  return (
    <textarea
      id={id}
      rows={3}
      value={text}
      placeholder="Name | Role"
      onChange={(event) => {
        setText(event.target.value);
        onChange(parse(event.target.value));
      }}
    />
  );
}