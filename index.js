import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './src/config/database.js';

// Importar middlewares de seguridad
import { 
    generalLimiter,
    securityHeaders,
    mongoSanitizer,
    validatePayloadSize,
    securityLogger,
    antiSpam
} from './src/middlewares/security.js';

// Importar rutas
import authRoutes from './src/routes/auth.js';
import petRoutes from './src/routes/pets.js';
import postRoutes from './src/routes/posts.js';
import adminRoutes from './src/routes/admin.js';

// Configurar variables de entorno
dotenv.config();

// Conectar a la base de datos
connectDB();

const app = express();

// ========================================
// MIDDLEWARES DE SEGURIDAD GLOBALES
// ========================================

// Headers de seguridad
app.use(securityHeaders);

// CORS configurado de forma segura
app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? ['https://tu-dominio.com', 'https://www.tu-dominio.com']
        : ['http://localhost:3000', 'http://localhost:4321', 'http://127.0.0.1:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    maxAge: 86400 // 24 horas
}));

// Rate limiting global
app.use(generalLimiter);

// Anti-spam protection
app.use(antiSpam);

// Validación de tamaño de payload
app.use(validatePayloadSize);

// Sanitización contra NoSQL injection (manual para Express 5)
app.use(mongoSanitizer);

// Parsing de JSON con límites de seguridad
app.use(express.json({ 
    limit: '1mb',
    strict: true,
    type: 'application/json'
}));

app.use(express.urlencoded({ 
    extended: true, 
    limit: '1mb',
    parameterLimit: 100
}));

// Logging de seguridad
app.use(securityLogger);

// Trust proxy para obtener IP real (importante para rate limiting)
app.set('trust proxy', 1);

// Middleware para logging de requests
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    const ip = req.ip || req.connection.remoteAddress;
    console.log(`${timestamp} - ${req.method} ${req.path} - IP: ${ip}`);
    next();
});

// ========================================
// RUTAS PRINCIPALES
// ========================================

app.use('/api/auth', authRoutes);
app.use('/api/pets', petRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/admin', adminRoutes);

// ========================================
// RUTA DE ESTADO Y SALUD
// ========================================

app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'PET CONNECT API funcionando correctamente! 🐾',
        version: '1.0.0',
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        endpoints: {
            auth: '/api/auth',
            pets: '/api/pets',
            posts: '/api/posts',
            admin: '/api/admin'
        },
        security: {
            rateLimit: 'enabled',
            cors: 'configured',
            helmet: 'enabled',
            mongoSanitize: 'enabled'
        }
    });
});

// Ruta de health check
app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        version: process.version
    });
});

// ========================================
// MANEJO DE ERRORES
// ========================================

// Middleware para rutas no encontradas
app.use((req, res) => {
    console.warn(`Ruta no encontrada: ${req.method} ${req.path} - IP: ${req.ip}`);
    
    res.status(404).json({
        success: false,
        message: `Ruta ${req.method} ${req.path} no encontrada`,
        code: 'ROUTE_NOT_FOUND',
        timestamp: new Date().toISOString()
    });
});

// Middleware global de manejo de errores
app.use((error, req, res, next) => {
    console.error('Error global:', {
        message: error.message,
        stack: error.stack,
        path: req.path,
        method: req.method,
        ip: req.ip,
        timestamp: new Date().toISOString()
    });

    // No exponer detalles del error en producción
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    res.status(error.status || 500).json({
        success: false,
        message: isDevelopment ? error.message : 'Error interno del servidor',
        code: error.code || 'INTERNAL_ERROR',
        timestamp: new Date().toISOString(),
        ...(isDevelopment && { stack: error.stack })
    });
});

// ========================================
// MANEJO DE ERRORES NO CAPTURADOS
// ========================================

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// ========================================
// INICIO DEL SERVIDOR
// ========================================

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log(`🚀 Servidor PET CONNECT ejecutándose en puerto ${PORT}`);
    console.log(`📱 API disponible en: http://localhost:${PORT}`);
    console.log(`🔒 Seguridad: Rate limiting, CORS, Helmet, Sanitización activados`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health`);
    console.log(`🌍 Entorno: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM recibido, cerrando servidor...');
    server.close(() => {
        console.log('Servidor cerrado correctamente');
        process.exit(0);
    });
});

export default app;
