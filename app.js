// ===================== CONFIGURACIÓN =====================

const FIREBASE_URL = 'https://carteles-fiee-2026-default-rtdb.firebaseio.com/';

// Las rúbricas están en rubricas.js

// =========================================================

let dbCodigos = {};
let dbNombres = {};                 // { hash_maestro: { "A-0001": "nombre encriptado", ... } }
let dbEval = {};                    // { exposicion: {...}, documento: {...} }

let modo = "";                      // "exposicion" o "documento"
let sesionHash = "";
let alumnoCaliHash = "";
let codigoPlanoProfesor = "";


window.onload = async function() {
    try {
        dbCodigos = await fetch('codigos.json').then(res => res.json());
        dbNombres = await fetch('alumnos_maestro.json').then(res => res.json()).catch(() => ({}));
        await recargarEvaluaciones();
    } catch (e) {
        console.error("Error al inicializar las configuraciones de la app:", e);
    }
};

async function recargarEvaluaciones() {
    for (const clave in RUBRICAS) {
        dbEval[clave] = await fetch(`${FIREBASE_URL}${RUBRICAS[clave].nodo}.json`)
            .then(res => res.json())
            .then(data => data || {})
            .catch(() => ({}));
    }
}

// ---------------- Utilidades ----------------

function sha(texto) {
    return CryptoJS.SHA256(texto).toString();
}

function redondear(x, dec = 2) {
    const f = Math.pow(10, dec);
    return Math.round(x * f) / f;
}

function fmt(x) {
    return String(redondear(x, 3));
}

function desencriptar(cifrado, llave) {
    try {
        const key = CryptoJS.enc.Utf8.parse(llave.substring(0, 16).padEnd(16, '\0'));
        const dec = CryptoJS.AES.decrypt(cifrado, key, { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 });
        return dec.toString(CryptoJS.enc.Utf8) || "";
    } catch (e) {
        return "";
    }
}

function rubrica() {
    return RUBRICAS[modo];
}

function criteriosDe(r) {
    return r.secciones.flatMap(s => s.criterios);
}

function maximoDe(r) {
    return redondear(criteriosDe(r).reduce((a, c) => a + c.max, 0), 3);
}

function misAlumnos() {
    return dbNombres[sesionHash] || {};
}

function misEvaluaciones() {
    return (dbEval[modo] || {})[sesionHash] || {};
}

// ---------------- Acceso ----------------

function verificarAcceso() {
    const codigoInput = document.getElementById('access-code').value.trim();
    const errorDiv = document.getElementById('login-error');
    errorDiv.style.display = "none";

    if (!codigoInput) return;

    const hash = sha(codigoInput);
    const esDocumento = !!(dbCodigos.documento && dbCodigos.documento.evaluadora === hash);

    if (esDocumento || (dbCodigos.evaluadores || []).includes(hash)) {
        modo = esDocumento ? "documento" : "exposicion";
        sesionHash = hash;
        codigoPlanoProfesor = codigoInput;

        document.getElementById('login-section').style.display = "none";
        document.getElementById('evaluador-section').style.display = "block";
        document.getElementById('rubrica-section').style.display = "none";
        document.getElementById('calificaciones-section').style.display = "none";
        document.getElementById('btn-calificaciones').style.display = esDocumento ? "block" : "none";

        ponerEncabezado(rubrica(), "Panel de evaluación");
        dibujarRubrica();
        actualizarTablaEvaluados();
        llenarSelectAlumnos();
    } else if ((dbCodigos.alumnos || []).includes(hash)) {
        modo = "exposicion";
        sesionHash = hash;
        document.getElementById('login-section').style.display = "none";
        ponerEncabezado(rubrica(), "Resultados");
        mostrarVistaAlumno(hash);
    } else {
        errorDiv.innerText = "Código de acceso incorrecto o no registrado.";
        errorDiv.style.display = "block";
    }
}

function ponerEncabezado(r, texto) {
    document.getElementById('titulo-app').innerText = r.titulo;
    document.getElementById('subtitulo-app').innerText = r.subtitulo || "";
    document.getElementById('estado-app').innerText = texto;
}

// ---------------- Rúbrica ----------------

