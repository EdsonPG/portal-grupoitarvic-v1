const express = require('express');
const router = express.Router();
const ChatMessage = require('../models/ChatMessage');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

function isAdmin(req) {
  return req.user?.role === 'admin';
}

function canAccessUser(req, userId) {
  return isAdmin(req) || req.user?.userId === userId;
}

async function canAccessReport(req, reportId) {
  if (!reportId) return true;
  const Report = require('../models/Report');
  const report = await Report.findOne({ reportId });
  return !!report && (isAdmin(req) || report.userId === req.user.userId);
}

// ==========================================
// SSE (Server-Sent Events) Infrastructure
// ==========================================
// Map of userId -> Set of SSE response objects
const sseClients = new Map();
// Map of `senderId:receiverId` -> timestamp for typing indicators
const typingStates = new Map();

/**
 * Send an SSE event to a specific user (all their open tabs/connections)
 */
function sendSSEToUser(userId, eventType, data) {
  const clients = sseClients.get(userId);
  if (!clients || clients.size === 0) return false;
  
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  const deadClients = [];
  
  clients.forEach(client => {
    try {
      if (!client.destroyed && !client.writableEnded) {
        client.write(payload);
      } else {
        deadClients.push(client);
      }
    } catch (e) {
      deadClients.push(client);
    }
  });
  
  // Cleanup dead connections
  deadClients.forEach(c => clients.delete(c));
  if (clients.size === 0) sseClients.delete(userId);
  
  return true;
}

/**
 * Broadcast an event to all connected SSE clients
 */
function broadcastSSE(eventType, data) {
  sseClients.forEach((clients, userId) => {
    sendSSEToUser(userId, eventType, data);
  });
}

/**
 * Send an event to a user via both SSE and WebSocket (if WS notifier is registered)
 */
function notifyUserOfEvent(userId, eventType, data) {
  sendSSEToUser(userId, eventType, data);
  if (router.sendWebSocketToUser) {
    try {
      router.sendWebSocketToUser(userId, eventType, eventType === 'new_message' ? { payload: data } : data);
    } catch (e) {
      console.error('Error sending WS event:', e);
    }
  }
}

// Export SSE helpers so index.js can also use them
router.sseClients = sseClients;
router.sendSSEToUser = sendSSEToUser;
router.broadcastSSE = broadcastSSE;
router.notifyUserOfEvent = notifyUserOfEvent;

// Middleware para verificar token
const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'No autorizado' });

  try {
    const secret = process.env.JWT_SECRET || '7e87715a68d0b18fd296808a354a372c3eb03378e63f9a0b82eab69f493b4f767a7e7a7338c3e0f4a180b2cf44fe78e211769d22f824cec2286a2278621f2316';
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ success: false, message: 'Token inválido o expirado' });
  }
};

