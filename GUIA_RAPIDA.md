# 🚀 GUÍA RÁPIDA - PET CONNECT API

## 📋 Inicio Rápido en 5 Minutos

### 1️⃣ Instalar y Configurar (2 min)

```bash
# Instalar dependencias
pnpm install

# El archivo .env ya está configurado
# Solo verifica que MongoDB esté corriendo

# Iniciar servidor
pnpm run serve
```

✅ Deberías ver: `🚀 Servidor PET CONNECT ejecutándose en puerto 3000`

---

### 2️⃣ Probar la API (3 min)

#### Opción A: Usando VS Code REST Client (Recomendado)

1. **Instala la extensión "REST Client"** en VS Code
2. **Abre** `endpoints/auth.http`
3. **Haz clic** en "Send Request" sobre el endpoint #1
4. **Verás** la respuesta en una nueva pestaña

#### Opción B: Usando cURL

```bash
# Verificar que funciona
curl http://localhost:3000

# Registrar usuario
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"Test123!@#","name":"Test User"}'
```

---

## 🎯 Flujo Completo de Prueba

### Paso 1: Registrar Usuario

**Archivo:** `endpoints/auth.http` → Endpoint #3

```http
POST http://localhost:3000/api/auth/register
Content-Type: application/json

{
    "email": "maria@petconnect.com",
    "password": "MiPassword123!",
    "name": "María García"
}
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

✅ **COPIA EL TOKEN** de la respuesta

---

### Paso 2: Reemplazar Token

En `endpoints/auth.http`, busca y reemplaza:
```
PEGA_TU_TOKEN_AQUI
```

Por tu token real:
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

### Paso 3: Registrar Mascota

**Archivo:** `endpoints/auth.http` → Endpoint #8

```http
POST http://localhost:3000/api/pets
Authorization: Bearer TU_TOKEN_AQUI

{
    "name": "Max",
    "type": "perro",
    "breed": "Golden Retriever",
    "size": "grande",
    "gender": "macho"
}
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "pet": {
      "_id": "67382f1a2b3c4d5e6f7g8h9i",
      "name": "Max",
      ...
    }
  }
}
```

✅ **COPIA EL _id** de la mascota

---

### Paso 4: Crear Publicación

**Archivo:** `endpoints/auth.http` → Endpoint #17

Reemplaza `PEGA_ID_DE_MASCOTA_AQUI` con el ID que copiaste

```http
POST http://localhost:3000/api/posts
Authorization: Bearer TU_TOKEN_AQUI

{
    "petId": "67382f1a2b3c4d5e6f7g8h9i",
    "title": "¡Se perdió Max!",
    "description": "Mi perro se perdió ayer...",
    "type": "perdido",
    "isUrgent": true
}
```

---

### Paso 5: Buscar Publicaciones (Público)

**Archivo:** `endpoints/auth.http` → Endpoint #21

```http
GET http://localhost:3000/api/posts?type=perdido
```

✅ Deberías ver tu publicación en los resultados

---

## 👨‍💼 Configurar Panel de Administración

### Paso 1: Crear Usuario Admin

1. **Registra un usuario** normalmente (Endpoint #3)
2. **Conecta a MongoDB:**

```bash
# MongoDB Shell
mongosh

# Seleccionar base de datos
use pet_connect