function dibujarRubrica() {
    const r = rubrica();
    const niveles = r.niveles;
    let n = 0;

    let h = `<p class="instruccion">Selecciona el nivel que corresponde a cada criterio.</p>
        <div class="rubrica-scroll"><table class="rubrica">
        <tr class="encabezado"><th>Criterio</th>${niveles.map(l => `<th>${l.nombre}</th>`).join('')}</tr>`;

    for (const s of r.secciones) {
        const sub = s.criterios.reduce((a, c) => a + c.max, 0);
        h += `<tr class="fila-seccion"><td colspan="${niveles.length + 1}">${s.nombre} (${fmt(sub)} pts)</td></tr>`;

        for (const c of s.criterios) {
            n++;
            h += `<tr><td class="col-criterio"><strong>${n}. ${c.nombre}</strong>
                  <div class="pts-max">Máx ${fmt(c.max)} pts</div>
                  <ul>${c.subtemas.map(x => `<li>${x}</li>`).join('')}</ul></td>`;

            niveles.forEach((lv, i) => {
                const v = fmt(c.max * lv.factor);
                h += `<td><label class="celda">
                        <input type="radio" name="c${n}" value="${v}" ${i === 0 ? 'required' : ''} onchange="calcularTotalEnVivo()">
                        <span class="contenido"><span class="pts"><span class="nivel">${lv.nombre} · </span>${v} pts</span>${c.descripciones[i] || ''}</span>
                      </label></td>`;
            });
            h += `</tr>`;
        }
    }
    h += `</table></div>`;

    document.getElementById('rubrica-contenido').innerHTML = h;
    document.getElementById('puntaje-maximo').innerText = fmt(maximoDe(r));

    // Caja de comentarios: solo si la rúbrica la pide (en rubricas.js, "comentarios")
    document.getElementById('bloque-comentarios').style.display = r.comentarios === false ? "none" : "block";
}

// Llena el select solo con los alumnos asignados que aún no ha evaluado
function llenarSelectAlumnos() {
    const sel = document.getElementById('student-code-input');
    const yaEvaluados = misEvaluaciones();

    const pendientes = Object.keys(misAlumnos())
        .filter(c => !yaEvaluados[sha(c)])
        .sort();

    if (Object.keys(misAlumnos()).length === 0) {
        sel.innerHTML = '<option value="">No tienes equipos asignados</option>';
    } else if (pendientes.length === 0) {
        sel.innerHTML = '<option value="">Ya evaluaste a todos tus equipos</option>';
    } else {
        sel.innerHTML = '<option value="">-- Selecciona un alumno --</option>' +
            pendientes.map(c => `<option value="${c}">${c}</option>`).join('');
    }
}

function actualizarTablaEvaluados() {
    const listaDiv = document.getElementById('lista-evaluados-container');
    const evaluados = misEvaluaciones();

    if (Object.keys(evaluados).length > 0) {
        let tabla = `<table><tr><th>Códigos de Alumnos ya evaluados</th></tr>`;
        for (let hashEstudiante in evaluados) {
            let codigoPlano = "Código Registrado";
            for (let key in misAlumnos()) {
                if (sha(key) === hashEstudiante) {
                    codigoPlano = key;
                    break;
                }
            }
            tabla += `<tr><td><strong>${codigoPlano}</strong></td></tr>`;
        }
        tabla += `</table>`;
        listaDiv.innerHTML = tabla;
    } else {
        listaDiv.innerHTML = `<p class="texto-suave">Aún no has evaluado a ningún alumno.</p>`;
    }
}

function buscarAlumnoParaEvaluar() {
    const studentCode = document.getElementById('student-code-input').value.trim().toUpperCase();
    const errDiv = document.getElementById('evaluador-error');
    const rubricaDiv = document.getElementById('rubrica-section');

    errDiv.style.display = "none";
    rubricaDiv.style.display = "none";
    document.getElementById('calificaciones-section').style.display = "none";
    document.getElementById('success-container').style.display = "none";
    document.getElementById('rubrica-form').style.display = "block";

    if (!studentCode) return;

    if (!misAlumnos()[studentCode]) {
        errDiv.innerText = "Este alumno no está asignado a ti.";
        errDiv.style.display = "block";
        return;
    }

    const hashEstudiante = sha(studentCode);

    if (misEvaluaciones()[hashEstudiante]) {
        errDiv.innerText = "Ya has registrado una evaluación para este alumno.";
        errDiv.style.display = "block";
        return;
    }

    alumnoCaliHash = hashEstudiante;

    const nombreReal = desencriptar(misAlumnos()[studentCode], codigoPlanoProfesor) || `Código: ${studentCode}`;

    document.getElementById('evaluando-nombre-lbl').innerText = `Evaluando a: ${nombreReal} (${studentCode})`;
    document.getElementById('rubrica-form').reset();
    calcularTotalEnVivo();
    rubricaDiv.style.display = "block";
}

