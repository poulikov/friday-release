# friday-release

Релиз в пятницу — весёлая 3D IT-аркада (Three.js + TypeScript + React): переживи 10 волн багов до босса Техдолга, открывай оружие за заслуги и качай карьеру.

## Играть онлайн

- https://www.poulikov.ru/friday-release/
- https://poulikov.github.io/friday-release/

## Как устроена публикация

Игра опубликована через классический **GitHub Pages** из ветки `gh-pages` (папка `/ (root)`).
Сборка на ветке `gh-pages` самодостаточная: `index.html` + упакованный бандл в `bundle/` + `.nojekyll`.

При каждом обновлении файлов в ветке `gh-pages` GitHub автоматически пересобирает и публикует сайт.
