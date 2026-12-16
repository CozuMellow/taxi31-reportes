# Taxi 31 · Ensayo privado

La carpeta `ensayo/` es la única que se publica para pruebas. Los archivos de la raíz corresponden a la aplicación original. No publiques la raíz como ensayo. Los iconos se copiaron del taxi. Al comparar sus huellas con las imágenes de Tours y la guía no hubo coincidencias.

El adaptador de sesión permite alternar entre dueño y chofer con datos ficticios en la misma pestaña. Reiniciar solo borra la prueba. Los roles son una simulación local y no protegen datos reales. Evita datos personales, recibos reales o cuentas bancarias. El tipo de cambio es manual. No conecta a Firebase ni envía mensajes.

Los scripts clásicos dependen del orden de index.html. Comparten estado en js/base.js. Las vistas están en chofer.js y panel.js. Pagos, finanzas, fotos, edición, resumen anual y gráficas tienen archivos propios. Para actualizar desde la raíz ejecuta `python3 scripts/cache-ensayo.py` y `node tests/taxi.cjs` con Node 22 o posterior. Publica la carpeta completa bajo un origen separado.

## Revisión del código base del 16 de diciembre de 2026

- Las reglas de Firestore del repositorio conceden escritura general sobre el árbol del chofer autorizado. Reservar al dueño las confirmaciones, revisiones y liquidaciones. Probar las reglas por rol en un emulador antes de desplegarlas. No se consultó la configuración activa.
- Al editar un reporte liquidado la sustitución completa podía perder el detalle del pago. En ensayo se conserva al mantenerlo pagado y el chofer no puede sobrescribirlo.
- Las entregas actualizan varios documentos por separado. Conviene agrupar las escrituras para evitar confirmaciones parciales ante un corte de conexión. Los gastos se guardan juntos y dos ediciones simultáneas pueden sobrescribirse. Probar concurrencia en una base aislada.
- La caché del ensayo contiene solo recursos estáticos. Los registros usan almacenamiento de sesión con espacio limitado para fotos. La autenticación, el intercambio entre celulares y la sincronización real quedan fuera de esta prueba.
