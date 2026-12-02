"""
Genera codigos.json y alumnos_maestro.json para la app de evaluación.

Uso:
    pip install pycryptodome
    python generar_codigos.py

Necesita en la misma carpeta:
  - maestros.csv  -> columnas: nombre,codigo
        Dr. Adrián Sánchez Vidal,ASV
  - alumnos.csv   -> columnas: codigo,nombre,maestros
        A-0001,Juan Pérez,ASV;RJPV
    (en "maestros" van los códigos de los maestros que lo evalúan, separados por ;)

Produce (súbelos al repo, ya van hasheados/encriptados):
  - codigos.json
  - alumnos_maestro.json
NO subas maestros.csv ni alumnos.csv.
"""
import base64, csv, hashlib, json

from Crypto.Cipher import AES
from Crypto.Util.Padding import pad


def sha256(texto):
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()


def encriptar(texto, llave_texto):
    # Igual que en app.js: llave = código del maestro rellenado con \0 a 16 bytes, AES-ECB, PKCS7
    llave = llave_texto[:16].ljust(16, "\0").encode("utf-8")
    cifrado = AES.new(llave, AES.MODE_ECB).encrypt(pad(texto.encode("utf-8"), 16))
    return base64.b64encode(cifrado).decode()


def main():
    with open("maestros.csv", encoding="utf-8-sig") as f:
        maestros = {r["codigo"].strip(): r["nombre"].strip() for r in csv.DictReader(f)}
    with open("alumnos.csv", encoding="utf-8-sig") as f:
        alumnos = [
            (r["codigo"].strip().upper(), r["nombre"].strip(),
             [m.strip() for m in r["maestros"].split(";") if m.strip()])
            for r in csv.DictReader(f)
        ]

    # Por cada maestro (hash de su código): {codigo_alumno: nombre encriptado con SU código}
    asignaciones = {sha256(cod): {} for cod in maestros}
    for cod_al, nombre, lista in alumnos:
        for cod_m in lista:
            if cod_m not in maestros:
                raise SystemExit(f"El alumno {cod_al} tiene al maestro '{cod_m}' que no está en maestros.csv")
            asignaciones[sha256(cod_m)][cod_al] = encriptar(nombre, cod_m)

    codigos = {
        "evaluadores": list(asignaciones.keys()),
        "alumnos": [sha256(cod) for cod, _, _ in alumnos],
    }

    with open("codigos.json", "w", encoding="utf-8") as f:
        json.dump(codigos, f, indent=2)
    with open("alumnos_maestro.json", "w", encoding="utf-8") as f:
        json.dump(asignaciones, f, indent=2)

    for cod, nombre in maestros.items():
        print(f"{nombre}: {len(asignaciones[sha256(cod)])} alumnos asignados")


if __name__ == "__main__":
    main()
