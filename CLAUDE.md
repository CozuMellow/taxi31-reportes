# Taxi 31 · Reportes — guía para Claude

App web (GitHub Pages: https://cozumellow.github.io/taxi31-reportes/) para que Marco (chofer del Taxi 31, Cozumel) mande su reporte diario y Fernando (dueño) lleve el control. Todo en español (México).

## Forma de trabajar (preferencias de Fernando)
- Solo se actualiza esta app de GitHub. NO usar ni actualizar artifacts de claude.ai.
- Después de cada cambio: probar, commit, push a la rama de trabajo y fast-forward a `main` (autorizado). Dar la liga. No esperar a que Pages publique: Fernando revisa en ~2 minutos.
- Respuestas cortas, en español. Sin capturas salvo que las pida.
- Si escribe "Malcolm" es Marco (dictado por voz).
- Revisar que todo se vea bien en celular (360–412 px), con letra normal y grande (botón AA), modo claro y oscuro; nada debe salirse ni obligar a deslizar de lado.

## Reglas del negocio
- Fernando NO es chofer: todo se registra a nombre de Marco (`chIds()` excluye al dueño).
- Marco empezó a entregar reportes el 13 dic 2026 (`INICIO`). Antes de esa fecha no hay atrasados.
- Reporte atrasado: día pasado sin reporte ni aviso de descanso; el de hoy pasa a atrasado a las 10 pm (`REC_LIMITE`).
- Mínimo diario (`ajustes/minimo` {usd, hist[{desde,usd}]}): domingos y días de turno sin mínimo; el día semilibre tiene su propio mínimo (`ajustes/semilibre` {usd, hist[{desde,usd}]}, en USD, 0 = sin mínimo; por ahora 0). Un cambio aplica solo de hoy en adelante; NUNCA recalcular días pasados.
- Turno: en esos días Marco no puede trabajar los cruceros; lo marca en su reporte (`turno`). Sin mínimo por ahora; falta acordar uno (probablemente en pesos). Suele tocar cada 6 días (sin confirmar, no automatizar). En la app no se explica lo de los cruceros.
- Semilibre (`semilibre`): el día después del turno; Marco lo elige en su reporte (Normal / Turno / Semilibre, excluyentes). Su mínimo lo cambia Fernando desde el panel; falta acordarlo (puede que sea en pesos).
- Dinero: NO convertir dólares a pesos en ganancias. Mostrar USD y MXN por separado. Ganancia bruta = lo que entró; ganancia neta = USD igual y a los pesos se les restan cuotas + otros gastos. La gasolina es solo de control (no se resta). Las gráficas sí convierten pesos a USD solo para dibujar.
- Colores: dólares en verde (`--pes`), pesos en blanco/tinta. Rojo de marca `--y` (#d71920). Ojo: `--red` en realidad es ámbar.
- Entregas: lunes y jueves, efectivo o transferencia. Cada reporte muestra "💵 Entregado" o "⏳ Por entregar".

## Archivos
- `index.html`: toda la app (HTML, CSS y JS vanilla en un solo archivo).
- `app-firebase.js`: adaptador de Firebase (Auth + Firestore) y "Liga de Marco" (`?c=clave`, se guarda en localStorage).
- `config.js`: configuración pública de Firebase y `OWNER_UID`.
- `firestore.rules`: dueño todo; Marco lee `ajustes` y lee/escribe `reportes/{suUid}`.
- `manifest.webmanifest`, `sw.js`, `icon-*.png`: app instalable (service worker: red primero, caché si no hay señal).

## Datos (Firestore)
- `reportes/{uid}/dias/{AAAA-MM-DD}`: monto (USD), pesos, tc, gasolina, sinGas, gasFoto, fotos[], comentario, turno (sí/no), semilibre (sí/no), libre (descanso/incapacidad/no trabajó), pagado, pagadoEl, metodo, cambios[].
- `reportes/{uid}/fotos/{id}`, `/cuotas` (semanal y defunción; montos en `ajustes/cuotas`), `/avisos` (transferencias).
- `ajustes/cambio`, `ajustes/pago`, `ajustes/minimo`, `ajustes/cuotas` {semanal, defuncion}: montos editables por el dueño (por defecto 350 y 150); cada cuota guarda su monto al registrarse y no se recalcula; `privado/gastos`, `privado/gf_*`, `privado/choferes`.

## Pruebas
No hay suite. Se prueba con Playwright contra una copia de `index.html` y un `app-firebase.js` falso (datos en memoria, `?r=owner|marco`), servida con `python3 -m http.server`. Bloquear sanjorge|allorigins|corsproxy (tipo de cambio).
