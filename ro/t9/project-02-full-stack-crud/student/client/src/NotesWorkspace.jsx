import React, { useEffect, useState } from "react";

// Păstrați aceste primitive: spațiul de lucru finalizat trebuie să dețină un singur ciclu de
// reîmprospătare a serverului abandonabil/pentru cea mai recentă cerere și stare locală separată pentru formular/trimitere.

const emptyForm = { selectedId: null, title: "", body: "" };
const formFromNote = (note) => ({ selectedId: note.id, title: note.title, body: note.body });

export default function NotesWorkspace({ api }) {
  const [notes, setNotes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    let isLatest = true;
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError("");

    const load = async () => {
      try {
        const data = await api.list({ signal: controller.signal });
        if (!isLatest) return;
        setNotes(data);
        setForm((current) =>
          current.selectedId && !data.some((note) => note.id === current.selectedId) ? emptyForm : current
        );
        setIsLoading(false);
      } catch {
        if (!isLatest) return;
        setLoadError("Notițele nu au putut fi încărcate.");
        setIsLoading(false);
      }
    };

    load();

    return () => {
      isLatest = false;
      controller.abort();
    };
  }, [api, refreshCount]);

  const isBusy = isLoading || isSubmitting;

  const selectForm = (nextForm) => {
    setForm(nextForm);
    setActionError("");
  };

  const refresh = () => {
    setActionError("");
    setRefreshCount((count) => count + 1);
  };

  const save = async (event) => {
    event.preventDefault();
    const input = { title: form.title.trim(), body: form.body.trim() };
    if (!input.title) {
      setActionError("Titlul este obligatoriu.");
      return;
    }
    setActionError("");
    setIsSubmitting(true);
    try {
      if (form.selectedId) {
        const saved = await api.update(form.selectedId, input);
        setNotes((current) => current.map((note) => (note.id === saved.id ? saved : note)));
        setForm(formFromNote(saved));
      } else {
        const saved = await api.create(input);
        setNotes((current) => [...current, saved]);
        setForm(formFromNote(saved));
      }
    } catch {
      setActionError("Notița nu a putut fi salvată.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const remove = async () => {
    const id = form.selectedId;
    setActionError("");
    setIsSubmitting(true);
    try {
      await api.remove(id);
      setNotes((current) => current.filter((note) => note.id !== id));
      setForm(emptyForm);
    } catch {
      setActionError("Notița nu a putut fi ștearsă.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const errorMessage = actionError || loadError;

  return (
    <main>
      <h1>Notițe full-stack</h1>
      <button type="button" onClick={refresh} disabled={isSubmitting}>
        Reîmprospătează notițele
      </button>
      <button type="button" onClick={() => selectForm(emptyForm)} disabled={isSubmitting}>
        Notiță nouă
      </button>
      {isLoading && <p role="status">Se încarcă notițele…</p>}
      {isSubmitting && <p role="status">Se trimite…</p>}
      {!isBusy && !loadError && notes.length === 0 && <p role="status">Nu există notițe.</p>}
      {errorMessage && <p role="alert">{errorMessage}</p>}
      <ul>
        {notes.map((note) => (
          <li key={note.id}>
            <button type="button" onClick={() => selectForm(formFromNote(note))} disabled={isSubmitting}>
              {note.title}
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={save}>
        <label htmlFor="note-title">Titlu</label>
        <input
          id="note-title"
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
          disabled={isSubmitting}
        />
        <label htmlFor="note-body">Conținut</label>
        <textarea
          id="note-body"
          value={form.body}
          onChange={(event) => setForm({ ...form, body: event.target.value })}
          disabled={isSubmitting}
        />
        <button type="submit" disabled={isBusy}>
          Salvează notița
        </button>
        {form.selectedId && (
          <button type="button" onClick={remove} disabled={isBusy}>
            Șterge notița
          </button>
        )}
      </form>
    </main>
  );
}