# Cambiar rol a admin
db.users.updateOne(
  { email: "maria@petconnect.com" },
  { $set: { role: "admin" } }
)
```

3. **Haz login** de nuevo para obtener el token de admin

---

### Paso 2: Usar Panel de Admin

**Archivo:** `endpoints/admin.http`

1. **Reemplaza** `@token` con tu token de admin
2. **Prueba** el endpoint #1 (Dashboard Stats)

```http
GET http://localhost:3000/api/admin/dashboard/stats
Authorization: Bearer TU_TOKEN_ADMIN
```

---

## 📊 Endpoints Más Usados

### Públicos (No requieren token)

| Endpoint | Descripción |
|----------|-------------|
| `GET /` | Verificar API |
| `GET /api/pets/search` | Buscar mascotas |
| `GET /api/posts` | Ver publicaciones |
| `GET /api/posts/:id` | Ver detalle |

### Privados (Requieren token)

| Endpoint | Descripción |
|----------|-------------|
| `POST /api/auth/register` | Registrarse |
| `POST /api/auth/login` | Iniciar sesión |
| `POST /api/pets` | Registrar mascota |
| `POST /api/posts` | Crear publicación |
| `GET /api/pets` | Mis mascotas |
| `GET /api/posts/my-posts` | Mis publicaciones |

### Admin (Requieren rol admin/moderator)

| Endpoint | Descripción |
|----------|-------------|
| `GET /api/admin/dashboard/stats` | Estadísticas |
| `GET /api/admin/users` | Gestionar usuarios |
| `PATCH /api/admin/users/:id/suspend` | Suspender usuario |
| `DELETE /api/admin/posts/:id` | Eliminar publicación |

---

## 🔍 Búsquedas Avanzadas

### Buscar Mascotas Perdidas en Madrid

```http
GET http://localhost:3000/api/pets/search?status=perdido&city=Madrid
```

### Buscar Perros Grandes

```http
GET http://localhost:3000/api/pets/search?type=perro&size=grande
```

### Publicaciones Urgentes

```http
GET http://localhost:3000/api/posts?isUrgent=true&type=perdido
```

### Con Paginación

```http
GET http://localhost:3000/api/posts?page=1&limit=10
```

---

## ⚠️ Errores Comunes

### Error: "Token de acceso requerido"

**Solución:** Asegúrate de incluir el header:
```
Authorization: Bearer TU_TOKEN_AQUI
```

### Error: "Credenciales inválidas"

**Solución:** Verifica email y contraseña. La contraseña debe tener:
- Mínimo 8 caracteres
- Al menos 1 mayúscula
- Al menos 1 minúscula
- Al menos 1 número
- Al menos 1 carácter especial (!@#$%^&*)

### Error: "Cannot connect to MongoDB"

**Solución:**
```bash
# Iniciar MongoDB
mongod

# O verifica que esté corriendo
ps aux | grep mongod
```

### Error: "Port 3000 already in use"

**Solución:** Cambia el puerto en `.env`:
```env
PORT=3001
```

---

## 📝 Validaciones Importantes

### Contraseñas

✅ Válida: `MiPassword123!`  
❌ Inválida: `password` (muy simple)  
❌ Inválida: `12345678` (solo números)

### Emails

✅ Válido: `usuario@ejemplo.com`  
❌ Inválido: `usuario@tempmail.org` (dominio bloqueado)

### Teléfonos

✅ Válido: `612345678`  
✅ Válido: `+34 612 345 678`  
❌ Inválido: `123` (muy corto)

---

## 🎨 Respuestas de la API

### Respuesta Exitosa

```json
{
  "success": true,
  "message": "Operación exitosa",
  "data": { ... }
}
```

### Respuesta de Error

```json
{
  "success": false,
  "message": "Descripción del error",
  "code": "ERROR_CODE",
  "errors": [ ... ]
}
```

---

## 🚀 Comandos Útiles

```bash
# Iniciar servidor
pnpm run serve

# Ver logs de MongoDB
mongosh
use pet_connect
db.users.find().pretty()

# Limpiar base de datos
db.users.deleteMany({})
db.pets.deleteMany({})
db.posts.deleteMany({})

# Crear admin
db.users.updateOne(
  { email: "admin@petconnect.com" },
  { $set: { role: "admin" } }
)

# Ver estadísticas
db.users.countDocuments()
db.pets.countDocuments()
db.posts.countDocuments()
```

---

## 📚 Archivos de Referencia

| Archivo | Descripción |
|---------|-------------|
| `README.md` | Guía de instalación completa |
| `DOCUMENTATION.md` | Documentación técnica de la API |
| `RESUMEN.md` | Resumen ejecutivo del proyecto |
| `endpoints/auth.http` | 32 endpoints de prueba |
| `endpoints/admin.http` | 22 endpoints de admin |
| `GUIA_RAPIDA.md` | Este archivo |

---

## 🎯 Próximos Pasos

1. ✅ **Probar todos los endpoints** en `auth.http`
2. ✅ **Crear un usuario admin** y probar `admin.http`
3. ✅ **Leer** `DOCUMENTATION.md` para detalles técnicos
4. 🚀 **Desarrollar el frontend** usando esta API

---

## 💡 Tips

- **Usa variables** en REST Client para no repetir tokens
- **Guarda tokens** en un archivo temporal mientras pruebas
- **Revisa los logs** del servidor para ver qué está pasando
- **Usa MongoDB Compass** para visualizar los datos
- **Lee los comentarios** en los archivos .http

---

## 📞 ¿Necesitas Ayuda?

1. **Revisa** `DOCUMENTATION.md` para detalles técnicos
2. **Verifica** los logs del servidor en la consola
3. **Comprueba** que MongoDB esté corriendo
4. **Asegúrate** de usar el token correcto

---

**¡Listo! Ahora puedes empezar a usar tu API PET CONNECT 🐾**

*Tiempo estimado para completar esta guía: 5-10 minutos*
