# 💻 EJEMPLOS DE CÓDIGO PARA EL FRONTEND

## 🎯 Configuración Inicial

### 1. Cliente HTTP (Axios)

```javascript
// src/lib/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor para agregar token automáticamente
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
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

## 🔐 Autenticación

### Registro de Usuario

```javascript
// src/services/authService.js
import api from '../lib/api';

export const authService = {
  async register(userData) {
    try {
      const response = await api.post('/auth/register', {
        email: userData.email,
        password: userData.password,
        name: userData.name,
        phone: userData.phone
      });

      if (response.data.success) {
        // Guardar token y usuario
        localStorage.setItem('token', response.data.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.data.user));
        return response.data.data;
      }
    } catch (error) {
      throw error.response?.data || { message: 'Error al registrar' };
    }
  },

  async login(email, password) {
    try {
      const response = await api.post('/auth/login', { email, password });

      if (response.data.success) {
        localStorage.setItem('token', response.data.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.data.user));
        return response.data.data;
      }
    } catch (error) {
      throw error.response?.data || { message: 'Error al iniciar sesión' };
    }
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
  },

  async getProfile() {
    const response = await api.get('/auth/profile');
    return response.data.data.user;
  },

  async updateProfile(userData) {
    const response = await api.put('/auth/profile', userData);
    localStorage.setItem('user', JSON.stringify(response.data.data.user));
    return response.data.data.user;
  },

  getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  isAuthenticated() {
    return !!localStorage.getItem('token');
  },

  isAdmin() {
    const user = this.getCurrentUser();
    return user?.role === 'admin' || user?.role === 'moderator';
  }
};
```

---

### Componente de Login (React)

```jsx
// src/components/LoginForm.jsx
import { useState } from 'react';
import { authService } from '../services/authService';

export default function LoginForm() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await authService.login(formData.email, formData.password);
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="email">Email</label>
        <input
          type="email"
          id="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          required
          className="w-full px-4 py-2 border rounded"
        />
      </div>

      <div>
        <label htmlFor="password">Contraseña</label>
        <input
          type="password"
          id="password"
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          required
          className="w-full px-4 py-2 border rounded"
        />
      </div>

      {error && (
        <div className="p-3 bg-red-100 text-red-700 rounded">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
      </button>
    </form>
  );
}
```

---

## 🐕 Gestión de Mascotas

### Servicio de Mascotas

```javascript
// src/services/petService.js
import api from '../lib/api';

