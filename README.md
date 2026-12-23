# Път към йога

Prototype du site de Никол, professeure de yoga en ligne (chaîne YouTube [@path_to_yoga](https://www.youtube.com/@path_to_yoga)).

- En bulgare : https://johnolir.github.io/path-to-yoga/
- En anglais : https://johnolir.github.io/path-to-yoga/en/
- La page du cours : https://johnolir.github.io/path-to-yoga/kurs/

Rien n'est vendu et rien n'est envoyé : le formulaire de la page du cours montre seulement à quoi il ressemblera. Le site demande aux moteurs de recherche de ne pas l'indexer (`noindex` dans `src/pages/layout.js`) tant que Никол n'a pas validé.

## Changer un texte

Tous les textes sont dans deux fichiers, avec les mêmes clés :

- `src/content/bg.js` (bulgare)
- `src/content/en.js` (anglais)

La liste des vidéos est dans `src/content/catalog.json`. Après une modification :

```
npm run build
npm run check
```

Puis `git add -A`, `git commit`, `git push`. GitHub met le site à jour en une minute environ. Il n'y a aucune dépendance à installer, Node suffit.

## Comment c'est fait

| Dossier | Contenu |
| --- | --- |
| `src/pages` | le HTML des pages |
| `src/js/scene` | le paysage peint, en WebGL2 sans bibliothèque |
| `src/js` | la marche, le choix d'une pratique, les parcours, le lecteur vidéo |
| `src/css` | une feuille par partie de la page |
| `art` | les pinceaux qui ont peint les images, et les originaux dans `art/masters` |
| `docs` | le site construit, publié par GitHub Pages (ne pas modifier à la main) |

Sans WebGL2, si l'appareil demande moins d'animations ou s'il est trop lent, la marche devient une suite de pages illustrées avec les mêmes textes.

Les vues fixes se refont en ouvrant `art/stills.html?v=<vue>` dans un navigateur, par exemple `?v=week1`.

## Ce qui attend Никол

- le nom, le programme et le prix du cours (la page dit partout que c'est une proposition) ;
- son texte de présentation, et où elle s'est formée comme professeure (rien n'est inventé, donc rien n'est écrit) ;
- le vouvoiement : le site dit « вие », ses vidéos passent souvent de l'un à l'autre ;
- les photos, l'extrait de sa voix, les phrases tirées de ses vidéos ;
- les commentaires YouTube cités, sans nom d'auteur ;
- le nom de la chienne, entendu dans une vidéo et écrit « Тифа ».

Quand tout est validé, enlever `noindex` de `src/pages/layout.js` et les mentions de prototype dans les deux fichiers de textes.

## Droits

Les photos, la voix, les vidéos et les citations appartiennent à Никол. La police [Ysabeau](https://github.com/CatharsisFonts/Ysabeau) est sous licence SIL OFL 1.1 (`src/assets/fonts/OFL.txt`).
