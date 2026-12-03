// ===================== CONFIGURACIÓN =====================

const FIREBASE_URL = 'https://evaluacion-proyectos2026-default-rtdb.firebaseio.com/';

// Las rúbricas están en rubricas.js

// =========================================================

let dbCodigos = {};
let dbNombres = {};                 // { hash_maestro: { "CODIGO": "nombre encriptado", ... } }
let dbEval = {};                    // { exposicion: {...}, documento: {...} }

let modo = "";                      // "exposicion" (jurado) o "documento" (ECFR)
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

// El jurado puede evaluar también el documento (pregunta Sí / No)
function evaluaDocumento() {
    if (modo !== "exposicion") return false;
    const si = document.querySelector('input[name="evaluar-doc"][value="si"]');
    return !!(si && si.checked);
}

// ---------------- Acceso ----------------

async function verificarAcceso() {
    const codigoInput = document.getElementById('access-code').value.trim();
    const errorDiv = document.getElementById('login-error');
    errorDiv.style.display = "none";

    if (!codigoInput) return;

    // Lee Firebase de nuevo: si se borró una evaluación, se refleja al entrar
    await recargarEvaluaciones();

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

        // Rúbrica principal
        dibujarRubrica(rubrica(), "c", "rubrica-contenido");
        document.getElementById('puntaje-maximo').innerText = fmt(maximoDe(rubrica()));
        document.getElementById('bloque-comentarios').style.display = rubrica().comentarios === false ? "none" : "block";

        // Pregunta y rúbrica opcional del documento (solo para el jurado)
        const conPregunta = modo === "exposicion";
        document.getElementById('bloque-pregunta-doc').style.display = conPregunta ? "block" : "none";
        if (conPregunta) {
            dibujarRubrica(RUBRICAS.documento, "d", "rubrica-doc-contenido");
            document.getElementById('puntaje-maximo-doc').innerText = fmt(maximoDe(RUBRICAS.documento));
            document.getElementById('puntaje-maximo-doc-barra').innerText = fmt(maximoDe(RUBRICAS.documento));
        }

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

// ---------------- Rúbricas ----------------

// Dibuja una rúbrica. "prefijo" da nombre a los radios: c1, c2... (principal) o d1, d2... (documento)
function dibujarRubrica(r, prefijo, contenedorId) {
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
                        <input type="radio" name="${prefijo}${n}" value="${v}" ${i === 0 ? 'required' : ''} onchange="calcularTotalEnVivo()">
                        <span class="contenido"><span class="pts"><span class="nivel">${lv.nombre} · </span>${v} pts</span>${c.descripciones[i] || ''}</span>
                      </label></td>`;
            });
            h += `</tr>`;
        }
    }
    h += `</table></div>`;

    document.getElementById(contenedorId).innerHTML = h;
}

// Muestra u oculta la rúbrica del documento según la respuesta Sí / No
function cambiarEvaluarDocumento() {
    const si = evaluaDocumento();
    document.getElementById('rubrica-doc-section').style.display = si ? "block" : "none";
    // Los radios ocultos se desactivan para que no pidan respuesta al enviar
    document.querySelectorAll('#rubrica-doc-contenido input[type="radio"]').forEach(r => r.disabled = !si);
    calcularTotalEnVivo();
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
        sel.innerHTML = '<option value="">-- Selecciona --</option>' +
            pendientes.map(c => `<option value="${c}">${c}</option>`).join('');
    }
}

function actualizarTablaEvaluados() {
    const listaDiv = document.getElementById('lista-evaluados-container');
    const evaluados = misEvaluaciones();

    if (Object.keys(evaluados).length > 0) {
        let tabla = `<table><tr><th>Equipos ya evaluados</th></tr>`;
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
        listaDiv.innerHTML = `<p class="texto-suave">Aún no has evaluado.</p>`;
    }
}

// Vuelve a leer Firebase y actualiza la lista de evaluados y el select
async function refrescarPanel() {
    const sel = document.getElementById('student-code-input');
    const elegido = sel.value;
    await recargarEvaluaciones();
    actualizarTablaEvaluados();
    llenarSelectAlumnos();
    if ([...sel.options].some(o => o.value === elegido)) sel.value = elegido;
}

async function buscarAlumnoParaEvaluar() {
    await refrescarPanel();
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
        errDiv.innerText = "Este equipo no está asignado a ti.";
        errDiv.style.display = "block";
        return;
    }

    const hashEstudiante = sha(studentCode);

    if (misEvaluaciones()[hashEstudiante]) {
        errDiv.innerText = "Ya registraste una evaluación para este equipo.";
        errDiv.style.display = "block";
        return;
    }

    alumnoCaliHash = hashEstudiante;

    const nombreReal = desencriptar(misAlumnos()[studentCode], codigoPlanoProfesor) || studentCode;

    document.getElementById('evaluando-nombre-lbl').innerText = `Evaluando a: ${nombreReal}`;
    document.getElementById('rubrica-form').reset();      // deja "No" marcado en la pregunta del documento
    cambiarEvaluarDocumento();
    rubricaDiv.style.display = "block";
}

// Junta los puntos de una rúbrica a partir de sus radios (prefijo "c" o "d")
function armarPayload(r, prefijo, conComentarios) {
    const n = criteriosDe(r).length;
    const payload = {};
    let total = 0;

    for (let i = 1; i <= n; i++) {
        const valor = parseFloat(document.querySelector(`input[name="${prefijo}${i}"]:checked`).value);
        payload[`puntos_criterio_${i}`] = valor;
        total += valor;
    }
    payload.puntaje_total = redondear(total, 3);
    payload.comentarios = conComentarios ? document.getElementById('observaciones-input').value.trim() : "";
    return payload;
}

async function guardarEn(nodo, payload) {
    const res = await fetch(`${FIREBASE_URL}${nodo}/${sesionHash}/${alumnoCaliHash}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

function guardarLocal(clave, payload) {
    if (!dbEval[clave]) dbEval[clave] = {};
    if (!dbEval[clave][sesionHash]) dbEval[clave][sesionHash] = {};
    dbEval[clave][sesionHash][alumnoCaliHash] = payload;
}

// Enviar y guardar la evaluación DIRECTO EN FIREBASE
async function guardarEvaluacion(event) {
    event.preventDefault();

    const principal = armarPayload(rubrica(), "c", rubrica().comentarios !== false);
    const conDoc = evaluaDocumento();
    const docPayload = conDoc ? armarPayload(RUBRICAS.documento, "d", false) : null;

    try {
        await guardarEn(rubrica().nodo, principal);
        guardarLocal(modo, principal);
    } catch (error) {
        console.error("Error al guardar en Firebase:", error);
        alert("Hubo un error de conexión con la base de datos. Inténtalo de nuevo.");
        return;
    }

    let aviso = "Evaluación guardada correctamente.";
    if (conDoc) {
        try {
            await guardarEn(RUBRICAS.documento.nodo, docPayload);
            guardarLocal("documento", docPayload);
            aviso = "Evaluación de la exposición y de la documentación guardadas correctamente.";
        } catch (error) {
            console.error("Error al guardar el documento:", error);
            alert("La exposición se guardó, pero la documentación NO se pudo guardar. Avisa a la organizadora.");
        }
    }

    actualizarTablaEvaluados();
    llenarSelectAlumnos();

    document.getElementById('success-container').innerText = aviso;
    document.getElementById('rubrica-form').style.display = "none";
    document.getElementById('success-container').style.display = "block";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function calcularTotalEnVivo() {
    if (!rubrica()) return;

    const sumar = sel => {
        let t = 0;
        const marcados = document.querySelectorAll(sel);
        marcados.forEach(r => t += parseFloat(r.value));
        return { total: t, listos: marcados.length };
    };

    const p = sumar('#rubrica-contenido input[type="radio"]:checked');
    let n = criteriosDe(rubrica()).length;
    let listos = p.listos;

    document.getElementById('marcador-total-envivo').innerText = p.total.toFixed(2);

    const lineaDoc = document.getElementById('linea-doc');
    document.getElementById('etiqueta-total').innerText = evaluaDocumento() ? "Exposición:" : "Puntos totales:";
    if (evaluaDocumento()) {
        const d = sumar('#rubrica-doc-contenido input[type="radio"]:checked:not(:disabled)');
        document.getElementById('marcador-total-doc').innerText = d.total.toFixed(2);
        lineaDoc.style.display = "block";
        n += criteriosDe(RUBRICAS.documento).length;
        listos += d.listos;
    } else {
        lineaDoc.style.display = "none";
    }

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

// ---------------- Ver calificaciones (solo ECFR) ----------------

let datosCalificaciones = { documento: [], exposicion: [] };

// Promedio de todas las evaluaciones guardadas de un equipo (solo cuenta las que SÍ se enviaron)
function promedioDe(evalsPorEvaluador, codigo, maximo) {
    const h = sha(codigo);
    let n = 0, suma = 0;
    for (const ev in evalsPorEvaluador) {
        if (evalsPorEvaluador[ev][h]) {
            n++;
            suma += parseFloat(evalsPorEvaluador[ev][h].puntaje_total) || 0;
        }
    }
    const prom = n ? suma / n : null;
    return {
        evaluaciones: n,
        puntos: prom === null ? null : redondear(prom),
        maximo: maximo,
        porcentaje: prom === null ? null : redondear(prom / maximo * 100)
    };
}

async function verCalificaciones() {
    const sec = document.getElementById('calificaciones-section');
    document.getElementById('rubrica-section').style.display = "none";
    document.getElementById('evaluador-error').style.display = "none";
    sec.style.display = "block";
    document.getElementById('calificaciones-contenido').innerHTML = `<p class="texto-suave">Cargando calificaciones...</p>`;

    // Trae lo más reciente de Firebase (otros maestros pueden estar evaluando)
    await recargarEvaluaciones();

    // ----- Documento: ECFR + jurados que eligieron "Sí" -----
    const maxDoc = maximoDe(RUBRICAS.documento);
    datosCalificaciones.documento = Object.keys(misAlumnos()).sort().map(cod => ({
        codigo: cod,
        nombre: desencriptar(misAlumnos()[cod], codigoPlanoProfesor),
        ...promedioDe(dbEval.documento || {}, cod, maxDoc)
    }));

    // ----- Exposición: todos los jurados -----
    const maxExp = maximoDe(RUBRICAS.exposicion);
    const nombresExp = (dbCodigos.documento && dbCodigos.documento.nombres_exposicion) || {};
    datosCalificaciones.exposicion = Object.keys(nombresExp).sort().map(cod => ({
        codigo: cod,
        nombre: desencriptar(nombresExp[cod], codigoPlanoProfesor),
        ...promedioDe(dbEval.exposicion || {}, cod, maxExp)
    }));

    const celdaPct = p => p === null
        ? `<td class="pct pendiente" data-label="%">Pendiente</td>`
        : `<td class="pct" data-label="%">${p.toFixed(2)}%</td>`;

    // Cada equipo tiene "Ver detalle", que despliega un renglón abajo
    const tabla = (filas, tipo) => {
        let t = `<div class="tabla-scroll"><table class="tabla-calif">
            <tr class="encabezado-calif"><th>Equipo</th><th class="centrado">Evaluaron</th><th>Promedio</th><th>%</th></tr>`;
        filas.forEach((d, i) => {
            t += `<tr><td><strong>${escHTML(d.nombre || d.codigo)}</strong>
                      <button type="button" class="btn-link" id="btn-det-${tipo}-${i}" onclick="alternarDetalle('${tipo}', ${i})">Ver detalle ▾</button></td>
                  <td class="centrado" data-label="Evaluaron">${d.evaluaciones}</td>
                  <td class="nowrap" data-label="Promedio">${d.puntos === null ? '-' : fmt(d.puntos) + ' / ' + fmt(d.maximo)}</td>${celdaPct(d.porcentaje)}</tr>
                  <tr class="fila-detalle" id="det-${tipo}-${i}" style="display:none;"><td colspan="4"></td></tr>`;
        });
        return t + `</table></div>`;
    };

    let h = resumenHTML();

    h += `<h3 class="separado">${RUBRICAS.documento.titulo}</h3>
        <p class="texto-suave">Promedio de todos los que evaluaron la documentación sobre ${fmt(maxDoc)} puntos.</p>
        ${tabla(datosCalificaciones.documento, 'documento')}
        <button class="btn btn-borde" onclick="descargarCSV('documento')">Descargar Excel (Documento)</button>`;

    h += `<h3 class="separado">${RUBRICAS.exposicion.titulo}</h3>
        <p class="texto-suave">Promedio de todos los maestros que evaluaron sobre ${fmt(maxExp)} puntos.</p>
        ${tabla(datosCalificaciones.exposicion, 'exposicion')}
        <button class="btn btn-borde" onclick="descargarCSV('exposicion')">Descargar Excel (Exposición)</button>`;

    document.getElementById('calificaciones-contenido').innerHTML = h;
}

function escHTML(t) {
    return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Tarjetas de resumen arriba del panel
function resumenHTML() {
    const tarjeta = (titulo, filas) => {
        const evaluados = filas.filter(d => d.porcentaje !== null);
        const prom = evaluados.length
            ? redondear(evaluados.reduce((a, d) => a + d.porcentaje, 0) / evaluados.length)
            : null;
        const totalEvals = filas.reduce((a, d) => a + d.evaluaciones, 0);
        return `<div class="tarjeta">
            <div class="tarjeta-titulo">${titulo}</div>
            <div class="tarjeta-numero">${evaluados.length} <span>de ${filas.length} equipos</span></div>
            <div class="tarjeta-pie">${totalEvals} ${totalEvals === 1 ? 'evaluación' : 'evaluaciones'} · promedio general ${prom === null ? '-' : prom.toFixed(2) + '%'}</div>
        </div>`;
    };
    return `<h3>Resumen</h3>
        <div class="resumen-tarjetas">
            ${tarjeta('Documento', datosCalificaciones.documento)}
            ${tarjeta('Exposición', datosCalificaciones.exposicion)}
        </div>`;
}

// Nombre de quien evaluó (solo ECFR puede leerlos; si no hay, "Evaluador 1, 2...")
function nombreEvaluador(hashEv, k) {
    const m = (dbCodigos.documento && dbCodigos.documento.nombres_evaluadores) || {};
    return (m[hashEv] && desencriptar(m[hashEv], codigoPlanoProfesor)) || `Evaluador ${k + 1}`;
}

function alternarDetalle(tipo, i) {
    const fila = document.getElementById(`det-${tipo}-${i}`);
    const btn = document.getElementById(`btn-det-${tipo}-${i}`);
    const abrir = fila.style.display === "none";
    if (abrir) fila.querySelector('td').innerHTML = detalleHTML(tipo, datosCalificaciones[tipo][i].codigo);
    fila.style.display = abrir ? "" : "none";
    btn.innerText = abrir ? "Ocultar detalle ▴" : "Ver detalle ▾";
}

// Promedio por criterio + cada evaluación con su puntaje y comentarios
function detalleHTML(tipo, codigo) {
    const r = RUBRICAS[tipo];
    const crit = criteriosDe(r);
    const h = sha(codigo);
    const evs = dbEval[tipo] || {};
    const lista = Object.keys(evs).filter(ev => evs[ev][h]).map(ev => ({ ev, e: evs[ev][h] }));

    if (lista.length === 0) {
        return `<p class="texto-suave">Todavía nadie ha evaluado a este equipo.</p>`;
    }

    let t = `<div class="detalle">
        <h4>Promedio por criterio</h4>
        <table class="tabla-detalle">`;
    crit.forEach((c, i) => {
        const prom = lista.reduce((a, x) => a + (parseFloat(x.e[`puntos_criterio_${i + 1}`]) || 0), 0) / lista.length;
        const bajo = prom < c.max * 0.6 ? ' class="bajo"' : '';
        t += `<tr${bajo}><td>${i + 1}. ${c.nombre}</td><td class="nowrap">${fmt(redondear(prom))} / ${fmt(c.max)}</td></tr>`;
    });
    t += `</table>
        <h4>Evaluaciones (${lista.length})</h4>`;

    lista.forEach((x, k) => {
        const com = (x.e.comentarios || "").trim();
        t += `<div class="eval-item">
            <div class="eval-cab"><strong>${escHTML(nombreEvaluador(x.ev, k))}</strong><span>${fmt(x.e.puntaje_total)} / ${fmt(maximoDe(r))}</span></div>
            ${com ? `<p class="comentario">“${escHTML(com)}”</p>` : (r.comentarios === false ? '' : `<p class="texto-suave">Sin comentarios.</p>`)}
        </div>`;
    });
    return t + `</div>`;
}

function cerrarCalificaciones() {
    document.getElementById('calificaciones-section').style.display = "none";
}

function descargarCSV(tipo) {
    const filas = datosCalificaciones[tipo];
    const esc = v => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`;

    const enc = ["Código", "Equipo", "Evaluaron", "Promedio", "Máximo", "Porcentaje"];
    const linea = d => [d.codigo, d.nombre, d.evaluaciones, d.puntos, d.maximo, d.porcentaje];

    const csv = "﻿" + [enc, ...filas.map(linea)].map(f => f.map(esc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `calificaciones_${tipo}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
}
