// ===================== CONFIGURACIÓN (lo único que cambias por materia) =====================

const FIREBASE_URL = 'https://evaluacion-proyectos2026-default-rtdb.firebaseio.com/';

// Nombres de los criterios, en el mismo orden que c1, c2, c3... del index.html.
// Si agregas o quitas criterios, solo cambia esta lista (y los bloques en index.html).
const CRITERIOS = [
    "Título y planteamiento del tema (Máx 3)",
    "Objetivo e hipótesis (Máx 4)",
    "Metodología (Máx 5)",
    "Resultados e impacto (Máx 6)",
    "Conclusiones (Máx 4)",
    "Referencias y sustento científico (Máx 3)",
    "Exposición oral y dominio del tema (Máx 5)"
];

const PUNTAJE_MAXIMO = 30;

// ===========================================================================================

let dbCodigos = {};
let dbNombres = {};      // { hash_maestro: { "A-0001": "nombre encriptado", ... } }
let dbEvaluaciones = {};

let sesionHash = "";
let alumnoCaliHash = "";
let codigoPlanoProfesor = "";


window.onload = async function() {
    try {
        dbCodigos = await fetch('codigos.json').then(res => res.json());
        dbNombres = await fetch('alumnos_maestro.json').then(res => res.json()).catch(() => ({}));

        dbEvaluaciones = await fetch(`${FIREBASE_URL}evaluaciones.json`)
            .then(res => res.json())
            .then(data => data || {})
            .catch(() => ({}));
    } catch (e) {
        console.error("Error al inicializar las configuraciones de la app:", e);
    }
};

// Alumnos asignados al maestro que inició sesión
function misAlumnos() {
    return dbNombres[sesionHash] || {};
}

// Validar el acceso en la pantalla de inicio
function verificarAcceso() {
    const codigoInput = document.getElementById('access-code').value.trim();
    const errorDiv = document.getElementById('login-error');
    errorDiv.style.display = "none";

    if (!codigoInput) return;

    const hash = CryptoJS.SHA256(codigoInput).toString();

    if (dbCodigos.evaluadores.includes(hash)) {
        sesionHash = hash;
        codigoPlanoProfesor = codigoInput;

        document.getElementById('login-section').style.display = "none";
        document.getElementById('evaluador-section').style.display = "block";
        document.getElementById('rubrica-section').style.display = "none";
        document.getElementById('header-app').querySelector('p').innerText = "Panel de evaluación";

        actualizarTablaEvaluados();
        llenarSelectAlumnos();
    } else if (dbCodigos.alumnos.includes(hash)) {
        sesionHash = hash;
        document.getElementById('login-section').style.display = "none";
        mostrarVistaAlumno(hash);
    } else {
        errorDiv.innerText = "Código de acceso incorrecto o no registrado.";
        errorDiv.style.display = "block";
    }
}

// Llena el select solo con los alumnos asignados que aún no ha evaluado
function llenarSelectAlumnos() {
    const sel = document.getElementById('student-code-input');
    const yaEvaluados = dbEvaluaciones[sesionHash] || {};

    const pendientes = Object.keys(misAlumnos())
        .filter(c => !yaEvaluados[CryptoJS.SHA256(c).toString()])
        .sort();

    if (pendientes.length === 0) {
        sel.innerHTML = '<option value="">Ya evaluaste a todos tus alumnos</option>';
    } else {
        sel.innerHTML = '<option value="">-- Selecciona un alumno --</option>' +
            pendientes.map(c => `<option value="${c}">${c}</option>`).join('');
    }
}

function actualizarTablaEvaluados() {
    const listaDiv = document.getElementById('lista-evaluados-container');

    if (dbEvaluaciones[sesionHash] && Object.keys(dbEvaluaciones[sesionHash]).length > 0) {
        let tabla = `<table><tr><th>Códigos de Alumnos ya evaluados</th></tr>`;

        for (let hashEstudiante in dbEvaluaciones[sesionHash]) {
            let codigoPlano = "Código Registrado";
            for (let key in misAlumnos()) {
                if (CryptoJS.SHA256(key).toString() === hashEstudiante) {
                    codigoPlano = key;
                    break;
                }
            }
            tabla += `<tr><td><strong>${codigoPlano}</strong></td></tr>`;
        }
        tabla += `</table>`;
        listaDiv.innerHTML = tabla;
    } else {
        listaDiv.innerHTML = `<p style="color: #777; font-style: italic;">Aún no has evaluado a ningún alumno.</p>`;
    }
}

