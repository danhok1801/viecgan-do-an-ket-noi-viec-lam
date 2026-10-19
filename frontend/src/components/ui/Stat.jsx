import React from 'react';

export function Stat({ label, value, note }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <b>{value}</b>
      {note && <small>{note}</small>}
    </div>
  );
}

export default Stat;
