# EasyPiso

Aplicación móvil multiplataforma (Android e iOS) para encontrar compañero de piso. En lugar de anuncios de habitaciones, EasyPiso pone el foco en las personas: cada usuario crea un perfil con su zona, presupuesto y hábitos de convivencia, descubre otros perfiles mediante swipe y, cuando dos personas se dan like mutuamente, se produce un match y pueden hablar por chat dentro de la propia app.

## Funcionalidades

- Registro e inicio de sesión con correo y contraseña.
- Onboarding en dos pasos para completar el perfil (zona, presupuesto, hábitos, cualidades y hobbies).
- Descubrimiento de perfiles con tarjetas de swipe y modal de detalle.
- Match bidireccional con overlay animado cuando ambos usuarios se dan like.
- Chat en tiempo real con indicador de escritura, doble tick de leído y scroll automático.
- Lista de chats con vista previa del último mensaje e indicador de mensajes no leídos.
- Panel de notificaciones (nuevos likes y mensajes) y notificaciones locales.
- Perfil editable con foto, cualidades y hobbies.
- Ajustes de cuenta, notificaciones, apariencia (tema claro/oscuro) e idioma.
- Multiidioma: español, valenciano, inglés y francés.

## Tecnologías

| Área | Tecnología |
| --- | --- |
| Frontend | Ionic, Angular, TypeScript |
| Compilación móvil | Capacitor (Android e iOS) |
| Backend | Firebase Authentication, Cloud Firestore y Firebase Storage |
| Multiidioma | @ngx-translate |
| Notificaciones | @capacitor/local-notifications |
| Preferencias locales | @capacitor/preferences |
| Diseño | Figma (baja, media y alta fidelidad) |

No hay servidor propio ni API propia: toda la lógica de datos se apoya en Firebase.

## Cómo funciona el match

1. Al dar like, se guarda un documento en `likes/{miUID}/liked/{otroUID}`.
2. En ese momento se comprueba si existe el like inverso en `likes/{otroUID}/liked/{miUID}`.
3. Si existe, hay match: se muestra el overlay y se habilita el chat entre ambos.
4. El identificador del chat se construye uniendo los dos UID ordenados alfabéticamente, de modo que las dos personas siempre acaban en la misma conversación, sin duplicados.

## Modelo de datos (Firestore)

- `usuarios/{uid}`: datos del perfil (nombre, edad, zona preferida, presupuesto, fumador, mascotas, cualidades, hobbies, imagen y estado del onboarding).
- `likes/{uid}/liked/{otroUid}` y `dislikes/{uid}/disliked/{otroUid}`: reacciones de cada usuario, con marca de tiempo.
- `chats/{chatId}/mensajes/{mensajeId}`: mensajes con texto, emisor, marca de tiempo y estado de lectura.
- `notificaciones/{uid}/items/{notifId}`: notificaciones de likes y mensajes.

## Puesta en marcha

### Requisitos

- Node.js (versión LTS reciente) y npm.
- Ionic CLI: `npm install -g @ionic/cli`
- Un proyecto de Firebase con Authentication (correo/contraseña), Firestore y Storage activados.

### Instalación

```bash
git clone https://github.com/PauSanchez11/EasyPisoApp.git
cd EasyPisoApp
npm install
```

Si npm muestra conflictos de dependencias, usa `npm install --legacy-peer-deps`.

### Configuración de Firebase

Las credenciales no se incluyen en el repositorio. Para ejecutar la app, copia las plantillas y rellénalas con los datos de tu proyecto de Firebase:

```bash
cp src/environments/environment.example.ts src/environments/environment.ts
cp src/environments/environment.example.ts src/environments/environment.prod.ts
cp android/app/google-services.example.json android/app/google-services.json
```

Después edita `environment.ts` y `environment.prod.ts` con tus valores (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId` y `appId`), y sustituye `google-services.json` por el archivo que descargues desde la consola de Firebase.

Se recomienda configurar las reglas de seguridad de Firestore para que solo accedan usuarios autenticados.

### Ejecución en el navegador

```bash
ionic serve
```

### Ejecución en Android

```bash
ionic build
npx cap sync android
npx cap open android
```

## Estado del proyecto y mejoras previstas

- Notificaciones push reales con Firebase Cloud Messaging (actualmente son locales).
- Porcentaje de compatibilidad entre perfiles, mostrado en la tarjeta de swipe.
- Carrusel de fotos en el perfil.
- Bloqueo y denuncia de usuarios.
- Verificación de estudiante y sistema de valoración entre usuarios.
- Pulido del modo oscuro.

## Autor

Pau Sánchez Talavera · [LinkedIn](https://www.linkedin.com/in/pau-sanchez-talavera-378626367)
