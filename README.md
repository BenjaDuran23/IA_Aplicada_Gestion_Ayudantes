# Sistema de Recomendacion de Ayudantes

Aplicacion web cliente (sin backend) para:

- Cargar 5 dataframes (CSV/TSV).
- Cruzar datos por `RUT`, `MATERIA+CURSO` y `NRC`.
- Calcular un ranking de candidatos con pesos ajustables.
- Sugerir los filtros con mayor poder de segmentacion.

## Como usar

1. Abre `index.html` en el navegador.
2. Carga tus archivos para DF1 a DF5.
3. Presiona **Procesar datos**.
4. Ajusta filtros y pesos.
5. Revisa el ranking y la seccion "Mejores Filtros Sugeridos".

Tambien puedes usar **Cargar demo** para validar el flujo.

## Logica de scoring

El puntaje final se calcula como promedio ponderado normalizado:

- Promedio general acumulado (DF2)
- Promedio ultimo ano (DF2)
- Promedio ramos aprobados (DF2)
- Afinidad con el curso objetivo (DF1 + DF5)
- Carga academica actual (DF1)
- Motivacion declarada (DF4)
- Confiabilidad (asistencia/evaluacion, DF4)

Formula:

```text
score_final = 100 * sum(factor_i * peso_i) / sum(peso_i)
```

## Recomendacion inicial de pesos

- Afinidad con curso: 24
- Promedio general: 20
- Promedio ultimo ano: 14
- Carga academica: 12
- Promedio ramos aprobados: 10
- Motivacion: 10
- Confiabilidad: 10

## Criterio para elegir "mejores filtros"

Cada filtro potencial (programa, carrera, materia, curso, NRC, tipo de ayudante) recibe un score de utilidad:

- Completitud: porcentaje de registros no vacios.
- Diversidad: cantidad de categorias utiles (evita filtros triviales).
- Separacion: cuanto cambia el puntaje promedio entre categorias.

La app muestra un top 5 de filtros con mayor score de utilidad.

## Notas de mapeo de tus fuentes

Segun tu descripcion, se sugiere esta correspondencia:

1. DF1: Ramos Inscritos por Periodo
2. DF2: Reporte Alumnos con Promedio y Catalogo
3. DF3: Oferta academica / secciones (NRC, cupos, horarios)
4. DF4: Reporte Postulaciones
5. DF5: Cumplimiento de Malla Pregrado

Si cambian encabezados, ajusta las funciones `normalizeHeader` y `getValue` en `app.js`.

## Integracion con Google Sheets (Python)

Se agrego una capa de autenticacion y una skill para leer hojas de Google Sheets y convertirlas a `pandas.DataFrame`.

Archivos nuevos/relevantes:

- `skills/google_auth.py`
- `skills/google_spreadsheet.py`
- `skills/__init__.py`
- `requirements.txt`

### 1) Instalar dependencias

```bash
pip install -r requirements.txt
```

### 2) Opcion A: Service Account (recomendado para backend/proceso automatico)

1. Crea una service account en Google Cloud.
2. Descarga el JSON de credenciales.
3. Comparte el Google Spreadsheet con el email de la service account.

Ejemplo:

```python
from skills.google_spreadsheet import GoogleSpreadsheetSkill, WorksheetReadConfig

skill = GoogleSpreadsheetSkill.from_service_account(
	service_account_file="./credentials/service-account.json"
)

df = skill.read_worksheet(
	spreadsheet_id="TU_SPREADSHEET_ID",
	config=WorksheetReadConfig(worksheet_name="Hoja1"),
)

print(df.head())
```

### 3) Opcion B: OAuth usuario (recomendado para uso local)

1. Crea credenciales OAuth de tipo Desktop App en Google Cloud.
2. Descarga `client_secret.json`.
3. Ejecuta el flujo una vez para generar `token.json`.

Ejemplo:

```python
from skills.google_spreadsheet import GoogleSpreadsheetSkill, WorksheetReadConfig

skill = GoogleSpreadsheetSkill.from_user_oauth(
	client_secret_file="./credentials/client_secret.json",
	token_file="./credentials/token.json",
)

df = skill.read_worksheet(
	spreadsheet_url="https://docs.google.com/spreadsheets/d/.../edit",
	config=WorksheetReadConfig(worksheet_index=0),
)

print(df.shape)
```

### 4) Leer todas las hojas

```python
all_dfs = skill.read_all_worksheets(spreadsheet_id="TU_SPREADSHEET_ID")
for sheet_name, df in all_dfs.items():
	print(sheet_name, df.shape)
```
