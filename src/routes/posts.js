import { Router } from 'express';
import postController from '../controllers/postController.js';
import { 
    authenticateToken, 
    requireOwnership,
    optionalAuth,
    userRateLimit 
} from '../middlewares/auth.js';
import { 
    validatePost, 
    validateObjectId, 
    validateSearch, 
    validatePagination 
} from '../middlewares/validation.js';
import { 
    createContentLimiter,
    detectSuspiciousActivity,
    validateSecurityHeaders
} from '../middlewares/security.js';
import Post from '../models/Post.js';

const router = Router();

// Aplicar middlewares de seguridad
router.use(validateSecurityHeaders);
router.use(detectSuspiciousActivity);

// Rutas públicas con autenticación opcional
router.get('/', 
    validateSearch,
    validatePagination,
    optionalAuth,
    postController.getAllPosts
);

router.get('/:id', 
    validateObjectId,
    optionalAuth,
    postController.getPostById
);

// Rutas protegidas
router.use(authenticateToken);
router.use(userRateLimit(25, 15 * 60 * 1000)); // 25 requests por 15 minutos

router.get('/my-posts', 
    validatePagination,
    postController.getUserPosts
);

router.post('/', 
    createContentLimiter,
    validatePost, 
    postController.createPost
);

router.put('/:id', 
    validateObjectId,
    validatePost,
    requireOwnership(Post, 'id', 'userId'),
    postController.updatePost
);

router.delete('/:id', 
    validateObjectId,
    requireOwnership(Post, 'id', 'userId'),
    postController.deletePost
);

router.patch('/:id/resolve', 
    validateObjectId,
    requireOwnership(Post, 'id', 'userId'),
    postController.markAsResolved
);

export default router;