// ==========================================
// GET /api/chat/stream — SSE Connection
// Real-time event stream for chat messages,
// typing indicators, and user status updates
// ==========================================
router.get('/stream', authenticateToken, async (req, res) => {
  const userId = req.user.userId;

  // En Vercel Serverless, los streams SSE infinitos provocan Vercel Runtime Timeout (300s).
  // Responder y cerrar de inmediato para indicar al cliente que use polling REST.
  if (process.env.VERCEL) {
    try {
      await User.updateOne({ userId }, { $set: { chatStatus: 'online' } });
    } catch (dbErr) {
      console.warn('Advertencia actualizando chatStatus en /stream (serverless):', dbErr?.message);
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      success: true,
      mode: 'polling',
      userId,
      message: 'SSE deshabilitado en entorno serverless; usa polling REST'
    });
  }

  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no' // Disable nginx buffering
  });
  
  // Send initial connection event
  res.write(`event: connected\ndata: ${JSON.stringify({ userId, timestamp: new Date().toISOString() })}\n\n`);
  
  // Register this client
  if (!sseClients.has(userId)) {
    sseClients.set(userId, new Set());
  }
  sseClients.get(userId).add(res);
  
  console.log(`📡 SSE conectado: ${userId} (${sseClients.get(userId).size} conexiones)`);
  
  // Update status in MongoDB to online
  try {
    await User.updateOne({ userId }, { $set: { chatStatus: 'online' } });
  } catch (dbErr) {
    console.error('Error al actualizar chatStatus a online en stream connect:', dbErr);
  }
  
  // Send online status to all users
  broadcastSSE('user_status', { userId, status: 'online' });
  
  // Send current online users list with their actual status to the newly connected user
  try {
    const onlineUserIds = Array.from(sseClients.keys()).filter(uid => {
      const clients = sseClients.get(uid);
      return clients && clients.size > 0;
    });
    
    const users = await User.find({ userId: { $in: onlineUserIds } });
    const onlineUsers = users.map(u => ({
      userId: u.userId,
      status: u.chatStatus || 'online'
    }));
    
    res.write(`event: active_users\ndata: ${JSON.stringify({ users: onlineUsers })}\n\n`);
  } catch (dbErr) {
    console.error('Error al obtener lista de usuarios activos para SSE:', dbErr);
    // Fallback original si falla la DB
    const onlineUsers = [];
    sseClients.forEach((clients, uid) => {
      if (clients.size > 0) {
        onlineUsers.push({ userId: uid, status: 'online' });
      }
    });
    res.write(`event: active_users\ndata: ${JSON.stringify({ users: onlineUsers })}\n\n`);
  }
  
  // Keep-alive ping every 25 seconds (prevents timeout on proxies)
  const keepAlive = setInterval(() => {
    try {
      if (!res.destroyed && !res.writableEnded) {
        res.write(`: ping\n\n`);
      } else {
        clearInterval(keepAlive);
      }
    } catch (e) {
      clearInterval(keepAlive);
    }
  }, 25000);
  
  // Cleanup on disconnect 
  req.on('close', async () => {
    clearInterval(keepAlive);
    const clients = sseClients.get(userId);
    if (clients) {
      clients.delete(res);
      if (clients.size === 0) {
        sseClients.delete(userId);
        // User fully disconnected — notify others
        broadcastSSE('user_status', { userId, status: 'offline' });
        try {
          await User.updateOne({ userId }, { $set: { chatStatus: 'offline' } });
        } catch (dbErr) {
          console.error('Error al actualizar chatStatus a offline en stream close:', dbErr);
        }
      }
    }
    console.log(`📡 SSE desconectado: ${userId}`);
  });
});

// ==========================================
// POST /api/chat/typing — Report typing status
// ==========================================
router.post('/typing', authenticateToken, (req, res) => {
  const { receiverId, isTyping } = req.body;
  const senderId = req.user.userId;
  
  if (!receiverId) {
    return res.status(400).json({ success: false, message: 'Falta receiverId' });
  }
  
  const key = `${senderId}:${receiverId}`;
  
  if (isTyping) {
    typingStates.set(key, Date.now());
    // Auto-expire typing state after 4 seconds
    setTimeout(() => {
      if (typingStates.get(key) && Date.now() - typingStates.get(key) >= 3500) {
        typingStates.delete(key);
        sendSSEToUser(receiverId, 'typing_stop', { senderId });
      }
    }, 4000);
  } else {
    typingStates.delete(key);
  }
  
  // Send typing event via SSE to receiver
  const eventType = isTyping ? 'typing_start' : 'typing_stop';
  sendSSEToUser(receiverId, eventType, { senderId });
  
  res.json({ success: true });
});

// ==========================================
// GET /api/chat/typing-status/:contactId 
// Poll typing status (fallback if SSE fails)
// ==========================================
router.get('/typing-status/:contactId', authenticateToken, (req, res) => {
  const { contactId } = req.params;
  const myUserId = req.user.userId;
  const key = `${contactId}:${myUserId}`;
  
  const typingTs = typingStates.get(key);
  const isTyping = typingTs && (Date.now() - typingTs < 4000);
  
  res.json({ success: true, isTyping: !!isTyping });
});

