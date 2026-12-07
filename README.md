# Tableau de notes

Projet d'entraînement du cours Docker : une interface web, une API en Node.js et une base de données PostgreSQL. Les trois services sont décrits dans `compose.yaml` et se lancent avec une seule commande.

```text
Lancement :        docker compose up -d
Interface :        http://localhost:8080
API :              http://localhost:3000
Base de données :  non exposée à l'extérieur ; l'API y accède
```

## Lancement

`docker compose up -d`

## Paramètres

Les services lisent leurs paramètres dans des variables d'environnement :

- `DATABASE_URL` — API : l'adresse de la base de données, par exemple `postgresql://postgres:password@db:5432/notes`.
- `DB_PASSWORD_FILE` — API : le chemin du fichier qui contient le mot de passe de la base ; si elle est définie, le mot de passe est lu dans ce fichier et non dans `DATABASE_URL`.
- `PORT` — API : le port à l'intérieur du conteneur, 3000 par défaut.
- `TITLE` — interface : le titre au-dessus des notes ; sans elle, pas de titre.
- `COLOR` — interface : la couleur des boutons, par exemple `blue` ; sans elle, les boutons restent sans couleur.
- `API_URL` — interface : l'adresse de l'API, `http://api:3000` par défaut (définie dans `web/Dockerfile`).

## Adresses de l'API

- `GET /notes` — toutes les notes, JSON : `[{"id":1,"text":"Acheter du lait"}]`.
- `GET /notes/<numéro>` — une seule note ; si elle n'existe pas, 404.
- `POST /notes` avec le JSON `{"text":"…"}` — une nouvelle note.
