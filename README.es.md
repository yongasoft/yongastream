<p align="center">
  <a href="README.md"><img src="logo/dugme-en.svg" alt="English" height="28"></a>
  <a href="README.tr.md"><img src="logo/dugme-tr.svg" alt="Türkçe" height="28"></a>
  <a href="README.de.md"><img src="logo/dugme-de.svg" alt="Deutsch" height="28"></a>
  <a href="README.es.md"><img src="logo/dugme-es-secili.svg" alt="Español" height="28"></a>
  <a href="README.fr.md"><img src="logo/dugme-fr.svg" alt="Français" height="28"></a>
  <a href="README.pt-br.md"><img src="logo/dugme-pt-br.svg" alt="Português" height="28"></a>
  <a href="README.ru.md"><img src="logo/dugme-ru.svg" alt="Русский" height="28"></a>
  <a href="README.id.md"><img src="logo/dugme-id.svg" alt="Indonesia" height="28"></a>
  <a href="README.ja.md"><img src="logo/dugme-ja.svg" alt="日本語" height="28"></a>
</p>

<p align="center">
  <img src="logo/yonga-logo.svg" alt="yongastream" width="120">
</p>

# yongastream

**Convierte tu teléfono o tableta en un mando a distancia para tu PC.** Pulsa un botón en el teléfono: se ejecuta una macro en tu ordenador, se abre un programa, cambia el volumen. Si haces directos, conecta también OBS Studio: cambia la escena, se silencia el micrófono, se abre la pantalla de pausa, la cámara pasa a pantalla completa. Un streamer con un solo monitor puede controlarlo todo desde el teléfono sin salir del juego.

**OBS no es obligatorio.** Los botones, las macros, el audio y el control de ventanas funcionan sin él; al conectar OBS se añaden las funciones de directo.

<p align="center">
  <a href="https://github.com/yongasoft/yongastream/releases/latest"><img src="logo/indir-es.svg" alt="Descargar para Windows" height="64"></a>
</p>

<p align="center">
  <img src="logo/ekran/es-phone.png" alt="Panel de botones en un teléfono" width="190">
  <img src="logo/ekran/es-pc.png" alt="Paneles en el PC" width="640">
</p>

- **Sin cuenta de yongastream, sin nube.** Tus datos se quedan en tu propio ordenador y el teléfono se conecta por tu Wi-Fi de casa. Internet se usa solo para las funciones que actives: una cuenta de Twitch, Multidirecto, enlaces; además, una vez al día el programa comprueba si hay una versión nueva, algo que puedes desactivar ([todas las conexiones](PRIVACY.md) (inglés)).
- **Nada que instalar en el teléfono.** Se abre en el navegador del teléfono; puedes añadirlo a la pantalla de inicio.
- **Sin emulación de teclas:** los comandos de OBS pasan por la función WebSocket del propio OBS, así que funciona aunque un juego esté en primer plano.
- **Cualquiera puede leer el código.** Tú (o alguien de confianza) puede comprobar qué hace. La licencia está más abajo.

> **Estado: primera beta abierta.** Se ha probado poco con configuraciones reales de OBS, teléfonos y cuentas. Pruébalo una vez antes de un directo importante. **Esperamos tus comentarios:** [Issues](../../issues) o contact@yongasoft.com. **Solo Windows** por ahora.

| Idioma | Traducción |
|---|---|
| **Turco** | Idioma original |
| Los demás | Traducción por IA |

---

## Qué puede hacer

