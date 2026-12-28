import React from "react";

export default function CapacitySummary({ used, capacity, remaining }) {
  return (
    <p role="status">
      {used} din {capacity} locuri ocupate; {remaining} rămase.
    </p>
  );
}