import rateLimit from 'express-rate-limit';
import helmet from 'helmet';

// ========================================
// RATE LIMITING (Límite de peticiones)
// ========================================

// Rate limit general para todas las rutas
export const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // máximo 100 requests por IP cada 15 minutos
    message: {
        success: false,
        message: 'Demasiadas peticiones desde esta IP, intenta de nuevo en 15 minutos',
        retryAfter: '15 minutos'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limit estricto para autenticación
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5, // máximo 5 intentos de login por IP cada 15 minutos
    message: {
        success: false,
        message: 'Demasiados intentos de autenticación, intenta de nuevo en 15 minutos',
        retryAfter: '15 minutos'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true, // no contar requests exitosos
});

// Rate limit para registro
export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 3, // máximo 3 registros por IP cada hora
    message: {
        success: false,
        message: 'Demasiados registros desde esta IP, intenta de nuevo en 1 hora',
        retryAfter: '1 hora'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limit para creación de contenido
export const createContentLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 20, // máximo 20 creaciones por IP cada hora
    message: {
        success: false,
        message: 'Demasiado contenido creado, intenta de nuevo en 1 hora',
        retryAfter: '1 hora'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// ========================================
// MIDDLEWARE DE SEGURIDAD GENERAL
// ========================================

export const securityHeaders = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
    crossOriginEmbedderPolicy: false,
});

// Sanitización contra NoSQL injection (manual para Express 5)
export const mongoSanitizer = (req, res, next) => {
    try {
        // Función para sanitizar objetos recursivamente
        const sanitize = (obj) => {
            if (!obj || typeof obj !== 'object') return obj;
            
            // Crear una copia para no modificar el original directamente
            const sanitized = Array.isArray(obj) ? [...obj] : { ...obj };
            
            for (const key in sanitized) {
                if (key.startsWith('$') || key.includes('.')) {
                    console.warn(`Intento de NoSQL injection detectado: ${key} en ${req.path}`);
                    delete sanitized[key];
                } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
                    sanitized[key] = sanitize(sanitized[key]);
                }
            }
            return sanitized;
        };

        // Sanitizar body, query y params de forma segura
        if (req.body && typeof req.body === 'object') {
            req.body = sanitize(req.body);
        }
        
        next();
    } catch (error) {
        console.error('Error en mongoSanitizer:', error);
        next();
    }
};

// ========================================
// VALIDACIÓN DE HEADERS DE SEGURIDAD
// ========================================

export const validateSecurityHeaders = (req, res, next) => {
    // Verificar User-Agent
    const userAgent = req.get('User-Agent');
    if (!userAgent || userAgent.length < 10) {
        return res.status(400).json({
            success: false,
            message: 'User-Agent requerido'
        });
    }

    // Verificar Content-Type para requests con body
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
        const contentType = req.get('Content-Type');
        if (!contentType || !contentType.includes('application/json')) {
            return res.status(400).json({
                success: false,
                message: 'Content-Type debe ser application/json'
            });
        }
    }

    next();
};

// ========================================
// DETECCIÓN DE PATRONES SOSPECHOSOS
// ========================================

export const detectSuspiciousActivity = (req, res, next) => {
    const suspiciousPatterns = [
        /script/i,
        /javascript:/i,
        /vbscript:/i,
        /onload/i,
        /onerror/i,
        /<iframe/i,
        /<object/i,
        /<embed/i,
        /eval\(/i,
        /expression\(/i,
        /url\(/i,
        /import\(/i
    ];

    const checkString = JSON.stringify(req.body) + JSON.stringify(req.query) + JSON.stringify(req.params);
    
    for (const pattern of suspiciousPatterns) {
        if (pattern.test(checkString)) {
            console.warn(`Actividad sospechosa detectada desde IP ${req.ip}: ${pattern}`);
            return res.status(400).json({
                success: false,
                message: 'Contenido no permitido detectado'
            });
        }
    }

    next();
};

// ========================================
// VALIDACIÓN DE TAMAÑO DE PAYLOAD
// ========================================

export const validatePayloadSize = (req, res, next) => {
    const maxSize = 1024 * 1024; // 1MB
    const contentLength = parseInt(req.get('Content-Length') || '0');
    
    if (contentLength > maxSize) {
        return res.status(413).json({
            success: false,
            message: 'Payload demasiado grande. Máximo 1MB permitido'
        });
    }

    next();
};

// ========================================
// LOGGING DE SEGURIDAD
// ========================================

export const securityLogger = (req, res, next) => {
    const logData = {
        timestamp: new Date().toISOString(),
        ip: req.ip,
        method: req.method,
        path: req.path,
        userAgent: req.get('User-Agent'),
        referer: req.get('Referer'),
        contentLength: req.get('Content-Length')
    };

    // Log requests sospechosos
    if (req.path.includes('admin') || req.path.includes('config') || req.path.includes('env')) {
        console.warn('Acceso sospechoso:', logData);
    }

    next();
};

// ========================================
// MIDDLEWARE ANTI-SPAM
// ========================================

const spamDetection = new Map();

export const antiSpam = (req, res, next) => {
    const ip = req.ip;
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minuto
    const maxRequests = 30; // máximo 30 requests por minuto

    if (!spamDetection.has(ip)) {
        spamDetection.set(ip, { count: 1, resetTime: now + windowMs });
        return next();
    }

    const ipData = spamDetection.get(ip);

    if (now > ipData.resetTime) {
        // Reset counter
        spamDetection.set(ip, { count: 1, resetTime: now + windowMs });
        return next();
    }

    if (ipData.count >= maxRequests) {
        return res.status(429).json({
            success: false,
            message: 'Demasiadas peticiones. Comportamiento de spam detectado',
            retryAfter: Math.ceil((ipData.resetTime - now) / 1000)
        });
    }

    ipData.count++;
    next();
};

// ========================================
// VALIDACIÓN DE ORIGEN
// ========================================

export const validateOrigin = (allowedOrigins = []) => {
    return (req, res, next) => {
        const origin = req.get('Origin');
        
        // En desarrollo, permitir requests sin Origin
        if (process.env.NODE_ENV === 'development' && !origin) {
            return next();
        }

        if (allowedOrigins.length > 0 && origin && !allowedOrigins.includes(origin)) {
            return res.status(403).json({
                success: false,
                message: 'Origen no permitido'
            });
        }

        next();
    };
};