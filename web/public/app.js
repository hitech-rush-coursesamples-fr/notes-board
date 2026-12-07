// Code de la page : la liste des notes et le bouton « Ajouter ». La page ne s'adresse qu'à son propre serveur, et celui-ci à l'API.
const list = document.getElementById("notes");
const status = document.getElementById("status");
const form = document.getElementById("form");
const input = document.getElementById("text");

async function load() {
  try {
    const response = await fetch("/api/notes");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const notes = await response.json();
    list.replaceChildren(...notes.map((note) => {
      const item = document.createElement("li");
      item.textContent = note.text;
      return item;
    }));
    status.textContent = "";
  } catch {
    status.textContent = "Impossible de charger les notes";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  try {
    const response = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    input.value = "";
    await load();
  } catch {
    status.textContent = "Impossible d'enregistrer la note";
  }
});

load();
