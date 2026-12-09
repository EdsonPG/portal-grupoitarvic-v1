/**
 * === SISTEMA DE AUTENTICACIÓN PARA PORTAL ARVIC ===
 * Maneja login, logout, sesiones y permisos
 */

class AuthSystem {
    constructor() {
        this.currentUser = null;
        this.sessionKey = 'arvic_current_session';
        this.lastActivityKey = 'arvic_last_activity';
        this.INACTIVITY_LIMIT_MS = 10 * 60 * 1000; // 10 minutos exactos de inactividad
        this.lastStorageUpdate = 0;
        this._isRedirecting = false;
        this._inactivityTimer = null;
        this._inactivityCheckInterval = null;
        this._inactivityListenersBound = false;
        this.loadCurrentSession();
        this._setupStorageSync();
    }

    isOnLoginPage() {
        const path = (window.location.pathname || '/').toLowerCase();
        return (
            path === '/' ||
            path === '/index.html' ||
            path.endsWith('/index.html') ||
            path.includes('activate-account') ||
            path.includes('reset-password')
        );
    }

    _getStoredLastActivity(session = null) {
        const keyTs = Number(localStorage.getItem(this.lastActivityKey) || 0);
        const sessTs = session?.lastActivity ? new Date(session.lastActivity).getTime() : 0;
        const loginTs = session?.loginTime ? new Date(session.loginTime).getTime() : 0;
        const best = Math.max(
            Number.isFinite(keyTs) ? keyTs : 0,
            Number.isFinite(sessTs) ? sessTs : 0,
            Number.isFinite(loginTs) ? loginTs : 0
        );
        return best || Date.now();
    }

    _persistLastActivityNow(force = false) {
        try {
            const now = Date.now();
            if (!force && (now - this.lastStorageUpdate < 2000)) return;
            this.lastStorageUpdate = now;

            localStorage.setItem(this.lastActivityKey, String(now));
            const sessionData = localStorage.getItem(this.sessionKey);
            if (sessionData) {
                const session = JSON.parse(sessionData);
                session.lastActivity = new Date(now).toISOString();
                localStorage.setItem(this.sessionKey, JSON.stringify(session));
            }
        } catch (error) {
            console.warn('Error updating activity:', error);
        }
    }

    _setupStorageSync() {
        window.addEventListener('storage', (e) => {
            if (e.key === 'arvic_token' && !e.newValue) {
                // Otra pestaña cerró sesión manualmente o por inactividad
                this._stopInactivityTimer();
                this.currentUser = null;
                if (!this.isOnLoginPage()) {
                    this.redirectToLogin();
                }
            }
        });
    }

    _stopInactivityTimer() {
        if (this._inactivityTimer) {
            clearTimeout(this._inactivityTimer);
            this._inactivityTimer = null;
        }
        if (this._inactivityCheckInterval) {
            clearInterval(this._inactivityCheckInterval);
            this._inactivityCheckInterval = null;
        }
    }

