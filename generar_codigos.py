"""
Genera codigos.json y alumnos_maestro.json para la app de evaluación.

Uso:
    pip install pycryptodome
    python generar_codigos.py

Necesita en la misma carpeta (NINGUNO se sube al repo):

  EXPOSICIÓN (jurado)
  - maestros.csv          -> columnas: nombre,codigo
        Dra. Laura Méndez Ríos,LMR-4K8P
  - alumnos.csv           -> columnas: codigo,nombre,maestros
        A-0001,Juan Pérez,LMR-4K8P;COL-7T2W
    (en "maestros" van los códigos de los maestros que lo evalúan, separados por ;)

  DOCUMENTO (la maestra de la materia)
  - alumnos_documento.csv -> columnas: codigo,nombre
        A-0001,Equipo Solar
    Todos los de esta lista se le asignan a la clave CODIGO_DOCUMENTO.
    Si no existe este archivo, se genera solo la parte de exposición.

Produce (súbelos al repo, ya van hasheados/encriptados):
  - codigos.json
  - alumnos_maestro.json
"""
import base64, csv, hashlib, json, os

from Crypto.Cipher import AES
from Crypto.Util.Padding import pad

# ======================= CONFIGURACIÓN =======================
# >>> AQUÍ SE CAMBIA LA CLAVE DE LA MAESTRA QUE CALIFICA EL DOCUMENTO <<<
# Con esta clave entra a la rúbrica del documento y al botón "Ver calificaciones".
# Máximo 16 caracteres.
# Si esta clave también está en maestros.csv, esa persona deja de ser jurado
# de exposición y entra solo como maestra del documento.
CODIGO_DOCUMENTO = "ECFR"   # Dra. Estela del Carmen Fernández Rodríguez (organizadora)
# =============================================================


def sha256(texto):
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()


def encriptar(texto, llave_texto):
    # Igual que en app.js: llave = código rellenado con \0 a 16 bytes, AES-ECB, PKCS7
    llave = llave_texto[:16].ljust(16, "\0").encode("utf-8")
    cifrado = AES.new(llave, AES.MODE_ECB).encrypt(pad(texto.encode("utf-8"), 16))
    return base64.b64encode(cifrado).decode()


def leer_csv(nombre):
    with open(nombre, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def main():
    maestros = {r["codigo"].strip(): r["nombre"].strip() for r in leer_csv("maestros.csv")}
    nombre_documento = maestros.get(CODIGO_DOCUMENTO, "Maestra del documento")
    if os.path.exists("alumnos_documento.csv") and CODIGO_DOCUMENTO in maestros:
        print(f"Aviso: {maestros[CODIGO_DOCUMENTO]} ({CODIGO_DOCUMENTO}) entra como maestra del documento, no como jurado.")
        del maestros[CODIGO_DOCUMENTO]
    alumnos = [
        (r["codigo"].strip().upper(), r["nombre"].strip(),
         [m.strip() for m in r["maestros"].split(";") if m.strip()])
        for r in leer_csv("alumnos.csv")
    ]

    for cod in list(maestros) + [CODIGO_DOCUMENTO]:
        if len(cod) > 16:
            raise SystemExit(f"El código '{cod}' tiene más de 16 caracteres.")

    # ---------- Exposición: cada maestro ve solo a sus alumnos ----------
    asignaciones = {sha256(cod): {} for cod in maestros}
    for cod_al, nombre, lista in alumnos:
        for cod_m in lista:
            if cod_m not in maestros:
                raise SystemExit(f"El alumno {cod_al} tiene al maestro '{cod_m}' que no está en maestros.csv")
            asignaciones[sha256(cod_m)][cod_al] = encriptar(nombre, cod_m)

    codigos_alumnos = {cod for cod, _, _ in alumnos}
    codigos = {"evaluadores": list(asignaciones.keys())}

    # ---------- Documento: una sola maestra con todos los de la lista ----------
    if os.path.exists("alumnos_documento.csv"):
        doc = {r["codigo"].strip().upper(): r["nombre"].strip() for r in leer_csv("alumnos_documento.csv")}
        h = sha256(CODIGO_DOCUMENTO)
        asignaciones[h] = {cod: encriptar(nom, CODIGO_DOCUMENTO) for cod, nom in doc.items()}
        codigos["documento"] = {
            "evaluadora": h,
            # Para que en "Ver calificaciones" la maestra vea los nombres de exposición
            "nombres_exposicion": {cod: encriptar(nom, CODIGO_DOCUMENTO) for cod, nom, _ in alumnos},
            # Para que en "Ver detalle" vea quién evaluó (solo ella puede leerlos)
            "nombres_evaluadores": {
                **{sha256(cod): encriptar(nom, CODIGO_DOCUMENTO) for cod, nom in maestros.items()},
                h: encriptar(nombre_documento, CODIGO_DOCUMENTO),
            },
        }
        codigos_alumnos |= set(doc)
        print(f"Documento ({CODIGO_DOCUMENTO}): {len(doc)} alumnos asignados")

    codigos["alumnos"] = sorted(sha256(c) for c in codigos_alumnos)

    with open("codigos.json", "w", encoding="utf-8") as f:
        json.dump(codigos, f, indent=2)
    with open("alumnos_maestro.json", "w", encoding="utf-8") as f:
        json.dump(asignaciones, f, indent=2)

    for cod, nombre in maestros.items():
        print(f"Exposición - {nombre}: {len(asignaciones[sha256(cod)])} alumnos asignados")


if __name__ == "__main__":
    main()
