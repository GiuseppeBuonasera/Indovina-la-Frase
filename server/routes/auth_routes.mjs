import express from 'express';
import {
  login,
  logout
} from '../controller/auth_controller.mjs';

const router = express.Router();

router.post('/login', login);
router.post('/logout', logout);

export default router;
