# Inicio rápido: desarrollo local y despliegue en cPanel

## 1. Desarrollo local

Requisitos: PHP 8.1+ con `pdo_mysql`, MySQL/MariaDB, Node.js 18+.

```bash
# Base de datos local
mysql -u root -e "CREATE DATABASE guia_local CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root guia_local < database/guia_tramites.sql

# API (terminal 1)
cd backend
cp config/config.example.php config/config.php      # completar db.* y jwt_secreto; cookie_segura => false
php -S 127.0.0.1:8000 -t public public/index.php

# Frontend (terminal 2)
cd frontend
npm install
npm run dev                                          # http://localhost:5173  (envía /api al puerto 8000)
```

Usuarios de prueba: **administrador** DNI `10000001` / `Admin2026` · **estudiante** DNI `70000001` / `Estudiante2026`.

### Pruebas

```bash
cd frontend && npm test                              # 15 pruebas de la lógica de la guía (Vitest)
cd backend  && API_URL=http://127.0.0.1:8000/api php tests/run.php   # 41 pruebas de la API
```

Las pruebas de la API necesitan la base **recién cargada** con `guia_tramites.sql`.

### Regenerar el script SQL

Si se editan los JSON de `data/` (por ejemplo, al llegar el TUPA 2027):

```bash
php database/generar-sql.php > database/guia_tramites.sql
```

Ojo: el script borra y vuelve a crear las tablas. En producción, una vez que haya usuarios y registros, los cambios se hacen desde el panel.

---

## 2. Despliegue en cPanel (producción)

### Paso 1 · Crear la base de datos

1. cPanel → **Manage My Databases** → *Create New Database*: por ejemplo `guia` (queda `tecnol10_guia`).
2. En la misma página, *Add New User*: por ejemplo `guiaapp` (queda `tecnol10_guiaapp`) con una contraseña larga.
3. *Add User To Database*: `tecnol10_guiaapp` → `tecnol10_guia` → **ALL PRIVILEGES**.
4. **phpMyAdmin** → seleccionar `tecnol10_guia` en la izquierda → pestaña **Importar** → elegir `database/guia_tramites.sql` → **Importar**. Debe terminar sin errores y crear 12 tablas.

### Paso 2 · Subir la API

1. Con el **Administrador de archivos** de cPanel, crear la carpeta `public_html/api/`.
2. Subir dentro todo el contenido de `backend/` (incluido el archivo oculto `.htaccess`; en el Administrador de archivos activa *Settings → Show Hidden Files*). No hace falta subir `tests/`.
3. Copiar `api/config/config.example.php` como `api/config/config.php` y editarlo:

   ```php
   'db' => ['host' => 'localhost', 'puerto' => 3306, 'nombre' => 'tecnol10_guia', 'usuario' => 'tecnol10_guiaapp', 'clave' => '••••••'],
   'jwt_secreto' => '…64 caracteres aleatorios…',
   'cookie_segura' => true,
   'depurar' => false,
   ```

   Para generar `jwt_secreto`: en cPanel → *Terminal* (si existe) `php -r "echo bin2hex(random_bytes(32));"`, o cualquier generador de contraseñas de 64 caracteres.
4. cPanel → **Select PHP Version** (o *MultiPHP Manager*): PHP **8.1 o superior**, con la extensión `pdo_mysql` activa.
5. Comprobar: abrir `https://<dominio>/api/salud` → debe responder `{"ok":true,"db":true,…}`. Abrir `https://<dominio>/api/config/config.php` → debe responder **403 Forbidden**.

### Paso 3 · Subir el frontend

1. En tu computadora: `cd frontend && npm install && npm run build`. Se genera `frontend/dist/`.
   - Si la guía irá en una subcarpeta (p. ej. `https://<dominio>/guia/`), compila con `VITE_BASE=/guia/ npm run build` y sube la API a `public_html/guia/api/`.
2. Subir el **contenido** de `dist/` (incluido `.htaccess`) a `public_html/` (o a la subcarpeta elegida), sin borrar la carpeta `api/`.
3. Abrir `https://<dominio>/` → la guía; `https://<dominio>/ingresar` → el inicio de sesión.

### Paso 4 · Seguridad antes de abrir al público

- [ ] El sitio carga con **HTTPS** (cPanel → *SSL/TLS Status* → *Run AutoSSL*). Sin HTTPS la cookie `Secure` no se guarda y no se podrá iniciar sesión.
- [ ] Ingresar con el administrador de prueba, crear el administrador real (con su DNI) y luego **desactivar** las cuentas `10000001` y `70000001` desde *Usuarios*.
- [ ] `depurar` está en `false` en `config.php`.
- [ ] Revisar *Auditoría* después de las primeras pruebas.

### Problemas comunes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `/api/salud` muestra "Falta config/config.php" | No se creó `config.php` | Paso 2.3 |
| `/api/salud` responde 500 o `"db":false` | Datos de la base incorrectos o usuario sin privilegios | Revisar `config.php` y el paso 1.3 |
| `/api/guia` devuelve 404 de Apache | No se subió `api/.htaccess` o `mod_rewrite` está apagado | Mostrar archivos ocultos y volver a subirlo |
| Al recargar `/admin` sale 404 | Falta el `.htaccess` del frontend en `public_html/` | Subir el que viene en `dist/` |
| El login responde bien pero vuelve a pedir ingresar | El sitio no está en HTTPS (cookie `Secure`) | Activar AutoSSL |
| Tildes con signos raros | La base no está en `utf8mb4` | Crear la base desde cPanel e importar el script, que fija `utf8mb4` |
