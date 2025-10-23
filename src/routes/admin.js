import { Router } from 'express';
import adminController from '../controllers/adminController.js';
import { 
    authenticateToken, 
    requireRole 
} from '../middlewares/auth.js';
import { 
    validateObjectId, 
    validatePagination 
} from '../middlewares/validation.js';
import { 
    detectSuspiciousActivity,
    validateSecurityHeaders
} from '../middlewares/security.js';
import { body } from 'express-validator';
import { handleValidationErrors } from '../middlewares/validation.js';

const router = Router();

// Aplicar middlewares de seguridad
router.use(validateSecurityHeaders);
router.use(detectSuspiciousActivity);

// Todas las rutas requieren autenticación y rol de admin o moderator
router.use(authenticateToken);
router.use(requireRole(['admin', 'moderator']));

// ========================================
// DASHBOARD Y ESTADÍSTICAS
// ========================================

router.get('/dashboard/stats', adminController.getDashboardStats);

router.get('/activity-logs', 
    validatePagination,
    adminController.getActivityLogs
);

// ========================================
// GESTIÓN DE USUARIOS
// ========================================

router.get('/users', 
    validatePagination,
    adminController.getAllUsers
);

router.get('/users/:id', 
    validateObjectId,
    adminController.getUserById
);

// Solo admins pueden cambiar roles
router.put('/users/:id/role',
    requireRole(['admin']),
    validateObjectId,
    [
        body('role')
            .isIn(['user', 'admin', 'moderator'])
            .withMessage('Rol inválido'),
        handleValidationErrors
    ],
    adminController.updateUserRole
);

router.patch('/users/:id/suspend',
    validateObjectId,
    [
        body('reason')
            .trim()
            .isLength({ min: 10, max: 500 })
            .withMessage('La razón debe tener entre 10 y 500 caracteres'),
        handleValidationErrors
    ],
    adminController.suspendUser
);

router.patch('/users/:id/unsuspend',
    validateObjectId,
    adminController.unsuspendUser
);

// Solo admins pueden eliminar usuarios
router.delete('/users/:id',
    requireRole(['admin']),
    validateObjectId,
    adminController.deleteUser
);

// ========================================
// GESTIÓN DE PUBLICACIONES
// ========================================

router.get('/posts', 
    validatePagination,
    adminController.getAllPosts
);

router.delete('/posts/:id',
    validateObjectId,
    adminController.deletePost
);

router.patch('/posts/:id/archive',
    validateObjectId,
    adminController.archivePost
);

// ========================================
// GESTIÓN DE MASCOTAS
// ========================================

router.get('/pets', 
    validatePagination,
    adminController.getAllPets
);

router.delete('/pets/:id',
    validateObjectId,
    adminController.deletePet
);

export default router;