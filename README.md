# 🐾 PET CONNECT - Backend API

Sistema completo de gestión de mascotas perdidas, encontradas y en adopción.

## 🚀 Características

- ✅ **Autenticación JWT** segura con validaciones robustas
- ✅ **Gestión de mascotas** (CRUD completo)
- ✅ **Publicaciones** de mascotas perdidas, encontradas y en adopción
- ✅ **Búsqueda avanzada** con filtros múltiples
- ✅ **Panel de administración** completo
- ✅ **Seguridad avanzada** (Rate limiting, CORS, Helmet, Sanitización)
- ✅ **Validaciones exhaustivas** de todos los datos
- ✅ **Sistema de roles** (user, moderator, admin)

## 📋 Requisitos

- Node.js v18 o superior
- MongoDB v5 o superior
- pnpm (recomendado) o npm

## ⚙️ Instalación

1. **Clonar el repositorio**
```bash
git clone [tu-repo]
cd petconnectback
```

2. **Instalar dependencias**
```bash
pnpm install
# o
npm install
```

3. **Configurar variables de entorno**

Crea un archivo `.env` en la raíz del proyecto:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/pet_connect
JWT_SECRET=tu_jwt_secret_super_seguro_aqui_cambiar_en_produccion
JWT_EXPIRES_IN=7d
NODE_ENV=development

# Cloudinary (opcional - para subir imágenes)
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret

# Email (opcional - para notificaciones)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=tu_email@gmail.com
EMAIL_PASS=tu_password_de_aplicacion
```

4. **Iniciar MongoDB**

Si usas MongoDB local:
```bash
mongod
```

Si usas MongoDB Atlas, asegúrate de tener la URI correcta en `.env`

5. **Iniciar el servidor**

Modo desarrollo (con auto-reload):
```bash
pnpm run serve
# o
npm run serve
```

Modo producción:
```bash
node index.js
```

El servidor estará disponible en `http://localhost:3000`

## 📚 Documentación

- **Documentación completa de la API:** Ver [DOCUMENTATION.md](./DOCUMENTATION.md)
- **Endpoints de prueba:** Ver carpeta `endpoints/`
  - `endpoints/auth.http` - Autenticación y usuarios
  - `endpoints/admin.http` - Panel de administración

## 🔐 Crear Usuario Administrador

1. Registra un usuario normalmente usando el endpoint `/api/auth/register`

2. Conecta a MongoDB y ejecuta:

```javascript
// MongoDB Shell
use pet_connect

db.users.updateOne(
  { email: "tu@email.com" },
  { $set: { role: "admin" } }
)
```

3. Haz login para obtener tu token de admin

## 🧪 Probar la API

### Usando VS Code REST Client

1. Instala la extensión "REST Client" en VS Code
2. Abre los archivos `.http` en la carpeta `endpoints/`
3. Haz clic en "Send Request" sobre cada endpoint

### Usando cURL

```bash
# Verificar que la API funciona
curl http://localhost:3000

# Registrar usuario
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@test.com",
    "password": "Test123!@#",
    "name": "Usuario Test"
  }'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@test.com",
    "password": "Test123!@#"
  }'
```

## 📁 Estructura del Proyecto

```
petconnectback/
├── src/
│   ├── config/
│   │   └── database.js          # Configuración de MongoDB
│   ├── controllers/
│   │   ├── authController.js    # Lógica de autenticación
│   │   ├── petController.js     # Lógica de mascotas
│   │   ├── postController.js    # Lógica de publicaciones
│   │   └── adminController.js   # Lógica de administración
│   ├── middlewares/
│   │   ├── auth.js              # Autenticación y autorización
│   │   ├── validation.js        # Validaciones de datos
│   │   └── security.js          # Seguridad (rate limiting, etc)
│   ├── models/
│   │   ├── User.js              # Modelo de usuario
│   │   ├── Pet.js               # Modelo de mascota
│   │   └── Post.js              # Modelo de publicación
│   └── routes/
│       ├── auth.js              # Rutas de autenticación
│       ├── pets.js              # Rutas de mascotas
│       ├── posts.js             # Rutas de publicaciones
│       └── admin.js             # Rutas de administración
├── endpoints/
│   ├── auth.http                # Endpoints de prueba
│   └── admin.http               # Endpoints de admin
├── .env                         # Variables de entorno
├── index.js                     # Punto de entrada
├── package.json
├── DOCUMENTATION.md             # Documentación completa
└── README.md                    # Este archivo
```