// GET /api/chat/history/:contextId
router.get('/history/:contextId', authenticateToken, async (req, res) => {
  try {
    const { contextId } = req.params;
    const { isReport } = req.query;
    
    let query = {};
    if (isReport === 'true') {
      const allowed = await canAccessReport(req, contextId);
      if (!allowed) {
        return res.status(403).json({ success: false, message: 'No tienes permisos para consultar este chat de reporte' });
      }
      query.reportId = contextId;
    } else {
      const myUserId = req.user.userId;
      const otherUserId = contextId;
      query = {
        $or: [
          { senderId: myUserId, receiverId: otherUserId, reportId: { $exists: false } },
          { senderId: otherUserId, receiverId: myUserId, reportId: { $exists: false } }
        ]
      };
    }

    const messages = await ChatMessage.find(query).sort({ timestamp: 1 });
    res.json({ success: true, data: messages });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/chat/unread-count/:userId — Conteo de mensajes no leídos agrupados por sender
router.get('/unread-count/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (!canAccessUser(req, userId)) {
      return res.status(403).json({ success: false, message: 'No tienes permisos para consultar estos mensajes' });
    }
    
    // Aggregate: count unread messages grouped by senderId
    const unreadCounts = await ChatMessage.aggregate([
      { 
        $match: { 
          receiverId: userId, 
          read: { $ne: true },
          deleted: { $ne: true },
          reportId: { $exists: false }
        } 
      },
      { 
        $group: { 
          _id: '$senderId', 
          count: { $sum: 1 },
          lastMessage: { $last: '$message' },
          lastTimestamp: { $last: '$timestamp' }
        } 
      }
    ]);

    // Also get total unread count
    const totalUnread = unreadCounts.reduce((sum, item) => sum + item.count, 0);

    res.json({ 
      success: true, 
      totalUnread,
      bySender: unreadCounts.map(item => ({
        senderId: item._id,
        count: item.count,
        lastMessage: item.lastMessage,
        lastTimestamp: item.lastTimestamp
      }))
    });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/chat/mark-read/:senderId — Marcar como leídos mensajes de un sender
router.put('/mark-read/:senderId', authenticateToken, async (req, res) => {
  try {
    const myUserId = req.user.userId;
    const { senderId } = req.params;

    const result = await ChatMessage.updateMany(
      { 
        senderId: senderId, 
        receiverId: myUserId, 
        read: { $ne: true },
        reportId: { $exists: false }
      },
      { $set: { read: true } }
    );

    // Limpiar notificaciones de chat acumuladas para este remitente
    try {
      const Notification = require('../models/Notification');
      await Notification.deleteMany({
        userId: myUserId,
        notificationId: { $regex: /^CHAT-/ },
        message: { $regex: new RegExp(senderId) }
      });
    } catch (notifErr) {
      console.error('❌ Error limpiando notificaciones de chat:', notifErr);
    }

    // Notify the sender via SSE that their messages were read
    sendSSEToUser(senderId, 'messages_read', { readBy: myUserId });

    res.json({ 
      success: true, 
      modifiedCount: result.modifiedCount 
    });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/chat/last-messages/:userId — Último mensaje de cada conversación
router.get('/last-messages/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (!canAccessUser(req, userId)) {
      return res.status(403).json({ success: false, message: 'No tienes permisos para consultar estas conversaciones' });
    }

    // Get last message per conversation partner
    const lastMessages = await ChatMessage.aggregate([
      {
        $match: {
          $or: [
            { senderId: userId, reportId: { $exists: false } },
            { receiverId: userId, reportId: { $exists: false } }
          ]
        }
      },
      {
        $addFields: {
          partnerId: {
            $cond: { if: { $eq: ['$senderId', userId] }, then: '$receiverId', else: '$senderId' }
          }
        }
      },
      { $sort: { timestamp: -1 } },
      {
        $group: {
          _id: '$partnerId',
          lastMessage: { $first: '$message' },
          lastTimestamp: { $first: '$timestamp' },
          lastSenderId: { $first: '$senderId' }
        }
      }
    ]);

    res.json({
      success: true,
      data: lastMessages.map(item => ({
        partnerId: item._id,
        lastMessage: item.lastMessage,
        lastTimestamp: item.lastTimestamp,
        lastSenderId: item.lastSenderId
      }))
    });
  } catch (error) {
    console.error('Error fetching last messages:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/chat/send — Send message + broadcast via SSE
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const { receiverId, message, attachment, fileName, reportId, tempId } = req.body;
    
    if (!receiverId) {
      return res.status(400).json({ success: false, message: 'Falta receiverId' });
    }

    if (reportId) {
      const allowed = await canAccessReport(req, reportId);
      if (!allowed) {
        return res.status(403).json({ success: false, message: 'No tienes permisos para enviar mensajes sobre este reporte' });
      }
    }

    const newMsg = new ChatMessage({
      senderId: req.user.userId,
      receiverId,
      message,
      attachment,
      fileName,
      reportId: reportId ? reportId : undefined,
      tempId
    });

    await newMsg.save();
    
    // Broadcast new message via SSE to both sender and receiver
    const messagePayload = { 
      ...newMsg.toObject(), 
      tempId // Include tempId so sender can match optimistic msg
    };
    
    notifyUserOfEvent(receiverId, 'new_message', messagePayload);
    notifyUserOfEvent(req.user.userId, 'new_message', messagePayload);
    
    // If receiver is not connected via SSE, create a notification
    const receiverClients = sseClients.get(receiverId);
    if (!receiverClients || receiverClients.size === 0) {
      try {
        const Notification = require('../models/Notification');
        const senderDoc = await User.findOne({ userId: req.user.userId }, 'name').lean().catch(() => null);
        const senderLabel = senderDoc?.name ? `${senderDoc.name} (${req.user.userId})` : req.user.userId;
        const notif = new Notification({
          notificationId: `CHAT-${Date.now()}-${Math.floor(Math.random()*1000)}`,
          userId: receiverId,
          type: 'system',
          title: 'Mensaje de Chat Nuevo',
          message: `Tienes un nuevo mensaje de ${senderLabel}`,
          relatedId: `chat_${req.user.userId}`,
          actionUrl: 'chat',
          icon: 'fa-solid fa-comments'
        });
        await notif.save();
      } catch (err) { console.error('Error creating notification:', err); }
    }
    
    res.json({ success: true, data: newMsg });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/chat/message/:messageId — Eliminar un mensaje propio
router.delete('/message/:messageId', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const msg = await ChatMessage.findById(messageId);
    
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Mensaje no encontrado' });
    }
    
    if (msg.senderId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Solo puedes eliminar tus propios mensajes' });
    }

    const receiverId = msg.receiverId;
    
    // Realizar borrado lógico
    msg.deleted = true;
    msg.message = "Este mensaje fue eliminado";
    msg.attachment = undefined;
    msg.fileName = undefined;
    await msg.save();
    
    // Notify both parties via SSE (fallback for real-time delivery)
    notifyUserOfEvent(req.user.userId, 'message_deleted', { messageId });
    notifyUserOfEvent(receiverId, 'message_deleted', { messageId });
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// Helper Multi-Admin: Escalar soporte técnico al chat y notificaciones de TODOS los admins activos
// ==========================================
async function escalateToAdminsChat(senderId, senderName, summaryText) {
  const activeAdmins = await User.find({
    role: 'admin',
    isActive: { $ne: false },
    userId: { $ne: senderId }
  }).select('userId').lean();

  const adminIds = activeAdmins.length > 0
    ? activeAdmins.map(a => a.userId)
    : ['admin'];

  const text = `🤖 [SOPORTE AUTOMÁTICO]: ${senderName} (${senderId}) solicita ayuda técnica por medio del Asistente Virtual. Detalle: "${summaryText}"`;
  let firstMsgObj = null;

  for (const adminId of adminIds) {
    const autoMessage = new ChatMessage({
      senderId,
      receiverId: adminId,
      message: text,
      timestamp: new Date()
    });
    await autoMessage.save();
    const obj = autoMessage.toObject();
    if (!firstMsgObj) firstMsgObj = obj;
    notifyUserOfEvent(adminId, 'new_message', obj);
  }

  if (firstMsgObj) {
    notifyUserOfEvent(senderId, 'new_message', firstMsgObj);
  }

  // Notificar también en la campana a todos los administradores activos
  try {
    const { notifyAdmins } = require('../utils/notificationService');
    await notifyAdmins({
      type: 'system',
      title: 'Solicitud de Soporte Técnico (Asistente IA)',
      message: `${senderName} (${senderId}) escaló un problema técnico: "${String(summaryText).slice(0, 140)}"`,
      relatedId: `chat_${senderId}`,
      actionUrl: 'chat',
      icon: 'fa-solid fa-headset'
    });
  } catch (nErr) {
    console.warn('Advertencia notificando escalación a admins:', nErr.message);
  }

  return adminIds;
}

// ==========================================
// POST /api/chat/support-email
// Enviar email de soporte (escalación del chatbot) + alerta multi-admin en chat
// ==========================================
const { sendSupportEmail } = require('../utils/mailer');

router.post('/support-email', authenticateToken, async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ success: false, message: 'El mensaje es requerido' });
    }

    const { userId, role, name, email } = req.user;
    const userName = name || userId;
    const userEmail = email || 'Sin correo registrado';

    let emailSent = false;
    let emailError = null;
    try {
      await sendSupportEmail(userName, userEmail, message);
      emailSent = true;
    } catch (mailErr) {
      emailError = mailErr.message;
      console.error('Error enviando email de soporte:', mailErr);
    }

    let notifiedAdmins = [];
    if (role !== 'admin') {
      try {
        notifiedAdmins = await escalateToAdminsChat(userId, userName, message);
      } catch (chatErr) {
        console.error('Error escalando soporte al chat multi-admin:', chatErr);
      }
    }

    res.json({
      success: emailSent || notifiedAdmins.length > 0,
      emailSent,
      chatEscalated: notifiedAdmins.length > 0,
      notifiedAdminsCount: notifiedAdmins.length,
      message: emailSent
        ? 'Correo de soporte y alerta de chat enviados exitosamente'
        : (notifiedAdmins.length > 0
            ? 'Alerta enviada al chat de Administración (correo de respaldo no disponible)'
            : (emailError || 'No se pudo enviar la solicitud de soporte'))
    });
  } catch (error) {
    console.error('Error enviando email de soporte:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// POST /api/chat/support-bot — Asistente de IA (Gemini) con Escalación automática
// ==========================================
router.post('/support-bot', authenticateToken, async (req, res) => {
  try {
    const { message, chatHistory } = req.body;
    
    if (!message) {
      return res.status(400).json({ success: false, message: 'La pregunta es requerida' });
    }

    if (!process.env.GEMINI_API_KEY) {
      console.warn('⚠️ GEMINI_API_KEY no configurada. Activando fallback local...');
      return res.status(503).json({ 
        success: false, 
        fallback: true,
        message: 'Servicio de IA temporalmente no disponible (sin clave de API)' 
      });
    }

    const { userId, role, name } = req.user;
    const userName = name || userId;

    // 1. Definir instrucciones de sistema adaptadas al rol
    let systemPrompt = `Eres el asistente de Soporte Virtual oficial del "Portal ARVIC", una plataforma web de gestión y control de horas de consultores de tecnologías de la información.
Responde de forma concisa, servicial y profesional en español. Saluda al usuario llamándolo por su nombre (${userName}) cuando sea oportuno.

Estás interactuando con un usuario con el rol de "${role}".
`;

    if (role === 'admin') {
      systemPrompt += `Como ADMINISTRADOR, guíalo en:
- Creación de usuarios (consultores y otros administradores) en la pestaña Usuarios.
- Registro de empresas cliente y creación de proyectos, soportes o módulos.
- Asignación de consultores a proyectos y soportes en la pestaña Asignaciones, estableciendo tarifas y costos para llevar el control de márgenes.
- Revisión, aprobación, rechazo o reapertura (permiso de corrección) de los Timesheets semanales y sus evidencias.
- Gestión de permisos de fin de semana, prórrogas de envío tardío, monitoreo de consultores pendientes y revisión de horas extras fuera de bolsa.
- Visualización de estadísticas del portal, márgenes de ganancia y exportación de reportes a PDF o Excel.
`;
    } else {
      systemPrompt += `Como CONSULTOR, guíalo en:
- Qué es el Portal ARVIC: plataforma oficial de Grupo IT ARVIC para registrar horas semanales (Timesheet), adjuntar evidencias, consultar historial y revisar contratos/convenios asignados.
- Registro de horas: se capturan en formato decimal (ej: 8.0, 8.5, 2.25; máximo 24 horas por día). Las celdas en blanco se toman como 0 horas (no requieren detalle ni evidencia), pero cualquier día con horas > 0 requiere obligatoriamente descripción y al menos 1 captura de evidencia.
- Captura Semanal (Timesheet): lunes a jueves se guarda como borrador; la ventana de envío semanal es viernes y sábado (hora de México). Sábado y domingo están bloqueados salvo autorización previa del administrador (se puede solicitar desde el banner superior del Timesheet).
- Horas adicionales: si ya enviaste la semana y se te asigna una nueva fila o te autorizan fin de semana, puedes agregar las horas nuevas y usar "Enviar Horas Adicionales" sin modificar lo ya enviado.
- Historial y correcciones: los timesheets aprobados son de solo lectura; si necesitas corregir uno, abre el detalle en Historial y usa "Solicitar permiso de corrección".
- Perfil: cambiar contraseña, correo o foto de perfil en el menú de cuenta arriba a la derecha.
`;
    }

    systemPrompt += `
REGLA CRÍTICA DE ESCALACIÓN A HUMANO:
Si el usuario reporta una falla técnica explícita del portal (ej: "no carga la página", "da error 500", "el botón no hace nada"), o si solicita hablar explícitamente con soporte técnico humano / administrador / Hector Perez, debes responder de manera atenta y amable indicando que derivarás el caso y FINALIZAR tu respuesta agregando EXACTAMENTE la siguiente etiqueta al final de todo tu texto:
[ESCALAR]: [Escribe aquí un resumen muy breve y claro de la falla o solicitud del usuario]

Ejemplo de respuesta si pide soporte humano:
"Entendido ${userName}. Veo que tienes un problema técnico con la carga de las asignaciones. Voy a derivar tu consulta de inmediato con el administrador para que lo revise.
[ESCALAR]: Error al visualizar asignaciones en el panel principal."
`;

    // 2. Formatear el historial para Gemini (evitar duplicar el mensaje actual)
    const contents = [];
    if (Array.isArray(chatHistory)) {
      const cleanedHistory = chatHistory.filter(h => h && typeof h.text === 'string' && h.text.trim());
      // Si el último elemento del historial coincide con el mensaje actual del usuario, omitirlo para no enviar dos turnos 'user' seguidos
      if (
        cleanedHistory.length > 0 &&
        cleanedHistory[cleanedHistory.length - 1].role === 'user' &&
        cleanedHistory[cleanedHistory.length - 1].text.trim() === String(message).trim()
      ) {
        cleanedHistory.pop();
      }
      cleanedHistory.slice(-6).forEach(h => {
        const mappedRole = h.role === 'user' ? 'user' : 'model';
        if (contents.length > 0 && contents[contents.length - 1].role === mappedRole) {
          contents[contents.length - 1].parts[0].text += '\n' + h.text.trim();
        } else {
          contents.push({
            role: mappedRole,
            parts: [{ text: h.text.trim() }]
          });
        }
      });
    }

    // Añadir mensaje actual
    if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
      contents[contents.length - 1].parts[0].text += '\n' + String(message).trim();
    } else {
      contents.push({
        role: 'user',
        parts: [{ text: String(message).trim() }]
      });
    }

    // 3. Consultar API de Gemini con cadena rápida de respaldo y timeout estricto
    const candidateModels = [
      process.env.GEMINI_SUPPORT_MODEL,
      'gemini-flash-lite-latest',
      'gemini-3.5-flash-lite',
      'gemini-flash-latest'
    ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

    let result = null;
    let lastStatus = 503;

    for (const modelName of candidateModels) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      try {
        const response = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents,
            systemInstruction: {
              parts: [{ text: systemPrompt }]
            },
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 700
            }
          })
        });
        clearTimeout(timeoutId);

        if (response.ok) {
          const parsed = await response.json();
          const candidateText = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (candidateText.trim()) {
            result = parsed;
            break;
          }
          console.warn(`⚠️ Modelo Gemini (${modelName}) devolvió respuesta vacía. Probando respaldo...`);
        } else {
          lastStatus = response.status;
          const errorText = await response.text();
          console.warn(`⚠️ Gemini API (${modelName}) respondió ${response.status}: ${errorText.slice(0, 200)}`);
        }
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        console.warn(`⚠️ Gemini API (${modelName}) falló o excedió timeout:`, fetchErr.name, fetchErr.message);
      }
    }

    if (!result) {
      return res.status(lastStatus === 429 ? 429 : 503).json({
        success: false,
        fallback: true,
        message: 'Proveedor de IA temporalmente saturado; usando asistente local'
      });
    }

    let replyText = result.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // 4. Analizar si la IA solicitó escalación
    let escalated = false;
    const escalateMatch = replyText.match(/\[ESCALAR\]:\s*(.+)$/i);
    
    if (escalateMatch) {
      escalated = true;
      const escalationSummary = escalateMatch[1].trim();
      
      // Limpiar la etiqueta de la respuesta que verá el usuario
      replyText = replyText.replace(/\[ESCALAR\]:\s*.+$/i, '').trim();

      console.log(`🤖 [Escalación Automática] Iniciada para ${userId}. Detalle: "${escalationSummary}"`);

      // A. Enviar correo de respaldo
      try {
        const { sendSupportEmail } = require('../utils/mailer');
        const userEmail = req.user.email || 'Sin correo registrado';
        await sendSupportEmail(userName, userEmail, escalationSummary);
        console.log('✅ Correo de escalación enviado.');
      } catch (mailErr) {
        console.error('❌ Error enviando correo de escalación:', mailErr);
      }

      // B. Enviar mensaje de chat en tiempo real a todos los Administradores activos (soporte Multi-Admin)
      try {
        if (role !== 'admin') {
          const notifiedAdmins = await escalateToAdminsChat(userId, userName, escalationSummary);
          console.log(`✅ Alerta de chat enviada a ${notifiedAdmins.length} administrador(es):`, notifiedAdmins);
        }
      } catch (chatErr) {
        console.error('❌ Error enviando alerta de chat multi-admin:', chatErr);
      }
    }

    res.json({
      success: true,
      reply: replyText,
      escalated
    });

  } catch (error) {
    console.error('❌ Error en support-bot api:', error);
    res.status(500).json({ 
      success: false, 
      fallback: true,
      message: 'Error interno del servidor en el bot de soporte' 
    });
  }
});

