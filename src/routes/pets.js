import { Router } from 'express';
import petController from '../controllers/petController.js';
import { 
    authenticateToken, 
    requireOwnership,
    optionalAuth,
    userRateLimit 
} from '../middlewares/auth.js';
import { 
    validatePet, 
    validateObjectId, 
    validateSearch, 
    validatePagination 
} from '../middlewares/validation.js';
import { 
    createContentLimiter,
    detectSuspiciousActivity,
    validateSecurityHeaders
} from '../middlewares/security.js';
import Pet from '../models/Pet.js';

const router = Router();

// Aplicar middlewares de seguridad
router.use(validateSecurityHeaders);
router.use(detectSuspiciousActivity);

// Rutas públicas con autenticación opcional
router.get('/search', 
    validateSearch,
    validatePagination,
    optionalAuth,
    petController.searchPets
);

router.get('/:id', 
    validateObjectId,
    optionalAuth,
    petController.getPetById
);

// Rutas protegidas
router.use(authenticateToken);
router.use(userRateLimit(30, 15 * 60 * 1000)); // 30 requests por 15 minutos

router.post('/', 
    createContentLimiter,
    validatePet, 
    petController.createPet
);

router.get('/', 
    validatePagination,
    petController.getUserPets
);

router.put('/:id', 
    validateObjectId,
    validatePet,
    requireOwnership(Pet, 'id', 'ownerId'),
    petController.updatePet
);

router.delete('/:id', 
    validateObjectId,
    requireOwnership(Pet, 'id', 'ownerId'),
    petController.deletePet
);

export default router;