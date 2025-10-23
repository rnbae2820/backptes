import { Router } from 'express';
import authController from '../controllers/authController.js';
import { 
    authenticateToken, 
    logout as logoutMiddleware,
    userRateLimit 
} from '../middlewares/auth.js';
import { 
    validateRegister, 
    validateLogin, 
    validateUpdateProfile 
} from '../middlewares/validation.js';
import { 
    authLimiter, 
    registerLimiter,
    detectSuspiciousActivity,
    validateSecurityHeaders
} from '../middlewares/security.js';

const router = Router();

// Aplicar middlewares de seguridad a todas las rutas
router.use(validateSecurityHeaders);
router.use(detectSuspiciousActivity);

// Rutas públicas con rate limiting específico
router.post('/register', 
    registerLimiter,
    validateRegister, 
    authController.register
);

router.post('/login', 
    authLimiter,
    validateLogin, 
    authController.login
);

router.post('/logout', 
    authenticateToken,
    logoutMiddleware,
    authController.logout
);

// Rutas protegidas con rate limiting por usuario
router.use(authenticateToken);
router.use(userRateLimit(50, 15 * 60 * 1000)); // 50 requests por 15 minutos por usuario

router.get('/profile', authController.profile);

router.put('/profile', 
    validateUpdateProfile,
    authController.updateProfile
);

// Ruta para verificar token (útil para el frontend)
router.get('/verify-token', (req, res) => {
    res.json({
        success: true,
        message: 'Token válido',
        user: {
            _id: req.user._id,
            email: req.user.email,
            name: req.user.name,
            role: req.user.role,
            isVerified: req.user.isVerified
        }
    });
});

export default router;