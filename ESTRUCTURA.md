# Logos Intranet · cómo están repartidos los archivos (desde la v327)

- `index.html`: solo el esqueleto de la página (26 KB).
- `css/intranet.css`: todos los estilos.
- `img/`: imágenes de la interfaz.
- `js/00-cargador.js`: carga los módulos y tiene los «relevos» (si alguien pulsa un botón de un módulo que aún no ha llegado, espera a que llegue y lo ejecuta).
- `js/01…09-intranet.js`: el **núcleo**, lo del día a día (entrada, Mi espacio, personas, atención, citas, fichaje, proyectos).
- `js/mod-admin.js`, `mod-informes.js`, `mod-contenidos.js`, `mod-familias.js`: los **módulos**. Se descargan en segundo plano nada más abrir la página.

Todos los archivos llevan `?v=NNN` en `index.html`: al subir una versión nueva, el navegador descarga lo nuevo.
Para pedir cambios, enviar el zip de la carpeta completa del repo.