- **Panel de botones:** cambiar de escena, silenciar/activar el sonido, mostrar/ocultar fuentes, activar filtros, elegir una transición, iniciar/detener el directo, la grabación, el replay, la cámara virtual, el modo estudio, hacer una captura de pantalla. Los botones importantes pueden ser de "mantener para pulsar" o tener una cuenta atrás.
- **Modo pausa y cámara a pantalla completa:** un botón para la escena de pausa con los micrófonos silenciados; la cámara pasa a pantalla completa con un fundido suave.
- **Pantallas del directo:** pantallas de "empezamos enseguida", de pausa y de pausa corta (cuenta atrás, sonido de campana), banner de redes sociales. Se añaden a OBS con un clic y se actualizan en vivo. Vienen con un diseño listo; puedes cambiarlo por tu propia imagen.
- **Cuenta de Twitch (opcional; las cuentas de YouTube llegarán próximamente):** el chat en el teléfono y en el ordenador; seguidores, suscripciones, bits e incursiones (raids); el número de espectadores; una vista previa de tu propio directo. El programa solo lee, nunca escribe en tu chat. Probado con una cuenta real (13.12.2026), pero hasta ahora solo un poco.
- **Alertas en el directo:** una pantalla breve con una imagen, el nombre y un sonido cuando alguien te sigue, se suscribe, regala una suscripción, envía bits o hace una incursión (raid). Las direcciones de internet en los mensajes de los espectadores se filtran; puedes añadir palabras para ocultar.
- **Comandos de chat (experimental):** un espectador escribe `!nombre` y se ejecuta una macro que tú elegiste; tú decides quién puede usarlo y con qué frecuencia. Probado poco en un directo real hasta ahora; si lo pruebas, cuéntanoslo.
- **Multidirecto (experimental):** envía el único directo de OBS a varias plataformas sin recodificarlo. Cada plataforma tiene sus propias reglas sobre emitir en otros sitios al mismo tiempo; consúltalas antes de activarlo.
- **Banners de información, barras de progreso, contadores y listas** en el directo, controlados desde el teléfono.
- **Foto y clip:** un botón hace una foto o un clip del momento del directo.
- **Marcadores de edición:** mientras grabas, coloca marcadores como "corta aquí" o "arregla el sonido"; se guardan junto a la grabación en un archivo que también puede abrir tu programa de edición (Premiere y Final Cut).
- **Efectos de sonido:** reproduce sonidos como aplausos, una campana o una bocina con un botón.
- **Macros (Windows):** atajos de teclado, macros de varios pasos, teclas multimedia, abrir programa/archivo/carpeta/sitio web, texto predefinido; volumen y micrófono del PC, cambio de la salida de audio, volumen por programa; ruedas y deslizadores; botones que cambian solos según el programa que esté delante.
- **Panel táctil, teclado y ventanas:** usa el teléfono como panel táctil o teclado, mira los programas abiertos y tráelos al frente.
- **Automatizaciones:** una lista de pasos que se ejecuta en orden, desde un botón o por sí sola cuando ocurre algo.
- **OBS desde el teléfono:** contenido de las escenas, añadir fuentes y editar sus ajustes, volumen, dispositivo de audio, filtros (mantén un botón 1 segundo). Escenas nuevas a partir de un diseño listo; un mezclador de audio para OBS y Voicemeeter.
- **Indicadores:** estado del directo (bitrate, fotogramas perdidos), PC (CPU, FPS, disco), reloj, temporizador de pausa.
- **Varios dispositivos:** teléfono, tableta y PC se conectan a la vez y todos muestran el mismo estado. Cada dispositivo puede tener su propio diseño y sus propias páginas, y un rol (solo activar, página bloqueada, …).
- **Paneles (en el PC):** arrastra, cambia el tamaño, pon color e iconos a los botones dentro de un marco con el tamaño exacto de cada dispositivo.

## Qué hace cada página

El menú de la izquierda del programa tiene **5 títulos y 22 páginas**. Los iconos son los mismos que en el programa.

| Título | Páginas que contiene |
|---|---|
| <img src="logo/menu/canli.svg" alt="" width="28"> **Directo** | 1. OBS · 2. Mezclador · 3. Chat · 4. Pantallas · 5. Indicadores · 6. Plataformas · 7. Comandos de chat |
| <img src="logo/menu/birlestir.svg" alt="" width="28"> **Funciones** | 1. Macros · 2. Programas · 3. Efectos de sonido · 4. Automatizaciones |
| <img src="logo/menu/kartlar.svg" alt="" width="28"> **Biblioteca** | 1. Mis propios botones · 2. Categorías · 3. Plantillas de botones · 4. Botones listos |
| <img src="logo/menu/tablet.svg" alt="" width="28"> **Paneles** | 1. Paneles · 2. Página según programa · 3. Dispositivos |
| <img src="logo/menu/ayar.svg" alt="" width="28"> **Ajustes** | 1. General · 2. Conexiones · 3. Guía · 4. Depuración |

### <img src="logo/menu/canli.svg" alt="" width="24"> Directo

Aquí manejas tu directo.

| | Página | Qué haces aquí |
|---|---|---|
| <img src="logo/menu/katman.svg" alt="" width="28"> | **1. OBS** | Cambia de escena; añade, oculta y reordena fuentes. Crea una escena nueva a partir de un diseño listo. |
| <img src="logo/menu/mikser.svg" alt="" width="28"> | **2. Mezclador** | Mira el audio de OBS en vivo, bájalo o silencíalo. Si tienes Voicemeeter instalado, también lo controlas desde aquí. |
| <img src="logo/menu/sohbet.svg" alt="" width="28"> | **3. Chat** | Lee el chat de tu directo. Se muestra mientras tu cuenta de Twitch esté conectada. |
| <img src="logo/menu/ekran.svg" alt="" width="28"> | **4. Pantallas** | Prepara las pantallas de "empezamos enseguida", de pausa y de pausa corta, el banner social y el texto en movimiento, y envíalos a OBS. |
| <img src="logo/menu/seviye.svg" alt="" width="28"> | **5. Indicadores** | Configura los contadores, las listas, los banners de información y las barras de progreso que se muestran en el directo. |
| <img src="logo/menu/site.svg" alt="" width="28"> | **6. Plataformas** | Conecta tu cuenta de Twitch, configura las alertas de seguidores y suscripciones, activa Multidirecto. |
| <img src="logo/menu/fotograf.svg" alt="" width="28"> | **7. Comandos de chat** (experimental) | Elige qué pasa cuando un espectador escribe un comando como `!foto`. |

