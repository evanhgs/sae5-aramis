# Visualisation 3D du support — Algorithme de bin-packing

## 1. Présentation de la feature

La **visualisation 3D du support** est affichée dans la page de traitement
préparateur (`app/src/app/preparateur/traitement/page.tsx`) et dans la page
d'aide à la création (`app/src/app/preparateur/creation-colis/`).

Elle répond au besoin **F-PREP-05** du cahier des charges :

> _Affichage 3D interactif du support en cours de construction.
> Le colis en cours de placement est mis en surbrillance (orange éclatant)._

### Ce que l'utilisateur voit

- Une palette ou un combi rendu en 3D (Three.js, OrbitControls).
- Chaque colis **validé** est posé à sa position calculée sur le support
  (couleur beige `#d4b896`).
- Les colis **manquants** sont affichés en rouge semi-transparent (`#ef4444`,
  opacity 0.4).
- Le colis **actuellement en cours de prélèvement** est orange vif (`#f97316`).
- La vue est interactive : rotation à la souris / au doigt, zoom, pan.

---

## 2. Flux de données

```
API  GET /api/support/actif
       │
       │  retourne : lignes[], typeContenant, hauteurCm/longueurCm/largeurCm
       ▼
TraitementPage   (page.tsx)
       │
       │  props : lignes: LigneSupportDTO[], typeContenant, currentLigneId
       ▼
SupportViewer3D  (features/packing/SupportViewer3D.tsx)
       │
       │  filtre les lignes TERMINE + MANQUANT
       │  mappe en PackingColis[] (dimensions + quantitePreparee)
       ▼
packColis()      (features/packing/binPack.ts)
       │
       │  retourne ColisPlace[] : positions x, y, z + dims effectives
       ▼
Three.js scene   BoxGeometry par colis placé
```

### Types clés

```typescript
// Entrée
type PackingColis = {
  id: number;
  largeurCm: number;   // axe X (largeur palette)
  longueurCm: number;  // axe Z (profondeur palette)
  hauteurCm: number;   // axe Y (vertical)
  quantite: number;    // instances à placer
  statut: "TERMINE" | "MANQUANT";
};

// Sortie
type ColisPlace = PackingColis & {
  x: number;   // coin bas-gauche-avant, en cm
  y: number;
  z: number;
  // largeurCm / longueurCm peuvent différer si le colis a été pivoté
};
```

Les dimensions du contenant :

| Type    | Largeur (X) | Longueur (Z) |
|---------|-------------|--------------|
| PALETTE | 80 cm       | 120 cm       |
| COMBI   | 71,5 cm     | 76 cm        |

---

## 3. Évolution de l'algorithme

### 3.1 Algorithme initial — Shelf (étagères)

**Principe** : placer les colis ligne par ligne (X), rang par rang (Z), couche
par couche (Y). Chaque colis avance le curseur X ; quand la largeur est
dépassée, on passe au rang suivant ; quand la profondeur est dépassée, on monte
d'une couche.

**Problème** : un rang est contraint par le colis le plus profond de la ligne.
Dès que les colis ont des profondeurs mixtes, des **trous horizontaux énormes**
apparaissent entre rangs. Aucune rotation. Taux de remplissage < 50 % sur un
support réaliste.

### 3.2 Algorithme intermédiaire — Extreme Points (Crainic 2008)

**Principe** : maintenir une liste de "points extrêmes" — coins générés par les
faces extérieures des colis posés. Chaque nouveau colis est essayé à tous ces
points, dans les deux orientations horizontales. On choisit le point avec le
`y` minimal (gravité), puis `z`, puis `x`.

**Amélioration** : les colis se collent les uns aux autres, plus de grands
espaces vides en hauteur.

**Limite** : les points extrêmes ne couvrent que ~3n positions candidats
(n = nombre de colis posés). Quand des colis de hauteurs très différentes
créent des "vallées" dans le paysage de hauteur, un petit colis ne trouve pas
la vallée car aucun point extrême ne la pointe exactement.

### 3.3 Algorithme retenu — Height Map + Sliding Window Max 2D

**Principe** : discretiser l'empreinte de la palette en une grille de cellules
de 1 cm × 1 cm. Maintenir un **tableau de hauteur** (`heightMap[z*W + x]`)
indiquant la hauteur occupée en chaque cellule. Pour chaque colis, scanner
**toutes les positions (x, z)** valides et retenir celle qui minimise la
hauteur de pose.

C'est l'approche utilisée en industrie pour la palettisation automatisée
(variante du "Skyline packing").

---

## 4. Algorithme Height Map — description détaillée

### 4.1 Intuition

Imaginez que vous regardez la palette par le dessus. Chaque colonne (x, z)
a une hauteur : c'est le sommet du dernier colis posé à cet endroit. On
appelle ce paysage la **carte de hauteur**.

