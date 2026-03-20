# Integracion con GitHub Actions

Este backend ya puede recibir APKs desde un pipeline usando:

- `POST /api/apk/upload`
- `Authorization: Bearer <token>`
- `multipart/form-data`

## Secrets necesarios

En el repo de GitHub donde compilas Android, crea estos secrets:

- `APK_UPLOAD_URL`
  - Ejemplo: `https://tu-dominio.com/api/apk/upload`
- `APK_API_TOKEN`
  - Debe coincidir con el token que usa tu backend

## Variables opcionales

Puedes crear estas variables del repo en GitHub si no quieres poner todo en el workflow:

- `APK_PROJECT`
- `APK_ENVIRONMENT`

## Campos que envia el workflow

El workflow manda:

- `file`
- `project`
- `environment`
- `version`
- `tags`
- `changelog`

## Importante

Este workspace no contiene un proyecto Android con `gradlew`, asi que el workflow es una plantilla para copiar al repo donde realmente compilas la APK.

Si tu APK sale por una ruta distinta, ajusta este paso:

```yaml
find . -path "*/build/outputs/apk/*" -name "*.apk" | head -n 1
```

## Ejemplo de endpoint final

```text
https://tu-dominio.com/api/apk/upload
```
