# kit-src : composants Liquid Glass de BioConvert

`BioConvert/kit.js` et `BioConvert/kit.css` sont construits ici à partir du kit
**Liquid Glass UI** (https://github.com/bilalgursen/liquid-glass, licence MIT,
© 2026 Bilal Abdullah Gürşen), commit `e02835cd98ed050471b017bdecff44c73a7ee37b`.

`src/main.tsx` monte les composants du kit dans la page (sans framework côté page) et expose
`window.LGKit` : `tabs`, `select`, `button`, `action`, `group`, `accordion`, `toast`.
Chaque fonction rend `{update(props), unmount()}`.

## Reconstruire

1. Copier le dossier `src/components/liquid-glass` du dépôt du kit (au commit ci-dessus) dans
   `kit-src/src/components/liquid-glass` (pas gardé ici : ~1 Mo, à reprendre tel quel).
2. `npm install` puis `npx vite build` dans `kit-src/` : écrit `../kit.js` et `../kit.css` ; remettre en tête de `kit.js` la ligne `/*! … MIT … */` (licences du kit, de React et de Tailwind).
3. Changer `?v=` des deux liens dans `BioConvert/index.html`.

`node_modules/` et `src/components/` ne doivent pas être envoyés sur le dépôt (le site est public).

## Pièges

- Pas de remise à zéro globale de Tailwind (elle casserait la page) : seulement le thème et les utilitaires.
- **Aucune couche CSS (`layer()`)** : les règles de la page, sans couche, l'emportaient sur
  toutes celles du kit (`button{padding:0}`, `*{box-sizing}` : libellé de Copier coupé, verre absent).
- Les icônes passées au kit portent `fill`/`stroke` en attributs : la loupe des onglets copie le
  DOM sans les styles de la page (sinon icône noire pleine pendant le déplacement).
