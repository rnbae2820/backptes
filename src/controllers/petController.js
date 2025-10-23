import Pet from '../models/Pet.js';

class PetController {
    // Registrar nueva mascota
    async createPet(req, res) {
        try {
            const petData = {
                ...req.body,
                ownerId: req.user._id
            };

            const pet = new Pet(petData);
            await pet.save();

            await pet.populate('ownerId', 'name email');

            res.status(201).json({
                success: true,
                message: 'Mascota registrada exitosamente',
                data: { pet }
            });

        } catch (error) {
            console.error('Error creando mascota:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Obtener todas las mascotas del usuario
    async getUserPets(req, res) {
        try {
            const pets = await Pet.find({ ownerId: req.user._id })
                .populate('ownerId', 'name email')
                .sort({ createdAt: -1 });

            res.json({
                success: true,
                data: { pets }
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

    // Obtener mascota por ID
    async getPetById(req, res) {
        try {
            const pet = await Pet.findById(req.params.id)
                .populate('ownerId', 'name email phone');

            if (!pet) {
                return res.status(404).json({
                    success: false,
                    message: 'Mascota no encontrada'
                });
            }

            res.json({
                success: true,
                data: { pet }
            });

        } catch (error) {
            console.error('Error obteniendo mascota:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Actualizar mascota
    async updatePet(req, res) {
        try {
            const pet = await Pet.findOne({ 
                _id: req.params.id, 
                ownerId: req.user._id 
            });

            if (!pet) {
                return res.status(404).json({
                    success: false,
                    message: 'Mascota no encontrada o no tienes permisos'
                });
            }

            Object.assign(pet, req.body);
            await pet.save();
            await pet.populate('ownerId', 'name email');

            res.json({
                success: true,
                message: 'Mascota actualizada exitosamente',
                data: { pet }
            });

        } catch (error) {
            console.error('Error actualizando mascota:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Eliminar mascota
    async deletePet(req, res) {
        try {
            const pet = await Pet.findOneAndDelete({ 
                _id: req.params.id, 
                ownerId: req.user._id 
            });

            if (!pet) {
                return res.status(404).json({
                    success: false,
                    message: 'Mascota no encontrada o no tienes permisos'
                });
            }

            res.json({
                success: true,
                message: 'Mascota eliminada exitosamente'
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

    // Buscar mascotas (público)
    async searchPets(req, res) {
        try {
            const { 
                type, 
                status, 
                size, 
                gender, 
                city, 
                page = 1, 
                limit = 10 
            } = req.query;

            const filter = { isPublished: true };

            if (type) filter.type = type;
            if (status) filter.status = status;
            if (size) filter.size = size;
            if (gender) filter.gender = gender;
            if (city) filter['lastSeen.address'] = new RegExp(city, 'i');

            const pets = await Pet.find(filter)
                .populate('ownerId', 'name phone')
                .sort({ createdAt: -1 })
                .limit(limit * 1)
                .skip((page - 1) * limit);

            const total = await Pet.countDocuments(filter);

            res.json({
                success: true,
                data: {
                    pets,
                    pagination: {
                        current: page,
                        pages: Math.ceil(total / limit),
                        total
                    }
                }
            });

        } catch (error) {
            console.error('Error buscando mascotas:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }
}

export default new PetController();