    // === UTILIDADES DE TOKEN JWT ===
    isTokenExpired(token) {
        if (!token || typeof token !== 'string') return true;
        try {
            const parts = token.split('.');
            if (parts.length !== 3) return true;
            // Decodificar Base64Url de JWT payload
            const base64Url = parts[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            const payload = JSON.parse(jsonPayload);
            if (!payload || !payload.exp) return false;
            // Si el tiempo de expiración (en ms) ya pasó con margen de 30 segundos
            return (payload.exp * 1000) <= (Date.now() + 30000);
        } catch (e) {
            console.warn('⚠️ Error al decodificar token JWT:', e);
            return true;
        }
    }

    clearSession() {
        this._stopInactivityTimer();
        localStorage.removeItem(this.sessionKey);
        localStorage.removeItem(this.lastActivityKey);
        localStorage.removeItem('arvic_token');
        localStorage.removeItem('arvic_admin_prefetched_data');
        localStorage.removeItem('arvic_consultor_prefetched_data');
        localStorage.removeItem('arvic_cliente_prefetched_data');
        sessionStorage.removeItem('arvic_token');
        sessionStorage.removeItem('arvic_support_bot_history');
        if (window.PortalDB) {
            window.PortalDB.token = null;
        }
        this.currentUser = null;
    }

    handleSessionExpired(message = 'Tu sesión ha expirado por seguridad. Redirigiendo al inicio de sesión...') {
        if (this._isRedirecting) return;
        this._isRedirecting = true;
        console.warn('⚠️ Sesión expirada o cerrada por inactividad:', message);

        // Cerrar sockets y timers activos de chat inmediatamente para evitar bucles 401
        try {
            if (window.chatWidget) {
                if (typeof window.chatWidget.disconnect === 'function') {
                    window.chatWidget.disconnect();
                } else {
                    if (typeof window.chatWidget.closeSSE === 'function') window.chatWidget.closeSSE();
                    if (window.chatWidget.ws) {
                        window.chatWidget.ws.onclose = null;
                        window.chatWidget.ws.close();
                        window.chatWidget.ws = null;
                    }
                }
            }
        } catch (_) {}

        this.clearSession();

        try {
            localStorage.setItem('login_message', message);
            localStorage.setItem('login_message_type', 'error');
        } catch (_) {}

        if (this.isOnLoginPage()) {
            this._isRedirecting = false;
            return;
        }

        if (window.Toast && typeof window.Toast.show === 'function') {
            window.Toast.show(message, 'warning', 3000);
        } else if (window.NotificationUtils && typeof window.NotificationUtils.warning === 'function') {
            window.NotificationUtils.warning(message, 3000);
        }
        setTimeout(() => {
            this.redirectToLogin();
        }, 600);
    }

    // === GESTIÓN DE SESIONES ===
    loadCurrentSession() {
        try {
            const sessionData = localStorage.getItem(this.sessionKey);
            const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');

            if (sessionData && token) {
                // 1. Verificar si el token JWT ya caducó antes de intentar usarlo
                if (this.isTokenExpired(token)) {
                    console.log('⏳ Token JWT expirado detectado en cliente.');
                    this.clearSession();
                    if (!this.isOnLoginPage()) {
                        this.redirectToLogin();
                    }
                    return false;
                }

                const session = JSON.parse(sessionData);
                const nowMs = Date.now();

                // 2. Verificar inactividad real (10 minutos). Si recargó antes de 10 min, la sesión SE MANTIENE.
                const lastActiveMs = this._getStoredLastActivity(session);
                const msInactive = nowMs - lastActiveMs;

                if (msInactive >= this.INACTIVITY_LIMIT_MS) {
                    console.log('⏳ Sesión expirada tras 10 minutos de inactividad.');
                    this.clearSession();
                    try {
                        localStorage.setItem('login_message', 'Tu sesión se cerró automáticamente por 10 minutos de inactividad.');
                        localStorage.setItem('login_message_type', 'error');
                    } catch (_) {}
                    if (!this.isOnLoginPage()) {
                        this.redirectToLogin();
                    }
                    return false;
                }

                // 3. Límite máximo del token JWT (30 días)
                const sessionTimeMs = session.loginTime ? new Date(session.loginTime).getTime() : nowMs;
                const daysDiff = (nowMs - sessionTimeMs) / (1000 * 60 * 60 * 24);

                if (daysDiff < 30 && session.user) {
                    this.currentUser = session.user;
                    // Al recargar dentro del tiempo activo, renovar marca de actividad inmediatamente
                    this._persistLastActivityNow(true);
                    // Validar con el servidor solo dentro de los paneles (nunca en la página de login para evitar ciclos)
                    if (!this.isOnLoginPage()) {
                        setTimeout(() => this.validateTokenWithServer(), 250);
                    }
                    return true;
                } else {
                    console.log('⏳ Sesión superó el límite de 30 días.');
                    this.handleSessionExpired('Tu sesión ha superado el tiempo máximo de 30 días.');
                }
            } else if (sessionData && !token) {
                // Inconsistencia: sesión en caché pero sin token
                this.clearSession();
            }
        } catch (error) {
            console.error('Error loading session:', error);
            this.clearSession();
        }
        return false;
    }

    async validateTokenWithServer() {
        if (this.isOnLoginPage() || this._isRedirecting) return;
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        if (!window.PortalDB || !token) return;

        // Validación preventiva en cliente
        if (this.isTokenExpired(token)) {
            console.warn('⚠️ Token expirado según fecha de validez.');
            this.handleSessionExpired();
            return;
        }

        try {
            const result = await window.PortalDB.validateToken();
            if (result && result.success && result.user) {
                const rawSession = localStorage.getItem(this.sessionKey);
                if (rawSession) {
                    const currentSession = JSON.parse(rawSession);
                    if (currentSession.user.role !== result.user.role) {
                        console.log('🔄 Rol de usuario actualizado de', currentSession.user.role, 'a', result.user.role);
                        currentSession.user = result.user;
                        localStorage.setItem(this.sessionKey, JSON.stringify(currentSession));
                        this.currentUser = result.user;
                        this.redirectToAppropriatePanel();
                    } else {
                        currentSession.user = result.user;
                        localStorage.setItem(this.sessionKey, JSON.stringify(currentSession));
                        this.currentUser = result.user;
                    }
                }
            } else if (result && result.authInvalid === true) {
                // SOLO cerrar sesión si el servidor confirmó explícitamente 401/404 (token inválido o cuenta inactiva)
                console.warn('⚠️ Token rechazado explícitamente por el servidor. Cerrando sesión...');
                this.handleSessionExpired();
            } else {
                // Error temporal de red / 503 / cold start / timeout -> CONSERVAR SESIÓN
                console.warn('⚠️ Validación de token omitida por error temporal:', result?.message || 'sin respuesta');
            }
        } catch (e) {
            console.warn('⚠️ Error transitorio validando token (sesión conservada):', e.message || e);
        }
    }

    saveCurrentSession(user) {
        try {
            const nowMs = Date.now();
            const nowIso = new Date(nowMs).toISOString();
            const sessionData = {
                user: user,
                loginTime: nowIso,
                lastActivity: nowIso
            };
            localStorage.setItem(this.sessionKey, JSON.stringify(sessionData));
            localStorage.setItem(this.lastActivityKey, String(nowMs));
            this.lastStorageUpdate = nowMs;
            this.currentUser = user;
            this._isRedirecting = false;
            return true;
        } catch (error) {
            console.error('Error saving session:', error);
            return false;
        }
    }

    updateLastActivity() {
        if (!this.currentUser || this._isRedirecting) return;
        this._persistLastActivityNow(false);
    }

    // === LOGIN Y LOGOUT ===
    async login(userId, password) {
    try {
        console.log('Intentando login con usuario:', userId);
        
        // Validar campos requeridos
        if (!userId || !password) {
            return {
                success: false,
                message: 'Usuario y contraseña son requeridos'
            };
        }

        // Primero validar usuario en la base de datos
        const validation = await window.PortalDB.validateUser(userId, password);
        console.log('Resultado validación DB:', validation);
        
        if (!validation.success) {
            return {
                success: false,
                message: validation.message || 'Usuario o contraseña incorrectos'
            };
        }

        // Si el backend requiere verificación en 2 pasos (producción), devolver estado pendiente sin guardar sesión todavía
        if (validation.requires2FA) {
            return {
                success: true,
                requires2FA: true,
                twoFactorMode: validation.twoFactorMode || 'verify',
                tempToken: validation.tempToken,
                qrDataUrl: validation.qrDataUrl || null,
                manualKey: validation.manualKey || '',
                accountLabel: validation.accountLabel || '',
                message: validation.message
            };
        }

        const user = validation.user;
        console.log('Usuario encontrado:', user);

        // Guardar sesión
        const sessionSaved = this.saveCurrentSession(user);
        
        if (!sessionSaved) {
            return {
                success: false,
                message: 'Error al iniciar sesión'
            };
        }

        this.logActivity('login', `Usuario ${userId} inició sesión como ${user.role}`);

        return {
            success: true,
            user: user,
            message: 'Inicio de sesión exitoso'
        };

    } catch (error) {
        console.error('Login error:', error);
        return {
            success: false,
            message: 'Error interno del sistema'
        };
    }
}

    async verifyTwoFactor(tempToken, code) {
        try {
            const validation = await window.PortalDB.verifyTwoFactorCode(tempToken, code);
            if (!validation.success) {
                return {
                    success: false,
                    code: validation.code || null,
                    message: validation.message || 'Código inválido'
                };
            }

            const user = validation.user;
            const sessionSaved = this.saveCurrentSession(user);
            if (!sessionSaved) {
                return { success: false, message: 'Error al iniciar sesión' };
            }

            this.logActivity('login_2fa', `Usuario ${user.userId} inició sesión con 2FA como ${user.role}`);
            return {
                success: true,
                user,
                message: 'Verificación en dos pasos completada'
            };
        } catch (error) {
            console.error('2FA verify error:', error);
            return { success: false, message: 'Error interno verificando código' };
        }
    }

    async resendTwoFactor(tempToken) {
        try {
            return await window.PortalDB.resendTwoFactorCode(tempToken);
        } catch (error) {
            console.error('2FA resend error:', error);
            return { success: false, message: 'Error al reenviar el código' };
        }
    }

    // Función isConsultorPassword eliminada para permitir cualquier formato


    async logout() {
        try {
            this._isRedirecting = true;
            this._stopInactivityTimer();
            const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');

            // Cerrar sockets y timers activos de chat (WS / SSE) inmediatamente para no bloquear la navegación
            try {
                if (window.chatWidget) {
                    if (typeof window.chatWidget.disconnect === 'function') {
                        window.chatWidget.disconnect();
                    } else {
                        if (typeof window.chatWidget.closeSSE === 'function') window.chatWidget.closeSSE();
                        if (window.chatWidget.ws) {
                            window.chatWidget.ws.onclose = null;
                            window.chatWidget.ws.close();
                            window.chatWidget.ws = null;
                        }
                    }
                }
            } catch (_) {}

            if (this.currentUser) {
                this.logActivity('logout', `Usuario ${this.currentUser.userId || this.currentUser.id} cerró sesión`);
                
                // Avisar al servidor en segundo plano con keepalive (no bloquea el cierre de sesión)
                try {
                    const apiBase = (window.PortalDB && window.PortalDB.API_URL) 
                        ? window.PortalDB.API_URL.replace(/\/api\/?$/, '') 
                        : '';
                    if (token) {
                        fetch(`${apiBase}/api/chat/status`, {
                            method: 'POST',
                            keepalive: true,
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({ status: 'offline' })
                        }).catch(() => {});
                    }
                } catch (err) {
                    console.warn('Aviso al notificar logout al chat:', err.message || err);
                }
            }
            
            this.clearSession();
            this.redirectToLogin('?logout=success');
            
            return true;
        } catch (error) {
            console.error('Logout error:', error);
            this.clearSession();
            this.redirectToLogin();
            return false;
        }
    }

    // === VERIFICACIÓN DE PERMISOS ===
    isAuthenticated() {
        return this.currentUser !== null;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    hasRole(role) {
        return this.currentUser && this.currentUser.role === role;
    }

    isSuperAdmin() {
        return this.hasRole('admin');
    }

    isOperationalAdmin() {
        return this.hasRole('admin_operativo');
    }

    isAdmin() {
        return this.hasRole('admin') || this.hasRole('admin_operativo');
    }

    isConsultor() {
        return this.hasRole('consultor');
    }

    isCliente() {
        return this.hasRole('cliente');
    }

    canAccessAdminPanel() {
        return this.isSuperAdmin() || this.isOperationalAdmin();
    }

    canAccessConsultorPanel() {
        return this.isConsultor();
    }

    canAccessClientePanel() {
        return this.isCliente();
    }

    // === PROTECCIÓN DE RUTAS ===
    requireAuth() {
        if (!this.isAuthenticated()) {
            this.redirectToLogin();
            return false;
        }
        this.updateLastActivity();
        return true;
    }

    requireAdmin() {
        if (!this.requireAuth()) {
            return false;
        }
        
        if (!this.isAdmin()) {
            this.showError('Acceso denegado: Se requieren permisos de administrador');
            this.redirectToAppropriatePanel();
            return false;
        }
        
        return true;
    }

    requireConsultor() {
        if (!this.requireAuth()) {
            return false;
        }
        
        if (!this.isConsultor()) {
            this.showError('Acceso denegado: Se requieren permisos de consultor');
            this.redirectToAppropriatePanel();
            return false;
        }
        
        return true;
    }

    requireCliente() {
        if (!this.requireAuth()) {
            return false;
        }
        
        if (!this.isCliente()) {
            this.showError('Acceso denegado: Se requieren permisos de cliente');
            this.redirectToAppropriatePanel();
            return false;
        }
        
        return true;
    }

    redirectToLogin(querySuffix = '') {
        // Evitar recarga infinita si ya estamos en la página de login
        if (this.isOnLoginPage() && !querySuffix) {
            return;
        }

        // En Vercel o Express (localhost:3000) es "/"; en Live Server (puerto 5500) usar "/index.html" explícito
        const isLiveServer = window.location.port === '5500' || window.location.port === '5501';
        let loginPath = (isLiveServer ? '/index.html' : '/') + (querySuffix || '');
        
        // Fallback por si lo están abriendo directamente con doble clic en el archivo HTML local
        if (window.location.protocol === 'file:') {
            const currentPath = window.location.pathname;
            if (currentPath.includes('/admin/') || currentPath.includes('/consultor/') || currentPath.includes('/cliente/')) {
                loginPath = '../index.html' + (querySuffix || '');
            } else {
                loginPath = 'index.html' + (querySuffix || '');
            }
        }
        
        window.location.replace(loginPath);
    }

    redirectToAppropriatePanel() {
        let target = '/';
        if (this.isAdmin()) {
            target = window.location.protocol === 'file:' ? '../admin/dashboard.html' : '/admin/dashboard.html';
        } else if (this.isConsultor()) {
            target = window.location.protocol === 'file:' ? '../consultor/dashboard.html' : '/consultor/dashboard.html';
        } else if (this.isCliente()) {
            target = window.location.protocol === 'file:' ? '../cliente/dashboard.html' : '/cliente/dashboard.html';
        } else {
            this.redirectToLogin();
            return;
        }
        if (window.location.pathname !== target) {
            window.location.replace(target);
        }
    }


    // === UTILIDADES ===
    showError(message) {
        // Mostrar mensaje de error en la interfaz
        const errorDiv = document.getElementById('errorMessage');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            setTimeout(() => {
                errorDiv.style.display = 'none';
            }, 5000);
        } else {
            alert(message);
        }
    }

    showSuccess(message) {
        // Mostrar mensaje de éxito en la interfaz
        const successDiv = document.getElementById('successMessage');
        if (successDiv) {
            successDiv.textContent = message;
            successDiv.style.display = 'block';
            setTimeout(() => {
                successDiv.style.display = 'none';
            }, 3000);
        } else {
            console.log('Success:', message);
        }
    }

    logActivity(action, description) {
        try {
            const activities = JSON.parse(localStorage.getItem('arvic_activities') || '[]');
            
            const activity = {
                id: Date.now().toString(),
                userId: this.currentUser ? this.currentUser.id : 'anonymous',
                action: action,
                description: description,
                timestamp: new Date().toISOString(),
                ip: 'local', // En un entorno real, obtendría la IP
                userAgent: navigator.userAgent
            };
            
            activities.unshift(activity);
            
            // Mantener solo las últimas 100 actividades
            if (activities.length > 100) {
                activities.splice(100);
            }
            
            localStorage.setItem('arvic_activities', JSON.stringify(activities));
        } catch (error) {
            console.error('Error logging activity:', error);
        }
    }

    getRecentActivities(limit = 10) {
        try {
            const activities = JSON.parse(localStorage.getItem('arvic_activities') || '[]');
            return activities.slice(0, limit);
        } catch (error) {
            console.error('Error getting activities:', error);
            return [];
        }
    }

    // === VALIDACIONES DE SEGURIDAD ===
    validatePassword(password) {
        if (!password || password.length < 6) {
            return {
                valid: false,
                message: 'La contraseña debe tener al menos 6 caracteres'
            };
        }
        
        return { valid: true };
    }

    validateUserId(userId) {
        if (!userId || userId.length < 1) {
            return {
                valid: false,
                message: 'El ID de usuario es requerido'
            };
        }
        
        // Validar formato de ID para consultores (debe ser numérico de 4 dígitos)
        if (userId !== 'admin' && !/^\d{4}$/.test(userId)) {
            return {
                valid: false,
                message: 'El ID de consultor debe ser de 4 dígitos'
            };
        }
        
        return { valid: true };
    }

    // === GESTIÓN DE CONTRASEÑAS ===
    changePassword(currentPassword, newPassword) {
        if (!this.isAuthenticated()) {
            return {
                success: false,
                message: 'Debe estar autenticado para cambiar la contraseña'
            };
        }

        // Verificar contraseña actual
        if (this.currentUser.password !== currentPassword) {
            return {
                success: false,
                message: 'La contraseña actual es incorrecta'
            };
        }

        // Validar nueva contraseña
        const validation = this.validatePassword(newPassword);
        if (!validation.valid) {
            return {
                success: false,
                message: validation.message
            };
        }

        // Actualizar contraseña en la base de datos
        const updateResult = window.PortalDB.updateUser(this.currentUser.id, {
            password: newPassword
        });

        if (updateResult.success) {
            // Actualizar sesión actual
            this.currentUser.password = newPassword;
            this.saveCurrentSession(this.currentUser);
            
            this.logActivity('password_change', 'Usuario cambió su contraseña');
            
            return {
                success: true,
                message: 'Contraseña actualizada correctamente'
            };
        }

        return {
            success: false,
            message: 'Error al actualizar la contraseña'
        };
    }

    // === AUTO LOGOUT POR INACTIVIDAD (10 MINUTOS) ===
    startInactivityTimer() {
        if (this.isOnLoginPage() || !this.isAuthenticated()) return;

        const INACTIVITY_TIME = this.INACTIVITY_LIMIT_MS; // 10 minutos (600,000 ms)

        const checkInactivity = () => {
            if (!this.isAuthenticated() || this._isRedirecting) return;
            const rawSession = localStorage.getItem(this.sessionKey);
            let session = null;
            try { session = rawSession ? JSON.parse(rawSession) : null; } catch (_) {}
            const lastActiveMs = this._getStoredLastActivity(session);
            const elapsed = Date.now() - lastActiveMs;

            if (elapsed >= INACTIVITY_TIME) {
                console.log('⏳ Inactividad de 10 minutos alcanzada. Cerrando sesión automáticamente.');
                this.handleSessionExpired('Tu sesión se cerró automáticamente tras 10 minutos de inactividad.');
            } else {
                // Reprogramar el timer exacto al tiempo restante
                if (this._inactivityTimer) clearTimeout(this._inactivityTimer);
                this._inactivityTimer = setTimeout(checkInactivity, Math.max(1000, INACTIVITY_TIME - elapsed + 200));
            }
        };

        const onUserActivity = () => {
            if (!this.isAuthenticated() || this._isRedirecting) return;
            this._persistLastActivityNow(false);
            if (this._inactivityTimer) clearTimeout(this._inactivityTimer);
            this._inactivityTimer = setTimeout(checkInactivity, INACTIVITY_TIME);
        };

        if (!this._inactivityListenersBound) {
            this._inactivityListenersBound = true;
            ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click', 'input'].forEach(event => {
                document.addEventListener(event, onUserActivity, { capture: true, passive: true });
            });

            // Verificar inmediatamente si la pestaña estuvo en segundo plano/suspendida
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible' && this.isAuthenticated()) {
                    checkInactivity();
                }
            });

            // Al recargar o navegar dentro del portal estando activo, conservar la actividad actual
            const flushBeforeUnload = () => {
                if (this.isAuthenticated() && !this._isRedirecting) {
                    const lastActiveMs = this._getStoredLastActivity();
                    if ((Date.now() - lastActiveMs) < INACTIVITY_TIME) {
                        this._persistLastActivityNow(true);
                    }
                }
            };
            window.addEventListener('beforeunload', flushBeforeUnload);
            window.addEventListener('pagehide', flushBeforeUnload);
        }

        // Respaldo periódico cada 15 segundos para exactitud en navegadores que suspenden setTimeout
        if (this._inactivityCheckInterval) clearInterval(this._inactivityCheckInterval);
        this._inactivityCheckInterval = setInterval(checkInactivity, 15000);

        this._persistLastActivityNow(true);
        if (this._inactivityTimer) clearTimeout(this._inactivityTimer);
        this._inactivityTimer = setTimeout(checkInactivity, INACTIVITY_TIME);
    }
}

// Crear instancia global del sistema de autenticación
window.AuthSys = new AuthSystem();

// Iniciar timer de inactividad si hay una sesión activa en un panel
if (window.AuthSys.isAuthenticated() && !window.AuthSys.isOnLoginPage()) {
    window.AuthSys.startInactivityTimer();
}