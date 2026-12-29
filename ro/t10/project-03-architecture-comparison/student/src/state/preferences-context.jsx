import React, { createContext, useContext, useReducer } from "react";

const fontSizes = [16, 20, 24];
const initialPreferences = { compact: false, fontSize: 16 };
const PreferencesContext = createContext(null);

export function preferencesReducer(state, action) {
  switch (action.type) {
    case "layout/toggled":
      return { ...state, compact: !state.compact };
    case "font/selected":
      return fontSizes.includes(action.payload) ? { ...state, fontSize: action.payload } : state;
    case "preferences/reset":
      return { ...initialPreferences };
    default:
      return state;
  }
}

export function PreferencesProvider({ children }) {
  const [preferences, dispatch] = useReducer(preferencesReducer, initialPreferences);

  const value = {
    preferences,
    toggleLayout: () => dispatch({ type: "layout/toggled" }),
    setFontSize: (size) => dispatch({ type: "font/selected", payload: size }),
    reset: () => dispatch({ type: "preferences/reset" }),
  };

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (context === null) throw new Error("usePreferences trebuie folosit în interiorul PreferencesProvider");
  return context;
}
