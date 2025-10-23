import Post from '../models/Post.js';
import Pet from '../models/Pet.js';

class PostController {
    // Crear nueva publicación
    async createPost(req, res) {
        try {
            const { petId, title, description, type, reward, contactInfo, isUrgent, expiresAt } = req.body;

            // Verificar que la mascota existe y pertenece al usuario
            const pet = await Pet.findOne({ _id: petId, ownerId: req.user._id });
            if (!pet) {
                return res.status(404).json({
                    success: false,
                    message: 'Mascota no encontrada o no tienes permisos'
                });
            }

            const post = new Post({
                petId,
                userId: req.user._id,
                title,
                description,
                type,
                reward,
                contactInfo,
                isUrgent,
                expiresAt
            });

            await post.save();
            await post.populate([
                { path: 'petId', select: 'name type breed photos' },
                { path: 'userId', select: 'name email' }
            ]);

            // Actualizar estado de la mascota si es necesario
            if (type === 'perdido') {
                pet.status = 'perdido';
                pet.isPublished = true;
                await pet.save();
            }

            res.status(201).json({
                success: true,
                message: 'Publicación creada exitosamente',
                data: { post }
            });

        } catch (error) {
            console.error('Error creando publicación:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Obtener todas las publicaciones (público)
    async getAllPosts(req, res) {
        try {
            const { 
                type, 
                status = 'activo', 
                city, 
                isUrgent,
                page = 1, 
                limit = 10 
            } = req.query;

            const filter = { status };

            if (type) filter.type = type;
            if (isUrgent) filter.isUrgent = isUrgent === 'true';

            const posts = await Post.find(filter)
                .populate([
                    { 
                        path: 'petId', 
                        select: 'name type breed size color photos lastSeen',
                        match: city ? { 'lastSeen.address': new RegExp(city, 'i') } : {}
                    },
                    { path: 'userId', select: 'name' }
                ])
                .sort({ isUrgent: -1, createdAt: -1 })
                .limit(limit * 1)
                .skip((page - 1) * limit);

            // Filtrar posts donde petId no es null (cuando hay filtro de ciudad)
            const filteredPosts = posts.filter(post => post.petId);

            const total = await Post.countDocuments(filter);

            res.json({
                success: true,
                data: {
                    posts: filteredPosts,
                    pagination: {
                        current: parseInt(page),
                        pages: Math.ceil(total / limit),
                        total
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo publicaciones:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Obtener publicación por ID
    async getPostById(req, res) {
        try {
            const post = await Post.findById(req.params.id)
                .populate([
                    { 
                        path: 'petId', 
                        select: 'name type breed size color age gender distinguishingMarks photos lastSeen'
                    },
                    { path: 'userId', select: 'name phone email' }
                ]);

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Publicación no encontrada'
                });
            }

            // Incrementar vistas
            post.views += 1;
            await post.save();

            res.json({
                success: true,
                data: { post }
            });

        } catch (error) {
            console.error('Error obteniendo publicación:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Obtener publicaciones del usuario
    async getUserPosts(req, res) {
        try {
            const posts = await Post.find({ userId: req.user._id })
                .populate([
                    { path: 'petId', select: 'name type breed photos' },
                    { path: 'userId', select: 'name email' }
                ])
                .sort({ createdAt: -1 });

            res.json({
                success: true,
                data: { posts }
            });

        } catch (error) {
            console.error('Error obteniendo publicaciones del usuario:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Actualizar publicación
    async updatePost(req, res) {
        try {
            const post = await Post.findOne({ 
                _id: req.params.id, 
                userId: req.user._id 
            });

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Publicación no encontrada o no tienes permisos'
                });
            }

            Object.assign(post, req.body);
            await post.save();
            
            await post.populate([
                { path: 'petId', select: 'name type breed photos' },
                { path: 'userId', select: 'name email' }
            ]);

            res.json({
                success: true,
                message: 'Publicación actualizada exitosamente',
                data: { post }
            });

        } catch (error) {
            console.error('Error actualizando publicación:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Eliminar publicación
    async deletePost(req, res) {
        try {
            const post = await Post.findOneAndDelete({ 
                _id: req.params.id, 
                userId: req.user._id 
            });

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Publicación no encontrada o no tienes permisos'
                });
            }

            res.json({
                success: true,
                message: 'Publicación eliminada exitosamente'
            });

        } catch (error) {
            console.error('Error eliminando publicación:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Marcar como resuelto
    async markAsResolved(req, res) {
        try {
            const post = await Post.findOne({ 
                _id: req.params.id, 
                userId: req.user._id 
            });

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Publicación no encontrada o no tienes permisos'
                });
            }

            post.status = 'resuelto';
            await post.save();

            // Actualizar estado de la mascota
            const pet = await Pet.findById(post.petId);
            if (pet && post.type === 'perdido') {
                pet.status = 'devuelto';
                await pet.save();
            }

            res.json({
                success: true,
                message: 'Publicación marcada como resuelta',
                data: { post }
            });

        } catch (error) {
            console.error('Error marcando como resuelto:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }
}

export default new PostController();