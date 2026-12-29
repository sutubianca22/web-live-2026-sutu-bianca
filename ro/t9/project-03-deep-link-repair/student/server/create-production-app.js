import express from "express";
import { extname, resolve } from "node:path";

export function createProductionApp({ clientDirectory, apiRouter, requestLog = [] }) {
  // Aceasta reproduce defectul din producție, păstrând sănătatea, API-ul și
  // comportamentul fișierelor statice reale. Implementați aici politica restrânsă de livrare SPA.
  const app = express();
  const directory = resolve(clientDirectory);

  app.use((request, _response, next) => {
    requestLog.push(`request:${request.method} ${request.path}`);
    next();
  });

  app.get("/health", (_request, response) => {
    response.json({ data: { status: "ok" } });
  });

  app.use("/api", (_request, _response, next) => {
    requestLog.push("api-boundary");
    next();
  }, apiRouter);

  app.use((_request, _response, next) => {
    requestLog.push("static");
    next();
  });
  app.use("/assets", express.static(resolve(directory, "assets"), { immutable: true, maxAge: "1y", redirect: false }));
  app.use(express.static(directory, { index: false, redirect: false }));

  app.use((request, response, next) => {
    const isNavigation =
      ["GET", "HEAD"].includes(request.method) &&
      Boolean(request.accepts("html")) &&
      extname(request.path) === "";

    if (!isNavigation) return next();

    requestLog.push("spa-fallback");
    response.sendFile("index.html", { root: directory }, (error) => {
      if (error) next(error);
    });
  });

  app.use((_request, response) => {
    requestLog.push("final-404");
    response.status(404).type("text/plain").send("Nu a fost găsit");
  });

  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    requestLog.push("error-500");
    response.status(500).json({ error: { code: "delivery_failed", message: "Livrarea clientului a eșuat" } });
  });

  return app;
}
