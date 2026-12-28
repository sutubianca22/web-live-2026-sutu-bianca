import React, { useEffect, useState } from "react";

const storageKey = "reading-queue";
const filterLabels = { all: "Toate", remaining: "Rămase", read: "Citite" };

const isValidItem = (item) =>
  item !== null &&
  typeof item === "object" &&
  typeof item.id === "string" &&
  item.id !== "" &&
  typeof item.title === "string" &&
  item.title !== "" &&
  typeof item.read === "boolean";

function loadItems(storage, initialItems) {
  try {
    const stored = JSON.parse(storage.getItem(storageKey));
    return Array.isArray(stored) && stored.every(isValidItem) ? stored : initialItems;
  } catch {
    return initialItems;
  }
}

const matchesFilter = (item, filter) => filter === "all" || (filter === "read" ? item.read : !item.read);

function QueueForm({ onAdd }) {
  const [title, setTitle] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setTitle("");
  };

  return (
    <form className="row" onSubmit={handleSubmit}>
      <label>
        Titlul cărții <input name="title" value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <button>Adaugă cartea</button>
    </form>
  );
}

function QueueFilter({ filter, counts, onChange }) {
  return (
    <div className="filters" aria-label="Filtre de lectură">
      {Object.entries(filterLabels).map(([name, label]) => (
        <button key={name} type="button" aria-pressed={filter === name} onClick={() => onChange(name)}>
          {label} ({counts[name]})
        </button>
      ))}
    </div>
  );
}

function QueueItem({ item, onToggle, onRemove }) {
  return (
    <li>
      <label className={item.read ? "read" : undefined}>
        <input type="checkbox" checked={item.read} onChange={() => onToggle(item.id)} />
        {item.title}
      </label>
      <button type="button" onClick={() => onRemove(item.id)}>
        Elimină {item.title}
      </button>
    </li>
  );
}

function QueueList({ items, onToggle, onRemove }) {
  if (items.length === 0) return <p role="status">Nu există cărți în această vedere.</p>;

  return (
    <ul>
      {items.map((item) => (
        <QueueItem key={item.id} item={item} onToggle={onToggle} onRemove={onRemove} />
      ))}
    </ul>
  );
}

export default function ReadingQueue({ storage, initialItems, createItemId }) {
  const [items, setItems] = useState(() => loadItems(storage, initialItems));
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    storage.setItem(storageKey, JSON.stringify(items));
  }, [items, storage]);

  const addItem = (title) => {
    const newItem = { id: createItemId(), title, read: false };
    setItems((current) => [...current, newItem]);
  };

  const toggleItem = (id) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, read: !item.read } : item)));
  };

  const removeItem = (id) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const counts = {
    all: items.length,
    remaining: items.filter((item) => !item.read).length,
    read: items.filter((item) => item.read).length,
  };

  return (
    <main>
      <h1>Coada de lectură</h1>
      <QueueForm onAdd={addItem} />
      <QueueFilter filter={filter} counts={counts} onChange={setFilter} />
      <QueueList
        items={items.filter((item) => matchesFilter(item, filter))}
        onToggle={toggleItem}
        onRemove={removeItem}
      />
    </main>
  );
}