export const petService = {
  async createPet(petData) {
    const response = await api.post('/pets', petData);
    return response.data.data.pet;
  },

  async getMyPets() {
    const response = await api.get('/pets');
    return response.data.data.pets;
  },

  async getPetById(id) {
    const response = await api.get(`/pets/${id}`);
    return response.data.data.pet;
  },

  async updatePet(id, petData) {
    const response = await api.put(`/pets/${id}`, petData);
    return response.data.data.pet;
  },

  async deletePet(id) {
    await api.delete(`/pets/${id}`);
  },

  async searchPets(filters = {}) {
    const params = new URLSearchParams();
    
    if (filters.type) params.append('type', filters.type);
    if (filters.status) params.append('status', filters.status);
    if (filters.size) params.append('size', filters.size);
    if (filters.gender) params.append('gender', filters.gender);
    if (filters.city) params.append('city', filters.city);
    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await api.get(`/pets/search?${params}`);
    return response.data.data;
  }
};
```

---

### Componente de Tarjeta de Mascota (React)

```jsx
// src/components/PetCard.jsx
export default function PetCard({ pet, onEdit, onDelete }) {
  const statusColors = {
    perdido: 'bg-red-100 text-red-800',
    encontrado: 'bg-green-100 text-green-800',
    devuelto: 'bg-blue-100 text-blue-800',
    en_casa: 'bg-gray-100 text-gray-800'
  };

  return (
    <div className="border rounded-lg p-4 shadow-sm hover:shadow-md transition">
      {pet.photos?.[0] && (
        <img
          src={pet.photos[0]}
          alt={pet.name}
          className="w-full h-48 object-cover rounded-lg mb-4"
        />
      )}

      <div className="space-y-2">
        <div className="flex justify-between items-start">
          <h3 className="text-xl font-bold">{pet.name}</h3>
          <span className={`px-2 py-1 rounded text-sm ${statusColors[pet.status]}`}>
            {pet.status}
          </span>
        </div>

        <div className="text-gray-600 space-y-1">
          <p>🐾 {pet.type} - {pet.breed}</p>
          <p>📏 Tamaño: {pet.size}</p>
          <p>⚥ {pet.gender}</p>
          {pet.age && <p>🎂 {pet.age} años</p>}
          {pet.color && <p>🎨 {pet.color}</p>}
        </div>

        {pet.distinguishingMarks?.length > 0 && (
          <div className="mt-2">
            <p className="font-semibold text-sm">Marcas distintivas:</p>
            <ul className="list-disc list-inside text-sm text-gray-600">
              {pet.distinguishingMarks.map((mark, index) => (
                <li key={index}>{mark}</li>
              ))}
            </ul>
          </div>
        )}

        {(onEdit || onDelete) && (
          <div className="flex gap-2 mt-4">
            {onEdit && (
              <button
                onClick={() => onEdit(pet)}
                className="flex-1 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Editar
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(pet._id)}
                className="flex-1 py-2 bg-red-600 text-white rounded hover:bg-red-700"
              >
                Eliminar
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 📝 Gestión de Publicaciones

### Servicio de Publicaciones

```javascript
// src/services/postService.js
import api from '../lib/api';

export const postService = {
  async createPost(postData) {
    const response = await api.post('/posts', postData);
    return response.data.data.post;
  },

  async getAllPosts(filters = {}) {
    const params = new URLSearchParams();
    
    if (filters.type) params.append('type', filters.type);
    if (filters.status) params.append('status', filters.status);
    if (filters.city) params.append('city', filters.city);
    if (filters.isUrgent !== undefined) params.append('isUrgent', filters.isUrgent);
    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await api.get(`/posts?${params}`);
    return response.data.data;
  },

  async getPostById(id) {
    const response = await api.get(`/posts/${id}`);
    return response.data.data.post;
  },

  async getMyPosts() {
    const response = await api.get('/posts/my-posts');
    return response.data.data.posts;
  },

  async updatePost(id, postData) {
    const response = await api.put(`/posts/${id}`, postData);
    return response.data.data.post;
  },

  async markAsResolved(id) {
    const response = await api.patch(`/posts/${id}/resolve`);
    return response.data.data.post;
  },

  async deletePost(id) {
    await api.delete(`/posts/${id}`);
  }
};
```

---

### Componente de Lista de Publicaciones (React)

```jsx
// src/components/PostList.jsx
import { useState, useEffect } from 'react';
import { postService } from '../services/postService';
import PostCard from './PostCard';

export default function PostList({ filters = {} }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadPosts();
  }, [filters]);

  const loadPosts = async () => {
    try {
      setLoading(true);
      const data = await postService.getAllPosts(filters);
      setPosts(data.posts);
      setPagination(data.pagination);
    } catch (err) {
      setError('Error al cargar publicaciones');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Cargando...</div>;
  if (error) return <div className="text-red-600">{error}</div>;
  if (posts.length === 0) return <div>No hay publicaciones</div>;

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => (
          <PostCard key={post._id} post={post} />
        ))}
      </div>

      {pagination && pagination.pages > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => loadPosts({ ...filters, page })}
              className={`px-4 py-2 rounded ${
                page === pagination.current
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 hover:bg-gray-300'
              }`}
            >
              {page}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

## 👨‍💼 Panel de Administración

### Servicio de Admin

```javascript
// src/services/adminService.js
import api from '../lib/api';

export const adminService = {
  async getDashboardStats() {
    const response = await api.get('/admin/dashboard/stats');
    return response.data.data;
  },

  async getAllUsers(filters = {}) {
    const params = new URLSearchParams();
    if (filters.role) params.append('role', filters.role);
    if (filters.isVerified !== undefined) params.append('isVerified', filters.isVerified);
    if (filters.search) params.append('search', filters.search);
    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await api.get(`/admin/users?${params}`);
    return response.data.data;
  },

  async getUserById(id) {
    const response = await api.get(`/admin/users/${id}`);
    return response.data.data;
  },

  async updateUserRole(id, role) {
    const response = await api.put(`/admin/users/${id}/role`, { role });
    return response.data.data.user;
  },

  async suspendUser(id, reason) {
    const response = await api.patch(`/admin/users/${id}/suspend`, { reason });
    return response.data.data.user;
  },

  async unsuspendUser(id) {
    const response = await api.patch(`/admin/users/${id}/unsuspend`);
    return response.data.data.user;
  },

  async deleteUser(id) {
    await api.delete(`/admin/users/${id}`);
  },

  async getAllPosts(filters = {}) {
    const params = new URLSearchParams();
    if (filters.type) params.append('type', filters.type);
    if (filters.status) params.append('status', filters.status);
    if (filters.search) params.append('search', filters.search);
    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await api.get(`/admin/posts?${params}`);
    return response.data.data;
  },

  async archivePost(id) {
    const response = await api.patch(`/admin/posts/${id}/archive`);
    return response.data.data.post;
  },

  async deletePost(id) {
    await api.delete(`/admin/posts/${id}`);
  }
};
```

---

### Componente de Dashboard Admin (React)

```jsx
// src/components/admin/Dashboard.jsx
import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await adminService.getDashboardStats();
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Cargando estadísticas...</div>;
  if (!stats) return <div>Error al cargar estadísticas</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Dashboard de Administración</h1>

      {/* Estadísticas Generales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Usuarios Totales"
          value={stats.overview.totalUsers}
          icon="👥"
          color="blue"
        />
        <StatCard
          title="Mascotas Registradas"
          value={stats.overview.totalPets}
          icon="🐾"
          color="green"
        />
        <StatCard
          title="Publicaciones Activas"
          value={stats.overview.activePosts}
          icon="📝"
          color="yellow"
        />
        <StatCard
          title="Mascotas Perdidas"
          value={stats.overview.lostPets}
          icon="🚨"
          color="red"
        />
      </div>

      {/* Usuarios Recientes */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold mb-4">Usuarios Recientes</h2>
        <div className="space-y-2">
          {stats.recent.users.map((user) => (
            <div key={user._id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="text-sm text-gray-600">{user.email}</p>
              </div>
              <span className="text-sm text-gray-500">
                {new Date(user.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const colors = {
    blue: 'bg-blue-100 text-blue-800',
    green: 'bg-green-100 text-green-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    red: 'bg-red-100 text-red-800'
  };

  return (
    <div className={`${colors[color]} rounded-lg p-6`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold mt-2">{value}</p>
        </div>
        <span className="text-4xl">{icon}</span>
      </div>
    </div>
  );
}
```

---

## 🛡️ Componente de Ruta Protegida

```jsx
// src/components/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';
import { authService } from '../services/authService';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const isAuthenticated = authService.isAuthenticated();
  const isAdmin = authService.isAdmin();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// Uso en rutas:
// <Route path="/dashboard" element={
//   <ProtectedRoute>
//     <Dashboard />
//   </ProtectedRoute>
// } />
//
// <Route path="/admin" element={
//   <ProtectedRoute requireAdmin>
//     <AdminDashboard />
//   </ProtectedRoute>
// } />
```

---

## 🎨 Hooks Personalizados

### useAuth Hook

```javascript
// src/hooks/useAuth.js
import { useState, useEffect } from 'react';
import { authService } from '../services/authService';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    setUser(data.user);
    return data;
  };

  const register = async (userData) => {
    const data = await authService.register(userData);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  return {
    user,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin' || user?.role === 'moderator',
    login,
    register,
    logout
  };
}
```

---

## 📱 Ejemplo Completo con Astro

```astro
---
// src/pages/pets/index.astro
import Layout from '../../layouts/Layout.astro';
import PetList from '../../components/PetList.jsx';
---

<Layout title="Buscar Mascotas">
  <div class="container mx-auto px-4 py-8">
    <h1 class="text-4xl font-bold mb-8">Buscar Mascotas</h1>
    
    <PetList client:load />
  </div>
</Layout>
```

---

**¡Con estos ejemplos puedes empezar a desarrollar tu frontend! 🚀**

*Todos los ejemplos están listos para usar con tu API PET CONNECT*
