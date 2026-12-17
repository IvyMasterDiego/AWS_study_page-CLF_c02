# Cloud Practitioner CLF-C02 · Guía de estudio

**Ver la página:** https://ivymasterdiego.github.io/AWS_study_page-CLF_c02/

Página web para preparar el examen **AWS Certified Cloud Practitioner (CLF-C02)** en **español e inglés**. Funciona en móvil, tablet y escritorio, con tema claro u oscuro.

## Qué incluye

- **Plan:** plan de estudio por semanas y días, casillas de avance (se guardan en el navegador), explicación de cada tema, videos y enlaces oficiales.
- **Kit:** hoja de repaso con buscador, pares de servicios que se confunden, planes de soporte, glosario español–inglés y consejos para el día del examen.
- **Práctica:** preguntas estilo CLF-C02 con explicación. Al terminar la ronda completa (65 preguntas) muestra una nota estimada en la escala de AWS (100–1000, se aprueba con 700), el resultado por módulo y las preguntas falladas.
- Cuenta regresiva hasta el examen, botón de tema claro/oscuro y botón de idioma (ES / EN). El idioma inicial es el del navegador y se recuerda.

## Estructura

```
index.html            Estructura de la página (los textos llevan data-i18n)
css/styles.css        Estilos y diseño responsivo
js/app.js             Lógica: pestañas, plan, avance, tema, buscador, práctica, cuenta regresiva
js/i18n.js            Idioma: detección, textos y cambio ES / EN
js/planner.js         Reparte los temas en días según la fecha, los días libres y el tiempo
js/data.js            Datos sin idioma: tiempo y prioridad de cada tema, videos
js/lang/es.js         Textos y contenido en español (temas, explicaciones, repaso, glosario, preguntas)
js/lang/en.js         Lo mismo en inglés, con las mismas claves
js/sync.js            Cuenta (usuario + contraseña) y avance guardado en la nube con Firebase
js/firebase-config.js Datos de tu proyecto de Firebase (vacío = sin cuenta, solo este navegador)
tools/check-lang.js   Comprueba que es.js y en.js tengan las mismas claves
tests/unit/           Pruebas de la lógica sin navegador (planner, banco de preguntas)
tests/e2e/            Pruebas de la página completa con Playwright
tests/e2e/pages/      Page objects: una clase por sección (plan, kit, práctica, cuenta)
tests/e2e/support/    Fixtures comunes y el sustituto de Firebase para las pruebas
tests/server.js       Servidor estático que usan las pruebas
playwright.config.js  Navegadores, servidor y reportes de las pruebas
```

La página no requiere instalación ni compilación; Node solo hace falta para las pruebas.

## Pruebas

Pruebas automáticas con [Playwright](https://playwright.dev) en Chromium, Firefox, WebKit y móviles (Pixel 7 y iPhone 14). Cubren navegación, idioma, tema, plan por fecha, kit, práctica (incluido el resultado por módulo), cuenta y accesibilidad (axe-core, WCAG 2.1 AA).

```bash
npm install
npx playwright install        # descarga los navegadores (una sola vez)
npm test                      # todo
npm run test:chromium         # más rápido: unitarias + Chromium
npm run test:ui               # modo interactivo
npm run test:report           # abre el último reporte HTML
```

- Las pruebas **nunca tocan Firebase real**: los scripts de Firebase se sustituyen por `tests/e2e/support/firebase-mock.js` y cualquier otra petición externa se bloquea.
- La fecha está fija (lunes 2 de marzo de 2026) y el azar tiene semilla, así cada corrida da el mismo resultado.
- Si la página lanza un error de JavaScript, la prueba falla.
- En GitHub Actions (`.github/workflows/tests.yml`) corren en cada push a `main`/`dev` y en cada pull request; el reporte queda como artefacto.

## Uso local

Abre `index.html` en el navegador, o sirve la carpeta con un servidor sencillo:

```bash
python -m http.server 8000
```

Luego entra a `http://localhost:8000`.

## Publicar en GitHub Pages

1. Sube el repositorio a GitHub.
2. En **Settings → Pages**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
3. La página queda en https://ivymasterdiego.github.io/AWS_study_page-CLF_c02/

## Cuenta para guardar el avance (Firebase)

Con una cuenta (usuario y contraseña) el avance se guarda en la nube y sigue en cualquier dispositivo. Configuración única, gratis:

1. Entra a https://console.firebase.google.com y crea un proyecto (sin Google Analytics).
2. **Build → Authentication → Get started → Sign-in method**: activa **Email/Password**.
3. **Build → Firestore Database → Create database** (modo producción). En la pestaña **Rules** pega esto y publica:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /progress/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```

4. **⚙ Project settings → Your apps → Web (</>)**: registra una app y copia `apiKey`, `authDomain`, `projectId` y `appId` en `js/firebase-config.js`.
5. **Authentication → Settings → Authorized domains**: agrega `ivymasterdiego.github.io` (`localhost` ya viene incluido).

Al entrar, el botón 👤 aparece arriba. El usuario se guarda por dentro como `usuario@clf-c02.app`; no se usa ningún correo real.

## Personalizar

- **Plan por fecha:** cada persona elige su fecha de examen, los días de la semana que no puede estudiar y cuánto tiempo tiene entre semana y en fin de semana. La guía reparte los temas en días reales y los agrupa según el tiempo disponible. Sin fecha, muestra el plan completo en orden ("Día 1, Día 2…"). Todo se guarda en el navegador.
- **Contenido y preguntas:** edita `js/lang/es.js` y `js/lang/en.js` (mismas claves en ambos). Después corre `node tools/check-lang.js` para confirmar que no falta nada en ningún idioma.
- **Tiempos:** cada tema tiene un tiempo estimado y una prioridad en `TOPIC_META` (`js/data.js`); si el tiempo no alcanza, se quitan primero los opcionales.
- **Agregar un idioma:** crea `js/lang/xx.js` con las mismas claves, cárgalo en `index.html` y súmalo a `SUPPORTED` en `js/i18n.js`.
- **Lógica del reparto:** `js/planner.js`.

## Fuentes

[AWS Certification](https://aws.amazon.com/certification/certified-cloud-practitioner/) · [Blog de AWS en español](https://aws.amazon.com/es/blogs/aws-spanish/examenes-practicos-gratuitos-y-100-en-espanol-para-que-obtenga-su-certificacion/) · [Tutorials Dojo](https://tutorialsdojo.com/aws-support-plans/)

## Licencia

[MIT](LICENSE) © 2026 IvyMasterDiego. AWS y los nombres de sus servicios son marcas de Amazon; este proyecto no está afiliado a AWS.
