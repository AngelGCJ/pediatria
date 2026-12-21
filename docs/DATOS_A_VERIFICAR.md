# Datos a verificar

Hallazgos al convertir la hoja de cálculo a esta aplicación. Conviene revisarlos con la fuente original.

## 1. Tablas EAD-3 (transcritas por OCR)
La hoja indica que fueron transcritas por OCR. Se detectaron estas inconsistencias; la app las usa tal cual están en la hoja y muestra un aviso:

- EAD-3 Motricidad gruesa, Rango 4: PD 5 -> PT 10 pero PD 6 -> PT 8 (la PT baja al subir la PD)
- EAD-3 Motricidad gruesa, Rango 8: PD 30 -> PT 70 pero PD 31 -> PT 59 (la PT baja al subir la PD)
- EAD-3 Motricidad gruesa, Rango 9: PD 30 -> PT 54 pero PD 31 -> PT 53 (la PT baja al subir la PD)
- EAD-3 Motricidad gruesa, Rango 10: PD 21 -> PT 7 pero PD 22 -> PT 1 (la PT baja al subir la PD)
- EAD-3 Motricidad gruesa, Rango 10: PD 30 -> PT 48 pero PD 31 -> PT 36 (la PT baja al subir la PD)
- EAD-3 Motricidad gruesa, Rango 11: falta(n) PD entre 30 y 32
- EAD-3 Motricidad finoadaptativa, PD 33: la PT sube del Rango 11 (53) al Rango 12 (55)
- EAD-3 Motricidad finoadaptativa, PD 34: la PT sube del Rango 11 (59) al Rango 12 (64)
- EAD-3 Motricidad finoadaptativa, PD 35: la PT sube del Rango 11 (65) al Rango 12 (73)
- EAD-3 Motricidad finoadaptativa, PD 36: la PT sube del Rango 11 (71) al Rango 12 (82)
- EAD-3 Audición lenguaje, PD 36: la PT sube del Rango 11 (63) al Rango 12 (64)
- EAD-3 Personal social, Rango 5: PD 13 -> PT 46 pero PD 14 -> PT 37 (la PT baja al subir la PD)
- EAD-3 Personal social, Rango 6: PD 13 -> PT 32 pero PD 14 -> PT 23 (la PT baja al subir la PD)
- EAD-3 Personal social, Rango 6: PD 16 -> PT 46 pero PD 17 -> PT 36 (la PT baja al subir la PD)
- EAD-3 Personal social, Rango 7: PD 13 -> PT 19 pero PD 14 -> PT 7 (la PT baja al subir la PD)
- EAD-3 Personal social, Rango 7: PD 16 -> PT 31 pero PD 17 -> PT 19 (la PT baja al subir la PD)
- EAD-3 Personal social, Rango 8: falta(n) PD entre 13 y 15
- EAD-3 Personal social, Rango 8: falta(n) PD entre 16 y 18
- EAD-3 Personal social, PD 35: la PT sube del Rango 11 (58) al Rango 12 (61)
- EAD-3 Personal social, PD 36: la PT sube del Rango 11 (59) al Rango 12 (82)

## 2. Correcciones aplicadas a datos
- Niñas 1 año, talla p75, PAS p50: 101 -> 87
- Niñas 1 año, talla p75, PAS p90: 113 -> 101
- Niñas 1 año, talla p75, PAS p95: 117 -> 104

Presión arterial, niñas de 1 año, talla p75, columnas sistólica p50/p90/p95: la hoja trae 101/113/117 (valor atípico frente a las filas vecinas). La app usa 87/101/104 (interpolado). Confirme con la tabla 4 de Flynn 2017.

## 3. Diferencias de la app frente a la hoja
- Las etiquetas «mg/Kg/dosis» de amoxicilina, metronidazol y albendazol por peso eran en realidad mg/Kg/día; la app lo corrige.
- Naproxeno: el texto de la hoja usa el volumen sin tope y el cálculo mg/Kg usa el volumen con tope. La app usa el volumen con tope (11,5 cc) en ambos. Solo cambia para pesos mayores de unos 57 kg.
- Ivermectina: el número de frascos se calcula dividiendo entre 6 aunque el gotero dice 5 mL. La app usa 5 mL por defecto y es editable.
- Albendazol: las dosis fijas dicen «frasco de 400 mg en 10 mL» y las de peso «400 mg/20 mL». Baylisascaris tiene un máximo de «25,5» mg/Kg/día que podría ser errata.
- Azitromicina, fila «NAC grave»: la hoja principal intercambia las dosis [A] y [B]; la app usa el esquema de la hoja oculta.
- La hoja siempre muestra «Rango esperado» en P/T y PB por un error de comparación de texto; la app lo muestra solo cuando no es normal.
- Si no se escriben las semanas de gestación, la hoja suma 280 días a la edad corregida; la app asume 40 semanas.
- Tramadol: la hoja no limita la dosis a 100 mg; la app solo advierte.
- La nota de la hoja tiene un doble punto en mayores de 60 meses; corregido.

## 4. Créditos y permisos
La hoja «SV Pediatría» es del Dr. Ángel G. Caviedes Joya. Confirme que tiene permiso para publicarla y mantenga el crédito (aparece en el pie de la página).

## 5. VALE y m-CHAT
- VALE: la hoja no dice cómo puntuar cada respuesta. La app asume: en riesgos suma «SÍ»; en estructuras suma «No presente» o «No íntegra»; en los ítems suma «NO». Falla si algún grupo suma 2 o más (la hoja dice «1 o 0 = pasa»). Cualquier riesgo positivo o hallazgo estructural muestra además la recomendación de la hoja. Confirme estas reglas con la fuente oficial del VALE y cite al autor.
- El tramo de edad de los ítems usa meses cumplidos (p. ej. 36 meses 20 días sigue en «25 a 36 meses»).
- m-CHAT-R/F: la app reproduce las 20 preguntas del formulario (versión Chile 2018, MINSAL) con el aviso de derechos de autor. El formulario indica que su uso en productos electrónicos o comerciales requiere permiso de Diana Robins (DianaLRobins@gmail.com); el uso clínico es gratuito. Antes de publicar la página, solicite ese permiso o mantenga el repositorio privado. Las preguntas se muestran solo en español.