// Enviar y guardar la evaluación DIRECTO EN FIREBASE
async function guardarEvaluacion(event) {
    event.preventDefault();

    const n = criteriosDe(rubrica()).length;
    const payload = {};
    let total = 0;

    for (let i = 1; i <= n; i++) {
        const valor = parseFloat(document.querySelector(`input[name="c${i}"]:checked`).value);
        payload[`puntos_criterio_${i}`] = valor;
        total += valor;
    }
    payload.puntaje_total = redondear(total, 3);
    payload.comentarios = rubrica().comentarios === false ? "" : document.getElementById('observaciones-input').value.trim();

    try {
        const res = await fetch(`${FIREBASE_URL}${rubrica().nodo}/${sesionHash}/${alumnoCaliHash}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        if (!dbEval[modo][sesionHash]) dbEval[modo][sesionHash] = {};
        dbEval[modo][sesionHash][alumnoCaliHash] = payload;

        actualizarTablaEvaluados();
        llenarSelectAlumnos();

        document.getElementById('rubrica-form').style.display = "none";
        document.getElementById('success-container').style.display = "block";
    } catch (error) {
        console.error("Error al guardar en Firebase:", error);
        alert("Hubo un error de conexión con la base de datos. Inténtalo de nuevo.");
    }
}

function calcularTotalEnVivo() {
    let total = 0;
    const marcados = document.querySelectorAll('#rubrica-contenido input[type="radio"]:checked');
    marcados.forEach(r => total += parseFloat(r.value));
    document.getElementById('marcador-total-envivo').innerText = total.toFixed(2);

    // Cuántos criterios lleva calificados
    const n = rubrica() ? criteriosDe(rubrica()).length : 0;
    const listos = marcados.length;
    document.getElementById('avance-criterios').innerText =
        listos === n ? `✓ Los ${n} criterios calificados` : `${listos} de ${n} criterios calificados`;
    document.getElementById('barra-total').classList.toggle('completa', listos === n);
}

// ---------------- Vista del alumno (resultados de exposición) ----------------

function mostrarVistaAlumno(hashAlumno) {
    document.getElementById('alumno-section').style.display = "block";

    const r = RUBRICAS.exposicion;
    const criterios = criteriosDe(r);
    const evals = dbEval.exposicion || {};

    let conteo = 0;
    let sumas = new Array(criterios.length).fill(0);
    let totalPuntos = 0;
    let comentariosHtml = "";

    for (let evalHash in evals) {
        const eva = evals[evalHash][hashAlumno];
        if (eva) {
            conteo++;
            for (let i = 0; i < criterios.length; i++) {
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
        resumenDiv.innerHTML = `<div class="alert alert-aviso">Todavía no tienes evaluaciones registradas. Vuelve a consultar cuando tus sinodales terminen.</div>`;
    } else {
        const promTotal = (totalPuntos / conteo).toFixed(2);
        resumenDiv.innerHTML = `
            <p><strong>Evaluaciones completadas:</strong> ${conteo}</p>
            <p class="promedio-general">Calificación promedio: <strong>${promTotal} / ${fmt(maximoDe(r))} pts</strong></p>
            <button class="btn" onclick="document.getElementById('alumno-detalles').style.display='block'; this.style.display='none';">Ver resultados por criterio y comentarios</button>
        `;

        let tabla = `<table><tr><th>Criterio Evaluado</th><th>Calificación Promedio</th></tr>`;
        criterios.forEach((c, i) => {
            tabla += `<tr><td>${c.nombre} (Máx ${fmt(c.max)})</td><td><strong>${(sumas[i] / conteo).toFixed(2)}</strong></td></tr>`;
        });
        tabla += `</table><h3>Observaciones de los Evaluadores:</h3>${comentariosHtml}`;
        document.getElementById('tabla-resultados-alumno').innerHTML = tabla;
    }
}

// ---------------- Ver calificaciones (solo la maestra del documento) ----------------

let datosCalificaciones = { documento: [], exposicion: [] };

async function verCalificaciones() {
    const sec = document.getElementById('calificaciones-section');
    document.getElementById('rubrica-section').style.display = "none";
    document.getElementById('evaluador-error').style.display = "none";
    sec.style.display = "block";
    document.getElementById('calificaciones-contenido').innerHTML = `<p class="texto-suave">Cargando calificaciones...</p>`;

    // Trae lo más reciente de Firebase (otros maestros pueden estar evaluando)
    await recargarEvaluaciones();

    // ----- Documento -----
    const maxDoc = maximoDe(RUBRICAS.documento);
    const evalsDoc = (dbEval.documento || {})[sesionHash] || {};
    datosCalificaciones.documento = Object.keys(misAlumnos()).sort().map(cod => {
        const e = evalsDoc[sha(cod)];
        const puntos = e ? parseFloat(e.puntaje_total) : null;
        return {
            codigo: cod,
            nombre: desencriptar(misAlumnos()[cod], codigoPlanoProfesor),
            puntos: puntos,
            maximo: maxDoc,
            porcentaje: puntos === null ? null : redondear(puntos / maxDoc * 100)
        };
    });

    // ----- Exposición (promedio de todos los maestros del jurado) -----
    const maxExp = maximoDe(RUBRICAS.exposicion);
    const evalsExp = dbEval.exposicion || {};
    const nombresExp = (dbCodigos.documento && dbCodigos.documento.nombres_exposicion) || {};
    datosCalificaciones.exposicion = Object.keys(nombresExp).sort().map(cod => {
        const h = sha(cod);
        let n = 0, suma = 0;
        for (const ev in evalsExp) {
            if (evalsExp[ev][h]) {
                n++;
                suma += parseFloat(evalsExp[ev][h].puntaje_total) || 0;
            }
        }
        const prom = n ? suma / n : null;
        return {
            codigo: cod,
            nombre: desencriptar(nombresExp[cod], codigoPlanoProfesor),
            evaluaciones: n,
            puntos: prom === null ? null : redondear(prom),
            maximo: maxExp,
            porcentaje: prom === null ? null : redondear(prom / maxExp * 100)
        };
    });

    const celdaPct = p => p === null
        ? `<td class="pct pendiente">Pendiente</td>`
        : `<td class="pct">${p.toFixed(2)}%</td>`;

    let h = `<h3>${RUBRICAS.documento.titulo}</h3>
        <p class="texto-suave">Calificación sobre ${fmt(maxDoc)} puntos.</p>
        <div class="tabla-scroll"><table class="tabla-calif">
        <tr><th>Código</th><th>Nombre</th><th>Puntos</th><th>%</th></tr>`;
    for (const d of datosCalificaciones.documento) {
        h += `<tr><td><strong>${d.codigo}</strong></td><td>${d.nombre}</td>
              <td>${d.puntos === null ? '-' : fmt(d.puntos) + ' / ' + fmt(d.maximo)}</td>${celdaPct(d.porcentaje)}</tr>`;
    }
    h += `</table></div>
        <button class="btn btn-borde" onclick="descargarCSV('documento')">Descargar Excel (Documento)</button>`;

    h += `<h3 class="separado">${RUBRICAS.exposicion.titulo}</h3>
        <p class="texto-suave">Promedio de todos los maestros que evaluaron a cada equipo, sobre ${fmt(maxExp)} puntos.</p>
        <div class="tabla-scroll"><table class="tabla-calif">
        <tr><th>Código</th><th>Nombre</th><th class="ocultar-cel">Evaluaciones</th><th>Promedio</th><th>%</th></tr>`;
    for (const d of datosCalificaciones.exposicion) {
        h += `<tr><td><strong>${d.codigo}</strong></td><td>${d.nombre}</td><td class="ocultar-cel centrado">${d.evaluaciones}</td>
              <td>${d.puntos === null ? '-' : d.puntos.toFixed(2) + ' / ' + fmt(d.maximo)}</td>${celdaPct(d.porcentaje)}</tr>`;
    }
    h += `</table></div>
        <button class="btn btn-borde" onclick="descargarCSV('exposicion')">Descargar Excel (Exposición)</button>`;

    document.getElementById('calificaciones-contenido').innerHTML = h;
}

function cerrarCalificaciones() {
    document.getElementById('calificaciones-section').style.display = "none";
}

function descargarCSV(tipo) {
    const filas = datosCalificaciones[tipo];
    const esc = v => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`;

    let enc, linea;
    if (tipo === "documento") {
        enc = ["Código", "Nombre", "Puntos", "Máximo", "Porcentaje"];
        linea = d => [d.codigo, d.nombre, d.puntos, d.maximo, d.porcentaje];
    } else {
        enc = ["Código", "Nombre", "Evaluaciones", "Promedio", "Máximo", "Porcentaje"];
        linea = d => [d.codigo, d.nombre, d.evaluaciones, d.puntos, d.maximo, d.porcentaje];
    }

    const csv = "﻿" + [enc, ...filas.map(linea)].map(f => f.map(esc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `calificaciones_${tipo}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
}
