const express = require("express");
const app = express();
app.use(express.static("public", { index: false }));  // les fichiers de public/ sont lus sur le disque à chaque requête
app.use(express.json());

// Interface web du tableau de notes : sert la page et transmet à l'API ses requêtes sur les notes
const fs = require("fs");

const title = process.env.TITLE;  // valeur de la variable d'environnement TITLE
const color = process.env.COLOR;  // couleur des boutons, par exemple blue ou #2a7ae2
const apiUrl = process.env.API_URL;  // adresse de l'API ; par défaut, c'est le Dockerfile qui la définit

function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

// Page d'accueil : le serveur insère le titre tiré de TITLE et la couleur des boutons tirée de COLOR à chaque requête
app.get("/", (req, res) => {
  let html = fs.readFileSync("public/index.html", "utf8");
  html = html.replace(/<h1 id="title">[^<]*<\/h1>/, () => `<h1 id="title">${escapeHtml(title ?? "")}</h1>`);
  if (color) {
    html = html.replace('<style id="color"></style>', () => `<style id="color">button { background: ${escapeHtml(color)}; color: white; }</style>`);
  }
  res.type("html").send(html);
});

// Requête à l'API ; en cas d'échec, une ligne dans le journal et null
async function callApi(method, pathname, body) {
  try {
    const response = await fetch(apiUrl + pathname, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status >= 500) {
      console.error("API request failed: HTTP " + response.status);
      return null;
    }
    return response;
  } catch (err) {
    let cause = err.cause || err;
    if (cause.errors && cause.errors.length) {
      // Node regroupe en une seule erreur le refus pour un nom à deux adresses (IPv6 et IPv4) — on prend IPv4
      cause = cause.errors.find((e) => e.address && !e.address.includes(":")) || cause.errors[0];
    }
    console.error("API request failed: " + (cause.message || cause.code || err.message));
    return null;
  }
}

async function forward(res, response) {
  if (!response) {
    return res.status(502).json({ error: "API unavailable" });
  }
  res.status(response.status).type("json").send(await response.text());
}

app.get("/api/notes", async (req, res) => forward(res, await callApi("GET", "/notes")));
app.post("/api/notes", async (req, res) => forward(res, await callApi("POST", "/notes", { text: req.body?.text })));
// Lien vers une seule note, par exemple http://localhost:8080/notes/3
app.get("/notes/:id", async (req, res) => forward(res, await callApi("GET", "/notes/" + encodeURIComponent(req.params.id))));

// docker stop et Ctrl+C dans docker compose up — quitter immédiatement, avec le code 0
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => process.exit(0));

app.listen(80, () => console.log("Interface web du tableau démarrée"));
