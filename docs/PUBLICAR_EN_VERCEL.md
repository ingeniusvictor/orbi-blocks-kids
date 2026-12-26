# Publicar la versión web en Vercel

Todo se hace en vercel.com, con la cuenta del propietario. No hay que escribir claves ni variables, y `main` no se toca.

## La primera vez

1. **Importar.** *Add New → Project → Import Git Repository* y elegir `orbi-blocks-kids`. Si Vercel pide permiso en GitHub, basta con darlo solo a este repositorio (*Only select repositories*).
2. **Desplegar.** El nombre del proyecto será parte de la dirección. No cambiar nada más y pulsar *Deploy*. Vercel puede pedir que se confirme la identidad. Esta primera vez **falla** con un error `ERESOLVE`: usa `main`, donde dos herramientas de desarrollo chocan entre sí. El proyecto queda creado igual, así que se sigue con el paso 3.
3. **Elegir la rama nueva.** En el proyecto: *Settings → Environments → Production → Branch Tracking*, escribir `feature/hidden-sparks` y guardar.
4. **Publicarla.** *Deployments* → *Create Deployment* (puede estar en el menú de tres puntos), escribir `feature/hidden-sparks` y crear.
5. **Comprobar.** Abrir la dirección que aparece en *Domains*. La portada debe mostrar a ENERGY y el botón **MULTIVERSO**. Si no abre, falta el paso 4.

## En la tableta

- Usar la dirección de *Domains*. Las demás direcciones de cada despliegue piden iniciar sesión en Vercel.
- Se puede añadir a la pantalla de inicio desde el menú del navegador, y se abre como una aplicación.
- Las creaciones se guardan en cada dispositivo y en cada dirección: no pasan de la tableta al PC. Si cambia el nombre del proyecto y con él la dirección, las creaciones quedan en la anterior.

## Después

- **Subir es publicar:** cada cambio que llega a la rama elegida aparece solo en la web. Las otras ramas reciben una dirección de prueba privada.
- Si algo sale mal, *Instant Rollback* vuelve a la versión anterior; el plan gratuito solo retrocede una. Desde ese momento los cambios nuevos ya no se publican solos: hay que ir a *Deployments* y elegir *Promote* en el que se quiera mostrar.
- **Antes de volver a una versión anterior al 26-12-2026:** no conoce los mundos de 96x80. Las creaciones que se hayan abierto en ellos se verían corridas o fuera de la mesa. Conviene no abrirlas hasta regresar a la versión nueva, porque la antigua podría guardarlas con su medida.

## Antes de compartirla

- **Es pública:** cualquiera con la dirección puede jugar. No pide datos, y se indica a los buscadores que no la muestren (`noindex`).
- **Uso comercial:** el plan gratuito (*Hobby*) solo admite uso personal o no comercial. Para vender el juego hay que revisar el plan.
- **Sin añadidos:** no activar *Analytics* ni *Speed Insights*. El juego bloquea conexiones externas y no debe medir a niños.
