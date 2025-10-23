# 🐾 PET CONNECT - Documentación del Backend API

## 📋 Tabla de Contenidos

1. [Información General](#información-general)
2. [Configuración](#configuración)
3. [Autenticación](#autenticación)
4. [Endpoints](#endpoints)
5. [Modelos de Datos](#modelos-de-datos)
6. [Seguridad](#seguridad)
7. [Códigos de Error](#códigos-de-error)
8. [Ejemplos de Uso](#ejemplos-de-uso)

---

## 🌟 Información General

**Base URL:** `http://localhost:3000`  
**Versión:** 1.0.0  
**Formato de respuesta:** JSON  
**Autenticación:** JWT Bearer Token

### Características de Seguridad

✅ Rate Limiting (límite de peticiones)  
✅ CORS configurado  
✅ Helmet (headers de seguridad)  
✅ Sanitización contra NoSQL injection  
✅ Validación exhaustiva de datos  
✅ Detección de patrones sospechosos  
✅ Anti-spam protection  

---

## ⚙️ Configuración

### Variables de Entorno (.env)

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/pet_connect
JWT_SECRET=tu_jwt_secret_super_seguro_aqui
JWT_EXPIRES_IN=7d
NODE_ENV=development

# Cloudinary (opcional)
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret

# Email (opcional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=tu_email@gmail.com
EMAIL_PASS=tu_password_de_aplicacion
```

### Instalación

```bash
# Instalar dependencias
pnpm install

# Iniciar servidor en modo desarrollo
pnpm run serve

# O con node
node --watch index.js
```

---

## 🔐 Autenticación

### Sistema de Autenticación JWT

Todas las rutas protegidas requieren un token JWT en el header:

```http
Authorization: Bearer TU_TOKEN_JWT
```

### Flujo de Autenticación

1. **Registro** → Recibe token
2. **Login** → Recibe token
3. **Usar token** en todas las peticiones protegidas
4. **Logout** → Revoca el token

### Obtener Token

```javascript
// Ejemplo de respuesta exitosa de login/register
{
  "success": true,
  "message": "Login exitoso",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "usuario@ejemplo.com",
      "name": "Juan Pérez",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

## 📡 Endpoints

### 🏠 Estado del Servidor

#### GET `/`
Verificar que la API está funcionando.

**Respuesta:**
```json
{
  "success": true,
  "message": "PET CONNECT API funcionando correctamente! 🐾",
  "version": "1.0.0",
  "status": "healthy",
  "endpoints": {
    "auth": "/api/auth",
    "pets": "/api/pets",
    "posts": "/api/posts"
  }
}
```

#### GET `/health`
Health check del servidor.

---

### 👤 Autenticación (`/api/auth`)

#### POST `/api/auth/register`
Registrar nuevo usuario.

**Rate Limit:** 3 registros por hora por IP

**Body:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "MiPassword123!",
  "name": "Juan Pérez",
  "phone": "612345678",
  "address": {
    "street": "Calle Principal 123",
    "city": "Madrid",
    "state": "Madrid",
    "zipCode": "28001",
    "coordinates": {
      "lat": 40.4168,
      "lng": -3.7038
    }
  }
}
```

**Validaciones:**
- Email: válido, máx 100 caracteres
- Password: mín 8 caracteres, debe contener mayúscula, minúscula, número y carácter especial
- Name: 2-50 caracteres, solo letras
- Phone: 9-15 dígitos (opcional)
- ZipCode: 5 dígitos (opcional)

**Respuesta exitosa (201):**
```json
{
  "success": true,
  "message": "Usuario registrado exitosamente",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "usuario@ejemplo.com",
      "name": "Juan Pérez",
      "role": "user",
      "isVerified": false
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

#### POST `/api/auth/login`
Iniciar sesión.

**Rate Limit:** 5 intentos por 15 minutos por IP

**Body:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "MiPassword123!"
}
```

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "message": "Login exitoso",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "usuario@ejemplo.com",
      "name": "Juan Pérez",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

#### GET `/api/auth/profile`
Obtener perfil del usuario autenticado.

**Headers:** `Authorization: Bearer TOKEN`

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "usuario@ejemplo.com",
      "name": "Juan Pérez",
      "phone": "612345678",
      "address": {
        "street": "Calle Principal 123",
        "city": "Madrid",
        "state": "Madrid",
        "zipCode": "28001"
      },
      "role": "user",
      "avatar": "",
      "isVerified": false,
      "createdAt": "2025-10-22T10:00:00.000Z"
    }
  }
}
```

---

#### PUT `/api/auth/profile`
Actualizar perfil del usuario.

**Headers:** `Authorization: Bearer TOKEN`

**Body:**
```json
{
  "name": "Juan Pérez Actualizado",
  "phone": "687654321",
  "address": {
    "street": "Nueva Calle 456",
    "city": "Barcelona",
    "state": "Cataluña",
    "zipCode": "08001"
  }
}
```

---

#### POST `/api/auth/logout`
Cerrar sesión (revoca el token).

**Headers:** `Authorization: Bearer TOKEN`

---

#### GET `/api/auth/verify-token`
Verificar si el token es válido.

**Headers:** `Authorization: Bearer TOKEN`

---

### 🐕 Mascotas (`/api/pets`)

#### POST `/api/pets`
Registrar nueva mascota.

**Headers:** `Authorization: Bearer TOKEN`  
**Rate Limit:** 20 creaciones por hora

**Body:**
```json
{
  "name": "Max",
  "type": "perro",
  "breed": "Golden Retriever",
  "age": 3,
  "color": "Dorado",
  "size": "grande",
  "gender": "macho",
  "distinguishingMarks": ["Collar azul", "Cicatriz en la pata derecha"],
  "photos": ["https://ejemplo.com/foto1.jpg"],
  "status": "en_casa"
}
```

**Validaciones:**
- name: 1-30 caracteres
- type: perro, gato, ave, conejo, hamster, pez, reptil, otro
- size: pequeño, mediano, grande
- gender: macho, hembra
- age: 0-30 años (opcional)
- distinguishingMarks: máximo 5 (opcional)
- photos: máximo 10 URLs (opcional)

**Respuesta exitosa (201):**
```json
{
  "success": true,
  "message": "Mascota registrada exitosamente",
  "data": {
    "pet": {
      "_id": "507f1f77bcf86cd799439012",
      "name": "Max",
      "type": "perro",
      "breed": "Golden Retriever",
      "age": 3,
      "color": "Dorado",
      "size": "grande",
      "gender": "macho",
      "status": "en_casa",
      "ownerId": {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Juan Pérez",
        "email": "usuario@ejemplo.com"
      },
      "createdAt": "2025-10-22T10:00:00.000Z"
    }
  }
}
```

---

#### GET `/api/pets`
Obtener todas las mascotas del usuario autenticado.

**Headers:** `Authorization: Bearer TOKEN`

**Query Params:**
- `page` (opcional): número de página (default: 1)
- `limit` (opcional): resultados por página (default: 10, max: 100)

---

#### GET `/api/pets/:id`
Obtener mascota por ID (público).

**Params:** `id` - ObjectId de la mascota

---

#### GET `/api/pets/search`
Buscar mascotas (público).

**Query Params:**
- `type`: perro, gato, ave, etc.
- `status`: perdido, encontrado, devuelto, en_casa
- `size`: pequeño, mediano, grande
- `gender`: macho, hembra
- `city`: nombre de la ciudad
- `page`: número de página
- `limit`: resultados por página

**Ejemplo:**
```
GET /api/pets/search?type=perro&status=perdido&city=Madrid&page=1&limit=10
```

---

#### PUT `/api/pets/:id`
Actualizar mascota (solo el dueño).

**Headers:** `Authorization: Bearer TOKEN`  
**Params:** `id` - ObjectId de la mascota

**Body:** Mismos campos que POST (todos opcionales)

---

#### DELETE `/api/pets/:id`
Eliminar mascota (solo el dueño).

**Headers:** `Authorization: Bearer TOKEN`  
**Params:** `id` - ObjectId de la mascota

---

### 📝 Publicaciones (`/api/posts`)

#### POST `/api/posts`
Crear nueva publicación.

**Headers:** `Authorization: Bearer TOKEN`  
**Rate Limit:** 20 creaciones por hora

**Body:**
```json
{
  "petId": "507f1f77bcf86cd799439012",
  "title": "¡URGENTE! Se perdió Max - Golden Retriever",
  "description": "Mi perro Max se perdió ayer por la tarde en el Parque del Retiro. Es muy amigable, responde a su nombre y lleva collar azul.",
  "type": "perdido",
  "reward": 200,
  "contactInfo": {
    "phone": "612345678",
    "email": "usuario@ejemplo.com",
    "other": "También WhatsApp"
  },
  "isUrgent": true,
  "expiresAt": "2025-11-22T00:00:00.000Z"
}
```

**Validaciones:**
- petId: ObjectId válido
- title: 10-100 caracteres
- description: 20-1000 caracteres
- type: perdido, encontrado, adopcion
- reward: 0-10000 (opcional)
- expiresAt: fecha futura, máx 90 días (opcional)

**Respuesta exitosa (201):**
```json
{
  "success": true,
  "message": "Publicación creada exitosamente",
  "data": {
    "post": {
      "_id": "507f1f77bcf86cd799439013",
      "petId": {
        "_id": "507f1f77bcf86cd799439012",
        "name": "Max",
        "type": "perro",
        "photos": ["https://ejemplo.com/foto1.jpg"]
      },
      "userId": {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Juan Pérez"
      },
      "title": "¡URGENTE! Se perdió Max",
      "type": "perdido",
      "status": "activo",
      "isUrgent": true,
      "views": 0,
      "createdAt": "2025-10-22T10:00:00.000Z"
    }
  }
}
```

---

#### GET `/api/posts`
Obtener todas las publicaciones (público).

**Query Params:**
- `type`: perdido, encontrado, adopcion
- `status`: activo, resuelto, archivado (default: activo)
- `city`: filtrar por ciudad
- `isUrgent`: true/false
- `page`: número de página
- `limit`: resultados por página

**Ejemplo:**
```
GET /api/posts?type=perdido&isUrgent=true&page=1&limit=10
```

---

#### GET `/api/posts/:id`
Obtener publicación por ID (público, incrementa vistas).

**Params:** `id` - ObjectId de la publicación

---

#### GET `/api/posts/my-posts`
Obtener publicaciones del usuario autenticado.

**Headers:** `Authorization: Bearer TOKEN`

---

#### PUT `/api/posts/:id`
Actualizar publicación (solo el autor).

**Headers:** `Authorization: Bearer TOKEN`  
**Params:** `id` - ObjectId de la publicación

---

#### PATCH `/api/posts/:id/resolve`
Marcar publicación como resuelta (solo el autor).

**Headers:** `Authorization: Bearer TOKEN`  
**Params:** `id` - ObjectId de la publicación

**Efecto:** Cambia status a "resuelto" y actualiza el estado de la mascota.

---

#### DELETE `/api/posts/:id`
Eliminar publicación (solo el autor).

**Headers:** `Authorization: Bearer TOKEN`  
**Params:** `id` - ObjectId de la publicación

---

## 📊 Modelos de Datos

### User (Usuario)

```typescript
{
  _id: ObjectId,
  email: string,           // único, requerido
  password: string,        // hasheado, requerido
  name: string,            // requerido
  phone?: string,
  address?: {
    street: string,
    city: string,
    state: string,
    zipCode: string,
    coordinates: {
      lat: number,
      lng: number
    }
  },
  role: 'user' | 'admin' | 'moderator',  // default: 'user'
  avatar?: string,
  isVerified: boolean,     // default: false
  createdAt: Date,
  updatedAt: Date
}
```

### Pet (Mascota)

```typescript
{
  _id: ObjectId,
  name: string,            // requerido
  type: 'perro' | 'gato' | 'ave' | 'conejo' | 'hamster' | 'pez' | 'reptil' | 'otro',
  breed?: string,
  age?: number,
  color?: string,
  size: 'pequeño' | 'mediano' | 'grande',
  gender: 'macho' | 'hembra',
  distinguishingMarks?: string[],
  lastSeen?: {
    address: string,
    coordinates: {
      lat: number,
      lng: number
    },
    date: Date
  },
  status: 'perdido' | 'encontrado' | 'devuelto' | 'en_casa',
  photos?: string[],
  ownerId: ObjectId,       // ref: User
  isPublished: boolean,    // default: false
  createdAt: Date,
  updatedAt: Date
}
```

### Post (Publicación)

```typescript
{
  _id: ObjectId,
  petId: ObjectId,         // ref: Pet, requerido
  userId: ObjectId,        // ref: User, requerido
  title: string,           // requerido
  description: string,     // requerido
  type: 'perdido' | 'encontrado' | 'adopcion',
  status: 'activo' | 'resuelto' | 'archivado',
  reward?: number,
  contactInfo?: {
    phone: string,
    email: string,
    other: string
  },
  views: number,           // default: 0
  isUrgent: boolean,       // default: false
  expiresAt?: Date,
  createdAt: Date,
  updatedAt: Date
}
```

---

## 🔒 Seguridad

### Rate Limiting

| Endpoint | Límite | Ventana |
|----------|--------|---------|
| General | 100 requests | 15 min |
| `/api/auth/register` | 3 requests | 1 hora |
| `/api/auth/login` | 5 requests | 15 min |
| Crear contenido | 20 requests | 1 hora |
| Por usuario autenticado | 50 requests | 15 min |

### Validaciones de Seguridad

✅ Sanitización de inputs (XSS prevention)  
✅ NoSQL injection protection  
✅ Validación de ObjectIds  
✅ Detección de patrones sospechosos  
✅ Límite de tamaño de payload (1MB)  
✅ Validación de headers  
✅ Anti-spam protection  

### Headers de Seguridad

- Content-Security-Policy
- X-Content-Type-Options
- X-Frame-Options
- X-XSS-Protection
- Strict-Transport-Security

---

## ⚠️ Códigos de Error

### Códigos de Autenticación

| Código | Descripción |
|--------|-------------|
| `NO_TOKEN` | Token no proporcionado |
| `TOKEN_REVOKED` | Token revocado (logout) |
| `INVALID_TOKEN_FORMAT` | Formato de token inválido |
| `TOKEN_EXPIRED` | Token expirado |
| `TOKEN_TOO_OLD` | Token demasiado antiguo |
| `USER_NOT_FOUND` | Usuario no encontrado |
| `ACCOUNT_SUSPENDED` | Cuenta suspendida |
| `INSUFFICIENT_PERMISSIONS` | Permisos insuficientes |
| `NOT_OWNER` | No eres el propietario del recurso |

### Respuestas de Error Comunes

**400 Bad Request:**
```json
{
  "success": false,
  "message": "Errores de validación detectados",
  "errors": [
    {
      "field": "email",
      "message": "Debe ser un email válido",
      "value": "email-invalido"
    }
  ],
  "timestamp": "2025-10-22T10:00:00.000Z"
}
```

**401 Unauthorized:**
```json
{
  "success": false,
  "message": "Token de acceso requerido",
  "code": "NO_TOKEN"
}
```

**403 Forbidden:**
```json
{
  "success": false,
  "message": "No tienes permisos para realizar esta acción",
  "code": "INSUFFICIENT_PERMISSIONS"
}
```

**404 Not Found:**
```json
{
  "success": false,
  "message": "Recurso no encontrado",
  "code": "RESOURCE_NOT_FOUND"
}
```

**429 Too Many Requests:**
```json
{
  "success": false,
  "message": "Demasiadas peticiones, intenta de nuevo en 15 minutos",
  "retryAfter": "15 minutos"
}
```

---

## 💡 Ejemplos de Uso

### Ejemplo completo: Flujo de usuario

```javascript
// 1. Registro
const registerResponse = await fetch('http://localhost:3000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'usuario@ejemplo.com',
    password: 'MiPassword123!',
    name: 'Juan Pérez'
  })
});

const { data } = await registerResponse.json();
const token = data.token;

// 2. Registrar mascota
const petResponse = await fetch('http://localhost:3000/api/pets', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    name: 'Max',
    type: 'perro',
    breed: 'Golden Retriever',
    size: 'grande',
    gender: 'macho'
  })
});

const { data: petData } = await petResponse.json();
const petId = petData.pet._id;

// 3. Crear publicación de mascota perdida
const postResponse = await fetch('http://localhost:3000/api/posts', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    petId: petId,
    title: '¡Se perdió Max!',
    description: 'Mi perro se perdió en el parque...',
    type: 'perdido',
    isUrgent: true,
    contactInfo: {
      phone: '612345678',
      email: 'usuario@ejemplo.com'
    }
  })
});

// 4. Buscar mascotas perdidas
const searchResponse = await fetch(
  'http://localhost:3000/api/pets/search?type=perro&status=perdido'
);
const { data: searchData } = await searchResponse.json();
```

### Ejemplo: Manejo de errores

```javascript
async function loginUser(email, password) {
  try {
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      // Manejar errores específicos
      if (response.status === 429) {
        throw new Error('Demasiados intentos. Espera 15 minutos.');
      }
      if (response.status === 401) {
        throw new Error('Credenciales incorrectas');
      }
      throw new Error(data.message || 'Error desconocido');
    }

    // Guardar token
    localStorage.setItem('token', data.data.token);
    return data.data.user;

  } catch (error) {
    console.error('Error en login:', error);
    throw error;
  }
}
```

### Ejemplo: Interceptor de Axios

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor para agregar token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para manejar errores
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado o inválido
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

## 🚀 Próximos Pasos para el Frontend

### Páginas Recomendadas

1. **Autenticación**
   - `/login` - Inicio de sesión
   - `/register` - Registro
   - `/profile` - Perfil de usuario

2. **Mascotas**
   - `/pets` - Lista de mis mascotas
   - `/pets/new` - Registrar mascota
   - `/pets/:id` - Detalle de mascota
   - `/pets/:id/edit` - Editar mascota

3. **Publicaciones**
   - `/` - Home con publicaciones recientes
   - `/posts` - Lista de publicaciones
   - `/posts/lost` - Mascotas perdidas
   - `/posts/found` - Mascotas encontradas
   - `/posts/adoption` - En adopción
   - `/posts/:id` - Detalle de publicación
   - `/posts/new` - Crear publicación

4. **Búsqueda**
   - `/search` - Búsqueda avanzada con filtros

### Componentes Sugeridos

- `AuthForm` - Formulario de login/registro
- `PetCard` - Tarjeta de mascota
- `PostCard` - Tarjeta de publicación
- `SearchFilters` - Filtros de búsqueda
- `Map` - Mapa de ubicaciones
- `ProtectedRoute` - HOC para rutas protegidas

### Estado Global (Context/Store)

```javascript
{
  user: null | User,
  token: null | string,
  isAuthenticated: boolean,
  pets: Pet[],
  posts: Post[]
}
```

---

## 📞 Soporte

Para más información o reportar problemas:
- Email: soporte@petconnect.com
- GitHub: [tu-repo]

---

**¡Tu backend PET CONNECT está listo para conectar mascotas con sus familias! 🐾**

*Última actualización: 22 de Octubre, 2025*


---

## 👨‍💼 Panel de Administración (`/api/admin`)

### Requisitos

Todas las rutas de administración requieren:
- Token JWT válido
- Rol de `admin` o `moderator`

### Permisos por Rol

**MODERATOR puede:**
- Ver estadísticas y dashboard
- Ver usuarios, mascotas y publicaciones
- Suspender/reactivar usuarios
- Archivar/eliminar publicaciones
- Eliminar mascotas

**ADMIN puede hacer todo lo anterior más:**
- Cambiar roles de usuarios
- Eliminar usuarios permanentemente

---

### 📊 Dashboard y Estadísticas

#### GET `/api/admin/dashboard/stats`
Obtener estadísticas completas del sistema.

**Headers:** `Authorization: Bearer TOKEN` (admin/moderator)

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalUsers": 150,
      "totalPets": 320,
      "totalPosts": 280,
      "activePosts": 120,
      "lostPets": 45,
      "foundPets": 30,
      "adoptionPosts": 45
    },
    "charts": {
      "usersByMonth": [
        { "_id": { "year": 2025, "month": 10 }, "count": 25 }
      ],
      "postsByMonth": [
        { "_id": { "year": 2025, "month": 10 }, "count": 40 }
      ]
    },
    "recent": {
      "users": [...],
      "posts": [...]
    }
  }
}
```

---

#### GET `/api/admin/activity-logs`
Obtener logs de actividad del sistema.

**Headers:** `Authorization: Bearer TOKEN` (admin/moderator)

**Query Params:**
- `page`: número de página
- `limit`: resultados por página

---

### 👥 Gestión de Usuarios

#### GET `/api/admin/users`
Obtener lista de todos los usuarios.

**Headers:** `Authorization: Bearer TOKEN` (admin/moderator)

**Query Params:**
- `page`: número de página
- `limit`: resultados por página
- `role`: filtrar por rol (user, admin, moderator)
- `isVerified`: filtrar por verificación (true/false)
- `search`: buscar por nombre o email

**Ejemplo:**
```
GET /api/admin/users?role=user&isVerified=true&page=1&limit=20
```

---

#### GET `/api/admin/users/:id`
Obtener detalles de un usuario específico con estadísticas.

---

#### PUT `/api/admin/users/:id/role`
Cambiar rol de un usuario (solo admin).

**Body:**
```json
{
  "role": "moderator"
}
```

---

#### PATCH `/api/admin/users/:id/suspend`
Suspender un usuario.

**Body:**
```json
{
  "reason": "Violación de términos de servicio"
}
```

---

#### PATCH `/api/admin/users/:id/unsuspend`
Reactivar un usuario suspendido.

---

#### DELETE `/api/admin/users/:id`
Eliminar usuario permanentemente (solo admin).

---

### 📝 Gestión de Publicaciones (Admin)

#### GET `/api/admin/posts`
Obtener todas las publicaciones con filtros.

#### PATCH `/api/admin/posts/:id/archive`
Archivar una publicación.

#### DELETE `/api/admin/posts/:id`
Eliminar una publicación.

---

### 🐕 Gestión de Mascotas (Admin)

#### GET `/api/admin/pets`
Obtener todas las mascotas con filtros.

#### DELETE `/api/admin/pets/:id`
Eliminar una mascota y sus publicaciones.

---

## 🔧 Configuración Inicial de Admin

Para crear tu primer usuario administrador:

1. **Registra un usuario normalmente**
2. **Conecta a MongoDB y cambia el rol:**

```javascript
// MongoDB Shell o Compass
db.users.updateOne(
  { email: "tu@email.com" },
  { $set: { role: "admin" } }
)
```

3. **Haz login para obtener el token de admin**
4. **Usa el token en las rutas de admin**

---

**Ver archivo `endpoints/admin.http` para ejemplos completos de uso del panel de administración.**
