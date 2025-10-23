import { body, param, query, validationResult } from 'express-validator';
import mongoose from 'mongoose';

// Middleware para manejar errores de validación
export const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const formattedErrors = errors.array().map(error => ({
            field: error.path,
            message: error.msg,
            value: error.value
        }));
        
        return res.status(400).json({
            success: false,
            message: 'Errores de validación detectados',
            errors: formattedErrors,
            timestamp: new Date().toISOString()
        });
    }
    next();
};

// Validador personalizado para ObjectId de MongoDB
const isValidObjectId = (value) => {
    return mongoose.Types.ObjectId.isValid(value);
};

// Validador para contraseñas seguras
const isStrongPassword = (password) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers;
};

// Sanitizar strings para prevenir XSS
const sanitizeString = (str) => {
    return str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
              .replace(/javascript:/gi, '')
              .replace(/on\w+\s*=/gi, '');
};

// ========================================
// VALIDACIONES DE AUTENTICACIÓN
// ========================================

export const validateRegister = [
    body('email')
        .isEmail()
        .withMessage('Debe ser un email válido')
        .isLength({ max: 100 })
        .withMessage('El email no puede exceder 100 caracteres')
        .normalizeEmail()
        .custom((value) => {
            // Validar dominios sospechosos
            const suspiciousDomains = ['tempmail.org', '10minutemail.com', 'guerrillamail.com'];
            const domain = value.split('@')[1];
            if (suspiciousDomains.includes(domain)) {
                throw new Error('Dominio de email no permitido');
            }
            return true;
        }),
    
    body('password')
        .isLength({ min: 8, max: 128 })
        .withMessage('La contraseña debe tener entre 8 y 128 caracteres')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])/)
        .withMessage('La contraseña debe contener al menos: 1 minúscula, 1 mayúscula, 1 número y 1 carácter especial')
        .custom((value) => {
            const commonPasswords = ['12345678', 'password', 'qwerty123', 'admin123'];
            if (commonPasswords.includes(value.toLowerCase())) {
                throw new Error('Contraseña demasiado común, elige una más segura');
            }
            return true;
        }),
    
    body('name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('El nombre debe tener entre 2 y 50 caracteres')
        .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/)
        .withMessage('El nombre solo puede contener letras y espacios')
        .customSanitizer(sanitizeString),
    
    body('phone')
        .optional({ nullable: true, checkFalsy: true })
        .matches(/^[+]?[0-9\s\-()]{9,15}$/)
        .withMessage('Formato de teléfono inválido')
        .isLength({ min: 9, max: 15 })
        .withMessage('El teléfono debe tener entre 9 y 15 dígitos'),
    
    body('address.street')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('La dirección no puede exceder 100 caracteres')
        .customSanitizer(sanitizeString),
    
    body('address.city')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('La ciudad no puede exceder 50 caracteres')
        .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/)
        .withMessage('La ciudad solo puede contener letras y espacios'),
    
    body('address.zipCode')
        .optional()
        .matches(/^[0-9]{5}$/)
        .withMessage('El código postal debe tener 5 dígitos'),
    
    body('address.coordinates.lat')
        .optional()
        .isFloat({ min: -90, max: 90 })
        .withMessage('Latitud inválida'),
    
    body('address.coordinates.lng')
        .optional()
        .isFloat({ min: -180, max: 180 })
        .withMessage('Longitud inválida'),
    
    handleValidationErrors
];

export const validateLogin = [
    body('email')
        .isEmail()
        .withMessage('Debe ser un email válido')
        .normalizeEmail(),
    
    body('password')
        .notEmpty()
        .withMessage('La contraseña es requerida')
        .isLength({ min: 1, max: 128 })
        .withMessage('Contraseña inválida'),
    
    handleValidationErrors
];

export const validateUpdateProfile = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('El nombre debe tener entre 2 y 50 caracteres')
        .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/)
        .withMessage('El nombre solo puede contener letras y espacios')
        .customSanitizer(sanitizeString),
    
    body('phone')
        .optional({ nullable: true, checkFalsy: true })
        .matches(/^[+]?[0-9\s\-()]{9,15}$/)
        .withMessage('Formato de teléfono inválido'),
    
    body('address.street')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('La dirección no puede exceder 100 caracteres')
        .customSanitizer(sanitizeString),
    
    handleValidationErrors
];

// ========================================
// VALIDACIONES DE MASCOTAS
// ========================================

