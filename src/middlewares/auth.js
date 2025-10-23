import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Lista negra de tokens (en producción usar Redis)
const tokenBlacklist = new Set();

// ========================================
// AUTENTICACIÓN PRINCIPAL
// ========================================

export const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({ 
                success: false, 
                message: 'Token de acceso requerido',
                code: 'NO_TOKEN'
            });
        }

        // Verificar si el token está en la lista negra
        if (tokenBlacklist.has(token)) {
            return res.status(401).json({ 
                success: false, 
                message: 'Token revocado',
                code: 'TOKEN_REVOKED'
            });
        }

        // Verificar formato del token
        if (token.split('.').length !== 3) {
            return res.status(401).json({ 
                success: false, 
                message: 'Formato de token inválido',
                code: 'INVALID_TOKEN_FORMAT'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Verificar que el token no sea demasiado antiguo
        const tokenAge = Date.now() / 1000 - decoded.iat;
        const maxAge = 7 * 24 * 60 * 60; // 7 días en segundos
        
        if (tokenAge > maxAge) {
            return res.status(401).json({ 
                success: false, 
                message: 'Token expirado por antigüedad',
                code: 'TOKEN_TOO_OLD'
            });
        }

        const user = await User.findById(decoded.userId).select('-password');
        
        if (!user) {
            return res.status(401).json({ 
                success: false, 
                message: 'Usuario no encontrado',
                code: 'USER_NOT_FOUND'
            });
        }

        // Verificar que el usuario esté activo
        if (user.status === 'suspended' || user.status === 'banned') {
            return res.status(403).json({ 
                success: false, 
                message: 'Cuenta suspendida o baneada',
                code: 'ACCOUNT_SUSPENDED'
            });
        }

        // Agregar información de seguridad al request
        req.user = user;
        req.token = token;
        req.tokenDecoded = decoded;
        
        // Log de acceso para auditoría
        console.log(`Acceso autorizado: ${user.email} - ${req.method} ${req.path} - IP: ${req.ip}`);
        
        next();
    } catch (error) {
        let message = 'Token inválido o expirado';
        let code = 'INVALID_TOKEN';

        if (error.name === 'TokenExpiredError') {
            message = 'Token expirado';
            code = 'TOKEN_EXPIRED';
        } else if (error.name === 'JsonWebTokenError') {
            message = 'Token malformado';
            code = 'MALFORMED_TOKEN';
        } else if (error.name === 'NotBeforeError') {
            message = 'Token no válido aún';
            code = 'TOKEN_NOT_ACTIVE';
        }

        console.warn(`Error de autenticación: ${error.message} - IP: ${req.ip}`);

        return res.status(403).json({ 
            success: false, 
            message,
            code,
            timestamp: new Date().toISOString()
        });
    }
};

// ========================================
// AUTORIZACIÓN POR ROLES
// ========================================

export const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ 
                success: false, 
                message: 'Acceso no autorizado',
                code: 'NO_USER'
            });
        }

        const userRoles = Array.isArray(req.user.role) ? req.user.role : [req.user.role];
        const hasPermission = roles.some(role => userRoles.includes(role));

        if (!hasPermission) {
            console.warn(`Acceso denegado: ${req.user.email} intentó acceder a ${req.path} sin permisos`);
            
            return res.status(403).json({ 
                success: false, 
                message: 'No tienes permisos para realizar esta acción',
                code: 'INSUFFICIENT_PERMISSIONS',
                requiredRoles: roles,
                userRole: req.user.role
            });
        }

        next();
    };
};

// ========================================
// VERIFICACIÓN DE PROPIEDAD DE RECURSOS
// ========================================

export const requireOwnership = (resourceModel, resourceIdParam = 'id', ownerField = 'userId') => {
    return async (req, res, next) => {
        try {
            const resourceId = req.params[resourceIdParam];
            const resource = await resourceModel.findById(resourceId);

            if (!resource) {
                return res.status(404).json({
                    success: false,
                    message: 'Recurso no encontrado',
                    code: 'RESOURCE_NOT_FOUND'
                });
            }

            // Verificar propiedad
            const ownerId = resource[ownerField]?.toString();
            const userId = req.user._id.toString();

            if (ownerId !== userId && !['admin', 'moderator'].includes(req.user.role)) {
                console.warn(`Intento de acceso no autorizado: ${req.user.email} intentó acceder al recurso ${resourceId}`);
                
                return res.status(403).json({
                    success: false,
                    message: 'No tienes permisos para acceder a este recurso',
                    code: 'NOT_OWNER'
                });
            }

            req.resource = resource;
            next();
        } catch (error) {
            console.error('Error verificando propiedad:', error);
            return res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                code: 'OWNERSHIP_CHECK_ERROR'
            });
        }
    };
};

// ========================================
// AUTENTICACIÓN OPCIONAL
// ========================================

export const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            req.user = null;
            return next();
        }

        if (tokenBlacklist.has(token)) {
            req.user = null;
            return next();
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        
        req.user = user || null;
        req.token = token;
        
        next();
    } catch (error) {
        // En autenticación opcional, los errores no bloquean la request
        req.user = null;
        next();
    }
};

// ========================================
// GESTIÓN DE TOKENS
// ========================================

export const revokeToken = (token) => {
    tokenBlacklist.add(token);
    
    // En producción, esto debería guardarse en Redis con TTL
    setTimeout(() => {
        tokenBlacklist.delete(token);
    }, 7 * 24 * 60 * 60 * 1000); // 7 días
};

export const logout = (req, res, next) => {
    if (req.token) {
        revokeToken(req.token);
    }
    next();
};

// ========================================
// MIDDLEWARE DE VERIFICACIÓN DE CUENTA
// ========================================

export const requireVerifiedAccount = (req, res, next) => {
    if (!req.user.isVerified) {
        return res.status(403).json({
            success: false,
            message: 'Cuenta no verificada. Verifica tu email para continuar',
            code: 'ACCOUNT_NOT_VERIFIED'
        });
    }
    next();
};

// ========================================
// RATE LIMITING POR USUARIO
// ========================================

const userRequestCounts = new Map();

export const userRateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
    return (req, res, next) => {
        if (!req.user) return next();

        const userId = req.user._id.toString();
        const now = Date.now();
        
        if (!userRequestCounts.has(userId)) {
            userRequestCounts.set(userId, { count: 1, resetTime: now + windowMs });
            return next();
        }

        const userData = userRequestCounts.get(userId);

        if (now > userData.resetTime) {
            userRequestCounts.set(userId, { count: 1, resetTime: now + windowMs });
            return next();
        }

        if (userData.count >= maxRequests) {
            return res.status(429).json({
                success: false,
                message: 'Límite de peticiones por usuario excedido',
                code: 'USER_RATE_LIMIT_EXCEEDED',
                retryAfter: Math.ceil((userData.resetTime - now) / 1000)
            });
        }

        userData.count++;
        next();
    };
};