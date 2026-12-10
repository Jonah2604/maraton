"""Prueba de la nota que explica una semana en blanco.

Caso real (4 dic 2026): Jonah anotó que la tormenta tumbó la semana y el análisis contestó
«Sin sesiones registradas esta semana» + «bajar», como si no hubiera leído la nota.

Corre con: python tools/prueba_notas_semana.py
"""
import datetime as dt
import json
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("MARATON_COACH", "0")   # sólo cálculo: la prueba no gasta modelo
import analizar as A

INI = dt.date(2026, 11, 9)
HOY = dt.date(2026, 12, 4)


def export_prueba():
    notas = [
        {"fecha": "2026-11-29", "tipo": "otro",
         "texto": "Corrí 25 km en la backyard, reconocimiento de ruta."},
        {"fecha": "2026-12-04", "tipo": "evento", "semana": 4,
         "texto": "Esta semana no pude salir por la tormenta y el estado de emergencia."},
    ]
    semanas = [{"n": n, "km": 15, "larga": 8, "calidad": "sin calidad", "facil": "5 km",
                "fechas": "", "nota": ""} for n in range(1, 9)]
    return {"api": "plan-maraton/v1", "exportado": "2026-12-04T10:00:00",
            "atleta": {"id": "jonah", "nombre": "Jonah", "fcmax": 190, "fc_reposo": 55,
                       "inicio": INI.isoformat()},
            "inicio": INI.isoformat(), "semanas": semanas,
            "registro": [{"fecha": "2026-11-29", "tipo": "larga", "km": 25, "min": 210,
                          "fc_media": 138, "fc_max": 160}],
            "notas": notas}


def main():
    ruta = os.path.join(tempfile.gettempdir(), "export_prueba_notas.json")
    with open(ruta, "w", encoding="utf-8") as f:
        json.dump(export_prueba(), f, ensure_ascii=False)
    planes, registro = A.carga_export(ruta)
    plan = planes["jonah"]

    bien = []

    def ok(cond, texto):
        bien.append(bool(cond))
        print(("  ok    " if cond else "  FALLA ") + texto)

    print("semana 4 (en blanco, con la causa anotada)")
    r4 = A.analiza("jonah", plan, registro["jonah"], HOY, 4)
    ok(r4["decision"] == "justificada", "decisión justificada, no 'bajar': " + str(r4["decision"]))
    ok(str(r4.get("nota_externa") or "").startswith("Esta semana"), "la nota entra al análisis")
    ok(r4.get("semana_en_blanco") is True, "se marca la semana en blanco")
    ok("no se recuperan al doble" in (r4.get("toca") or ""), "el consejo manda a retomar suave")

    print("semana 3 (sí hubo sesiones; la nota es de la semana 4)")
    r3 = A.analiza("jonah", plan, registro["jonah"], HOY, 3)
    ok(r3["decision"] != "justificada", "la nota de la 4 no justifica la 3: " + str(r3["decision"]))
    ok(all("ciudad parada" not in x for x in r3["lectura"]),
       "la tormenta no contamina la lectura de la semana anterior")

    print("control: nota que no es causa externa")
    ok(A.nota_externa([{"fecha": "2026-12-01", "texto": "no dormí bien"}], 4, INI) is None,
       "un mal dormir no se toma como causa externa")
    ok(A.nota_externa([], 4, INI) is None, "sin notas no inventa causa")

    print("RESULTADO:", "todo bien" if all(bien) else "hay fallas")
    return 0 if all(bien) else 1


if __name__ == "__main__":
    sys.exit(main())
