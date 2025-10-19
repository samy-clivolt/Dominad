<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# Je cherche la meilleure solution node js pour telecharger des videos youtube temporaire via un un environnement serverless vercel

La meilleure solution pour télécharger temporairement des vidéos YouTube dans un environnement serverless sur Vercel avec Node.js est d'utiliser la librairie JavaScript pure `ytdl-core` ou son fork avancé `@ybd-project/ytdl-core`. L'installation et l'utilisation sont compatibles avec Vercel, contrairement aux solutions basées sur Python ou Docker qui nécessitent des privilèges ou des environnements non supportés en serverless Vercel.[^1][^2][^3][^4]

### Librairies recommandées

- **ytdl-core** : C’est la solution la plus stable, populaire et compatible avec serverless sur Vercel. Elle permet de télécharger et de streamer les vidéos YouTube directement via Node.js sans dépendance native.[^4][^5][^1]
- **@ybd-project/ytdl-core** : Ce fork apporte des améliorations en vitesse et stabilité, notamment pour contourner certaines restrictions de YouTube et s’adapte bien à l'exécution serverless. Il requiert Node 16+ et peut s'utiliser comme `ytdl-core`.[^2]


### Points de vigilance

- Les fichiers doivent être stockés temporairement, idéalement en mémoire (via Buffer), car l’écriture sur le filesystem de Vercel (`/tmp`) est limitée et éphémère.[^6]
- YouTube impose des limites et peut ralentir ou bloquer le téléchargement sur certains liens : le rate-limiting est un point faible connu sur toutes les solutions Node.js pures, y compris `ytdl-core`.[^1]
- Ne pas utiliser `youtube-dl` (Python) ou `yt-dlp` qui nécessitent un environnement Docker ou des privilèges non disponibles sur Vercel serverless.[^3]


### Exemple d’implémentation

```js
import ytdl from 'ytdl-core';
import { Readable } from 'stream';

export default async function handler(req, res) {
  const { url } = req.query;
  if (!url) {
    res.status(400).send('No URL provided');
    return;
  }

  // Streamer la vidéo vers la réponse HTTP (fichier temporaire)
  res.setHeader('Content-Disposition', 'attachment; filename="video.mp4"');
  ytdl(url, { filter: 'audioandvideo' }).pipe(res);
}
```

Ce handler API Vercel stream directement la vidéo YouTube vers l'utilisateur sans écrire sur le disque, ce qui est optimal pour du temporaire.[^5][^4][^1]

### Alternatives plus avancées

- Utiliser le fork `@ybd-project/ytdl-core` pour contourner certaines limitations et tirer profit des améliorations récentes du projet.[^2]
- Éviter les solutions type Apify, youtube-dl, ou Docker, incompatibles avec Vercel serverless sans backends dédiés.[^7][^3]


### Résumé

La solution la plus adaptée au contexte Node.js + Vercel serverless est `ytdl-core` ou son fork, en streaming HTTP direct ou manipulation de Buffer pour usage temporaire. Veillez à ne pas dépasser les limites d'exécution et de stockage Vercel, et à bien respecter les conditions d’utilisation de YouTube.[^3][^4][^1][^2]
<span style="display:none">[^10][^11][^12][^13][^14][^15][^16][^17][^18][^19][^20][^8][^9]</span>

<div align="center">⁂</div>

[^1]: https://github.com/vercel/vercel/discussions/4738

[^2]: https://github.com/ybd-project/ytdl-core

[^3]: https://stackoverflow.com/questions/75950247/vercel-error-with-youtube-dl-exec-and-next-js

[^4]: https://www.npmjs.com/package/ytdl-core

[^5]: https://github.com/fent/node-ytdl-core

[^6]: https://dev.to/pprathameshmore/youtube-downloader-with-node-js-and-react-js-48jl

[^7]: https://apify.com/store/video-downloader/download-videos-from-youtube-with-nodejs

[^8]: https://www.youtube.com/watch?v=af7W0Hy0LEE

[^9]: https://www.youtube.com/watch?v=5hvhKgkRzIs

[^10]: https://vercel.com/templates/other/nodejs-serverless-function-express

[^11]: https://github.com/Wengiel31/Node.JS-YouTube-video-downloader

[^12]: https://vercel.com/templates/backend/nodejs-serverless-function-express

[^13]: https://blog.ldtalentwork.com/2019/06/26/how-to-make-a-global-node-module-for-downloading-and-converting-youtube-videos/

[^14]: https://www.youtube.com/watch?v=ogF_WMzUqok

[^15]: https://stackoverflow.com/questions/74282002/using-pdfjs-dist-on-vercel-serverless-function

[^16]: https://stackoverflow.com/questions/68172746/download-a-youtube-video-in-node-js-using-ytdl

[^17]: https://www.youtube.com/watch?v=EDzNcWlsUSw

[^18]: https://www.youtube.com/watch?v=vdGGVLubWTg

[^19]: https://www.reddit.com/r/nextjs/comments/14d8xuy/nextjs_ytdlcore_youtube_downloader/

[^20]: https://v0.app/chat/yt-video-downloader-5K7txFmFXDB

