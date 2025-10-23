
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Función helper para generar tokens
const generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });
};

class AuthController {
    // Registro de usuario
    async register(req, res) {
        try {
            const { email, password, name, phone, address } = req.body;

            // Verificar si el usuario ya existe
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: 'El email ya está registrado'
                });
            }

            // Crear nuevo usuario
            const user = new User({
                email,
                password,
                name,
                phone,
                address
            });

            await user.save();

            // Generar token
            const token = generateToken(user._id);

            // Respuesta sin contraseña
            const userResponse = {
                _id: user._id,
                email: user.email,
                name: user.name,
                phone: user.phone,
                address: user.address,
                role: user.role,
                avatar: user.avatar,
                isVerified: user.isVerified
            };

            res.status(201).json({
                success: true,
                message: 'Usuario registrado exitosamente',
                data: {
                    user: userResponse,
                    token
                }
            });

        } catch (error) {
            console.error('Error en registro:', error);
            console.error('Stack:', error.stack);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: process.env.NODE_ENV === 'development' ? error.message : 'Error al registrar usuario',
                details: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    }

    // Login de usuario
    async login(req, res) {
        try {
            const { email, password } = req.body;

            // Buscar usuario por email
            const user = await User.findOne({ email });
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Credenciales inválidas'
                });
            }

            // Verificar contraseña
            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message: 'Credenciales inválidas'
                });
            }

            // Generar token
            const token = generateToken(user._id);

            // Respuesta sin contraseña
            const userResponse = {
                _id: user._id,
                email: user.email,
                name: user.name,
                phone: user.phone,
                address: user.address,
                role: user.role,
                avatar: user.avatar,
                isVerified: user.isVerified
            };

            res.json({
                success: true,
                message: 'Login exitoso',
                data: {
                    user: userResponse,
                    token
                }
            });

        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Obtener perfil del usuario
    async profile(req, res) {
        try {
            const user = await User.findById(req.user._id).select('-password');
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }

            res.json({
                success: true,
                data: { user }
            });

        } catch (error) {
            console.error('Error obteniendo perfil:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Logout (en el frontend se elimina el token)
    logout(req, res) {
        res.json({
            success: true,
            message: 'Logout exitoso'
        });
    }

    // Actualizar perfil
    async updateProfile(req, res) {
        try {
            const { name, phone, address } = req.body;
            
            const user = await User.findByIdAndUpdate(
                req.user._id,
                { name, phone, address },
                { new: true, runValidators: true }
            ).select('-password');

            res.json({
                success: true,
                message: 'Perfil actualizado exitosamente',
                data: { user }
            });

        } catch (error) {
            console.error('Error actualizando perfil:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }
}

export default new AuthController();