function mostrarVistaAlumno(hashAlumno) {
    document.getElementById('alumno-section').style.display = "block";
    document.getElementById('header-app').querySelector('p').innerText = "Resultados";

    let conteo = 0;
    let sumas = new Array(CRITERIOS.length).fill(0);
    let totalPuntos = 0;
    let comentariosHtml = "";

    for (let evalHash in dbEvaluaciones) {
        const eva = dbEvaluaciones[evalHash][hashAlumno];
        if (eva) {
            conteo++;
            for (let i = 0; i < CRITERIOS.length; i++) {
                sumas[i] += parseFloat(eva[`puntos_criterio_${i + 1}`]) || 0;
            }
            totalPuntos += parseFloat(eva.puntaje_total) || 0;
            if (eva.comentarios) {
                comentariosHtml += `<p>• <em>"...${eva.comentarios}..."</em></p>`;
            }
        }
    }

    const resumenDiv = document.getElementById('alumno-resumen');

    if (conteo === 0) {
        resumenDiv.innerHTML = `<div class='alert' style='background-color:#fff3cd; color:#856404;'>TODAVÍA NO TIENES EVALUACIONES REGISTRADAS. Vuelve a consultar cuando tus sinodales terminen.</div>`;
    } else {
        let promTotal = (totalPuntos / conteo).toFixed(2);
        resumenDiv.innerHTML = `
            <p><strong>Evaluaciones completadas:</strong> ${conteo}</p>
            <p style="font-size: 20px;"><strong>Calificación Promedio General:</strong> <span style="color:#27ae60; font-weight:bold;">${promTotal} / ${PUNTAJE_MAXIMO} pts</span></p>
            <button class="btn" onclick="document.getElementById('alumno-detalles').style.display='block'; this.style.display='none';">Ver rúbrica completa, resultados y comentarios</button>
        `;

        let tabla = `<table><tr><th>Criterio Evaluado</th><th>Calificación Promedio</th></tr>`;
        for (let i = 0; i < CRITERIOS.length; i++) {
            tabla += `<tr><td>${CRITERIOS[i]}</td><td><strong>${(sumas[i] / conteo).toFixed(2)}</strong></td></tr>`;
        }
        tabla += `</table><h3>Observaciones de los Evaluadores:</h3>${comentariosHtml}`;
        document.getElementById('tabla-resultados-alumno').innerHTML = tabla;
    }
}

function buscarAlumnoParaEvaluar() {
    const studentCode = document.getElementById('student-code-input').value.trim().toUpperCase();
    const errDiv = document.getElementById('evaluador-error');
    const rubricaDiv = document.getElementById('rubrica-section');

    errDiv.style.display = "none";
    rubricaDiv.style.display = "none";
    document.getElementById('success-container').style.display = "none";
    document.getElementById('rubrica-form').style.display = "block";

    if (!studentCode) return;

    // Solo puede evaluar a sus alumnos asignados
    if (!misAlumnos()[studentCode]) {
        errDiv.innerText = "Este alumno no está asignado a ti.";
        errDiv.style.display = "block";
        return;
    }

    const hashEstudiante = CryptoJS.SHA256(studentCode).toString();

    if (dbEvaluaciones[sesionHash] && dbEvaluaciones[sesionHash][hashEstudiante]) {
        errDiv.innerText = "Ya has registrado una evaluación para este alumno.";
        errDiv.style.display = "block";
        return;
    }

    alumnoCaliHash = hashEstudiante;

    // Desencriptar el nombre con el código del maestro
    let nombreReal = `Código: ${studentCode}`;
    try {
        const key = CryptoJS.enc.Utf8.parse(codigoPlanoProfesor.substring(0, 16).padEnd(16, '\0'));
        const decrypted = CryptoJS.AES.decrypt(misAlumnos()[studentCode], key, {
            mode: CryptoJS.mode.ECB,
            padding: CryptoJS.pad.Pkcs7
        });
        const nombreTexto = decrypted.toString(CryptoJS.enc.Utf8);
        if (nombreTexto) nombreReal = nombreTexto;
    } catch (error) {
        console.error("Error al desencriptar", error);
    }

    document.getElementById('evaluando-nombre-lbl').innerText = `Evaluando a: ${nombreReal} (${studentCode})`;
    document.getElementById('rubrica-form').reset();
    document.getElementById('marcador-total-envivo').innerText = "0.00";
    rubricaDiv.style.display = "block";
}

// Enviar y guardar la evaluación DIRECTO EN FIREBASE
async function guardarEvaluacion(event) {
    event.preventDefault();

    const payload = {};
    let total = 0;

    for (let i = 1; i <= CRITERIOS.length; i++) {
        const valor = parseFloat(document.querySelector(`input[name="c${i}"]:checked`).value);
        payload[`puntos_criterio_${i}`] = valor;
        total += valor;
    }
    payload.puntaje_total = total;
    payload.comentarios = document.getElementById('observaciones-input').value.trim();

    try {
        const res = await fetch(`${FIREBASE_URL}evaluaciones/${sesionHash}/${alumnoCaliHash}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        // actualizar la copia local
        if (!dbEvaluaciones[sesionHash]) dbEvaluaciones[sesionHash] = {};
        dbEvaluaciones[sesionHash][alumnoCaliHash] = payload;

        actualizarTablaEvaluados();
        llenarSelectAlumnos();

        document.getElementById('rubrica-form').style.display = "none";
        document.getElementById('success-container').style.display = "block";
    } catch (error) {
        console.error("Error al guardar en Firebase:", error);
        alert("Hubo un error de conexión con la base de datos. Inténtalo de nuevo.");
    }
}

// Calcula la suma dinámica del puntaje
function calcularTotalEnVivo() {
    let total = 0;
    for (let i = 1; i <= CRITERIOS.length; i++) {
        const seleccionado = document.querySelector(`input[name="c${i}"]:checked`);
        if (seleccionado) total += parseFloat(seleccionado.value);
    }
    document.getElementById('marcador-total-envivo').innerText = total.toFixed(2);
}
