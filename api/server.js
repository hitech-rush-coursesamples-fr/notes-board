// API du tableau de notes : les notes sont stockées dans PostgreSQL, l'adresse de la base se trouve dans la variable DATABASE_URL
const fs = require("fs");
const http = require("http");
const { Pool } = require("pg");

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port)) {
  console.error("Bad PORT: " + process.env.PORT);
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("Database connection failed: DATABASE_URL is not set");
  process.exit(1);
}
const databaseUrl = new URL(process.env.DATABASE_URL);
if (process.env.DB_PASSWORD_FILE) {
  // mot de passe de la base lu dans le fichier du secret, sans le saut de ligne final ; il a priorité sur le mot de passe de DATABASE_URL
  const password = fs.readFileSync(process.env.DB_PASSWORD_FILE, "utf8").replace(/\r?\n$/, "");
  databaseUrl.password = encodeURIComponent(password);
}
const pool = new Pool({ connectionString: databaseUrl.toString() });
// Une connexion inactive coupée (base arrêtée ou redémarrée) n'est pas une erreur de requête :
// la requête suivante se reconnectera et, si la base est indisponible, handle() écrira son erreur dans le journal
pool.on("error", () => {});

// Texte de l'erreur ; pour un refus sur localhost, Node regroupe deux tentatives (IPv6 et IPv4) — on prend IPv4
function reason(err) {
  if (err.errors && err.errors.length) {
    const v4 = err.errors.find((e) => e.address && !e.address.includes(":"));
    return (v4 || err.errors[0]).message;
  }
  return err.message || err.code || String(err);
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body) + "\n");
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

async function handle(req, res) {
  const path = req.url.split("?")[0];
  const log = (status, note) => console.log(`${req.method} ${path} ${status}` + (note ? " " + note : ""));
  if (req.method === "GET" && path === "/") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Notes API\n");
  }
  try {
    if (req.method === "GET" && path === "/notes") {
      const r = await pool.query("SELECT id, text FROM notes ORDER BY id");
      log(200);
      return send(res, 200, r.rows);
    }
    const one = path.match(/^\/notes\/(\d+)$/);
    if (req.method === "GET" && one) {
      const r = await pool.query("SELECT id, text FROM notes WHERE id = $1", [Number(one[1])]);
      if (r.rows.length === 0) {
        log(404, "Note not found");
        return send(res, 404, { error: "Note not found" });
      }
      log(200);
      return send(res, 200, r.rows[0]);
    }
    if (req.method === "POST" && path === "/notes") {
      let text = "";
      try {
        text = String(JSON.parse(await readBody(req)).text || "").trim();
      } catch {
        text = "";
      }
      if (!text) {
        log(400, "Empty note");
        return send(res, 400, { error: "Empty note" });
      }
      const r = await pool.query("INSERT INTO notes (text) VALUES ($1) RETURNING id, text", [text]);
      log(201);
      return send(res, 201, r.rows[0]);
    }
    log(404, "Not found");
    send(res, 404, { error: "Not found" });
  } catch (err) {
    console.error("Database error: " + reason(err));
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Internal Server Error\n");
  }
}

async function main() {
  try {
    await pool.query("CREATE TABLE IF NOT EXISTS notes (id serial PRIMARY KEY, text text NOT NULL)");
  } catch (err) {
    console.error("Database connection failed: " + reason(err));
    process.exit(1);
  }
  if (process.env.GREETING) console.log(process.env.GREETING);
  const db = databaseUrl.pathname.slice(1);
  console.log("Connected to database " + db);
  http.createServer(handle).listen(port, () => console.log("API listening on port " + port));
}

// docker stop et Ctrl+C dans docker compose up — quitter immédiatement, avec le code 0
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => process.exit(0));

main();
