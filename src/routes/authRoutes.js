import { Router } from 'express';
import { login, cadastrar } from '../controllers/authController.js';

export const authRoutes = Router();

authRoutes.post('/login', login);
authRoutes.post('/cadastro', cadastrar);
