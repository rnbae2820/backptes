import User from '../models/User.js';
import Pet from '../models/Pet.js';
import Post from '../models/Post.js';

class AdminController {
    // ========================================
    // ESTADÍSTICAS DEL SISTEMA
    // ========================================

    async getDashboardStats(req, res) {
        try {
            const [
                totalUsers,
                totalPets,
                totalPosts,
                activePosts,
                lostPets,
                foundPets,
                adoptionPosts,
                recentUsers,
                recentPosts
            ] = await Promise.all([
                User.countDocuments(),
                Pet.countDocuments(),
                Post.countDocuments(),
                Post.countDocuments({ status: 'activo' }),
                Post.countDocuments({ type: 'perdido', status: 'activo' }),
                Post.countDocuments({ type: 'encontrado', status: 'activo' }),
                Post.countDocuments({ type: 'adopcion', status: 'activo' }),
                User.find().sort({ createdAt: -1 }).limit(5).select('-password'),
                Post.find().sort({ createdAt: -1 }).limit(5).populate('userId', 'name email').populate('petId', 'name type')
            ]);

            // Estadísticas por mes (últimos 6 meses)
            const sixMonthsAgo = new Date();
            sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

            const usersByMonth = await User.aggregate([
                { $match: { createdAt: { $gte: sixMonthsAgo } } },
                {
                    $group: {
                        _id: {
                            year: { $year: '$createdAt' },
                            month: { $month: '$createdAt' }
                        },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { '_id.year': 1, '_id.month': 1 } }
            ]);

            const postsByMonth = await Post.aggregate([
                { $match: { createdAt: { $gte: sixMonthsAgo } } },
                {
                    $group: {
                        _id: {
                            year: { $year: '$createdAt' },
                            month: { $month: '$createdAt' }
                        },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { '_id.year': 1, '_id.month': 1 } }
            ]);

            res.json({
                success: true,
                data: {
                    overview: {
                        totalUsers,
                        totalPets,
                        totalPosts,
                        activePosts,
                        lostPets,
                        foundPets,
                        adoptionPosts
                    },
                    charts: {
                        usersByMonth,
                        postsByMonth
                    },
                    recent: {
                        users: recentUsers,
                        posts: recentPosts
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // ========================================
    // GESTIÓN DE USUARIOS
    // ========================================

    async getAllUsers(req, res) {
        try {
            const { 
                page = 1, 
                limit = 20, 
                role, 
                isVerified, 
                search 
            } = req.query;

            const filter = {};
            
            if (role) filter.role = role;
            if (isVerified !== undefined) filter.isVerified = isVerified === 'true';
            if (search) {
                filter.$or = [
                    { name: new RegExp(search, 'i') },
                    { email: new RegExp(search, 'i') }
                ];
            }

            const users = await User.find(filter)
                .select('-password')
                .sort({ createdAt: -1 })
                .limit(limit * 1)
                .skip((page - 1) * limit);

            const total = await User.countDocuments(filter);

            res.json({
                success: true,
                data: {
                    users,
                    pagination: {
                        current: parseInt(page),
                        pages: Math.ceil(total / limit),
                        total
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo usuarios:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    async getUserById(req, res) {
        try {
            const user = await User.findById(req.params.id).select('-password');
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }

            // Obtener estadísticas del usuario
            const [petsCount, postsCount, activePosts] = await Promise.all([
                Pet.countDocuments({ ownerId: user._id }),
                Post.countDocuments({ userId: user._id }),
                Post.countDocuments({ userId: user._id, status: 'activo' })
            ]);

            res.json({
                success: true,
                data: {
                    user,
                    stats: {
                        petsCount,
                        postsCount,
                        activePosts
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo usuario:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    async updateUserRole(req, res) {
        try {
            const { role } = req.body;
            const userId = req.params.id;

            if (!['user', 'admin', 'moderator'].includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: 'Rol inválido'
                });
            }

            // No permitir que un admin se quite sus propios permisos
            if (userId === req.user._id.toString() && role !== 'admin') {
                return res.status(400).json({
                    success: false,
                    message: 'No puedes cambiar tu propio rol de administrador'
                });
            }

            const user = await User.findByIdAndUpdate(
                userId,
                { role },
                { new: true }
            ).select('-password');

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }

            console.log(`Admin ${req.user.email} cambió el rol de ${user.email} a ${role}`);

            res.json({
                success: true,
                message: 'Rol actualizado exitosamente',
                data: { user }
            });

        } catch (error) {
            console.error('Error actualizando rol:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    async suspendUser(req, res) {
        try {
            const { reason } = req.body;
            const userId = req.params.id;

            if (userId === req.user._id.toString()) {
                return res.status(400).json({
                    success: false,
                    message: 'No puedes suspenderte a ti mismo'
                });
            }

            const user = await User.findByIdAndUpdate(
                userId,
                { 
                    status: 'suspended',
                    suspensionReason: reason,
                    suspendedAt: new Date(),
                    suspendedBy: req.user._id
                },
                { new: true }
            ).select('-password');

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }

            console.log(`Admin ${req.user.email} suspendió a ${user.email}. Razón: ${reason}`);

            res.json({
                success: true,
                message: 'Usuario suspendido exitosamente',
                data: { user }
            });

        } catch (error) {
            console.error('Error suspendiendo usuario:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    async unsuspendUser(req, res) {
        try {
            const user = await User.findByIdAndUpdate(
                req.params.id,
                { 
                    status: 'active',
                    $unset: { suspensionReason: '', suspendedAt: '', suspendedBy: '' }
                },
                { new: true }
            ).select('-password');

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }

            console.log(`Admin ${req.user.email} reactivó a ${user.email}`);

            res.json({
                success: true,
                message: 'Usuario reactivado exitosamente',
                data: { user }
            });

        } catch (error) {
            console.error('Error reactivando usuario:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    async deleteUser(req, res) {
        try {
            const userId = req.params.id;

            if (userId === req.user._id.toString()) {
                return res.status(400).json({
                    success: false,
                    message: 'No puedes eliminarte a ti mismo'
                });
            }

            const user = await User.findById(userId);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }

            // Eliminar todas las mascotas y publicaciones del usuario
            await Promise.all([
                Pet.deleteMany({ ownerId: userId }),
                Post.deleteMany({ userId: userId }),
                User.findByIdAndDelete(userId)
            ]);

            console.log(`Admin ${req.user.email} eliminó al usuario ${user.email}`);

            res.json({
                success: true,
                message: 'Usuario y todo su contenido eliminado exitosamente'
            });

        } catch (error) {
            console.error('Error eliminando usuario:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // ========================================
    // GESTIÓN DE PUBLICACIONES
    // ========================================

    async getAllPosts(req, res) {
        try {
            const { 
                page = 1, 
                limit = 20, 
                type, 
                status,
                search 
            } = req.query;

            const filter = {};
            
            if (type) filter.type = type;
            if (status) filter.status = status;
            if (search) {
                filter.$or = [
                    { title: new RegExp(search, 'i') },
                    { description: new RegExp(search, 'i') }
                ];
            }

            const posts = await Post.find(filter)
                .populate('userId', 'name email')
                .populate('petId', 'name type breed')
                .sort({ createdAt: -1 })
                .limit(limit * 1)
                .skip((page - 1) * limit);

            const total = await Post.countDocuments(filter);

            res.json({
                success: true,
                data: {
                    posts,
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

    async deletePost(req, res) {
        try {
            const post = await Post.findByIdAndDelete(req.params.id);

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Publicación no encontrada'
                });
            }

            console.log(`Admin ${req.user.email} eliminó la publicación ${post._id}`);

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

    async archivePost(req, res) {
        try {
            const post = await Post.findByIdAndUpdate(
                req.params.id,
                { status: 'archivado' },
                { new: true }
            );

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Publicación no encontrada'
                });
            }

            res.json({
                success: true,
                message: 'Publicación archivada exitosamente',
                data: { post }
            });

        } catch (error) {
            console.error('Error archivando publicación:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // ========================================
    // GESTIÓN DE MASCOTAS
    // ========================================

    async getAllPets(req, res) {
        try {
            const { 
                page = 1, 
                limit = 20, 
                type, 
                status,
                search 
            } = req.query;

            const filter = {};
            
            if (type) filter.type = type;
            if (status) filter.status = status;
            if (search) {
                filter.name = new RegExp(search, 'i');
            }

            const pets = await Pet.find(filter)
                .populate('ownerId', 'name email')
                .sort({ createdAt: -1 })
                .limit(limit * 1)
                .skip((page - 1) * limit);

            const total = await Pet.countDocuments(filter);

            res.json({
                success: true,
                data: {
                    pets,
                    pagination: {
                        current: parseInt(page),
                        pages: Math.ceil(total / limit),
                        total
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo mascotas:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    async deletePet(req, res) {
        try {
            const pet = await Pet.findByIdAndDelete(req.params.id);

            if (!pet) {
                return res.status(404).json({
                    success: false,
                    message: 'Mascota no encontrada'
                });
            }

            // Eliminar publicaciones relacionadas
            await Post.deleteMany({ petId: pet._id });

            console.log(`Admin ${req.user.email} eliminó la mascota ${pet._id}`);

            res.json({
                success: true,
                message: 'Mascota y publicaciones relacionadas eliminadas exitosamente'
            });

        } catch (error) {
            console.error('Error eliminando mascota:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // ========================================
    // REPORTES Y LOGS
    // ========================================

    async getActivityLogs(req, res) {
        try {
            const { page = 1, limit = 50 } = req.query;

            // En producción, esto debería venir de una colección de logs
            // Por ahora, retornamos actividad reciente

            const [recentUsers, recentPosts, recentPets] = await Promise.all([
                User.find().sort({ createdAt: -1 }).limit(10).select('name email createdAt'),
                Post.find().sort({ createdAt: -1 }).limit(10).populate('userId', 'name'),
                Pet.find().sort({ createdAt: -1 }).limit(10).populate('ownerId', 'name')
            ]);

            res.json({
                success: true,
                data: {
                    recentActivity: {
                        users: recentUsers,
                        posts: recentPosts,
                        pets: recentPets
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo logs:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }
}

export default new AdminController();