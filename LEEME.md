# App de evaluación por rúbrica (Exposición + Documento)

Una sola página, un solo GitHub Pages y un solo Firebase para dos evaluaciones:

| Quién entra | Con qué código | Qué ve |
|---|---|---|
| Jurado de exposición | Su código (de `maestros.csv`) | La rúbrica de **exposición** y solo sus alumnos asignados |
| Maestra de la materia (organizadora) | La clave especial `CODIGO_DOCUMENTO` (ahora `ECFR`) | La rúbrica del **documento**, todos los alumnos de `alumnos_documento.csv` y el botón **📊 Ver calificaciones** |
| Alumno | Su código (por ejemplo `A-0001`) | Su resultado de exposición |

**Ver calificaciones** muestra dos tablas, cada una con un botón para descargarla a Excel:
1. **Documento:** los puntos y el % de cada alumno que la maestra evaluó.
2. **Exposición:** el promedio de todos los maestros del jurado y el % final de cada equipo.

## Archivos

| Archivo | ¿Se sube? | Qué es |
|---|---|---|
| `index.html`, `style.css` | Sí | La página y su diseño (colores UV) |
| `logo-uv.png` | Sí | El logo de la UV. Ponlo tú en la carpeta con ese nombre; si no está, la página se ve bien sin él |
| `app.js` | Sí | La lógica. Hasta arriba va la URL de Firebase |
| `rubricas.js` | Sí | **Las dos rúbricas.** Aquí se cambian criterios, puntos y descripciones |
| `codigos.json`, `alumnos_maestro.json` | Sí | Los genera el script, ya hasheados y encriptados |
| `generar_codigos.py` | Sí | El script. Hasta arriba va la clave de la maestra |
| `maestros.csv`, `alumnos.csv`, `alumnos_documento.csv` | **NO** | Datos en claro. Guárdalos fuera del repo |

## Cómo cambiar las cosas

### Cambiar una rúbrica → `rubricas.js`
Cada criterio se ve así:
```js
{
    "nombre": "Estudio financiero",
    "max": 2,
    "subtemas": ["Inversión total ...", "Balance general ..."],
    "descripciones": [
        "Texto de Excelente",
        "Texto de Bueno",
        "Texto de Regular",
        "Texto de Insuficiente",
        "Texto de No presenta"
    ]
}
```
- Para agregar un criterio, copia uno completo (con sus llaves `{ }`) y pon una coma entre criterios.
- El puntaje máximo se calcula solo.
- `titulo` y `subtitulo` son lo que aparece arriba al entrar (ahí va la fecha del evento).
- `comentarios`: `true` muestra la caja de comentarios, `false` la oculta (en el documento está en `false`).
- **No cambies `nodo`** si ya hay calificaciones guardadas, porque es donde viven en Firebase.
- Si cambias la rúbrica **después** de que ya se calificó a alguien, esas calificaciones viejas no se recalculan.

### Cambiar personas o la clave de la maestra → CSV y script
1. Llena los CSV:
   - `maestros.csv` → `nombre,codigo`
   - `alumnos.csv` → `codigo,nombre,maestros` (los maestros van separados con `;`)
   - `alumnos_documento.csv` → `codigo,nombre`
2. **Clave de la maestra del documento:** en `generar_codigos.py`, hasta arriba, cambia `CODIGO_DOCUMENTO = "ECFR"`. Si esa clave también está en `maestros.csv`, esa persona entra solo como maestra del documento (deja de ser jurado).
3. Corre `pip install pycryptodome` y luego `python generar_codigos.py`.
4. Sube los nuevos `codigos.json` y `alumnos_maestro.json`.

> Usa los **mismos códigos** de alumno en `alumnos.csv` y en `alumnos_documento.csv` para el mismo equipo.

### Firebase
- Pon la URL en `FIREBASE_URL`, hasta arriba de `app.js`.
- En **Realtime Database → Reglas**, pega esto. Así nadie puede borrar ni modificar una calificación ya guardada:
```json
{
  "rules": {
    "evaluaciones": {
      ".read": true,
      "$maestro": { "$alumno": { ".write": "!data.exists()" } }
    },
    "evaluaciones_documento": {
      ".read": true,
      "$maestro": { "$alumno": { ".write": "!data.exists()" } }
    }
  }
}
```
> Si alguien se equivoca al calificar, borra esa evaluación desde la consola de Firebase y que la vuelva a hacer.

### Después de cada cambio
Sube el número de versión en `index.html` (`?v=3.0` → `?v=3.1`) en las líneas de `style.css`, `rubricas.js` y `app.js`. Así los celulares no se quedan con la versión vieja guardada.
