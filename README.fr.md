<p align="center"><a href="https://leiaperch.github.io/encore-une/"><img src="docs/images/banner.jpg" alt="Écran-titre d'Encore Une ! : Valentin tient un seau d'eau pendant qu'Alfred, rouge de colère, passe la porte" width="100%"></a></p>

<h1 align="center">Encore Une !</h1>

<p align="center">Les parents sont sortis. Alfred, le majordome, est chargé de te surveiller. Pauvre Alfred.<br>
Un jeu de farces en 3D pour téléphone, en hommage à ONE (Amstrad CPC, 1986).<br>
<a href="https://leiaperch.github.io/encore-une/">Jouer dans le navigateur</a> · <a href="README.md">Read in English</a></p>

Tu es Valentin. Tu ramasses ce qui traîne dans la maison, tu poses un piège sur le chemin d'Alfred et tu files. Il devient rouge et te court après. Tant qu'il est en colère, chaque nouvelle farce rapporte plus, jusqu'à cinq fois les points.

Tes propres pièges marchent aussi sur toi.

| | |
|---|---|
| ![Alfred reçoit une tarte à la crème dans le salon](docs/images/pie.jpg) | ![Valentin explore la maison la nuit avec une lampe torche](docs/images/night.jpg) |
| **Le jour**, une maison de poupée pleine de choses sur lesquelles trébucher. | **La nuit**, tu ne vois que ce que la lampe éclaire. |

<p align="center">
<img src="docs/images/title-portrait.jpg" alt="Écran-titre en portrait" width="31%">
<img src="docs/images/workshop.jpg" alt="Alfred se fait avoir dans l'atelier" width="31%">
<img src="docs/images/bedroom.jpg" alt="Trois étages de la maison, avec la chambre au milieu" width="31%">
</p>

## Ce qu'il y a dans le jeu

- Une maison de 30 pièces, cinq niveaux sur un week-end et un mode sans fin
- Trois étoiles par niveau : un score à atteindre, un défi, et ne jamais se faire attraper
- Dix objets à poser, à lancer, à percher sur une porte ou à glisser sur un fauteuil
- Des armoires pour se cacher et des escaliers pour s'enfuir
- Portrait et paysage, tactile et clavier, sans connexion

| Objet | Ce qu'il fait à Alfred |
|---|---|
| Peau de banane | Il glisse, parfois jusqu'au piège suivant |
| Râteau | Le manche fait le reste |
| Seau d'eau | Tombe d'une porte et laisse une flaque glissante |
| Tarte à la crème | Il n'y voit plus rien |
| Pot de colle | Il reste collé, donc facile à viser |
| Coussin péteur | Demande un fauteuil et un peu de patience |

Les autres sont le tabouret, le ballon, le caillou et les billes.

## Le mode 1986

Une option affiche la maison en gros pixels, avec les 27 couleurs de l'Amstrad CPC.

![La même maison en mode 1986](docs/images/pixels-1986.jpg)

ONE a été écrit par Gil Espeche chez EH Services, le futur Titus. Ce jeu garde les 30 pièces vues de côté, les dix poches numérotées et le majordome qui devient rouge. Tout le code, les modèles et les sons ont été refaits, et rien ne vient de l'original.

## Commandes

| Action | Tactile | Clavier |
|---|---|---|
| Se déplacer | Toucher un endroit de la maison, ou les flèches | ← → |
| Sauter | Bouton Sauter | Espace ou ↑ |
| Prendre l'escalier, se cacher, reprendre un piège | Bouton rouge | Entrée ou ↓ |
| Poser ou lancer un objet | Toucher sa poche | 1 à 0 |

## Le lancer

Il suffit de Node 20 ou plus récent. Il n'y a rien à installer ni à compiler.

```bash
npm start
npm test
```

`npm start` affiche une adresse à ouvrir aussi sur un téléphone du même wifi. `npm test` vérifie les règles et fait jouer tous les niveaux par un robot.

## Comment c'est fait

- [`src/game.js`](src/game.js) contient toutes les règles et ne sait rien de l'affichage.
- [`src/items.js`](src/items.js) et [`src/levels.js`](src/levels.js) contiennent les objets et les niveaux. C'est là que se règle la difficulté.
- [`src/kit.js`](src/kit.js), [`src/perso.js`](src/perso.js) et [`src/maison.js`](src/maison.js) modèlent les personnages et la maison par le code, avec three.js. Aucun fichier 3D n'est chargé.
- [`src/audio.js`](src/audio.js) synthétise la musique et les bruitages.
- [`tools/equilibre.js`](tools/equilibre.js) joue 60 parties par niveau pour mesurer la difficulté.

En changeant un fichier du jeu, augmente `CACHE` dans `sw.js` pour que les joueurs reçoivent la nouvelle version.

## Construire l'application Android

```bash
npm run apk
```

Il faut le SDK Android. L'APK sort dans `android/app/build/outputs/apk/release/`, tourne sur Android 7 ou plus récent et ne demande aucun accès à Internet.

Sans clé, l'APK porte la clé d'essai de la machine. Pour utiliser la tienne, crée `android/cle.properties` avec `fichier`, `alias` et `motdepasse`. Git ignore ce fichier, garde donc une copie ailleurs.

## Crédits et droits

Jeu de Léïa Percherancier ([Altaxia](https://www.altaxia.fr)).

Musique : *Dans l'antre du roi de la montagne*, Edvard Grieg (domaine public). Moteur 3D : three.js (MIT). Polices : Spicy Rice et Grandstander (SIL Open Font License).

Pas de licence libre. Tu peux lire le code ; demande avant de le réutiliser.
