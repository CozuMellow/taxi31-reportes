# Taxi 31 · Base privada de ensayo

El sitio privado tiene su propio servidor y almacenamiento. La carpeta ensayo es el cliente. El servidor, migraciones y pruebas se encuentran en base-ensayo. Los documentos se guardan en DB y las fotos en BUCKET. No compartir con el chofer ni usar información real. Ambas vistas son simulaciones para la cuenta titular. Cambiar entre vistas vuelve a leer los datos. Borrar prueba elimina el conjunto de ensayo de esta cuenta en todos sus dispositivos.

El servidor usa la identidad autenticada del sitio. La copia de GitHub deja el identificador del titular en ceros y deniega el acceso por defecto. La configuración del titular se conserva en el servidor privado. Para validar sin datos reales ejecuta `node tests/taxi.cjs`. Para probar el servidor en una copia temporal de base-ensayo coloca una copia del cliente en public y ejecuta `node build.cjs` y `node test.mjs taxi`. La prueba sustituye la huella por una de ejemplo y usa SQLite en memoria. No publiques la raíz del repositorio como ensayo.

Las entregas actualizan días, descuentos y aviso en una operación. Las versiones antiguas se rechazan. Ante un conflicto, recarga y revisa los registros antes de reintentar. Las fotos y los registros se guardan en operaciones separadas. El ensayo requiere conexión, admite 1 500 000 bytes de datos estructurados por cuenta y no reemplaza la contabilidad real.

## Firebase

La propuesta en seguridad/firestore.ensayo.rules se dejó sin desplegar. Las reglas originales de la raíz siguen sin cambios. Antes de migrar hay que validar en el emulador la compatibilidad con registros antiguos, permisos del chofer, fotos, cuotas, correcciones, revisión de cambios, entregas y revocación de accesos. Adaptar también la interfaz de producción para limitar las correcciones de reportes liquidados y el borrado de cuotas. El acceso por enlace de la aplicación original no se ha migrado.