Pour poser un nouveau colis d'empreinte w × d, il faut trouver une région
w × d dans cette carte de hauteur où la **hauteur maximale** est la plus
basse possible : c'est là que le colis "tombera" (gravité).

```
Vue de dessus — carte de hauteur (valeurs en cm)

       x →
  z  ┌───┬───┬───┬───┬───┐
  ↓  │ 0 │ 0 │28 │28 │ 0 │
     ├───┼───┼───┼───┼───┤
     │ 0 │ 0 │28 │28 │ 0 │   ← vallée à gauche et à droite d'un grand colis
     ├───┼───┼───┼───┼───┤
     │ 0 │ 0 │ 0 │ 0 │ 0 │
     └───┴───┴───┴───┴───┘

Un petit colis 2×2 trouvera la position (0,0) : hauteur max dans la région = 0.
```

### 4.2 Défi de performance : maximum régional 2D

La force brute serait : pour chaque position (x, z), parcourir les w × d
cellules de l'empreinte pour en calculer le max. Coût : O(n × W × D × w × d).
Pour W=80, D=120, w=d=15, n=100 → ~2 milliards d'opérations. Trop lent.

**Solution** : le **sliding window maximum 2D** via une **file de monotonie
(monotone deque)**, réduisant à **O(W × D) par colis** :

1. **Passe horizontale** : pour chaque ligne z, calculer en O(W) avec un deque
   le tableau `rowMax[z][x] = max(hm[z][x .. x+wi-1])`.

2. **Passe verticale** : pour chaque colonne x, calculer en O(D) avec un deque
   le tableau `regionMax[z][x] = max(rowMax[z .. z+di-1][x])`.

Le résultat : `regionMax[z][x]` = hauteur de pose si le colis est ancré en
(x, z). Coût total : O(W × D) par orientation, soit O(n × W × D) global.
Pour n=100, W=80, D=120 → **960 000 opérations** — instantané.

### 4.3 Pseudocode

```
function computeRegionMax(heightMap, W, D, wi, di):
  // Passe 1 — fenêtre horizontale de taille wi
  rowMax[z][x] = max sur hm[z][x .. x+wi-1]

    pour chaque ligne z:
      deque = file vide  // indices x en ordre décroissant de hauteur
      pour x de 0 à W-1:
        // Retirer les indices moins hauts que hm[z][x]
        tant que deque non vide ET hm[z][deque.arrière] ≤ hm[z][x]:
          retirer deque.arrière
        ajouter x à deque.arrière
        // Retirer l'indice sorti de la fenêtre
        si deque.avant ≤ x - wi:
          retirer deque.avant
        // Enregistrer quand la fenêtre est pleine
        si x ≥ wi-1:
          rowMax[z][x - wi + 1] = hm[z][deque.avant]

  // Passe 2 — fenêtre verticale de taille di
  regionMax[z][x] = max sur rowMax[z .. z+di-1][x]

    pour chaque colonne x:
      (même logique que passe 1 sur les z)

  retourner regionMax


function packColis(colis, contenant):
  W = round(contenant.largeurCm)
  D = round(contenant.longueurCm)
  heightMap = tableau W×D initialisé à 0

  instances = expand(colis par quantite)
  trier instances par volume décroissant  // les plus grands en premier

  pour chaque boîte dans instances:
    orientations = [(largeur, longueur), (longueur, largeur)]
    // si base carrée, une seule orientation

    bestY = +∞ ; bestX = 0 ; bestZ = 0 ; bestW = ? ; bestD = ?

    pour chaque (w, d) dans orientations:
      wi = ceil(w) ; di = ceil(d)
      si wi > W ou di > D : continuer

      regionMax = computeRegionMax(heightMap, W, D, wi, di)

      pour z de 0 à D-di:
        pour x de 0 à W-wi:
          y = regionMax[z][x]
          si y < bestY  OU  (y = bestY ET z < bestZ)  OU  ... :
            bestY = y ; bestX = x ; bestZ = z
            bestW = w ; bestD = d ; found = true

    si not found : ignorer ce colis (palette pleine)

    // Mettre à jour la carte de hauteur
    pour z de bestZ à bestZ+ceil(bestD)-1:
      pour x de bestX à bestX+ceil(bestW)-1:
        heightMap[z][x] = bestY + boîte.hauteurCm

    ajouter ColisPlace(bestX, bestY, bestZ, bestW, bestD) au résultat

  retourner résultat
```

### 4.4 Rotation horizontale

Chaque colis est essayé dans deux orientations dans le plan horizontal :
- **Orientation 1** : largeurCm sur X, longueurCm sur Z
- **Orientation 2** : longueurCm sur X, largeurCm sur Z (rotation 90°)

La hauteur (Y) n'est jamais modifiée : les colis ne sont pas retournés
sur le côté (contrainte de stabilité en entrepôt).

Si la base est carrée (largeur ≈ longueur), une seule orientation est testée.

### 4.5 Contrainte de stabilité (≤ 40 % dans le vide)