### <img src="logo/menu/birlestir.svg" alt="" width="24"> Funciones

Aquí preparas lo que harán tus botones.

| | Página | Qué haces aquí |
|---|---|---|
| <img src="logo/menu/birlestir.svg" alt="" width="28"> | **1. Macros** | Crea una acción a partir de pasos: teclas, abrir un programa, sonido, texto. Aquí también están las ruedas y los deslizadores. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Programas** | Añade un programa, convierte sus atajos en botones, configura una rueda solo para él. |
| <img src="logo/menu/nota.svg" alt="" width="28"> | **3. Efectos de sonido** | Reproduce sonidos como aplausos, una campana o una bocina con un botón. |
| <img src="logo/menu/degnek.svg" alt="" width="28"> | **4. Automatizaciones** | Pon varias acciones en orden; se ejecutan desde un botón o por sí solas cuando ocurre algo. |

### <img src="logo/menu/kartlar.svg" alt="" width="24"> Biblioteca

Aquí guardas tus botones.

| | Página | Qué haces aquí |
|---|---|---|
| <img src="logo/menu/yildiz.svg" alt="" width="28"> | **1. Mis propios botones** | Guarda un botón que hayas hecho y úsalo de nuevo en otro panel. |
| <img src="logo/menu/klasor.svg" alt="" width="28"> | **2. Categorías** | Ordena tus botones en grupos. |
| <img src="logo/menu/kopyala.svg" alt="" width="28"> | **3. Plantillas de botones** | Guarda un aspecto de botón que te guste. |
| <img src="logo/menu/katman.svg" alt="" width="28"> | **4. Botones listos** | Convierte todo lo que hay en OBS en botones con una sola pulsación. |

### <img src="logo/menu/tablet.svg" alt="" width="24"> Paneles

Aquí decides qué muestra tu teléfono.

| | Página | Qué haces aquí |
|---|---|---|
| <img src="logo/menu/tablet.svg" alt="" width="28"> | **1. Paneles** | Arrastra botones a un marco del tamaño de tu teléfono, ordénalos y envíalos al teléfono. |
| <img src="logo/menu/gecis.svg" alt="" width="28"> | **2. Página según programa** | Cambia la página del teléfono según el programa que esté delante en el PC. |
| <img src="logo/menu/telefon.svg" alt="" width="28"> | **3. Dispositivos** | Conecta un teléfono con un código QR, elige sus permisos y lo que muestra. |

### <img src="logo/menu/ayar.svg" alt="" width="24"> Ajustes

Los ajustes del propio programa.

| | Página | Qué haces aquí |
|---|---|---|
| <img src="logo/menu/ayar.svg" alt="" width="28"> | **1. General** | Conexión con OBS, apariencia, idioma, copia de seguridad, restablecer, Bot de prueba e Informar un problema. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Conexiones** | El lugar para servicios que no sean cuentas de plataformas; vacío en esta versión. |
| <img src="logo/menu/rehber.svg" alt="" width="28"> | **3. Guía** | Encuentra una explicación y una demostración paso a paso de cada función. |
| <img src="logo/menu/bocek.svg" alt="" width="28"> | **4. Depuración** | Mira los últimos comandos, los errores y el rendimiento del directo. |

<img src="logo/menu/zil.svg" alt="" width="24"> La **campana** de la parte inferior del menú muestra las notificaciones y el aviso de una versión nueva.

### Lo que no hace

- No escribe en tu chat ni publica nada desde tu cuenta; solo lee.
- No te obliga a instalar una aplicación en el teléfono ni a registrarte en nada.
- No nos envía tus datos.
- No se actualiza solo; te avisa de una versión nueva y tú la instalas.
- El chat y las alertas funcionan por ahora **solo con Twitch**. Las cuentas de YouTube llegarán próximamente; Kick está previsto, pero todavía no está disponible.
- No es para usarlo por internet, desde fuera de tu red doméstica.

## Cómo usarlo en el teléfono

En el teléfono toda la pantalla es para tus botones; ningún menú ocupa espacio. Llegas a todo desde la **barra fina de la parte inferior**.

### 1. La barra fina de abajo