export const validatePet = [
    body('name')
        .trim()
        .isLength({ min: 1, max: 30 })
        .withMessage('El nombre debe tener entre 1 y 30 caracteres')
        .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s]+$/)
        .withMessage('El nombre solo puede contener letras, números y espacios')
        .customSanitizer(sanitizeString),
    
    body('type')
        .isIn(['perro', 'gato', 'ave', 'conejo', 'hamster', 'pez', 'reptil', 'otro'])
        .withMessage('Tipo de mascota inválido'),
    
    body('breed')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('La raza no puede exceder 50 caracteres')
        .customSanitizer(sanitizeString),
    
    body('age')
        .optional()
        .isInt({ min: 0, max: 30 })
        .withMessage('La edad debe ser un número entre 0 y 30 años'),
    
    body('color')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('El color no puede exceder 50 caracteres')
        .customSanitizer(sanitizeString),
    
    body('size')
        .isIn(['pequeño', 'mediano', 'grande'])
        .withMessage('Tamaño inválido (pequeño, mediano, grande)'),
    
    body('gender')
        .isIn(['macho', 'hembra'])
        .withMessage('Género inválido (macho, hembra)'),
    
    body('distinguishingMarks')
        .optional()
        .isArray({ max: 5 })
        .withMessage('Máximo 5 marcas distintivas'),
    
    body('distinguishingMarks.*')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Cada marca distintiva no puede exceder 100 caracteres')
        .customSanitizer(sanitizeString),
    
    body('photos')
        .optional()
        .isArray({ max: 10 })
        .withMessage('Máximo 10 fotos permitidas'),
    
    body('photos.*')
        .optional()
        .isURL()
        .withMessage('URL de foto inválida'),
    
    handleValidationErrors
];

// ========================================
// VALIDACIONES DE PUBLICACIONES
// ========================================

export const validatePost = [
    body('petId')
        .custom(isValidObjectId)
        .withMessage('ID de mascota inválido'),
    
    body('title')
        .trim()
        .isLength({ min: 10, max: 100 })
        .withMessage('El título debe tener entre 10 y 100 caracteres')
        .customSanitizer(sanitizeString),
    
    body('description')
        .trim()
        .isLength({ min: 20, max: 1000 })
        .withMessage('La descripción debe tener entre 20 y 1000 caracteres')
        .customSanitizer(sanitizeString),
    
    body('type')
        .isIn(['perdido', 'encontrado', 'adopcion'])
        .withMessage('Tipo de publicación inválido'),
    
    body('reward')
        .optional()
        .isFloat({ min: 0, max: 10000 })
        .withMessage('La recompensa debe ser entre 0 y 10,000'),
    
    body('contactInfo.phone')
        .optional()
        .matches(/^[+]?[0-9\s\-()]{9,15}$/)
        .withMessage('Formato de teléfono inválido'),
    
    body('contactInfo.email')
        .optional()
        .isEmail()
        .withMessage('Email de contacto inválido')
        .normalizeEmail(),
    
    body('contactInfo.other')
        .optional()
        .trim()
        .isLength({ max: 200 })
        .withMessage('Información adicional no puede exceder 200 caracteres')
        .customSanitizer(sanitizeString),
    
    body('isUrgent')
        .optional()
        .isBoolean()
        .withMessage('isUrgent debe ser true o false'),
    
    body('expiresAt')
        .optional()
        .isISO8601()
        .withMessage('Fecha de expiración inválida')
        .custom((value) => {
            const expireDate = new Date(value);
            const now = new Date();
            const maxExpire = new Date(now.getTime() + (90 * 24 * 60 * 60 * 1000)); // 90 días
            
            if (expireDate <= now) {
                throw new Error('La fecha de expiración debe ser futura');
            }
            if (expireDate > maxExpire) {
                throw new Error('La fecha de expiración no puede ser mayor a 90 días');
            }
            return true;
        }),
    
    handleValidationErrors
];

// ========================================
// VALIDACIONES DE PARÁMETROS
// ========================================

export const validateObjectId = [
    param('id')
        .custom(isValidObjectId)
        .withMessage('ID inválido'),
    handleValidationErrors
];

export const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1, max: 1000 })
        .withMessage('Página debe ser un número entre 1 y 1000'),
    
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Límite debe ser un número entre 1 y 100'),
    
    handleValidationErrors
];

// ========================================
// VALIDACIONES DE BÚSQUEDA
// ========================================

export const validateSearch = [
    query('type')
        .optional()
        .isIn(['perro', 'gato', 'ave', 'conejo', 'hamster', 'pez', 'reptil', 'otro'])
        .withMessage('Tipo de mascota inválido'),
    
    query('status')
        .optional()
        .isIn(['perdido', 'encontrado', 'devuelto', 'en_casa'])
        .withMessage('Estado inválido'),
    
    query('size')
        .optional()
        .isIn(['pequeño', 'mediano', 'grande'])
        .withMessage('Tamaño inválido'),
    
    query('gender')
        .optional()
        .isIn(['macho', 'hembra'])
        .withMessage('Género inválido'),
    
    query('city')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Ciudad no puede exceder 50 caracteres')
        .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/)
        .withMessage('Ciudad solo puede contener letras y espacios'),
    
    query('isUrgent')
        .optional()
        .isBoolean()
        .withMessage('isUrgent debe ser true o false'),
    
    handleValidationErrors
];