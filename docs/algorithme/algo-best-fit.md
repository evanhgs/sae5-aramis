# Algorithme de bin-packing 3D — Méthode retenue

> Problème NP-difficile : aucune solution universelle optimale n'existe.
> On recourt à une **heuristique** pour obtenir une bonne solution en temps polynomial.

---

## Algorithmes candidats

| Algorithme | Description |
|---|---|
| First Fit Decreasing/Increasing | Trie les pièces par taille croissante ou décroissante avant placement |
| Best Fit | Minimise l'espace libre restant dans le conteneur après chaque placement |
| Next Fit | Ouvre un nouveau conteneur si l'objet ne rentre pas dans le courant |
| Bottom-Left | Place chaque objet le plus en bas et à gauche possible |
| Bottom-Left Fill | Variante BL qui remplit aussi les espaces vides interstitiels |
| Algorithme génétique | Explore l'espace de solutions via sélection, croisement et mutation |
| BAWFL | Basic Algorithm Without Forward Looking — placement séquentiel sans anticipation |

---

## Nos contraintes métier

Une fois qu'un préparateur pose un colis sur la palette, **il ne peut pas le déplacer** — le déplacer impliquerait de tout réorganiser.

Le placement doit donc se faire **étage par étage**, de bas en haut. Il est interdit de laisser un colis en suspension. Le seul mouvement autorisé est la **rotation** du colis avant pose.

---

## Solution retenue : BFDH (Best Fit Decreasing Height)

Les colis, **déjà triés par poids décroissant** (ordre d'arrivée imposé), sont placés le plus bas possible en minimisant l'espace gaspillé.

### Principe de gestion des espaces libres

À chaque placement, l'espace occupé est retiré et **trois nouveaux espaces libres** sont générés :

| Espace | Coordonnées et dimensions |
|---|---|
| À droite | `(x + l, y, z, dx - l, dy, dz)` |
| Devant | `(x, y + w, z, l, dy - w, dz)` |
| Au-dessus | `(x, y, z + h, l, w, dz - h)` |

La liste `free_spaces` est mise à jour après chaque colis. Les espaces invalides (dimensions nulles ou négatives) sont supprimés.

```
free_spaces = [ { x, y, z, dx, dy, dz }, ... ]
```

---

## Algorithme de base

```python
free_spaces = [palette]

for colis in ordre_arrivee:

    best = None

    for orientation in rotations(colis):
        for space in free_spaces:
            if fit(orientation, space):
                score = score(space)
                if best is None or score < best.score:
                    best = placement

    placer(colis, best)
    update(free_spaces)
```

**Complexité :** `O(n × rotations × espaces)` ≈ **O(n²)** — suffisant pour une dizaine de colis.

---

## Contraintes de stabilité physique

Deux contraintes supplémentaires garantissent qu'une pose est physiquement réaliste :

### 1. Surface de support minimale (≥ 80 %)

```
Aire_support ≥ 0.8 × A_base
```

Au moins 80 % de la base du colis doit reposer sur des colis sous-jacents (ou sur la palette).

### 2. Centre de gravité dans la zone de support

```
cx = x + l/2
cy = y + w/2
(cx, cy) ∈ surface_support
```

Le centre de gravité projeté doit tomber dans la surface effectivement supportée.

---

## Algorithme final (avec stabilité)

```python
free_spaces = [palette]
placed_boxes = []

for box in ordre_arrivee:

    best = None

    for orientation in rotations(box):
        for space in free_spaces:
            if fit(box, space):
                placement = position(space)

                if stable(placement, placed_boxes):
                    score = heuristic(space)
                    if best is None or score < best.score:
                        best = placement

    place(best)
    update(free_spaces)
    placed_boxes.append(best)
```

---

## Fonction de stabilité

```python
stable(p, placed_boxes):

    if p.z == 0:
        return True  # repose directement sur la palette

    A_base = p.l * p.w
    A_support = 0
    support_rects = []

    for b in placed_boxes:
        if b.z + b.h == p.z:              # b est juste en dessous de p
            inter = intersection(p, b)
            if inter.area > 0:
                A_support += inter.area
                support_rects.append(inter)

    if A_support < 0.8 * A_base:          # surface insuffisante
        return False

    cx = p.x + p.l / 2
    cy = p.y + p.w / 2

    if not point_in_rects(cx, cy, support_rects):  # CdG non supporté
        return False

    return True
```

---

## Fonction heuristique de score

Un espace est préféré s'il minimise (dans cet ordre de priorité) :

```python
score = (
    z,                    # priorité 1 : le plus bas possible
    volume_espace_restant, # priorité 2 : gaspillage minimal
    y,                    # priorité 3 : le plus en avant
    x,                    # priorité 4 : le plus à gauche
)
```

**Complexité finale : O(n²)**
