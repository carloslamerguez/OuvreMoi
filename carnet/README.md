# Carnet de pêche (Expo / iPhone)

Architecture : [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md).

## Tester sur l'iPhone avec Expo Go

Prérequis, une seule fois :
1. Sur l'ordinateur (Windows, Mac ou Linux), installer **Node.js LTS** (≥ 20) : https://nodejs.org
2. Sur l'iPhone, installer **Expo Go** depuis l'App Store.

Puis :

```bash
git clone https://github.com/carloslamerguez/OuvreMoi.git
cd OuvreMoi
git checkout claude/determined-bardeen-gg1kk4
cd carnet
npm install
npm start
```

Un QR code s'affiche : scanne-le avec l'appareil photo de l'iPhone, qui ouvre Expo Go.
L'ordinateur et l'iPhone doivent être sur le **même Wi-Fi**. Sinon : `npm run tunnel`.

## Commandes

| Commande | Rôle |
|---|---|
| `npm start` | serveur de dev (QR code pour Expo Go) |
| `npm test` | tests unitaires du domaine (Jest) |
| `npm run typecheck` | vérification TypeScript |

## Organisation

- `src/app/` : écrans (expo-router)
- `src/domain/` : calculs purs, testés (`__tests__/`)
- `src/db/` : SQLite, migrations versionnées, accès aux données
- `src/services/` : GPS, photos, sauvegarde
- `src/ui/`, `src/theme/` : composants terrain et thèmes

## Aperçu navigateur (sans ordinateur ni Expo Go)

`npm run preview:web` produit `dist-web/carnet-apercu.html`, un fichier unique et autonome.
La base SQLite tourne en WebAssembly (sql.js) et se sauvegarde dans le navigateur.
Dans cet aperçu, il n'y a ni vibration, ni GPS fiable, ni export : il sert seulement à juger les écrans.
