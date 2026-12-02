# Plantilla: App de evaluación por rúbrica

Cada maestro entra con su código y le aparecen **solo los alumnos que tiene asignados** en un select.
Cada alumno entra con su código (por ejemplo `A-0001`) y ve su promedio, la rúbrica y los comentarios.
Los códigos van hasheados (SHA-256) y los nombres de los alumnos van encriptados, así que el repo se puede publicar.

## Archivos

| Archivo | ¿Se sube al repo? | Qué es |
|---|---|---|
| `index.html` | Sí | La página y **la rúbrica** |
| `app.js` | Sí | La lógica. Hasta arriba está la **configuración** |
| `style.css` | Sí | Los estilos |
| `codigos.json` | Sí | Hashes de los códigos (lo genera el script) |
| `alumnos_maestro.json` | Sí | Qué alumnos tiene cada maestro, con los nombres encriptados (lo genera el script) |
| `generar_codigos.py` | Sí | El script que genera los dos JSON |
| `maestros.csv` | **NO** | Nombres y códigos de los maestros en claro |
| `alumnos.csv` | **NO** | Nombres de los alumnos y a qué maestros les tocan |

El `.gitignore` ya excluye los CSV. **Guarda una copia de los CSV fuera del repo** (Drive, USB). Si los pierdes, no hay forma de recuperar los códigos a partir de los hashes.

---

## Cómo reutilizarla para una materia nueva

### 1. Crea un Firebase nuevo
1. Entra a https://console.firebase.google.com y crea un proyecto nuevo (por ejemplo `rubrica-materia-2027`).
2. En el menú, entra a **Realtime Database** y crea la base de datos.
3. Copia la URL que aparece arriba de los datos. Se ve como `https://rubrica-materia-2027-default-rtdb.firebaseio.com/`.
4. En la pestaña **Reglas**, pega esto y publícalo. Así nadie puede borrar ni modificar una calificación que ya se guardó:
   ```json
   {
     "rules": {
       "evaluaciones": {
         ".read": true,
         "$maestro": {
           "$alumno": { ".write": "!data.exists()" }
         }
       }
     }
   }
   ```
   > Con estas reglas, si un maestro se equivoca **no puede corregir** su evaluación desde la app. Tú puedes borrarla desde la consola de Firebase y él la vuelve a hacer.

### 2. Configura `app.js` (solo la parte de arriba)
```js
const FIREBASE_URL = 'https://TU-PROYECTO-default-rtdb.firebaseio.com/';  // la URL del paso 1 (con / al final)

const CRITERIOS = [
    "Nombre del criterio 1 (Máx 10)",
    "Nombre del criterio 2 (Máx 10)",
    // ...uno por criterio, en el mismo orden que en index.html
];

const PUNTAJE_MAXIMO = 20;   // la suma de los máximos de todos los criterios
```
No hace falta tocar nada más en `app.js`.

### 3. Cambia la rúbrica en `index.html`
- **Encabezado:** el `<title>`, el `<h1>` (nombre del evento o materia) y los `<h3>` (facultad y fecha).
- **Criterios:** cada criterio es un bloque así:
  ```html
  <div class="criterio-block">
      <h4>1. Nombre del criterio (Máx 10 pts)</h4>
      <label>
          <input type="radio" name="c1" value="10" required onchange="calcularTotalEnVivo()">
          <strong>Excelente (10 pts):</strong> Descripción...
      </label><br>
      <label>
          <input type="radio" name="c1" value="7.5" onchange="calcularTotalEnVivo()">
          <strong>Bueno (7.5 pts):</strong> Descripción...
      </label>
      <!-- más niveles si quieres -->
  </div>
  ```
  Reglas:
  - El `name` va **en orden**: `c1`, `c2`, `c3`... sin saltarte números.
  - Todos los radios de un mismo criterio llevan el mismo `name`.
  - Solo el **primer** radio de cada criterio lleva `required`.
  - `value` es el puntaje que da ese nivel.
  - Para agregar un criterio, copia un bloque completo y cámbiale el número. Para quitar uno, borra el bloque.
- **Total:** cambia el `/ 30 puntos` del recuadro gris de abajo por tu `PUNTAJE_MAXIMO`.
- **Caché:** cada vez que subas cambios, sube el número en `app.js?v=1.2` y `style.css?v=1.2` (a `1.3`, `1.4`...). Así los navegadores no se quedan con la versión vieja.

**Checklist:** el número de bloques en `index.html` tiene que ser igual al número de elementos de `CRITERIOS`, y la suma de los máximos tiene que ser igual a `PUNTAJE_MAXIMO`.

### 4. Llena los CSV y genera los JSON
`maestros.csv`. El código es lo que el maestro escribe para entrar, con un **máximo de 16 caracteres**. Usa las iniciales más algo aleatorio para que nadie lo adivine:
```
nombre,codigo
Dra. Laura Méndez Ríos,LMR-4K8P
```
`alumnos.csv`. En la columna `maestros` van los códigos de los maestros que evalúan a ese alumno, separados con `;`:
```
codigo,nombre,maestros
A-0001,Juan Pérez García,LMR-4K8P;COL-7T2W
```
Después corre:
```bash
pip install pycryptodome
python generar_codigos.py
```
Esto reemplaza `codigos.json` y `alumnos_maestro.json`.

### 5. Sube y prueba
1. Haz commit y push de `index.html`, `app.js`, `codigos.json` y `alumnos_maestro.json`. **Revisa que no se vayan los CSV.**
2. Abre la página, entra con un código de maestro, evalúa a un alumno y revisa que aparezca en Firebase.
3. Entra con el código de ese alumno y revisa que veas su calificación.
4. Borra esa evaluación de prueba en la consola de Firebase antes de que empiece la evaluación real.

### 6. Al terminar
En Firebase, abre los tres puntitos de la base de datos y elige **Exportar JSON** para respaldar las calificaciones. **No subas ese export al repo**, porque tiene comentarios y calificaciones.
