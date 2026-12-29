import { useState } from "react";

const fontSizes = [16, 20, 24];
const initialPreferences = { compact: false, fontSize: 16 };

export function useLiftedPreferences() {
  const [preferences, setPreferences] = useState(initialPreferences);

  return {
    preferences,
    toggleLayout() {
      setPreferences((current) => ({ ...current, compact: !current.compact }));
    },
    setFontSize(value) {
      if (!fontSizes.includes(value)) return;
      setPreferences((current) => ({ ...current, fontSize: value }));
    },
    reset() {
      setPreferences(initialPreferences);
    },
  };
}
