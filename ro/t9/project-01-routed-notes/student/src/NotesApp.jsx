import React, { useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";

function NoteNotFound() {
  return (
    <main>
      <h1>Notița nu a fost găsită</h1>
      <Link to="/notes">Înapoi la notițe</Link>
    </main>
  );
}

function PageNotFound() {
  return (
    <main>
      <h1>Pagina nu a fost găsită</h1>
      <Link to="/notes">Înapoi la notițe</Link>
    </main>
  );
}

function NoteList({ store }) {
  const notes = store.list();

  return (
    <main>
      <h1>Notițe</h1>
      <Link to="/notes/new">Notiță nouă</Link>
      {notes.length === 0 ? (
        <p>Nu există notițe.</p>
      ) : (
        <ul>
          {notes.map((note) => (
            <li key={note.id}>
              <Link to={`/notes/${note.id}`}>{note.title}</Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function NoteDetail({ store }) {
  const { noteId } = useParams();
  const note = store.get(noteId);

  if (!note) return <NoteNotFound />;

  return (
    <main>
      <h1>{note.title}</h1>
      <p>{note.body}</p>
      <Link to={`/notes/${note.id}/edit`}>Editează notița</Link> <Link to="/notes">Înapoi la notițe</Link>
    </main>
  );
}

function NoteForm({ heading, initialTitle, initialBody, cancelTo, onSave }) {
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const values = { title: title.trim(), body: body.trim() };
    if (!values.title) {
      setError("Titlul este obligatoriu.");
      return;
    }
    onSave(values);
  };

  return (
    <main>
      <h1>{heading}</h1>
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="note-title">Titlu</label>
        <input id="note-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        <label htmlFor="note-body">Conținut</label>
        <textarea id="note-body" value={body} onChange={(event) => setBody(event.target.value)} />
        {error && <p role="alert">{error}</p>}
        <button type="submit">Salvează notița</button>
      </form>
      <Link to={cancelTo}>Anulează</Link>
    </main>
  );
}

function NewNote({ store }) {
  const navigate = useNavigate();

  const save = (values) => {
    const note = store.create(values);
    navigate(`/notes/${note.id}`, { replace: true });
  };

  return <NoteForm heading="Notiță nouă" initialTitle="" initialBody="" cancelTo="/notes" onSave={save} />;
}

function EditNote({ store }) {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const note = store.get(noteId);

  if (!note) return <NoteNotFound />;

  const save = (values) => {
    store.update(note.id, values);
    navigate(`/notes/${note.id}`, { replace: true });
  };

  return (
    <NoteForm
      key={note.id}
      heading="Editează notița"
      initialTitle={note.title}
      initialBody={note.body}
      cancelTo={`/notes/${note.id}`}
      onSave={save}
    />
  );
}

export default function NotesApp({ store }) {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/notes" replace />} />
      <Route path="/notes" element={<NoteList store={store} />} />
      <Route path="/notes/new" element={<NewNote store={store} />} />
      <Route path="/notes/:noteId" element={<NoteDetail store={store} />} />
      <Route path="/notes/:noteId/edit" element={<EditNote store={store} />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}