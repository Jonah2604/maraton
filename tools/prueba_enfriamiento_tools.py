"""Prueba del enfriamiento del lado del coach de la PC (analizar.py y coach_ia.py).

Caso real: el dia de calidad son TRES grabaciones del Garmin (calidad, fuerza y el trote de
cierre). Si el analisis suma los km del enfriamiento al volumen, la semana pasa de 105% a
130% y el coach decide «recortar»: un trote suave de 2.5 km le cuesta casi 3 km del plan.

El enfriamiento se guarda y se ve en el registro y en la tabla, pero no es volumen de carrera
ni una sesion propia; los registros viejos se leen igual.

Corre con: python tools/prueba_enfriamiento_tools.py
"""
import datetime as dt
import json
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("MARATON_COACH", "0")   # solo calculo: la prueba no gasta modelo
import analizar as A
import coach_ia as C

INI = dt.date(2026, 11, 9)
HOY = dt.date(2026, 12, 13)      # domingo: la semana 5 ya cerro


def export_prueba():
    # Semana 5 = 7 al 13 de diciembre. Plan 22 km; hecho de carrera 23 km (105%).
    # El dia 8 lleva las tres grabaciones: calidad 8 km, fuerza 25 min y enfriamiento 2.5 km.
    semanas = [{"n": n, "km": 22 if n == 5 else 15, "larga": 10 if n == 5 else 8,
                "calidad": "6x800", "facil": "7 km", "fechas": "", "nota": ""}
               for n in range(1, 9)]
    registro = [
        # semana 4 (30 nov - 6 dic): un dia viejo con una sola calidad
        {"fecha": "2026-12-02", "tipo": "calidad", "km": 6, "min": 36, "fc_media": 158,
         "fc_max": 172},
        # semana 5
        {"fecha": "2026-12-08", "tipo": "calidad", "km": 8, "min": 48, "fc_media": 156,
         "fc_max": 174},
        {"fecha": "2026-12-08", "tipo": "fuerza", "km": 0, "min": 25},
        {"fecha": "2026-12-08", "tipo": "enfriamiento", "km": 2.5, "min": 16, "fc_media": 126},
        {"fecha": "2026-12-10", "tipo": "facil", "km": 7, "min": 42, "fc_media": 140},
        {"fecha": "2026-12-12", "tipo": "larga", "km": 8, "min": 52, "fc_media": 142},
    ]
    return {"api": "plan-maraton/v1", "exportado": "2026-12-13T20:00:00",
            "atleta": {"id": "jonah", "nombre": "Jonah", "fcmax": 190, "fc_reposo": 55,
                       "inicio": INI.isoformat()},
            "inicio": INI.isoformat(), "semanas": semanas, "registro": registro,
            "notas": []}


def main():
    ruta = os.path.join(tempfile.gettempdir(), "export_prueba_enfriamiento_tools.json")
    with open(ruta, "w", encoding="utf-8") as f:
        json.dump(export_prueba(), f, ensure_ascii=False)
    planes, registro = A.carga_export(ruta)
    plan = planes["jonah"]

    bien = []

    def ok(cond, texto):
        bien.append(bool(cond))
        print(("  ok    " if cond else "  FALLA ") + texto)

    print("semana 5 (calidad + fuerza + enfriamiento el mismo dia, plan 22 km)")
    r5 = A.analiza("jonah", plan, registro["jonah"], HOY, 5)
    ok(abs(float(r5["hecho"][0]["km"]) - 8) < 0.001, "la calidad sigue siendo 8 km")
    ok(len([s for s in r5["hecho"] if s.get("tipo") == "enfriamiento"]) == 1,
       "el enfriamiento se sigue viendo en el registro")
    ok(abs(r5["km"] - 23) < 0.001, "volumen de carrera sin el enfriamiento: esperado 23, vino %s" % r5["km"])
    ok(r5["pct"] == 105, "porcentaje del plan sin el enfriamiento: esperado 105, vino %s" % r5["pct"])
    ok(r5["decision"] == "seguir", "la decision se queda en 'seguir': vino '%s'" % r5["decision"])
    ok(r5["cambios"] == {}, "el plan de la semana siguiente no cambia: vino %s" % r5["cambios"])
    ok(len([s for s in r5["hecho"] if s.get("tipo") == "calidad"]) == 1,
       "el dia cuenta una sola sesion de calidad")

    tabla = A.texto(r5)
    ok("| 2026-12-08 | enfriamiento |" in tabla, "la tabla del reporte muestra el enfriamiento")
    ok("Hecho: 23.0 km (105% del plan)" in tabla, "el reporte dice 23 km, sin el trote de cierre")
    lect = A.lectura(r5, r5.get("fcmax"))
    ok(not any("enfriamiento" in x for x in lect), "la lectura no comenta el trote de cierre")
    des = A.desempeno(r5, r5.get("fcmax"))
    ok(not any("enfriamiento" in x for x in des), "el desempeno no lista el trote de cierre")

    print("lo que ve el modelo del coach (coach_ia)")
    rec = C._recorte({"hecho": r5["hecho"], "semana": 5, "plan": r5["plan"]})
    ok(not any(s.get("tipo") == "enfriamiento" for s in rec["sesiones"]),
       "el enfriamiento no viaja como sesion al modelo")
    sem = C._semana({"semanas": plan["semanas"], "inicio": INI.isoformat(),
                     "registro": registro["jonah"], "fcmax": 190, "notas": []}, HOY)
    ok(abs(float(sem["km_real"]) - 23) < 0.001,
       "km_real del cierre de semana sin el enfriamiento: esperado 23, vino %s" % sem["km_real"])
    ok(not any(s.get("tipo") == "enfriamiento" for s in sem["hecho"]),
       "el cierre de semana no cuenta el trote de cierre como sesion")

    print("semana 4 (dato viejo: solo calidad)")
    r4 = A.analiza("jonah", plan, registro["jonah"], HOY, 4)
    ok(abs(r4["km"] - 6) < 0.001, "un dia viejo con solo calidad sigue en 6 km: vino %s" % r4["km"])
    ok(len(r4["hecho"]) == 1, "un dia viejo sigue contando una sesion: vino %d" % len(r4["hecho"]))

    print("semana con SOLO enfriamiento: no es una semana con entrenamiento")
    solo = [{"fecha": "2026-12-15", "tipo": "enfriamiento", "km": 2, "min": 15}]
    r6 = A.analiza("jonah", plan, solo, HOY, 6)
    ok(abs(r6["km"]) < 0.001, "solo enfriamiento no suma km: vino %s" % r6["km"])
    ok(r6["faltan"] == ["calidad", "larga"], "sin calidad ni larga: vino %s" % r6["faltan"])

    print("TODO OK" if all(bien) else "\n%d FALLAS de %d" % (len(bien) - sum(bien), len(bien)))
    return 0 if all(bien) else 1


if __name__ == "__main__":
    sys.exit(main())
