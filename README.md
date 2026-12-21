# Registro pediátrico

Calculadora web (HTML, CSS y JavaScript, sin servidor) basada en una hoja de Google Sheets: antropometría OMS (Z-score y percentiles), presión arterial, FC y FR, desarrollo EAD-3, nota clínica con plantillas editables y dosis de jarabes. Español e inglés.

**Privacidad:** todo se calcula y se guarda en el navegador (localStorage). Nada se envía a ningún servidor. No suba datos de pacientes reales al repositorio.

## Publicar en GitHub Pages
1. Cree un repositorio y suba el contenido de esta carpeta (el archivo `.nojekyll` debe ir incluido).
2. En el repositorio: Settings → Pages → Source: *Deploy from a branch* → rama `main`, carpeta `/ (root)`.
3. La página queda en `https://SU-USUARIO.github.io/NOMBRE-REPO/`.

## Pruebas
```
node tests/dosing.test.js
node tests/anthro.test.js
node tests/record.test.js
node tests/i18n.test.js
node tests/vale.test.js
```
Las pruebas comparan contra los valores calculados por la hoja original.

## Regenerar los datos desde el Excel
El Excel no se incluye en el repositorio (contiene un caso real). Requiere Python con `openpyxl`:
```
python3 tools/extract_data.py RUTA/Pediatria.xlsx
python3 tools/extract_content.py RUTA/Pediatria.xlsx
python3 tools/extract_vale.py RUTA/VALE.xlsx   # hoja VALE exportada como .xlsx
```

## Estructura
`js/` cálculos (`anthro`, `vitals`, `ead`, `dosing`, `notes`), `js/data/` tablas generadas, `js/app.js` interfaz, `css/styles.css`, `tests/`, `docs/DATOS_A_VERIFICAR.md`.

## Aviso
Herramienta de apoyo; no reemplaza el criterio médico. Revise `docs/DATOS_A_VERIFICAR.md` antes de usarla en práctica clínica.
