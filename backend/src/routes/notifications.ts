import { Router } from 'express';
import { notificationController } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', notificationController.getNotifications.bind(notificationController));
// read-all MUST be before /:notificationId/read to avoid Express matching "read-all" as a param
router.put('/read-all', notificationController.markAllRead.bind(notificationController));
router.put('/:notificationId/read', notificationController.markRead.bind(notificationController));
router.delete('/', notificationController.deleteAll.bind(notificationController));
router.delete('/:notificationId', notificationController.deleteNotification.bind(notificationController));

export default router;