<table><tr><td width="400"><img src="logo/ekran/es-tel-cubuk.png" alt="La barra de la parte inferior de la pantalla, ampliada" width="380"></td><td>

Tiene tres partes:

- **(1) Izquierda:** toca para ir al **panel anterior**.
- **(2) Centro:** toca para abrir el **Centro de paneles**.
- **(3) Derecha:** toca para ir al **panel siguiente**.

El color de las partes izquierda y derecha es el color del panel al que irás. La pequeña línea del centro muestra OBS: verde significa conectado, rojo significa no conectado.

También puedes cambiar de panel sin tocar la barra, deslizando la pantalla hacia la izquierda o la derecha.

</td></tr></table>

### 2. Centro de paneles

Este es el menú principal del programa en el teléfono. **Para abrirlo, toca una vez el centro de la barra.**

<table><tr><td width="290"><img src="logo/ekran/es-tel-merkez.png" alt="Centro de paneles" width="270"></td><td>

- **(1) Paneles:** aquí están todas tus páginas de botones. Toca una para abrirla. Mantén pulsado y arrastra para cambiar su orden.
- **(2) Paneles recientes:** muestra tus paneles como imágenes pequeñas (mira el punto 4).
- **(3) Secciones:**
  - **Macro:** tus botones de macros
  - **Pantallas:** las pantallas de inicio y de pausa que muestras en el directo
  - **OBS:** tus escenas y lo que hay en ellas
  - **Mezclador:** niveles de volumen
  - **Ajustes:** ajustes del programa y de este teléfono
  - **Chat:** se muestra aquí si tu cuenta de directo está conectada
- **(4) Recargar:** vuelve a cargar la página si algo de la pantalla se queda atascado.

**Para cerrarlo,** tira de él hacia abajo, toca una zona vacía o pulsa el botón atrás del teléfono. El botón atrás también te lleva de una sección de vuelta a tus botones.

</td></tr></table>

### 3. Si tienes muchos paneles: mantén y desliza

<table><tr><td width="290"><img src="logo/ekran/es-tel-cubuk-tut.png" alt="Mantener pulsado el centro de la barra y deslizar" width="270"></td><td>

1. **Mantén pulsado el centro** de la barra. Los colores de tus paneles se alinean en la barra **(2)**.
2. Sin levantar el dedo, **desliza a izquierda o derecha**. Encima de tu dedo aparecen una imagen pequeña y el nombre del panel seleccionado **(1)**.
3. **Suelta** en el que quieras; ese panel se abre.

</td></tr></table>

### 4. Paneles recientes

<table><tr><td width="290"><img src="logo/ekran/es-tel-son-paneller.png" alt="Paneles recientes" width="270"></td><td>

Funciona como la pantalla de "aplicaciones recientes" de tu teléfono. Centro de paneles → **Paneles recientes**.

- **Toca** una tarjeta **(1):** vas a ese panel.
- **Lanza** una tarjeta **hacia arriba:** el panel se oculta en este teléfono. No se borra; recupéralo con **Deshacer** en la parte inferior o desde el Centro de paneles.

</td></tr></table>

### 5. Botones: tocar o mantener

<table><tr><td width="290"><img src="logo/ekran/es-tel-dugme.png" alt="Botones con un engranaje en la esquina" width="270"></td><td width="290"><img src="logo/ekran/es-tel-dugme-ayar.png" alt="Los ajustes que se abren al mantener pulsado el botón del micrófono" width="270"></td></tr></table>

- **Tocar:** el botón hace su trabajo. Toca el micrófono y se silencia; vuelve a tocar y se activa otra vez.
- **Mantén 1 segundo un botón con un pequeño engranaje en la esquina (1):** se abren sus ajustes (imagen de la derecha). Cambia el volumen y pulsa **Confirmar y enviar**.
- **Un botón marcado con "MANTÉN"** está protegido contra pulsaciones accidentales; tienes que mantenerlo pulsado para que funcione.

Lo que muestra el teléfono depende de los permisos que diste a ese dispositivo en el PC. En una tableta todo es igual, solo que la pantalla es más ancha.

## Requisitos

- Windows 10 u 11
- PC y teléfono en el **mismo Wi-Fi de casa**; en Windows el perfil de red debe ser "Privada".
- Opcional, para las funciones de directo: OBS Studio 30 o posterior (la función WebSocket viene incluida)
- **El programa también funciona sin internet.** Los botones, las macros, el audio y el control de OBS funcionan por la Wi-Fi de tu casa. **¿Para qué hace falta internet?** Para conectarse a las plataformas de streaming (directo, chat, alertas), para los botones que abren sitios web y para el aviso de una versión nueva. Por ahora, el chat y las alertas solo están disponibles para Twitch; YouTube llegará próximamente y Kick está previsto.

