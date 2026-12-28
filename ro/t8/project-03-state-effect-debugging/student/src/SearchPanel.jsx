import React, { useEffect, useState } from "react";

const idleRequest = { status: "idle", results: [], error: null };

export default function SearchPanel({ search, debounceMs, minimumLength, onUnexpectedError }) {
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState(idleRequest);
  const term = query.trim();
  const isTooShort = term.length < minimumLength;

  useEffect(() => {
    if (term.length < minimumLength) {
      setRequest(idleRequest);
      return;
    }

    let isLatest = true;
    const controller = new AbortController();
    setRequest({ status: "loading", results: [], error: null });

    const timer = setTimeout(async () => {
      try {
        const results = await search(term, { signal: controller.signal });
        if (isLatest) setRequest({ status: "success", results, error: null });
      } catch (error) {
        if (!isLatest) return;
        onUnexpectedError(error);
        setRequest({ status: "error", results: [], error: "Căutarea nu este disponibilă." });
      }
    }, debounceMs);

    return () => {
      isLatest = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, search, debounceMs, minimumLength, onUnexpectedError]);

  const status = isTooShort ? "idle" : request.status;
  const results = isTooShort ? [] : request.results;

  let message = `Introduceți cel puțin ${minimumLength} caractere.`;
  if (status === "loading") message = "Se caută…";
  if (status === "success") message = results.length === 0 ? "Niciun rezultat." : `${results.length} rezultate.`;

  return (
    <section>
      <h1>Căutare în curs</h1>
      <label htmlFor="search-query">Caută subiecte</label>
      <input id="search-query" value={query} onChange={(event) => setQuery(event.target.value)} />
      {status === "error" ? <p role="alert">{request.error}</p> : <p role="status">{message}</p>}
      <ul>
        {results.map((result) => (
          <li key={result.id}>{result.title}</li>
        ))}
      </ul>
    </section>
  );
}