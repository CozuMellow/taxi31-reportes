# Taxi 31 · Reportes

App para llevar el control del reporte diario del Taxi 31 (Cozumel).

- **Marco (chofer)** abre su liga privada y envía el reporte del día, comentarios, fotos y avisos de transferencia. No necesita cuenta.
- **El dueño** entra con Google y ve totales por semana, mes y año, gráficas, entregas de lunes y jueves, comentarios y fotos.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La app |
| `app-firebase.js` | Acceso (Google para el dueño, liga para Marco) y base de datos |
| `config.js` | Configuración del proyecto de Firebase y el ID del dueño |
| `firestore.rules` | Reglas de seguridad para pegar en Firebase → Firestore → Reglas |

Se publica con GitHub Pages desde la rama `main`.