// ==========================================
// GET /api/chat/statuses — Obtener el estado de chat de todos los usuarios
// ==========================================
router.get('/statuses', authenticateToken, async (req, res) => {
  try {
    const users = await User.find({ isActive: { $ne: false } }, 'userId chatStatus');
    const statuses = {};
    users.forEach(u => {
      statuses[u.userId] = u.chatStatus || 'offline';
    });
    res.json({ success: true, statuses });
  } catch (error) {
    console.error('Error en GET /statuses:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// POST /api/chat/status — Actualizar estado (REST fallback para producción/Vercel)
// ==========================================
router.post('/status', authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    const userId = req.user.userId;
    
    if (!['online', 'away', 'offline'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Estado inválido' });
    }

    console.log(`👤 Cambio de estado REST: ${userId} -> ${status}`);
    
    // Update user status in MongoDB
    try {
      await User.updateOne({ userId }, { $set: { chatStatus: status } });
    } catch (dbErr) {
      console.error('Error al actualizar chatStatus en MongoDB:', dbErr);
    }
    
    // 1. Broadcast por SSE a todos los conectados
    broadcastSSE('user_status', { userId, status });
    
    // 2. Broadcast por WebSocket a todos los conectados
    if (router.broadcastWSStatus) {
      try {
        router.broadcastWSStatus(userId, status);
      } catch (wsErr) {
        console.error('Error al retransmitir estado por WS:', wsErr);
      }
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error en POST /status:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
