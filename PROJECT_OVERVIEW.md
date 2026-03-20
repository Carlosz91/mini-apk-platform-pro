# Mini APK Platform PRO

## Resumen

Este proyecto es una plataforma web para almacenar, clasificar y visualizar APKs internas.

La idea central es:

- recibir APKs desde una carga manual o desde un pipeline
- organizarlas por proyecto, entorno y version
- guardar metadata de release como tags y cambios
- mostrar el historial en una interfaz web

Tambien permite validar un flujo tipo CI/CD usando GitHub Actions en local con `act` y Docker.

---

## Objetivo del sistema

El sistema busca resolver el problema de distribucion interna de builds Android.

En vez de:

- compilar manualmente
- enviar APKs por chat o correo
- perder control de versiones
- no saber que cambios tiene cada release

se propone una plataforma centralizada donde:

- cada APK queda registrada
- cada build puede trazarse
- el historial es visible
- el proceso puede automatizarse desde pipeline

---

## Arquitectura general

El proyecto esta dividido en 2 partes:

- `backend/`
- `frontend/`

### Backend

Se encarga de:

- recibir la APK
- mover el archivo a su carpeta final
- guardar metadata
- exponer endpoints para historial, ultima version y versiones disponibles

### Frontend

Se encarga de:

- mostrar el formulario de subida
- mostrar filtros
- renderizar el historial de builds
- mostrar tags, cambios, versiones y entorno

---

## Estructura principal

### Backend

- `backend/server.js`
  - levanta Express
  - publica `/uploads`
  - monta las rutas `/api/apk`

- `backend/routes/apk.routes.js`
  - define los endpoints del modulo APK

- `backend/controllers/apk.controller.js`
  - coordina request y response
  - llama a servicios

- `backend/middleware/upload.middleware.js`
  - usa `multer`
  - guarda primero en carpeta temporal

- `backend/services/apk-upload.service.js`
  - mueve el archivo al directorio final
  - construye el objeto APK
  - normaliza tags

- `backend/services/apk.service.js`
  - persiste historial
  - lee APKs desde JSON y desde disco
  - filtra por proyecto, entorno y version

- `backend/utils/apk-project.util.js`
  - normaliza el nombre del proyecto

- `backend/utils/apk-environment.util.js`
  - normaliza el entorno

### Frontend

- `frontend/index.html`
  - estructura de la web app

- `frontend/styles.css`
  - estilos de la interfaz

- `frontend/app.js`
  - logica del cliente
  - subida, filtros, historial y resumen

---

## Flujo de carga de APK

### 1. El usuario carga una APK

Desde el frontend se envian estos campos:

- `file`
- `project`
- `environment`
- `version`
- `tags`
- `changelog`

### 2. El backend recibe la request

La ruta `POST /api/apk/upload` pasa por:

- autenticacion
- `multer`
- controlador

### 3. El archivo se guarda temporalmente

`multer` lo deja primero en:

```text
uploads/_tmp
```

Esto se hace para evitar errores al decidir proyecto y entorno demasiado temprano.

### 4. El archivo se mueve a su carpeta final

El backend lo mueve a:

```text
uploads/<project>/<environment>/<filename>
```

Ejemplo:

```text
uploads/mi-app/stg/1710000000000-app-release.apk
```

### 5. Se crea el registro APK

Se guarda metadata como:

- nombre original
- proyecto
- entorno
- version
- tags
- changelog
- url
- fecha

### 6. El historial se persiste

Se escribe en:

```text
backend/data/apks.json
```

Ademas, el sistema tambien reconstruye historial leyendo `backend/uploads`.

---

## Clasificacion de builds

Cada release queda separada por:

- proyecto
- entorno
- version

Ejemplo conceptual:

- `wallet / dev / v1`
- `wallet / stg / v2`
- `mi-app / prod / v3`

Esto permite:

- ver historiales independientes
- filtrar por contexto
- no mezclar builds de distintos proyectos

---

## Metadata de release

Cada APK puede guardar informacion adicional:

### Tags

Ejemplo:

```text
login, pagos, hotfix
```

Internamente se guardan como array:

```json
["login", "pagos", "hotfix"]
```

### Changelog

Ejemplo:

```text
Se corrige el error al iniciar sesion y se mejora el flujo de pago.
```

Esta metadata aparece en el frontend junto con cada build.

---

## Endpoints principales

### Subir APK

```http
POST /api/apk/upload
```

Campos esperados:

- `file`
- `project`
- `environment`
- `version`
- `tags`
- `changelog`

### Listar historial

```http
GET /api/apk/list?project=mi-app&environment=stg&version=2.0.0
```

### Obtener ultima APK

```http
GET /api/apk/latest?project=mi-app&environment=stg&version=2.0.0
```

### Obtener versiones disponibles

```http
GET /api/apk/versions?project=mi-app&environment=stg
```

---

## Frontend

La interfaz fue mejorada para funcionar como una web app simple.

Incluye:

- formulario de subida
- filtros por proyecto, entorno y version
- resumen de resultados
- historial agrupado por contexto
- visualizacion de tags y changelog

### Que muestra el historial

Cada grupo muestra:

- proyecto
- entorno
- version
- cantidad de archivos

Cada item muestra:

- nombre del archivo
- fecha
- changelog
- tags
- boton de descarga

---

## Persistencia

La plataforma usa dos fuentes:

### 1. Archivos fisicos

Las APKs quedan en:

```text
backend/uploads/
```

### 2. Metadata

La informacion estructurada queda en:

```text
backend/data/apks.json
```

Esto permite:

- no perder historial al reiniciar
- reconstruir parte del historial desde disco

---

## Validacion local de pipeline

Para demostrar la automatizacion sin nube, se uso:

- Docker Desktop
- `act`

Esto permite ejecutar workflows de GitHub Actions en local.

### Workflow de prueba simple

Archivo:

```text
.github/workflows/local-act-smoke-test.yml
```

Sirve para validar que:

- Docker funciona
- `act` funciona
- el repositorio se ejecuta dentro de contenedor

### Workflow de upload local

Archivo:

```text
.github/workflows/local-upload-test.yml
```

Sirve para:

- crear un archivo `.apk` fake
- enviarlo al backend local
- verificar que aparezca en el frontend

### Workflow plantilla para pipeline real

Archivo:

```text
.github/workflows/upload-apk-from-pipeline.yml
```

Sirve como base para el repo Android real, donde:

- se compila la APK
- se detecta el archivo
- se hace `POST` al backend

---

## Prueba local con Docker y act

### Requisitos

- Docker Desktop corriendo
- `act` disponible

### Comando de prueba de smoke test

```powershell
$env:ACT_CACHE_DIR="$PWD\.act-cache"
.\.tools\act.exe workflow_dispatch -W .github/workflows/local-act-smoke-test.yml -P ubuntu-latest=catthehacker/ubuntu:act-latest
```

### Comando de prueba de upload local

```powershell
$env:ACT_CACHE_DIR="$PWD\.act-cache"
.\.tools\act.exe workflow_dispatch -W .github/workflows/local-upload-test.yml -P ubuntu-latest=catthehacker/ubuntu:act-latest
```

### Resultado esperado

- el workflow finaliza en `Job succeeded`
- la APK aparece en el frontend
- se muestran proyecto, entorno, version, tags y changelog

---

## Valor para la tesis

Este proyecto ya valida la idea central:

- automatizar la recepcion de builds Android
- centralizar versiones APK
- clasificar releases por proyecto y entorno
- almacenar metadata de cambios
- mostrar historial en una interfaz web
- integrar el flujo con herramientas tipo CI/CD

Aunque no este desplegado en nube paga, el prototipo funcional demuestra:

- viabilidad tecnica
- utilidad operativa
- escalabilidad conceptual hacia una infraestructura real

---

## Limitaciones actuales

Como prototipo, todavia tiene puntos mejorables:

- token fijo en lugar de autenticacion mas robusta
- persistencia local en JSON
- sin almacenamiento externo
- sin base de datos real
- sin despliegue productivo

Estas limitaciones no invalidan la idea central, pero si marcan posibles mejoras futuras.

---

## Posibles mejoras futuras

- autenticacion con usuarios y roles
- base de datos relacional o NoSQL
- almacenamiento en nube o bucket
- filtros por tags
- comparacion entre versiones
- dashboard con metricas de releases
- integracion directa con repositorio Android real
- validaciones mas estrictas del archivo APK

---

## Conclusion

La plataforma implementa un flujo funcional de gestion interna de APKs.

Permite:

- subir builds manualmente o desde pipeline
- organizarlas
- documentarlas
- consultarlas desde una interfaz web

Esto hace que el proyecto sea una base valida y demostrable para una tesis orientada a automatizacion, gestion de releases y soporte a procesos de desarrollo movil.