El panel se abre en el navegador de otros dispositivos de la misma red. Para que los botones funcionen, se instala una sola vez un certificado en el dispositivo:

| Dispositivo | Certificado | Añadir a la pantalla de inicio | Probado |
|---|---|---|---|
| Teléfono / tableta Android | Se instala una vez | Sí | Sí |
| iPhone / iPad | Se instala una vez | Sí | Todavía no; si lo pruebas, cuéntanoslo |
| Mac u otro ordenador | Se instala una vez | No hace falta | Todavía no; si lo pruebas, cuéntanoslo |

## Instalación

1. **Descárgalo solo desde esta página.** Consigue el `yongastream-kurulum-x.y.z.exe` más reciente en la [página de la última versión](https://github.com/yongasoft/yongastream/releases/latest) y ejecútalo.
2. **Windows puede mostrar "Windows protegió tu PC / Editor desconocido".** El programa todavía no está firmado digitalmente (firmar es un proceso aparte y de pago). Elige **Más información → Ejecutar de todas formas**.
   - Si no te fías, puedes leer el código y compilarlo tú mismo (mira "Desarrollo"). La página de la versión muestra la suma de comprobación (SHA-256) del archivo y el commit a partir del cual se compiló.
3. La primera página del instalador explica lo que el programa hace y lo que no hace. Por favor, léela.

## Primer uso

1. **Conecta el teléfono:** escanea con la cámara del teléfono el código QR de Paneles → Dispositivos. Después **instala una sola vez un certificado de seguridad en el teléfono** (los pasos están en la pantalla). A partir de ahí puedes usar el panel en el navegador o desde la pantalla de inicio. **Sin el certificado, el panel solo muestra el estado y los botones no funcionan;** el motivo está más abajo, en el apartado sobre lo que te protege. Si primero elegiste continuar sin cifrado: instala el certificado, retira el acceso del teléfono en Paneles → Dispositivos y vuelve a emparejarlo.
2. **Si usas OBS, conéctalo (opcional):** cierra OBS y pulsa *Conectar OBS* en el primer arranque o en Ajustes → General. El programa escribe en el archivo de ajustes WebSocket de OBS: activa WebSocket y, si no hay contraseña, pone una aleatoria (una contraseña existente se deja como está); después abre OBS y se conecta. Para hacerlo tú mismo: OBS → Tools → WebSocket Server Settings → *Enable WebSocket server*. No tienes que copiar la contraseña: yongastream la lee de los propios ajustes de OBS.
3. **Crea los botones de OBS:** en Biblioteca → Botones listos, *Traer de OBS* convierte todo lo que hay en OBS en botones listos.

4. **Si quieres chat y alertas, conecta tu cuenta (opcional):** Directo → Plataformas → *Conectar cuenta*. Inicias sesión en la propia página de la plataforma; tu contraseña nunca llega al programa. **Las cuentas de YouTube no se pueden conectar en esta versión; llegará próximamente** (la fila dice *Próximamente*). Aun así, puedes enviar tu directo a YouTube con Multidirecto.

### Usar otro ordenador como panel

También puedes convertir un portátil que no uses en un panel; allí no se instala nada, basta con un navegador. Por ahora hacen falta algunos pasos más que con un teléfono; queremos simplificarlo más adelante. Todavía no se ha probado en un segundo ordenador real; si lo pruebas, escríbenos.

1. Los dos ordenadores deben estar en la misma red doméstica. Busca la dirección IP **del ordenador donde está instalado yongastream**. Basta con una de estas formas:
   - **Con el teléfono (la más fácil):** escanea con el teléfono el código QR de Paneles → Dispositivos. Mira la dirección en la parte superior de la página que se abre: los números con puntos que hay antes de los dos puntos (`:`) son la dirección IP. No hace falta hacer nada más en el teléfono.
   - **En la configuración de Windows:** Configuración → Red e Internet → Wi-Fi (o Ethernet si usas cable) → propiedades de tu conexión → *Dirección IPv4*.
   - **Con un comando:** escribe `cmd` en el menú Inicio, pulsa Intro y escribe `ipconfig` en la ventana que se abre. Mira la línea *Dirección IPv4*.

   En una red doméstica, la dirección suele empezar por `192.168.`. Si aparece más de una, usa la que está bajo Wi-Fi o Ethernet, no la de una VPN. La dirección puede cambiar con el tiempo; si deja de conectar, vuelve a consultarla.

2. En el navegador del otro ordenador, escribe esta dirección con tu propia dirección IP: `http://DIRECCIÓN-IP:8787/kurulum.html`
3. Instala el certificado una sola vez siguiendo los pasos de la página que se abre (hay pasos distintos para Windows y Mac). Sin él, los botones no funcionan.
4. Cuando se abra el panel, escribe el código de 8 letras que aparece en Paneles → Dispositivos en el ordenador donde está instalado yongastream y permite allí la conexión.
5. **Ya estás conectado.** El panel funciona igual que en el teléfono: haces clic en un botón y la tarea se realiza en el ordenador donde está instalado yongastream. En ese ordenador eliges qué botones aparecen, en Paneles → Paneles. Guarda la página en los marcadores del navegador; la próxima vez solo tienes que abrirla, sin repetir estos pasos.

Hay más ayuda integrada en el programa: **Ajustes → Guía**.

<p align="center">
  <img src="logo/ekran/es-guide.png" alt="Guía" width="640">
</p>

## Seguridad y transparencia

Este programa construye un puente entre tu teléfono y tu ordenador. Antes de confiar en un programa así, tienes derecho a saber qué hace. A continuación escribimos, tal cual, lo que hacemos, lo que no hacemos y lo que no sabemos.

### Cómo se escribió este programa

No soy desarrollador de software. La idea, el diseño y el funcionamiento del programa son míos; todo el código lo escribió Claude Code, una herramienta de IA. Mi trabajo fue decidir qué construir, investigar estándares de seguridad y pedir que se aplicaran, y probar el resultado.

La historia completa, contada un poco menos en serio: [Cómo nació este programa](WHY.es.md).

Lo que se hizo por la seguridad: cuando abres la aplicación desde el acceso directo de la pantalla de inicio, la conexión entre tu teléfono y tu ordenador está cifrada, un dispositivo conectado sin cifrado solo puede mirar, solo pueden conectarse los dispositivos que apruebes, los botones y las macros no tienen una línea de comandos libre, y el programa pasa por comprobaciones de seguridad automáticas.

Aun así, ningún programa es 100 % seguro y no puedo garantizar que este lo sea. Por eso cualquiera puede leer el código y comprobarlo. Si encuentras un problema, escribe a contact@yongasoft.com; lo arreglaré lo más rápido que pueda y publicaré la corrección en una versión nueva.

No acepto cambios de código externos. El motivo es la seguridad: no quiero un sistema en el que no pueda estar seguro de quién añadió qué al código.

### Dónde están tus datos

- **Tus ajustes y tus inicios de sesión se quedan en tu propio ordenador.** No hay cuenta de yongastream. No nos llega ningún dato; no hay seguimiento, ni estadísticas, ni anuncios.
- **Sin ninguna cuenta conectada, el programa no hizo ninguna conexión a internet en nuestra medición** (10.12.2026): funcionó durante 6 minutos en una configuración de prueba y se registraron las conexiones de todos sus procesos; todas fueron a este ordenador y a la red doméstica. La comprobación diaria de versión nueva se añadió después. Las conexiones con una cuenta, con Multidirecto o con un teléfono todavía no se han medido. Puedes hacer la misma medición tú mismo: `npm run ag-olcumu`.
- **Lo que usa internet es lo que tú activas:** una **cuenta de Twitch** conectada (mientras esté conectada, el programa habla con Twitch), la **vista previa del directo**, **Multidirecto** (tu directo va a las direcciones que escribiste) y los enlaces, que se abren en tu propio navegador. El motor sobre el que está construido el programa (Electron) también hace algunas cosas por su cuenta.
- **La lista completa, con cómo desactivar cada una:** [PRIVACY.md](PRIVACY.md) (inglés). Aviso de versión nueva: como máximo una vez al día el programa pregunta a GitHub si hay una versión más reciente. No se envía nada sobre ti (GitHub ve tu dirección IP), no se descarga ni se instala nada, y puedes desactivarlo en Ajustes → General → Acerca de.
- Tu teléfono se conecta al programa por tu red doméstica (Wi-Fi), no por internet.

### Qué te protege

- **Solo pueden conectarse los dispositivos que apruebes.** Vinculas un teléfono una sola vez, sentado frente al ordenador; el código de vinculación funciona solo una vez.
- **Cuando abres la aplicación desde el acceso directo de la pantalla de inicio, la conexión está cifrada.** Lo mismo ocurre en el navegador de un teléfono que tiene el certificado. Un dispositivo conectado sin cifrado solo puede mirar, no puede hacer nada. La conexión cifrada usa la versión de cifrado más reciente (TLS 1.3); las anteriores se rechazan. El intercambio de claves usa un método diseñado también para resistir a los futuros ordenadores cuánticos.
- **¿Por qué pedimos un certificado?** Sin él, el teléfono y el ordenador se comunican sin cifrar por tu red doméstica. Alguien en la misma Wi-Fi podría leer esa comunicación, copiar la identidad de tu teléfono y pulsar los botones en tu lugar: terminar tu directo o ejecutar una macro en tu ordenador. Por eso un teléfono sin certificado solo puede mirar. Incluso así, alguien en la misma red podría leer lo que muestra el panel. El certificado solo es válido entre tu teléfono y este ordenador, en direcciones de la red doméstica; no afecta a ninguna otra conexión del teléfono y puedes eliminarlo cuando quieras.
- **Los botones y las macros solo hacen las acciones definidas.** Las macros no tienen una línea de comandos libre; las rutas de programas y archivos se definen solo en el ordenador. **Ojo:** usar el teléfono como teclado o panel táctil es como sentarse frente al ordenador; un teléfono con el teclado activado también puede ejecutar programas y comandos. El teclado está siempre activado en los dispositivos Propietario, en un dispositivo Normal solo funciona si lo permites en el ordenador, y en un dispositivo Bloqueado nunca funciona. El panel táctil (ratón) también está activado para los dispositivos Normal; pon en Bloqueado un dispositivo en el que no confíes: allí el panel táctil solo funciona si lo pones en la página bloqueada del dispositivo. Da el rol Propietario y el permiso de teclado solo a tus propios dispositivos.
- **Cada dispositivo tiene un nivel de permiso.** Puedes dejar que un dispositivo solo pulse botones, o bloquearlo a una sola página.
- **Tus contraseñas se guardan cifradas.** Tus claves de directo, los inicios de sesión de las plataformas y una contraseña de OBS que escribas tú mismo se guardan en tu ordenador con AES-256, bajo la protección del propio Windows; si se copian a otro ordenador, los archivos no se pueden abrir. Si el programa lee la contraseña de OBS desde OBS, no guarda ninguna copia; la contraseña se queda en el propio archivo de ajustes de OBS. Nada de esto se envía nunca al teléfono.

### Cómo lo comprobamos

- **Auditoría de seguridad:** se ejecutan comprobaciones automáticas contra una copia del programa (si se rechaza el cifrado débil, si un dispositivo sin vincular puede entrar, si un dispositivo sin permiso puede cambiar ajustes, si las contraseñas se pueden leer en el disco). Última ejecución (16.12.2026): 489 superadas, 0 fallidas, 2 omitidas. Una comprobación que no tiene que ver con la seguridad (que la ventana de aviso "el programa no pudo iniciarse" se quede encima) falla de vez en cuando; falló en la ejecución anterior a esta, y todavía no se ha encontrado la causa.
- **Prueba de ataque:** escenarios que actúan como alguien con malas intenciones (adivinar el código, hacerse pasar por otro dispositivo, subirse los permisos). Última ejecución (16.12.2026): 58 escenarios, las 901 comprobaciones superadas, 0 fallidas.
- **Revisión aparte:** los cambios que afectan a la seguridad los vuelve a leer una sesión de IA distinta, que no los escribió, buscando agujeros.
- Estas herramientas se publican junto con el código; puedes ejecutarlas en tu propio ordenador y ver el mismo resultado (`npm run guvenlik-denetim`, `npm run saldiri-denemesi`).

### Lo que no hicimos y los fallos conocidos

- **Ninguna empresa de seguridad independiente ha auditado este programa.** Nosotros escribimos las comprobaciones anteriores y las ejecutamos nosotros.
- Twitch se ha probado con una cuenta real (13.12.2026), pero solo un poco; las funciones más nuevas también se han probado poco con OBS y teléfonos reales.
- El programa no se ha probado contra un atacante real; las pruebas son los escenarios que se nos ocurrieron.
- Algunos navegadores de teléfono eligen cifrado de 128 bits en lugar de 256; el programa no puede evitarlo por ahora. 128 bits es habitual hoy y no está roto, pero nuestro objetivo era 256.
- La conexión no se midió en un iPhone.
- El programa está en desarrollo (beta). Pruébalo una vez antes de un directo importante.

### Qué puedes hacer

- Usa el programa en tu propia red doméstica; no lo uses en Wi-Fi públicas o compartidas (cafeterías, residencias, hoteles).
- Da el permiso completo solo a tu propio dispositivo.
- En el programa, Paneles → Dispositivos → Dispositivos vinculados muestra si la conexión está cifrada; el botón *Informe de seguridad* de ahí escribe en un archivo las protecciones y las comprobaciones hechas en ese momento.
- No uses macros en juegos o programas donde podrían hacer que te bloqueen la cuenta. Lo que hagas con el programa es responsabilidad tuya.

### Detalles técnicos

- Abre dos puertos en tu PC: **8787** y **8788**. La regla del firewall de Windows que añade el instalador los permite solo en redes privadas (domésticas). **No abras puertos en tu router.**
- Se genera un certificado propio de tu PC para la red doméstica; solo es válido para direcciones de la red doméstica.
- Los ajustes se guardan en `%APPDATA%\yongastream`.
- Todos los detalles técnicos (métodos usados, qué se guarda dónde, modelo de amenazas): [SECURITY-DETAILS.md](SECURITY-DETAILS.md) (inglés).

### Si encuentras un problema

- **Si encontraste un agujero de seguridad, por favor no lo publiques.** Infórmalo primero en privado: contact@yongasoft.com (detalles: [SECURITY.md](SECURITY.md) (inglés)). La corrección se anuncia cuando se publique.
- Las correcciones van a la versión más reciente; usa siempre la versión más reciente.
- No puedo prometer un plazo de respuesta; soy una sola persona. Respondo lo más rápido que puedo.

## Informes de errores

- **Los informes de errores son bienvenidos:** usa la página de [Issues](../../issues). Basta con *qué hice, qué pasó* y el resultado de **Copiar registro** del programa. Por favor, no pegues claves de directo, contraseñas ni datos personales.
- **No se aceptan contribuciones de código** (el motivo está arriba). Las pull requests se cerrarán; las ideas son bienvenidas como issues.

## Límites conocidos

- Solo Windows.
- Si cambia la dirección (IP) de tu PC en la red doméstica, puede que tengas que volver a escanear el código QR. Darle al PC una IP fija en tu router lo evita.
- Después de una actualización, las pantallas de yongastream en OBS se refrescan solas al primer guardado (se ven vacías un momento). No actualices durante un directo.
- Si el PC se suspende, el programa también se detiene.

## Desarrollo (leer o compilar el código tú mismo)

El código usa nombres en turco (archivos, variables). Carpetas:

- `sunucu/`: el servidor de tu PC (conexión con OBS, conexión con el teléfono, vinculación, certificado, roles)
- `arayuz/`: panel, editor, ajustes; `arayuz/turkmorfizm/` es el motor visual, `arayuz/dil/` los archivos de idioma
- `mevcut/`: pantallas del directo que se añaden a OBS como fuentes de navegador
- `masaustu/`: el programa de Windows (Electron)
- `araclar/`: herramientas de auditoría y prueba (auditoría de seguridad, prueba de ataque, medición de red, …)

Necesitas [Node.js](https://nodejs.org) 22.12 o posterior: `npm install` y después `npm run program`.

En una copia que compiles tú mismo, Twitch muestra "todavía no está listo" y YouTube "Próximamente": nuestros registros de aplicación no están en el repositorio. Para usarlos, registra tu propia aplicación, pon su archivo en `sunucu/baglantilar/` y reinicia el programa:

- **Twitch:** registra una aplicación en la [consola para desarrolladores de Twitch](https://dev.twitch.tv/console/apps) y elige **Public** como tipo de cliente. Escribe `{"client_id": "…"}` en `twitch-kimlik.json`. No hace falta un client secret.
- **YouTube:** crea un proyecto en [Google Cloud](https://console.cloud.google.com), activa **YouTube Data API v3**, rellena la pantalla de consentimiento de OAuth y añade tu cuenta como usuario de prueba. Después crea un cliente OAuth del tipo **TVs and Limited Input devices**, descarga su archivo JSON y guárdalo como `youtube-kimlik.json`.

No compartas estos dos archivos ni los añadas a un repositorio. `npm run paketle` no pone el archivo de YouTube en el paquete.

## Licencia

**Cualquiera puede leer el código; no se permite el uso comercial ni la venta.** [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) más los Términos Adicionales de YongaSoft. Texto completo: [LICENSE](LICENSE) (inglés). Esta no es una licencia de "código abierto" en el sentido habitual: los derechos están limitados como sigue.

- Puedes leer, descargar, ejecutar y cambiar el código para ti.
- Puedes usarlo en tus propios directos, aunque tu canal gane dinero.
- No puedes venderlo ni alquilarlo, ni incluirlo en un producto o servicio de pago.
- Puedes compartirlo gratis, junto con el archivo LICENSE completo. Si compartes una versión modificada: entrega también su código fuente, gratis, usa un nombre distinto, no uses el logotipo de yongastream ni el icono de la aplicación, y di claramente que no es la versión oficial.
- Los nombres "yongastream", "Yonga" y "YongaSoft" y el logotipo no se pueden usar sin permiso; una nota veraz como "basado en yongastream" está bien.
- Para cualquier otro uso: contact@yongasoft.com

Licencias de terceros: [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Este programa no está afiliado ni respaldado por Kick, Twitch, YouTube, el Proyecto OBS ni ninguna otra empresa; sus nombres aparecen solo para describir la compatibilidad.

## Descargo de responsabilidad

El programa se ofrece tal cual. Los botones controlan tu directo real; el uso es bajo tu propio riesgo.

---

Contacto: contact@yongasoft.com · Propietario: YongaSoft
