# Acceso sin internet

## Objetivo

Permitir el acceso a la aplicación, pedidos y facturación cuando la LAN, Node.js y MySQL siguen disponibles aunque se corte internet.

## Cambio

- `public/resource-loader.js` descarga los recursos del CDN en paralelo con un plazo compartido de 3 segundos. Ejecuta las librerías en orden y usa las copias de `public/vendor` cuando una descarga falla o vence el plazo. El contenido que llega tarde se descarta.
- `public/index.html` inicia la aplicación mediante ese cargador. Los estilos locales quedan disponibles desde el comienzo. Se eliminan las solicitudes a Google Fonts de las páginas de acceso, tablero y fichaje, que usarán las fuentes del sistema.
- No se modifican las rutas de facturación, pedidos, permisos, stock ni la base de datos. Las integraciones externas conservan sus requisitos de internet.

Las copias locales deben permanecer versionadas y compatibles con las versiones del CDN indicadas en el cargador. El plazo limita las descargas externas del arranque. El tiempo de carga local y las consultas a MySQL se suman a ese plazo.

## Acceso por LAN

El acceso sigue usando el puerto `3030`. Para utilizar `http://viamore.dyndns.org:3030` durante un corte, el DNS interno debe resolver `viamore.dyndns.org` a la IP LAN estable del servidor. Los clientes deben utilizar ese DNS. Confirmar también que `http://viamore.local:3030` resuelva si se utiliza como alternativa. La configuración DNS se administra en la red y no se modifica desde este repositorio.

## Publicación

1. Registrar el commit estable anterior y el commit del cambio. Conservar la ubicación del `.env` y los parámetros de ejecución del contenedor sin copiar credenciales al repositorio.
2. Con internet disponible, obtener el cambio y construir la imagen con `docker build -t dashboard-node .` desde el directorio del proyecto.
3. Recrear el contenedor según el procedimiento habitual de `implementacion`, manteniendo el archivo de entorno, el puerto y los volúmenes que use la instalación.
4. Confirmar que el contenedor arranca y revisar sus logs. Después cortar el acceso a internet sin interrumpir la LAN.
5. Abrir la aplicación por el FQDN, iniciar sesión y verificar pedidos, facturación y generación del PDF. Coordinar cualquier operación que escriba datos reales y comprobar su resultado antes de repetirla.
6. Confirmar que el acceso interno y MySQL siguen disponibles. Si falla algo, registrar la solicitud que queda pendiente en la pestaña Red del navegador y los errores del contenedor.

## Rollback

1. Restablecer internet si se necesita descargar dependencias o la imagen base de Docker.
2. Identificar el commit del cambio con `git log`. Para un cambio publicado en un único commit, ejecutar `git revert <commit-del-cambio>` y publicar la reversión según el flujo habitual de GitHub. Si hubo varios commits, revertir los correspondientes al cambio en orden inverso.
3. En el servidor, obtener la reversión, reconstruir la imagen y recrear el contenedor con su configuración habitual.
4. Confirmar acceso, pedidos y facturación. El rollback de código no elimina ni revierte operaciones comerciales ya guardadas en MySQL.