Après avoir calculé `y = regionMax[z][x]`, l'algorithme vérifie que la position
est physiquement stable avant de la retenir :

```
supportedCells = nb de cellules dans l'empreinte où hm[cell] == y
supportRatio   = supportedCells / (wi × di)
position valide ssi supportRatio ≥ 0.60
```

Si une cellule est à une hauteur inférieure à `y`, la face inférieure du colis
flotte au-dessus d'elle — elle ne supporte rien. On rejette les positions où
plus de 40 % du colis serait dans le vide.

**Cas plancher** (`y = 0`) : la palette elle-même supporte tout, le ratio est
toujours 1,0 → aucune vérification nécessaire.

**Early exit** : la vérification s'arrête dès que :
- assez de cellules supportées sont trouvées → `true` immédiatement
- les cellules restantes ne suffisent plus à atteindre 60 % → `false` immédiatement

Cela maintient les performances : la plupart des positions sont rejetées en
quelques itérations.

**Conséquence** : un petit colis qui ne "tient" qu'à un coin sera rejeté à
cette position et sera placé ailleurs (sur le sol ou sur un plateau plus plat).

### 4.6 Tri par volume décroissant

Les colis sont triés du plus grand au plus petit volume avant placement.
Cela suit l'heuristique **BFD (Best Fit Decreasing)** : les grands colis
posés en premier forment un "plancher" stable, et les petits colis remplissent
les espaces résiduels.

---

## 5. Comparaison des algorithmes

| Critère                       | Shelf       | Extreme Points | Height Map ✓ |
|-------------------------------|-------------|----------------|--------------|
| Positions testées par colis   | 1 (curseur) | ~3n (coins)    | W × D (tous) |
| Remplit les vallées           | Non         | Partiel        | Oui          |
| Rotation horizontale          | Non         | Oui            | Oui          |
| Complexité par colis          | O(n)        | O(n²)          | O(W × D)     |
| Complexité totale             | O(n)        | O(n³)          | O(n × W × D) |
| Taux de remplissage (estimé)  | ~45 %       | ~65 %          | ~80–85 %     |
| Implémentation                | Triviale    | Modérée        | Modérée      |

Pour W=80, D=120, n=100 :
- Extreme Points : ~3×10⁶ ops
- Height Map     : ~10⁶ ops  ← plus rapide ET meilleur résultat

---

## 6. Fichiers concernés

| Fichier | Rôle |
|---------|------|
| `app/src/features/packing/binPack.ts` | Algorithme Height Map + types |
| `app/src/features/packing/SupportViewer3D.tsx` | Rendu Three.js (OrbitControls) |
| `app/src/app/preparateur/traitement/page.tsx` | Intégration dans la page préparateur |
| `app/src/db/schema.ts` | `typeContenantEnum`, champs `hauteurCm`/`longueurCm`/`largeurCm` dans `ligneSupport` |
| `app/src/app/api/support/actif/route.ts` | Retourne les lignes avec dimensions produit et `typeContenant` |

---

## 7. Détails d'implémentation Three.js

### Système de coordonnées

```
Y ↑
  │   Z (profondeur, vers le fond)
  │  ╱
  │ ╱
  └────── X (largeur)
  (origine = coin avant-gauche-bas de la palette)
```

### Centrage des meshes

Three.js positionne les `BoxGeometry` par leur centre. La conversion
coin bas-gauche → centre :

```typescript
mesh.position.set(
  (c.x + c.largeurCm / 2) * SCALE,   // centre X
  (c.y + c.hauteurCm / 2) * SCALE,   // centre Y
  (c.z + c.longueurCm / 2) * SCALE,  // centre Z
);
```

`SCALE = 0.05` → 1 cm = 0.05 unités Three.js.

### Pourquoi `largeurCm` / `longueurCm` sont surchargés dans ColisPlace

Quand un colis est pivoté (orientation 2 choisie), ses dimensions effectives
sont inversées. `packColis()` retourne les champs `largeurCm` et `longueurCm`
avec les valeurs **après rotation** afin que `SupportViewer3D` construise
la bonne géométrie sans avoir à connaître la logique de rotation.

---

## 8. Limites connues

- **Résolution 1 cm** : les positions de départ sont sur une grille entière.
  Deux colis de 10,5 cm placés côte à côte occupent 22 cm (2 × ceil(10,5))
  au lieu de 21 cm. Perte maximale : `n × 1 cm` par axe — négligeable.

- **Pas de retournement vertical** : un colis 30 × 10 × 8 n'est jamais posé
  sur sa tranche (8 cm de base). En entrepôt, cela serait instable ou interdit.

- **Greedy (non optimal global)** : comme tous les algorithmes pratiques de
  bin-packing (NP-difficile), le résultat est optimal localement à chaque
  étape mais pas nécessairement globalement. Pour notre usage (visualisation),
  c'est largement suffisant.