## 🔒 Seguridad

El backend incluye múltiples capas de seguridad:

- **Rate Limiting:** Límite de peticiones por IP y por usuario
- **CORS:** Configurado para orígenes específicos
- **Helmet:** Headers de seguridad HTTP
- **Sanitización:** Protección contra NoSQL injection
- **Validaciones:** Validación exhaustiva de todos los inputs
- **JWT:** Tokens con expiración y lista negra
- **Detección de patrones sospechosos:** XSS, SQL injection, etc.
- **Anti-spam:** Detección de comportamiento de spam

## 📊 Endpoints Principales

### Autenticación
- `POST /api/auth/register` - Registrar usuario
- `POST /api/auth/login` - Iniciar sesión
- `GET /api/auth/profile` - Obtener perfil
- `PUT /api/auth/profile` - Actualizar perfil

### Mascotas
- `POST /api/pets` - Registrar mascota
- `GET /api/pets` - Obtener mis mascotas
- `GET /api/pets/search` - Buscar mascotas (público)
- `GET /api/pets/:id` - Obtener mascota por ID
- `PUT /api/pets/:id` - Actualizar mascota
- `DELETE /api/pets/:id` - Eliminar mascota

### Publicaciones
- `POST /api/posts` - Crear publicación
- `GET /api/posts` - Obtener publicaciones (público)
- `GET /api/posts/:id` - Obtener publicación por ID
- `GET /api/posts/my-posts` - Mis publicaciones
- `PUT /api/posts/:id` - Actualizar publicación
- `PATCH /api/posts/:id/resolve` - Marcar como resuelta
- `DELETE /api/posts/:id` - Eliminar publicación

### Administración (requiere rol admin/moderator)
- `GET /api/admin/dashboard/stats` - Estadísticas del sistema
- `GET /api/admin/users` - Gestionar usuarios
- `GET /api/admin/posts` - Gestionar publicaciones
- `GET /api/admin/pets` - Gestionar mascotas

Ver [DOCUMENTATION.md](./DOCUMENTATION.md) para la lista completa.

## 🛠️ Tecnologías

- **Express 5** - Framework web
- **MongoDB + Mongoose** - Base de datos
- **JWT** - Autenticación
- **bcryptjs** - Hash de contraseñas
- **express-validator** - Validación de datos
- **express-rate-limit** - Rate limiting
- **helmet** - Seguridad HTTP
- **cors** - CORS
- **express-mongo-sanitize** - Sanitización NoSQL

## 📝 Scripts

```bash
# Desarrollo con auto-reload
pnpm run serve

# Producción
node index.js

# Tests (cuando se implementen)
pnpm test
```

## 🐛 Troubleshooting

### Error: "Cannot connect to MongoDB"
- Verifica que MongoDB esté corriendo
- Verifica la URI en `.env`
- Si usas MongoDB Atlas, verifica tu IP en la whitelist

### Error: "JWT_SECRET is not defined"
- Asegúrate de tener el archivo `.env` configurado
- Verifica que `JWT_SECRET` esté definido

### Error: "Port 3000 already in use"
- Cambia el puerto en `.env`: `PORT=3001`
- O mata el proceso que usa el puerto 3000

## 🚀 Despliegue

### Variables de entorno en producción

Asegúrate de configurar:
- `NODE_ENV=production`
- `MONGODB_URI` con tu URI de producción
- `JWT_SECRET` con un secreto fuerte y único
- Configurar CORS con tus dominios reales

### Recomendaciones

- Usa MongoDB Atlas para la base de datos
- Usa servicios como Heroku, Railway, o Render para el hosting
- Configura un dominio y SSL/TLS
- Implementa logs persistentes
- Configura backups automáticos de la base de datos

## 📄 Licencia

ISC

## 👥 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📞 Soporte

Para reportar bugs o solicitar features, abre un issue en GitHub.

---

**¡Desarrollado con ❤️ para ayudar a reunir mascotas con sus familias! 🐾**
