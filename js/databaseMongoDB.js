/**
 * === SISTEMA DE BASE DE DATOS PARA PORTAL ARVIC CON MONGODB ===
 * Conecta con MongoDB Atlas vía API REST
 * Mantiene compatibilidad con la interfaz original de PortalDatabase
 */

class PortalDatabase {
    constructor() {
        // Configuración del API - Detección automática de entorno
        const isDevelopment = window.location.hostname === 'localhost' || 
                             window.location.hostname === '127.0.0.1';
        
        // URL del API según el entorno (mismo origen en producción o en Express :3000; fallback a localhost:3000 solo para Live Server :5500)
        const isLiveServer = isDevelopment && window.location.port !== '3000' && window.location.port !== '';
        this.API_URL = isLiveServer
            ? 'http://localhost:3000/api'
            : `${window.location.origin}/api`;
        
        this.token = localStorage.getItem('arvic_token') || null;
        this.prefix = 'arvic_';
        
        console.log('Sistema de Base de Datos Portal ARVIC inicializado con MongoDB');
        console.log(`Entorno: ${isDevelopment ? 'DESARROLLO' : 'PRODUCCIÓN'}`);
        console.log('API URL:', this.API_URL);

        // Cache system to prevent redundant lookup requests in rendering loops
        this.cache = {
            companies: null,
            supports: null,
            modules: null,
            projects: null,
            users: null,
            assignments: null,
            projectAssignments: null,
            taskAssignments: null,
            reports: null,
            tarifario: null
        };
        this.cacheTimestamps = {
            companies: 0,
            supports: 0,
            modules: 0,
            projects: 0,
            users: 0,
            assignments: 0,
            projectAssignments: 0,
            taskAssignments: 0,
            reports: 0,
            tarifario: 0
        };
        this.CACHE_DURATION = 30000; // Cache valid for 30 seconds
        this.evidenceCache = {}; // Caché en memoria por reportId para carga bajo demanda de evidencias
        this._inFlightRequests = new Map(); // Deduplicación global de peticiones mutantes en vuelo (Capa 2 anti-doble clic)
    }

    /**
     * Evita enviar peticiones mutantes duplicadas mientras una idéntica sigue en curso.
     * Reutiliza la promesa en vuelo y libera la llave al concluir.
     */
    _runDedupedRequest(key, executor) {
        if (!key) return executor();
        if (this._inFlightRequests.has(key)) {
            console.warn(`⏳ Petición duplicada en vuelo interceptada y reutilizada: ${key}`);
            return this._inFlightRequests.get(key);
        }
        const promise = Promise.resolve()
            .then(() => executor())
            .finally(() => {
                this._inFlightRequests.delete(key);
            });
        this._inFlightRequests.set(key, promise);
        return promise;
    }

    /**
     * Obtiene evidencias completas (con base64/url) bajo demanda para un lote de reportIds,
     * usando caché en memoria para no repetir descargas.
     */
    async getReportEvidencesBatch(reportIds = []) {
        const cleanIds = [...new Set((reportIds || []).map(id => String(id || '').trim()).filter(Boolean))];
        const result = {};
        const missing = [];

        cleanIds.forEach(id => {
            if (Array.isArray(this.evidenceCache[id])) {
                result[id] = this.evidenceCache[id];
            } else {
                missing.push(id);
            }
        });

        if (missing.length === 0) return result;

        try {
            const response = await fetch(`${this.API_URL}/reports/evidences-batch`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify({ reportIds: missing })
            });
            const json = await response.json();
            if (json && json.success && json.data) {
                Object.keys(json.data).forEach(rid => {
                    const evList = Array.isArray(json.data[rid]) ? json.data[rid] : [];
                    this.evidenceCache[rid] = evList;
                    result[rid] = evList;
                    if (this.cache?.reports?.[rid]) {
                        this.cache.reports[rid].evidence = evList;
                    }
                });
            }
        } catch (error) {
            console.error('❌ Error cargando lote de evidencias bajo demanda:', error);
        }

        return result;
    }

    async getReportEvidence(reportId) {
        if (!reportId) return [];
        const map = await this.getReportEvidencesBatch([reportId]);
        return Array.isArray(map[reportId]) ? map[reportId] : [];
    }

    // === CONFIGURACIÓN DE HEADERS ===
    getHeaders() {
        if (!this.token) {
            this.token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token') || null;
        }
        const headers = {
            'Content-Type': 'application/json'
        };
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        return headers;
    }

    // === GESTIÓN DE CACHÉ ===
    invalidateCache(key) {
        if (this.cache && key in this.cache) {
            this.cache[key] = null;
            this.cacheTimestamps[key] = 0;
            console.log(`[Cache] Invalida caché de: ${key}`);
        }
    }

    // === UTILIDADES PARA MANTENER COMPATIBILIDAD ===
    // Convierte array a objeto con IDs como keys (compatibilidad con localStorage)
    arrayToObject(array) {
        if (!Array.isArray(array)) return {};
        return array.reduce((obj, item) => {
            // Detectar automáticamente qué campo usar como clave
            const key = item.taskAssignmentId || 
                       item.projectAssignmentId || 
                       item.assignmentId || 
                       item.userId || 
                       item.companyId || 
                       item.supportId || 
                       item.moduleId || 
                       item.projectId || 
                       item.reportId || 
                       item.tarifarioId ||
                       item.id;
            
            if (key) {
                obj[key] = item;
            }
            return obj;
        }, {});
    }

    // === AUTENTICACIÓN ===
    async validateUser(userId, password) {
        try {
            const response = await fetch(`${this.API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, password })
            });

            const data = await response.json();
            
            if (data.success && data.requires2FA) {
                return {
                    success: true,
                    requires2FA: true,
                    twoFactorMode: data.twoFactorMode || 'verify',
                    tempToken: data.tempToken,
                    qrDataUrl: data.qrDataUrl || null,
                    manualKey: data.manualKey || '',
                    accountLabel: data.accountLabel || '',
                    message: data.message || 'Ingresa el código de 6 dígitos de tu app autenticadora.'
                };
            }

            if (data.success && data.token) {
                this.token = data.token;
                localStorage.setItem('arvic_token', data.token);
                return { success: true, user: data.user };
            }
            
            return { success: false, message: data.message || 'Credenciales inválidas' };
        } catch (error) {
            console.error('❌ Error en login:', error);
            return { success: false, message: 'Error de conexión con el servidor' };
        }
    }

    async verifyTwoFactorCode(tempToken, code) {
        try {
            const response = await fetch(`${this.API_URL}/auth/verify-2fa`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tempToken, code })
            });

            const data = await response.json();

            if (data.success && data.token) {
                this.token = data.token;
                localStorage.setItem('arvic_token', data.token);
                return { success: true, user: data.user };
            }

            return {
                success: false,
                code: data.code || null,
                message: data.message || 'Código de verificación inválido'
            };
        } catch (error) {
            console.error('❌ Error verificando código 2FA:', error);
            return { success: false, message: 'Error de conexión con el servidor' };
        }
    }

    async resendTwoFactorCode(tempToken) {
        try {
            const response = await fetch(`${this.API_URL}/auth/resend-2fa`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tempToken })
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error reenviando código 2FA:', error);
            return { success: false, message: 'Error de conexión con el servidor' };
        }
    }

    async resetUserTwoFactor(userId) {
        try {
            const response = await fetch(`${this.API_URL}/users/${encodeURIComponent(userId)}/reset-2fa`, {
                method: 'POST',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error restableciendo 2FA:', error);
            return { success: false, message: 'Error de conexión con el servidor' };
        }
    }

    logout() {
        this.token = null;
        localStorage.removeItem('arvic_token');
        localStorage.removeItem('arvic_current_session');
        sessionStorage.removeItem('arvic_support_bot_history'); // Limpiar el historial del bot de soporte al cerrar sesión
        console.log('✅ Sesión cerrada');
    }

    // === 👇 NUEVO: ENDPOINTS CONSOLIDADOS PARA CARGA ULTRA-RÁPIDA ===
    async getAllAdminData() {
        const token = this.token || localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        if (!token || window.AuthSys?._isRedirecting) {
            return { success: false, status: 401, message: 'Sesión no autenticada' };
        }
        try {
            console.log('📡 Solicitando datos consolidados de Administrador...');
            const response = await fetch(`${this.API_URL}/all-data/admin`, {
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            let result = null;
            try {
                result = await response.json();
            } catch (_) {
                return { success: false, status: response.status, message: `Respuesta inválida del servidor (HTTP ${response.status})` };
            }
            if (!response.ok && result && result.success !== false) {
                return { ...result, success: false, status: response.status };
            }
            return { ...result, status: response.status };
        } catch (error) {
            console.error('❌ Error obteniendo datos admin consolidados:', error);
            return { success: false, status: 0, message: 'Error de conexión con el servidor' };
        }
    }

    async getAllConsultorData() {
        const token = this.token || localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        if (!token || window.AuthSys?._isRedirecting) {
            return { success: false, status: 401, message: 'Sesión no autenticada' };
        }
        try {
            console.log('📡 Solicitando datos consolidados de Consultor...');
            const response = await fetch(`${this.API_URL}/all-data/consultor`, {
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            let result = null;
            try {
                result = await response.json();
            } catch (_) {
                return { success: false, status: response.status, message: `Respuesta inválida del servidor (HTTP ${response.status})` };
            }
            if (!response.ok && result && result.success !== false) {
                return { ...result, success: false, status: response.status };
            }
            return { ...result, status: response.status };
        } catch (error) {
            console.error('❌ Error obteniendo datos consultor consolidados:', error);
            return { success: false, status: 0, message: 'Error de conexión con el servidor' };
        }
    }

    async validateToken() {
        try {
            const response = await fetch(`${this.API_URL}/auth/validate`, {
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            let data = null;
            try {
                data = await response.json();
            } catch (_) {
                // Respuesta no-JSON (ej. 502/504 HTML de Vercel) -> error transitorio, NO cerrar sesión
                return { success: false, status: response.status, transient: true, message: 'Respuesta temporal inválida del servidor' };
            }

            if (response.ok && data && data.success) {
                return data;
            }

            // Solo 401 (token inválido/expirado/cuenta inactiva) o 404 (usuario eliminado) invalidan sesión
            const authInvalid = response.status === 401 || response.status === 404;
            return {
                ...(data || {}),
                success: false,
                status: response.status,
                authInvalid,
                transient: !authInvalid
            };
        } catch (error) {
            console.warn('⚠️ Error temporal de red validando token (sesión conservada):', error.message || error);
            return { success: false, transient: true, authInvalid: false, message: 'Error de conexión' };
        }
    }

    prefillCacheFromAllData(data) {
        const now = Date.now();
        console.log('⚡ Llenando caché de Administrador con datos consolidados...');

        if (data.users) {
            const users = {};
            data.users.forEach(user => {
                users[user.userId] = user;
            });
            this.cache.users = users;
            this.cacheTimestamps.users = now;
        }

        if (data.companies) {
            const companies = {};
            data.companies.forEach(company => {
                companies[company.companyId] = company;
            });
            this.cache.companies = companies;
            this.cacheTimestamps.companies = now;
        }

        if (data.projects) {
            const projects = {};
            data.projects.forEach(project => {
                projects[project.projectId] = project;
            });
            this.cache.projects = projects;
            this.cacheTimestamps.projects = now;
        }

        if (data.supports) {
            const supports = {};
            data.supports.forEach(support => {
                supports[support.supportId] = support;
            });
            this.cache.supports = supports;
            this.cacheTimestamps.supports = now;
        }

        if (data.modules) {
            const modules = {};
            data.modules.forEach(module => {
                modules[module.moduleId] = module;
            });
            this.cache.modules = modules;
            this.cacheTimestamps.modules = now;
        }

        if (data.assignments) {
            const assignments = {};
            data.assignments.forEach(a => {
                assignments[a.assignmentId] = a;
            });
            this.cache.assignments = assignments;
            this.cacheTimestamps.assignments = now;
        }

        if (data.projectAssignments) {
            const projectAssignments = {};
            data.projectAssignments.forEach(pa => {
                projectAssignments[pa.projectAssignmentId] = pa;
            });
            this.cache.projectAssignments = projectAssignments;
            this.cacheTimestamps.projectAssignments = now;
        }

        if (data.taskAssignments) {
            this.cache.taskAssignments = this.arrayToObject(data.taskAssignments);
            this.cacheTimestamps.taskAssignments = now;
        }

        if (data.reports) {
            const reportsObj = {};
            data.reports.forEach(report => {
                const mappedReport = {
                    ...report,
                    id: report.reportId || report._id,
                    status: report.status || report.estado
                };
                reportsObj[report.reportId] = mappedReport;
            });
            this.cache.reports = reportsObj;
            this.cacheTimestamps.reports = now;
            
            try {
                this.reconstructTimesheetsFromReports(data.reports, { replaceAll: true });
            } catch (e) {
                console.error('Error al reconstruir timesheets desde caché admin:', e);
            }
        }

        if (data.tarifario) {
            const tarifarios = {};
            data.tarifario.forEach(tarifario => {
                const tarifarioMapeado = {
                    id: tarifario.tarifarioId,
                    tarifarioId: tarifario.tarifarioId,
                    assignmentId: tarifario.assignmentId,
                    idAsignacion: tarifario.assignmentId,
                    assignmentType: tarifario.tipo,
                    tipo: tarifario.tipo === 'support' ? 'soporte' : 
                          tarifario.tipo === 'project' ? 'proyecto' : 'tarea',
                    consultorId: tarifario.consultorId,
                    companyId: tarifario.companyId,
                    clienteId: tarifario.companyId,
                    moduleId: tarifario.moduleId,
                    supportId: tarifario.supportId,
                    projectId: tarifario.projectId,
                    consultorNombre: tarifario.consultorNombre,
                    companyName: tarifario.companyName,
                    empresaNombre: tarifario.companyName,
                    clienteNombre: tarifario.companyName,
                    moduleName: tarifario.moduleName || '',
                    moduloNombre: tarifario.moduleName || 'Sin módulo',
                    supportName: tarifario.supportName || null,
                    projectName: tarifario.projectName || null,
                    trabajoNombre: tarifario.supportName || tarifario.projectName || 'Sin trabajo',
                    trabajoId: tarifario.supportId || tarifario.projectId,
                    costoConsultor: parseFloat(tarifario.costoConsultor || 0),
                    costoCliente: parseFloat(tarifario.costoCliente || 0),
                    margen: parseFloat(tarifario.margen || 0),
                    margenPorcentaje: parseFloat(tarifario.margenPorcentaje || 0),
                    descripcion: tarifario.descripcion || '',
                    descripcionTarea: tarifario.descripcionTarea || null,
                    needsRateReview: Boolean(tarifario.needsRateReview),
                    fechaCreacion: tarifario.fechaCreacion || tarifario.createdAt,
                    isActive: tarifario.isActive !== false,
                    updatedAt: tarifario.updatedAt
                };
                tarifarios[tarifario.assignmentId] = tarifarioMapeado;
            });
            this.cache.tarifario = tarifarios;
            this.cacheTimestamps.tarifario = now;
        }
    }

    prefillConsultorCacheFromAllData(data) {
        const now = Date.now();
        console.log('⚡ Llenando caché de Consultor con datos consolidados...');

        if (data.companies) {
            const companies = {};
            data.companies.forEach(company => {
                companies[company.id || company.companyId] = company;
            });
            this.cache.companies = companies;
            this.cacheTimestamps.companies = now;
        }

        if (data.supports) {
            const supports = {};
            data.supports.forEach(support => {
                supports[support.id || support.supportId] = support;
            });
            this.cache.supports = supports;
            this.cacheTimestamps.supports = now;
        }

        if (data.modules) {
            const modules = {};
            data.modules.forEach(module => {
                modules[module.id || module.moduleId] = module;
            });
            this.cache.modules = modules;
            this.cacheTimestamps.modules = now;
        }

        if (data.projects) {
            const projects = {};
            data.projects.forEach(project => {
                projects[project.id || project.projectId] = project;
            });
            this.cache.projects = projects;
            this.cacheTimestamps.projects = now;
        }

        if (data.reports) {
            const reportsObj = {};
            data.reports.forEach(report => {
                const mappedReport = {
                    ...report,
                    id: report.reportId || report._id,
                    status: report.status || report.estado
                };
                reportsObj[report.reportId] = mappedReport;
            });
            this.cache.reports = reportsObj;
            this.cacheTimestamps.reports = now;
            
            try {
                const consultorUserId = data.user?.userId || (JSON.parse(localStorage.getItem('arvic_user') || 'null')?.userId) || null;
                this.reconstructTimesheetsFromReports(data.reports, { replaceAll: true, scopedUserId: consultorUserId });
            } catch (e) {
                console.error('Error al reconstruir timesheets desde caché consultor:', e);
            }
        }

        if (data.assignments) {
            const assignments = {};
            data.assignments.forEach(a => {
                assignments[a.assignmentId] = a;
            });
            this.cache.assignments = assignments;
            this.cacheTimestamps.assignments = now;
        }

        if (data.projectAssignments) {
            const projectAssignments = {};
            data.projectAssignments.forEach(pa => {
                projectAssignments[pa.projectAssignmentId] = pa;
            });
            this.cache.projectAssignments = projectAssignments;
            this.cacheTimestamps.projectAssignments = now;
        }

        if (data.taskAssignments) {
            this.cache.taskAssignments = this.arrayToObject(data.taskAssignments);
            this.cacheTimestamps.taskAssignments = now;
        }
    }

    // === GESTIÓN DE USUARIOS ===
    async getUsers() {
        const now = Date.now();
        if (this.cache && this.cache.users && (now - this.cacheTimestamps.users < this.CACHE_DURATION)) {
            return this.cache.users;
        }
        try {
            const response = await fetch(`${this.API_URL}/users`, {
                method: 'GET',
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            const result = await response.json();
            
            if (result.success) {
                const users = {};
                result.data.forEach(user => {
                    users[user.userId] = user;  // ✅ Cambiar de user.id a user.userId
                });
                this.cache.users = users;
                this.cacheTimestamps.users = now;
                return users;
            }
            return {};
        } catch (error) {
            console.error('Error obteniendo usuarios:', error);
            return {};
        }
    }

    async getUser(userId) {
        try {
            const response = await fetch(`${this.API_URL}/users/${userId}`, {
                headers: this.getHeaders()
            });
            const data = await response.json();
            return data.success ? data.data : null;
        } catch (error) {
            console.error('❌ Error obteniendo usuario:', error);
            return null;
        }
    }

    async getAllUsers() {
        try {
            const response = await fetch(`${this.API_URL}/users`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': this.token ? `Bearer ${this.token}` : ''
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Error al obtener usuarios');
            }

            return data;
        } catch (error) {
            console.error('❌ Error obteniendo usuarios:', error);
            throw error;
        }
    }

    async getPasswordsForValidation() {
        try {
            const response = await fetch(`${this.API_URL}/users/passwords`, {
                method: 'GET',
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            const result = await response.json();
            
            if (result.success) {
                // Devolver array de { userId, password }
                return result.data;
            }
            
            return [];
        } catch (error) {
            console.error('❌ Error obteniendo contraseñas:', error);
            return [];
        }
    }

    async createUser(userData) {
        try {
            console.log('📤 Enviando datos de usuario:', userData);
            
            const response = await fetch(`${this.API_URL}/users`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(userData)
            });

            const data = await response.json();
            
            console.log('📥 Respuesta del servidor:', data);

            if (!response.ok) {
                throw new Error(data.message || 'Error al crear usuario');
            }

            this.invalidateCache('users');
            return {
                ...data,
                user: data.user || data.data
            };
        } catch (error) {
            console.error('❌ Error en createUser:', error);
            throw error;
        }
    }

    async updateUser(userId, updateData) {
        try {
            const response = await fetch(`${this.API_URL}/users/${userId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updateData)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Usuario actualizado:', userId);
                this.invalidateCache('users');
                return { success: true, user: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error actualizando usuario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteUser(userId) {
        try {
            // Verificar si es el administrador
            if (userId === 'admin') {
                return { success: false, message: 'No se puede eliminar el usuario administrador' };
            }

            const response = await fetch(`${this.API_URL}/users/${userId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Usuario eliminado:', userId);
                this.invalidateCache('users');
            }
            
            return result;
        } catch (error) {
            console.error('❌ Error eliminando usuario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // Método de compatibilidad
    generateUniquePassword(userId) {
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        return `cons${userId}.${randomNum}`;
    }

    // === GESTIÓN DE EMPRESAS ===
    async getCompanies() {
        const now = Date.now();
        if (this.cache && this.cache.companies && (now - this.cacheTimestamps.companies < this.CACHE_DURATION)) {
            return this.cache.companies;
        }
        try {
            const response = await fetch(`${this.API_URL}/companies`, {
                method: 'GET',
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            const result = await response.json();
            
            if (result.success) {
                const companies = {};
                result.data.forEach(company => {
                    companies[company.companyId] = company;  // ✅ YA CORRECTO
                });
                this.cache.companies = companies;
                this.cacheTimestamps.companies = now;
                return companies;
            }
            return {};
        } catch (error) {
            console.error('Error obteniendo empresas:', error);
            return {};
        }
    }

    async getCompany(companyId) {
        try {
            const companies = await this.getCompanies();
            return companies[companyId] || null;
        } catch (error) {
            console.error('❌ Error obteniendo empresa:', error);
            return null;
        }
    }

    async createCompany(companyData) {
        try {
            console.log('📤 Enviando datos de empresa:', companyData);
            const response = await fetch(`${this.API_URL}/companies`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(companyData)
            });
            const result = await response.json();

            console.log('📥 Respuesta del servidor:', result);
            
            if (result.success) {
                console.log('✅ Empresa creada:', result.data.id);
                this.invalidateCache('companies');
                return { success: true, company: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error creando empresa:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateCompany(companyId, updateData) {
        try {
            const response = await fetch(`${this.API_URL}/companies/${companyId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updateData)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('Empresa actualizada:', companyId);
                this.invalidateCache('companies');
                return { success: true, company: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('Error actualizando empresa:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteCompany(companyId) {
        try {
            const response = await fetch(`${this.API_URL}/companies/${companyId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Empresa eliminada:', companyId);
                this.invalidateCache('companies');
            }
            
            return result;
        } catch (error) {
            console.error('❌ Error eliminando empresa:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // === GESTIÓN DE PROYECTOS ===
    async getProjects() {
        const now = Date.now();
        if (this.cache && this.cache.projects && (now - this.cacheTimestamps.projects < this.CACHE_DURATION)) {
            return this.cache.projects;
        }
        try {
            const response = await fetch(`${this.API_URL}/projects`, {
                method: 'GET',
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            const result = await response.json();
            
            if (result.success) {
                const projects = {};
                result.data.forEach(project => {
                    projects[project.projectId] = project;  // ✅ YA CORRECTO
                });
                this.cache.projects = projects;
                this.cacheTimestamps.projects = now;
                return projects;
            }
            return {};
        } catch (error) {
            console.error('Error obteniendo proyectos:', error);
            return {};
        }
    }

    async getProject(projectId) {
        try {
            const projects = await this.getProjects();
            return projects[projectId] || null;
        } catch (error) {
            console.error('❌ Error obteniendo proyecto:', error);
            return null;
        }
    }

    async createProject(projectData) {
        try {
            const response = await fetch(`${this.API_URL}/projects`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(projectData)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Proyecto creado:', result.data.id);
                this.invalidateCache('projects');
                return { success: true, project: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error creando proyecto:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateProject(projectId, updateData) {
        try {
            const response = await fetch(`${this.API_URL}/projects/${projectId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updateData)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Proyecto actualizado:', projectId);
                this.invalidateCache('projects');
                return { success: true, project: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error actualizando proyecto:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteProject(projectId) {
        try {
            const response = await fetch(`${this.API_URL}/projects/${projectId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Proyecto eliminado:', projectId);
                this.invalidateCache('projects');
            }
            
            return result;
        } catch (error) {
            console.error('❌ Error eliminando proyecto:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // === GESTIÓN DE SOPORTES ===
    async getSupports() {
        const now = Date.now();
        if (this.cache && this.cache.supports && (now - this.cacheTimestamps.supports < this.CACHE_DURATION)) {
            return this.cache.supports;
        }
        try {
            const response = await fetch(`${this.API_URL}/supports`, {
                method: 'GET',
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            const result = await response.json();
            
            if (result.success) {
                const supports = {};
                result.data.forEach(support => {
                    supports[support.supportId] = support;  // ✅ YA CORRECTO
                });
                this.cache.supports = supports;
                this.cacheTimestamps.supports = now;
                return supports;
            }
            return {};
        } catch (error) {
            console.error('Error obteniendo soportes:', error);
            return {};
        }
    }

    async getSupport(supportId) {
        try {
            const supports = await this.getSupports();
            return supports[supportId] || null;
        } catch (error) {
            console.error('❌ Error obteniendo soporte:', error);
            return null;
        }
    }

    async createSupport(supportData) {
        try {
            console.log('📤 Enviando datos de soporte:', supportData);
            const response = await fetch(`${this.API_URL}/supports`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(supportData)
            });
            const result = await response.json();
            
            console.log('📥 Respuesta del servidor:', result);

            if (result.success) {
                console.log('✅ Soporte creado:', result.data.supportId);
                this.invalidateCache('supports');
                return { success: true, support: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error creando soporte:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateSupport(supportId, updateData) {
        try {
            const response = await fetch(`${this.API_URL}/supports/${supportId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updateData)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Soporte actualizado:', supportId);
                this.invalidateCache('supports');
                return { success: true, support: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error actualizando soporte:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteSupport(supportId) {
        try {
            const response = await fetch(`${this.API_URL}/supports/${supportId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Soporte eliminado:', supportId);
                this.invalidateCache('supports');
            }
            
            return result;
        } catch (error) {
            console.error('❌ Error eliminando soporte:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // === GESTIÓN DE MÓDULOS ===
    async getModules() {
        const now = Date.now();
        if (this.cache && this.cache.modules && (now - this.cacheTimestamps.modules < this.CACHE_DURATION)) {
            return this.cache.modules;
        }
        try {
            const response = await fetch(`${this.API_URL}/modules`, {
                method: 'GET',
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            const result = await response.json();
            
            if (result.success) {
                const modules = {};
                result.data.forEach(module => {
                    modules[module.moduleId] = module;  // ✅ YA CORRECTO
                });
                this.cache.modules = modules;
                this.cacheTimestamps.modules = now;
                return modules;
            }
            return {};
        } catch (error) {
            console.error('Error obteniendo módulos:', error);
            return {};
        }
    }

    async getModule(moduleId) {
        try {
            const modules = await this.getModules();
            return modules[moduleId] || null;
        } catch (error) {
            console.error('❌ Error obteniendo módulo:', error);
            return null;
        }
    }

    async createModule(moduleData) {
        try {
            console.log('📤 Enviando datos de módulo:', moduleData);  // ✅ Agrega este log
            
            const response = await fetch(`${this.API_URL}/modules`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(moduleData)
            });
            const result = await response.json();

            console.log('📥 Respuesta del servidor:', result);  // ✅ Agrega este log
            
            if (result.success) {
                console.log('✅ Módulo creado:', result.data.moduleId);  // ✅ Cambia de .id a .moduleId
                this.invalidateCache('modules');
                return { success: true, module: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error creando módulo:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateModule(moduleId, updateData) {
        try {
            const response = await fetch(`${this.API_URL}/modules/${moduleId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updateData)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Módulo actualizado:', moduleId);
                this.invalidateCache('modules');
                return { success: true, module: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error actualizando módulo:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteModule(moduleId) {
        try {
            const response = await fetch(`${this.API_URL}/modules/${moduleId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Módulo eliminado:', moduleId);
                this.invalidateCache('modules');
            }
            
            return result;
        } catch (error) {
            console.error('❌ Error eliminando módulo:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // === GESTIÓN DE ASIGNACIONES DE SOPORTE ===
    async getAssignments() {
        const now = Date.now();
        if (this.cache && this.cache.assignments && (now - this.cacheTimestamps.assignments < this.CACHE_DURATION)) {
            return this.cache.assignments;
        }
        try {
            const response = await fetch(`${this.API_URL}/assignments`, {
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            const data = await response.json();
            
            if (data.success) {
                // ✅ CORRECCIÓN: Usar assignmentId en lugar de id
                const assignments = {};
                data.data.forEach(assignment => {
                    assignments[assignment.assignmentId] = assignment;  // ✅ CAMBIO AQUÍ
                });
                this.cache.assignments = assignments;
                this.cacheTimestamps.assignments = now;
                return assignments;
            }
            return {};
        } catch (error) {
            console.error('❌ Error obteniendo asignaciones:', error);
            return {};
        }
    }

    async getAssignment(assignmentId) {
        try {
            const assignments = await this.getAssignments();
            return assignments[assignmentId] || null;
        } catch (error) {
            console.error('❌ Error obteniendo asignación:', error);
            return null;
        }
    }

    async createAssignment(assignmentData) {
        try {
            console.log('📤 Enviando datos de asignación:', assignmentData);
            
            const response = await fetch(`${this.API_URL}/assignments`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(assignmentData)
            });
            const result = await response.json();

            console.log('📥 Respuesta del servidor:', result);
            
            if (result.success) {
                console.log('✅ Asignación creada:', result.data.assignmentId);
                return { success: true, assignment: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error creando asignación:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateAssignment(assignmentId, updates) {
        try {
            const response = await fetch(`${this.API_URL}/assignments/${assignmentId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updates)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Asignación actualizada:', assignmentId);
                return { success: true, assignment: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error actualizando asignación:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteAssignment(assignmentId) {
        try {
            const response = await fetch(`${this.API_URL}/assignments/${assignmentId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Asignación eliminada:', assignmentId);
            }
            
            return result;
        } catch (error) {
            console.error('❌ Error eliminando asignación:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // Métodos auxiliares para asignaciones
    async getUserAssignments(userId) {
        try {
            console.log('🔍 getUserAssignments llamado con userId:', userId);
            
            const assignments = await this.getAssignments();
            console.log('📦 getAssignments() retornó:', assignments);
            console.log('📦 Tipo de assignments:', Array.isArray(assignments) ? 'Array' : 'Objeto');
            
            const assignmentsArray = Array.isArray(assignments) 
                ? assignments 
                : Object.values(assignments || {});
            
            console.log('📦 assignmentsArray length:', assignmentsArray.length);
            console.log('📦 Primeras 3 asignaciones:', assignmentsArray.slice(0, 3));
            
            const filtered = assignmentsArray.filter(a => {
                const assignmentUserId = a.consultorId || a.userId;
                const matches = assignmentUserId === userId && a.isActive !== false;
                
                if (matches) {
                    console.log('✅ Match encontrado:', a);
                }
                
                return matches;
            });
            
            console.log('📊 Asignaciones filtradas para', userId, ':', filtered.length);
            
            return filtered;
        } catch (error) {
            console.error('❌ Error obteniendo asignaciones del usuario:', error);
            return [];
        }
    }

    async deleteAssignmentsByUser(userId) {
        try {
            const assignments = await this.getAssignments();
            const userAssignments = Object.values(assignments).filter(a => a.consultorId === userId);
            
            for (const assignment of userAssignments) {
                await this.deleteAssignment(assignment.id);
            }
            
            return { success: true, message: 'Asignaciones del usuario eliminadas' };
        } catch (error) {
            console.error('❌ Error eliminando asignaciones del usuario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteAssignmentsByCompany(companyId) {
        try {
            const assignments = await this.getAssignments();
            const companyAssignments = Object.values(assignments).filter(a => a.companyId === companyId);
            
            for (const assignment of companyAssignments) {
                await this.deleteAssignment(assignment.id);
            }
            
            return { success: true, message: 'Asignaciones de la empresa eliminadas' };
        } catch (error) {
            console.error('❌ Error eliminando asignaciones de la empresa:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteAssignmentsByProject(projectId) {
        try {
            const assignments = await this.getAssignments();
            const projectAssignments = Object.values(assignments).filter(a => a.projectId === projectId);
            
            for (const assignment of projectAssignments) {
                await this.deleteAssignment(assignment.id);
            }
            
            return { success: true, message: 'Asignaciones del proyecto eliminadas' };
        } catch (error) {
            console.error('❌ Error eliminando asignaciones del proyecto:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // === GESTIÓN DE ASIGNACIONES DE PROYECTO ===
    async getProjectAssignments() {
        const now = Date.now();
        if (this.cache && this.cache.projectAssignments && (now - this.cacheTimestamps.projectAssignments < this.CACHE_DURATION)) {
            return this.cache.projectAssignments;
        }
        try {
            const response = await fetch(`${this.API_URL}/projectAssignments`, {  // ✅ No /assignments/projects
                method: 'GET',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                const projectAssignments = {};
                result.data.forEach(pa => {
                    projectAssignments[pa.projectAssignmentId] = pa;  // ✅ Usar projectAssignmentId
                });
                this.cache.projectAssignments = projectAssignments;
                this.cacheTimestamps.projectAssignments = now;
                return projectAssignments;
            }
            return {};
        } catch (error) {
            console.error('Error obteniendo asignaciones de proyecto:', error);
            return {};
        }
    }

    async getProjectAssignment(assignmentId) {
        try {
            const assignments = await this.getProjectAssignments();
            return assignments[assignmentId] || null;
        } catch (error) {
            console.error('❌ Error obteniendo asignación de proyecto:', error);
            return null;
        }
    }

    async createProjectAssignment(assignmentData) {
        try {
            console.log('📤 Enviando datos de asignación de proyecto:', assignmentData);
            
            const response = await fetch(`${this.API_URL}/projectAssignments`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(assignmentData)
            });
            const result = await response.json();

            console.log('📥 Respuesta del servidor:', result);
            
            if (result.success) {
                console.log('✅ Asignación de proyecto creada:', result.data.projectAssignmentId);
                return { success: true, projectAssignment: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error creando asignación de proyecto:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateProjectAssignment(assignmentId, updates) {
        try {
            const response = await fetch(`${this.API_URL}/assignments/projects/${assignmentId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updates)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Asignación de proyecto actualizada:', assignmentId);
                return { success: true, assignment: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error actualizando asignación de proyecto:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteProjectAssignment(assignmentId) {
        try {
            const response = await fetch(`${this.API_URL}/projectAssignments/${assignmentId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('Asignación de proyecto eliminada:', assignmentId);
            }
            
            return result;
        } catch (error) {
            console.error('Error eliminando asignación de proyecto:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async getUserProjectAssignments(consultorId) {
        try {
            const assignments = await this.getProjectAssignments();
            return Object.values(assignments).filter(a => 
                a.consultorId === consultorId && a.isActive
            );
        } catch (error) {
            console.error('Error obteniendo asignaciones de proyecto del usuario:', error);
            return [];
        }
    }

    // === GESTIÓN DE ASIGNACIONES DE TAREAS ===
    async getTaskAssignments() {
        const now = Date.now();
        if (this.cache && this.cache.taskAssignments && (now - this.cacheTimestamps.taskAssignments < this.CACHE_DURATION)) {
            return this.cache.taskAssignments;
        }
        try {
            const response = await fetch(`${this.API_URL}/taskAssignments`, {
                headers: this.getHeaders()
            });
            const data = await response.json();
            
            if (data.success) {
                const mapped = this.arrayToObject(data.data);
                this.cache.taskAssignments = mapped;
                this.cacheTimestamps.taskAssignments = now;
                return mapped;
            }
            return {};
        } catch (error) {
            console.error('❌ Error obteniendo task assignments:', error);
            return {};
        }
    }

    async getTaskAssignment(taskAssignmentId) {
        try {
            const url = `${this.API_URL}/taskAssignments/${taskAssignmentId}`;

            console.log('GET', url);

            const response = await fetch(url, { headers: this.getHeaders() });

            if (!response.ok) {
                console.error('HTTP Error:', response.status);
                return null;
            }
            const data = await response.json();
            
            return data.success ? data.data : null;
        } catch (error) {
            console.error('Error obteniendo task assignment:', error);
            return null;
        }
    }

    async getTaskAssignmentsBySupport(supportId) {
        try {
            const response = await fetch(`${this.API_URL}/assignments/tasks/by-support/${supportId}`, {
                headers: this.getHeaders()
            });
            const data = await response.json();
            return data.success ? data.data : [];
        } catch (error) {
            console.error('❌ Error obteniendo tareas por soporte:', error);
            return [];
        }
    }

    async getTaskAssignmentsByConsultor(consultorId) {
        try {
            const tasks = await this.getTaskAssignments();
            return Object.values(tasks).filter(task => 
                task.consultorId === consultorId && task.isActive
            );
        } catch (error) {
            console.error('❌ Error obteniendo tareas por consultor:', error);
            return [];
        }
    }

    async getTaskAssignmentsByCompany(companyId) {
        try {
            const tasks = await this.getTaskAssignments();
            return Object.values(tasks).filter(task => 
                task.companyId === companyId && task.isActive
            );
        } catch (error) {
            console.error('❌ Error obteniendo tareas por cliente:', error);
            return [];
        }
    }

    async createTaskAssignment(assignmentData) {
        try {
            console.log('Enviando datos de asignación de tarea:', assignmentData);
            
            const response = await fetch(`${this.API_URL}/taskAssignments`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(assignmentData)
            });
            const result = await response.json();

            console.log('Respuesta del servidor:', result);
            
            if (result.success) {
                console.log('Asignación de tarea creada:', result.data.taskAssignmentId);
                return { success: true, taskAssignment: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('Error creando asignación de tarea:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateTaskAssignment(taskAssignmentId, updates) {
        try {
            const response = await fetch(`${this.API_URL}/taskAssignments/${taskAssignmentId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updates)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('Task assignment actualizada:', updates);
                return { success: true, data: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('Error actualizando task assignment:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteTaskAssignment(taskAssignmentId) {
        try {
            const response = await fetch(`${this.API_URL}/taskAssignments/${taskAssignmentId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('Task assignment eliminada:', taskAssignmentId);
            }
            
            return result;
        } catch (error) {
            console.error('Error eliminando task assignment:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

        // === GESTIÓN DE REPORTES ===
    async getReports() {
        const now = Date.now();
        if (this.cache && this.cache.reports && (now - this.cacheTimestamps.reports < this.CACHE_DURATION)) {
            return this.cache.reports;
        }
        try {
            const response = await fetch(`${this.API_URL}/reports`, {
                method: 'GET', 
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                const reportsObj = {};
                result.data.forEach(report => {
                    // ⭐ MAPPER: Agregar campo "id" que apunte a reportId
                    const mappedReport = {
                        ...report,
                        id: report.reportId || report._id,
                        status: report.status || report.estado
                    };
                    reportsObj[report.reportId] = mappedReport;
                });
                
                try {
                    this.reconstructTimesheetsFromReports(result.data, { replaceAll: true });
                } catch (e) {
                    console.error('Error reconstructing timesheets in getReports:', e);
                }
                
                this.cache.reports = reportsObj;
                this.cacheTimestamps.reports = now;
                return reportsObj;
            }
            
            return {};
        } catch (error) {
            console.error('❌ Error obteniendo reportes:', error);
            return {};
        }
    }

    async getReportsByUser(userId) {
        try {
            const response = await fetch(`${this.API_URL}/reports?userId=${userId}`, {
                headers: this.getHeaders()
            });
            const data = await response.json();
            if (data.success && Array.isArray(data.data)) {
                try {
                    this.reconstructTimesheetsFromReports(data.data, { replaceAll: true, scopedUserId: userId });
                } catch (e) {
                    console.error('Error reconstructing timesheets in getReportsByUser:', e);
                }
                return data.data;
            }
            return [];
        } catch (error) {
            console.error('❌ Error obteniendo reportes del usuario:', error);
            return [];
        }
    }

    async getReportsByAssignment(assignmentId) {
        try {
            const reports = await this.getReports();
            return Object.values(reports).filter(r => r.assignmentId === assignmentId);
        } catch (error) {
            console.error('❌ Error obteniendo reportes por asignación:', error);
            return [];
        }
    }

    async getRejectedReports(userId) {
        try {
            const reports = await this.getReportsByUser(userId);
            return reports.filter(r => r.estado === 'Rechazado' && !r.isResubmitted);
        } catch (error) {
            console.error('❌ Error obteniendo reportes rechazados:', error);
            return [];
        }
    }

    async getResubmittedReports(userId) {
        try {
            const reports = await this.getReportsByUser(userId);
            return reports.filter(r => r.isResubmitted);
        } catch (error) {
            console.error('❌ Error obteniendo reportes reenviados:', error);
            return [];
        }
    }

    async createReport(reportData) {
        const isDraftId = String(reportData?.reportId || '').startsWith('rep_draft_');
        const dedupKey = isDraftId
            ? `POST:report:draft:${reportData.reportId}`
            : `POST:report:${reportData?.userId || ''}:${reportData?.assignmentId || ''}:${reportData?.rowId || ''}:${String(reportData?.date || reportData?.reportDate || '').split('T')[0]}:${reportData?.hours || 0}:${reportData?.status || ''}:${String(reportData?.description || '').slice(0, 60)}`;

        return this._runDedupedRequest(dedupKey, async () => {
            try {
                console.log('📤 Enviando datos de reporte:', reportData);
                
                const response = await fetch(`${this.API_URL}/reports`, {
                    method: 'POST',
                    headers: this.getHeaders(),
                    body: JSON.stringify(reportData)
                });
                const result = await response.json();

                console.log('📥 Respuesta del servidor:', result);
                
                if (result.success) {
                    console.log('✅ Reporte creado:', result.data.reportId);
                    if (typeof this.invalidateCache === 'function') this.invalidateCache('reports');
                    return { success: true, report: result.data };
                }
                
                return { success: false, message: result.message };
            } catch (error) {
                console.error('❌ Error creando reporte:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    async updateReport(reportId, updates) {
        const dedupKey = `PUT:report:${reportId}:${updates?.status || ''}:${updates?.hours ?? ''}`;
        return this._runDedupedRequest(dedupKey, async () => {
            try {
                console.log('📝 Actualizando reporte:', reportId, updates);
                
                const response = await fetch(`${this.API_URL}/reports/${reportId}`, {
                    method: 'PUT',
                    headers: this.getHeaders(),
                    body: JSON.stringify(updates)
                });
                const result = await response.json();

                if (result.success) {
                    console.log('✅ Reporte actualizado');
                    if (typeof this.invalidateCache === 'function') this.invalidateCache('reports');
                    return { success: true, report: result.data };
                }
                
                return { success: false, message: result.message };
            } catch (error) {
                console.error('❌ Error actualizando reporte:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    async massUpdateReports(reportIds, status, feedback = undefined, timesheetId = undefined, preApprovalNote = undefined) {
        const sortedIds = Array.isArray(reportIds) ? [...reportIds].sort().join(',') : '';
        const dedupKey = `PUT:reports:mass:${status || ''}:${sortedIds}`;
        return this._runDedupedRequest(dedupKey, async () => {
            try {
                const payload = { reportIds, status };
                if (feedback !== undefined) payload.feedback = feedback;
                if (timesheetId) payload.timesheetId = timesheetId;
                if (preApprovalNote !== undefined) payload.preApprovalNote = preApprovalNote;

                const response = await fetch(`${this.API_URL}/reports/mass-update`, {
                    method: 'PUT',
                    headers: this.getHeaders(),
                    body: JSON.stringify(payload)
                });
                const result = await response.json();

                if (result.success) {
                    if (typeof this.invalidateCache === 'function') this.invalidateCache('reports');
                    return { success: true, modifiedCount: result.modifiedCount, message: result.message };
                }

                return { success: false, message: result.message || 'Error en actualización masiva' };
            } catch (error) {
                console.error('❌ Error en massUpdateReports:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    // === PERMISOS SEMANALES (FIN DE SEMANA / ENVÍO EXTEMPORÁNEO) Y HORAS EXTRAS ===
    async getTimesheetPermissions(params = {}) {
        try {
            const q = new URLSearchParams();
            if (params.userId) q.set('userId', params.userId);
            if (params.weekStart) q.set('weekStart', params.weekStart);
            if (params.companyId && params.companyId !== 'all') q.set('companyId', params.companyId);
            if (params.onlyPendingRequests) q.set('onlyPendingRequests', 'true');
            const qs = q.toString();
            const res = await fetch(`${this.API_URL}/timesheet-permissions${qs ? '?' + qs : ''}`, {
                headers: this.getHeaders()
            });
            return await res.json();
        } catch (error) {
            console.error('❌ Error obteniendo permisos de timesheet:', error);
            return { success: false, data: [], message: 'Error de conexión' };
        }
    }

    async requestTimesheetPermission(weekStart, requestType, reason = '') {
        return this._runDedupedRequest(`POST:ts-perm-req:${weekStart}:${requestType}`, async () => {
            try {
                const res = await fetch(`${this.API_URL}/timesheet-permissions/request`, {
                    method: 'POST',
                    headers: this.getHeaders(),
                    body: JSON.stringify({ weekStart, requestType, reason })
                });
                return await res.json();
            } catch (error) {
                console.error('❌ Error solicitando permiso:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    async grantTimesheetPermission(payload) {
        return this._runDedupedRequest(`PUT:ts-perm-grant:${payload?.userId || ''}:${payload?.weekStart || ''}`, async () => {
            try {
                const res = await fetch(`${this.API_URL}/timesheet-permissions/grant`, {
                    method: 'PUT',
                    headers: this.getHeaders(),
                    body: JSON.stringify(payload)
                });
                return await res.json();
            } catch (error) {
                console.error('❌ Error otorgando permiso:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    async grantTimesheetPermissionsBulk(payload) {
        const uKey = Array.isArray(payload?.userIds) ? [...payload.userIds].sort().join(',') : '';
        return this._runDedupedRequest(`PUT:ts-perm-bulk:${payload?.weekStart || ''}:${uKey}`, async () => {
            try {
                const res = await fetch(`${this.API_URL}/timesheet-permissions/grant-bulk`, {
                    method: 'PUT',
                    headers: this.getHeaders(),
                    body: JSON.stringify(payload)
                });
                return await res.json();
            } catch (error) {
                console.error('❌ Error otorgando permisos en lote:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    async getPendingConsultorsForWeek(weekStart = '', companyId = '') {
        try {
            const q = new URLSearchParams();
            if (weekStart) q.set('weekStart', weekStart);
            if (companyId && companyId !== 'all') q.set('companyId', companyId);
            const qs = q.toString();
            const res = await fetch(`${this.API_URL}/timesheet-permissions/pending-consultors${qs ? '?' + qs : ''}`, {
                headers: this.getHeaders()
            });
            return await res.json();
        } catch (error) {
            console.error('❌ Error consultando consultores pendientes:', error);
            return { success: false, pending: [], submitted: [], message: 'Error de conexión' };
        }
    }

    async resolveOvertimeDecision(reportIds, decision, note = '', expandMaxHours = false, timesheetId = undefined) {
        const sortedIds = Array.isArray(reportIds) ? [...reportIds].sort().join(',') : '';
        return this._runDedupedRequest(`PUT:overtime-decision:${decision}:${sortedIds}`, async () => {
            try {
                const payload = { reportIds, decision, note, expandMaxHours };
                if (timesheetId) payload.timesheetId = timesheetId;
                const res = await fetch(`${this.API_URL}/reports/overtime-decision`, {
                    method: 'PUT',
                    headers: this.getHeaders(),
                    body: JSON.stringify(payload)
                });
                const result = await res.json();
                if (result.success && this.cache && this.cache.reports) {
                    reportIds.forEach(id => {
                        if (this.cache.reports[id]) {
                            this.cache.reports[id].overtimeStatus = decision;
                            this.cache.reports[id].overtimeNote = note;
                            if (decision === 'Rechazada') this.cache.reports[id].status = 'Rechazado';
                        }
                    });
                }
                return result;
            } catch (error) {
                console.error('❌ Error resolviendo horas extras:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    async saveOvertimeOperationalNote(reportIds, note = '', timesheetId = undefined) {
        const sortedIds = Array.isArray(reportIds) ? [...reportIds].sort().join(',') : '';
        return this._runDedupedRequest(`PUT:overtime-note:${sortedIds}`, async () => {
            try {
                const payload = { reportIds, note };
                if (timesheetId) payload.timesheetId = timesheetId;
                const res = await fetch(`${this.API_URL}/reports/overtime-note`, {
                    method: 'PUT',
                    headers: this.getHeaders(),
                    body: JSON.stringify(payload)
                });
                return await res.json();
            } catch (error) {
                console.error('❌ Error guardando nota operativa de horas extras:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    async resubmitReport(reportId, updateData = {}) {
        try {
            const updates = {
                ...updateData,
                estado: 'Pendiente',
                isResubmitted: true,
                resubmittedAt: new Date().toISOString()
            };
            
            return await this.updateReport(reportId, updates);
        } catch (error) {
            console.error('❌ Error reenviando reporte:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteReport(reportId) {
        return this._runDedupedRequest(`DELETE:report:${reportId}`, async () => {
            try {
                console.log('🗑️ Eliminando reporte:', reportId);
                
                const response = await fetch(`${this.API_URL}/reports/${reportId}`, {
                    method: 'DELETE',
                    headers: this.getHeaders()
                });
                const result = await response.json();

                if (result.success) {
                    console.log('✅ Reporte eliminado');
                    this.invalidateCache('reports');
                    return { success: true };
                }
                
                return { success: false, message: result.message };
            } catch (error) {
                console.error('❌ Error eliminando reporte:', error);
                return { success: false, message: 'Error de conexión' };
            }
        });
    }

    async canUserCreateReport(userId) {
        try {
            const user = await this.getUser(userId);
            return user && user.isActive;
        } catch (error) {
            console.error('❌ Error validando usuario:', error);
            return false;
        }
    }

    async getUserReportStats(userId) {
        try {
            const reports = await this.getReportsByUser(userId);
            
            return {
                total: reports.length,
                pendientes: reports.filter(r => r.estado === 'Pendiente').length,
                aprobados: reports.filter(r => r.estado === 'Aprobado').length,
                rechazados: reports.filter(r => r.estado === 'Rechazado').length,
                reenviados: reports.filter(r => r.isResubmitted).length
            };
        } catch (error) {
            console.error('❌ Error obteniendo estadísticas de reportes:', error);
            return {
                total: 0,
                pendientes: 0,
                aprobados: 0,
                rechazados: 0,
                reenviados: 0
            };
        }
    }

        // === GESTIÓN DE REPORTES EXCEL GENERADOS (PERSISTENCIA EN MONGODB) ===
    /**
     * Obtener reportes generados
     * @returns {Object} Historial de reportes generados
     */
    async getGeneratedReports() {
        try {
            const response = await fetch(`${this.API_URL}/generatedReports`, {
                headers: this.getHeaders()
            });
            const data = await response.json();
            if (data.success) {
                const reportsObj = {};
                data.data.forEach(report => {
                    reportsObj[report.reportId] = {
                        ...report,
                        id: report.reportId || report._id
                    };
                });
                return reportsObj;
            }
            return {};
        } catch (e) {
            console.error('❌ Error leyendo reportes generados de MongoDB:', e);
            return {};
        }
    }

    /**
     * Guardar reporte generado
     * @returns {Object} Resultado de la operación
     */
    async saveGeneratedReport(reportData) {
        try {
            const reportId = `excel_${Date.now()}`;
            const payload = {
                reportId: reportId,
                fileName: reportData.fileName,
                reportType: reportData.reportType,
                generatedBy: reportData.generatedBy || window.AuthSys?.getCurrentUser()?.name || 'Administrador',
                dateRange: reportData.dateRange,
                recordCount: reportData.recordCount || 0,
                totalHours: reportData.totalHours || 0,
                totalAmount: reportData.totalAmount || 0,
                downloadCount: 0
            };
            
            const response = await fetch(`${this.API_URL}/generatedReports`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            
            if (data.success) {
                console.log('✅ Reporte guardado en MongoDB:', reportId);
                return { 
                    success: true, 
                    report: {
                        ...data.data,
                        id: data.data.reportId || data.data._id
                    } 
                };
            }
            return { success: false, message: data.message };
        } catch (e) {
            console.error('❌ Error guardando reporte generado en MongoDB:', e);
            return { success: false, message: 'Error de conexión' };
        }
    }

    /**
     * Incrementar contador de descargas
     * @returns {Object} Resultado de la operación
     */
    async incrementDownloadCount(reportId) {
        try {
            const response = await fetch(`${this.API_URL}/generatedReports/${reportId}`, {
                method: 'PUT',
                headers: this.getHeaders()
            });
            const data = await response.json();
            return data.success ? { success: true } : { success: false, message: data.message };
        } catch (e) {
            console.error('❌ Error incrementando descargas en MongoDB:', e);
            return { success: false, message: 'Error de conexión' };
        }
    }

    /**
     * Eliminar reporte generado
     * @returns {Object} Resultado de la operación
     */
    async deleteGeneratedReport(reportId) {
        try {
            const response = await fetch(`${this.API_URL}/generatedReports/${reportId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const data = await response.json();
            
            if (data.success) {
                console.log('✅ Reporte eliminado de MongoDB:', reportId);
                return { success: true, message: 'Reporte eliminado del historial' };
            }
            return { success: false, message: data.message };
        } catch (e) {
            console.error('❌ Error eliminando reporte de MongoDB:', e);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // === GESTIÓN DE TARIFARIO ===
async getTarifarios() {
    const now = Date.now();
    if (this.cache && this.cache.tarifario && (now - this.cacheTimestamps.tarifario < this.CACHE_DURATION)) {
        return this.cache.tarifario;
    }
    try {
        const response = await fetch(`${this.API_URL}/tarifario`, {
            method: 'GET',
            headers: this.getHeaders()
        });
        const result = await response.json();
        
        if (result.success) {
            const tarifarios = {};
            result.data.forEach(tarifario => {
                // ✅ MAPPER CORREGIDO: MongoDB → Formato frontend
                const tarifarioMapeado = {
                    // IDs principales
                    id: tarifario.tarifarioId,
                    tarifarioId: tarifario.tarifarioId,
                    assignmentId: tarifario.assignmentId,  // ✅ MANTENER assignmentId
                    idAsignacion: tarifario.assignmentId,  // ✅ Alias para compatibilidad
                    
                    // ✅ CRÍTICO: Mapear assignmentType
                    assignmentType: tarifario.tipo,  // 'support', 'project', 'task'
                    tipo: tarifario.tipo === 'support' ? 'soporte' : 
                          tarifario.tipo === 'project' ? 'proyecto' : 'tarea',
                    
                    // IDs de entidades relacionadas
                    consultorId: tarifario.consultorId,
                    companyId: tarifario.companyId,
                    clienteId: tarifario.companyId,
                    moduleId: tarifario.moduleId,
                    supportId: tarifario.supportId,
                    projectId: tarifario.projectId,
                    
                    // ✅ Nombres mapeados correctamente (preservando nombres originales + alias)
                    consultorNombre: tarifario.consultorNombre,
                    companyName: tarifario.companyName,
                    empresaNombre: tarifario.companyName,
                    clienteNombre: tarifario.companyName,
                    moduleName: tarifario.moduleName || '',
                    moduloNombre: tarifario.moduleName || 'Sin módulo',
                    supportName: tarifario.supportName || null,
                    projectName: tarifario.projectName || null,
                    
                    // ✅ Trabajo: Combinar soporte o proyecto
                    trabajoNombre: tarifario.supportName || tarifario.projectName || 'Sin trabajo',
                    trabajoId: tarifario.supportId || tarifario.projectId,
                    
                    // Costos y margen
                    costoConsultor: parseFloat(tarifario.costoConsultor || 0),
                    costoCliente: parseFloat(tarifario.costoCliente || 0),
                    margen: parseFloat(tarifario.margen || 0),
                    margenPorcentaje: parseFloat(tarifario.margenPorcentaje || 0),
                    
                    // Campos adicionales
                    descripcion: tarifario.descripcion || '',
                    descripcionTarea: tarifario.descripcionTarea || null,
                    needsRateReview: Boolean(tarifario.needsRateReview),
                    fechaCreacion: tarifario.fechaCreacion || tarifario.createdAt,
                    isActive: tarifario.isActive !== false,
                    updatedAt: tarifario.updatedAt
                };
                
                tarifarios[tarifario.assignmentId] = tarifarioMapeado;
            });
            
            console.log('✅ Tarifarios mapeados:', Object.keys(tarifarios).length, 'entradas');
            
            this.cache.tarifario = tarifarios;
            this.cacheTimestamps.tarifario = now;
            return tarifarios;
        }
        return {};
    } catch (error) {
        console.error('Error obteniendo tarifarios:', error);
        return {};
    }
}

// ✅ Alias para compatibilidad
async getTarifario() {
    return await this.getTarifarios();
}

    async getTarifaByAssignment(assignmentId) {
        try {
            const tarifario = await this.getTarifario();
            return Object.values(tarifario).find(t => t.assignmentId === assignmentId) || null;
        } catch (error) {
            console.error('❌ Error obteniendo tarifa por asignación:', error);
            return null;
        }
    }

    async getTarifasByConsultor(consultorId) {
        try {
            const tarifario = await this.getTarifario();
            return Object.values(tarifario).filter(t => t.consultorId === consultorId);
        } catch (error) {
            console.error('❌ Error obteniendo tarifas por consultor:', error);
            return [];
        }
    }

    async createTarifaEntry(tarifaData) {
        try {
            const response = await fetch(`${this.API_URL}/tarifario`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(tarifaData)
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Entrada de tarifario creada:', result.data.id);
                return { success: true, tarifa: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error creando entrada de tarifario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateTarifaEntry(tarifaId, updates) {
        try {
            const response = await fetch(`${this.API_URL}/tarifario/${tarifaId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updates)
            });
            const result = await response.json();
            
            if (result.success) {
                this.invalidateCache('tarifario');
                console.log('Entrada de tarifario actualizada:', tarifaId);
                return { success: true, tarifa: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error actualizando entrada de tarifario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateAssignmentTarifas(assignmentId, tarifas) {
        try {
            const tarifa = await this.getTarifaByAssignment(assignmentId);
            
            if (tarifa) {
                return await this.updateTarifaEntry(tarifa.id, tarifas);
            } else {
                // Crear nueva entrada si no existe
                const assignment = await this.getAssignment(assignmentId);
                if (!assignment) {
                    return { success: false, message: 'Asignación no encontrada' };
                }
                
                const tarifaData = {
                    assignmentId: assignmentId,
                    consultorId: assignment.consultorId,
                    companyId: assignment.companyId,
                    ...tarifas
                };
                
                return await this.createTarifaEntry(tarifaData);
            }
        } catch (error) {
            console.error('❌ Error actualizando tarifas de asignación:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async configurarTarifasAsignacion(assignmentId, tarifas) {
        return await this.updateAssignmentTarifas(assignmentId, tarifas);
    }

    async deleteTarifaEntry(tarifaId) {
        try {
            const response = await fetch(`${this.API_URL}/tarifario/${tarifaId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Entrada de tarifario eliminada:', tarifaId);
            }
            
            return result;
        } catch (error) {
            console.error('❌ Error eliminando entrada de tarifario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async getConsultoresResumen() {
        try {
            const [users, tarifario] = await Promise.all([
                this.getUsers(),
                this.getTarifario()
            ]);
            
            const consultores = Object.values(users).filter(u => u.role === 'consultor' && u.isActive);
            const tarifasArray = Object.values(tarifario);
            
            return consultores.map(consultor => {
                const tarifasConsultor = tarifasArray.filter(t => t.consultorId === consultor.id);
                return {
                    ...consultor,
                    totalAsignaciones: tarifasConsultor.length,
                    tarifas: tarifasConsultor
                };
            });
        } catch (error) {
            console.error('❌ Error obteniendo resumen de consultores:', error);
            return [];
        }
    }

    // === ESTADÍSTICAS ===
    async getStats() {
        try {
            const [users, companies, projects, assignments, reports] = await Promise.all([
                this.getUsers(),
                this.getCompanies(),
                this.getProjects(),
                this.getAssignments(),
                this.getReports()
            ]);

            return {
                totalUsers: Object.keys(users).length,
                activeUsers: Object.values(users).filter(u => u.isActive).length,
                totalCompanies: Object.keys(companies).length,
                totalProjects: Object.keys(projects).length,
                totalAssignments: Object.keys(assignments).length,
                activeAssignments: Object.values(assignments).filter(a => a.isActive).length,
                totalReports: Object.keys(reports).length,
                pendingReports: Object.values(reports).filter(r => r.estado === 'Pendiente').length,
                approvedReports: Object.values(reports).filter(r => r.estado === 'Aprobado').length,
                rejectedReports: Object.values(reports).filter(r => r.estado === 'Rechazado').length
            };
        } catch (error) {
            console.error('❌ Error obteniendo estadísticas:', error);
            return {
                totalUsers: 0,
                activeUsers: 0,
                totalCompanies: 0,
                totalProjects: 0,
                totalAssignments: 0,
                activeAssignments: 0,
                totalReports: 0,
                pendingReports: 0,
                approvedReports: 0,
                rejectedReports: 0
            };
        }
    }

    // === MÉTODOS DE COMPATIBILIDAD CON LOCALSTORAGE ===
    // Estos métodos mantienen compatibilidad con código que usaba localStorage
    setData(key, data) {
        console.warn('⚠️ setData() es solo para compatibilidad. Los datos se guardan en MongoDB automáticamente.');
        return true;
    }

    getData(key) {
        console.warn('⚠️ getData() es solo para compatibilidad. Usa los métodos async específicos.');
        return null;
    }

    deleteData(key) {
        console.warn('⚠️ deleteData() es solo para compatibilidad. Usa los métodos async específicos.');
        return true;
    }

    // === UTILIDADES ===
    generateId(type = 'general') {
        console.warn('⚠️ generateId() no es necesario. MongoDB genera IDs automáticamente.');
        return Date.now().toString();
    }

    async exportData() {
        try {
            const [users, companies, projects, supports, modules, assignments, projectAssignments, taskAssignments, reports, tarifario] = await Promise.all([
                this.getUsers(),
                this.getCompanies(),
                this.getProjects(),
                this.getSupports(),
                this.getModules(),
                this.getAssignments(),
                this.getProjectAssignments(),
                this.getTaskAssignments(),
                this.getReports(),
                this.getTarifario()
            ]);

            const exportData = {
                version: '2.0-MongoDB',
                exportDate: new Date().toISOString(),
                data: {
                    users,
                    companies,
                    projects,
                    supports,
                    modules,
                    assignments,
                    projectAssignments,
                    taskAssignments,
                    reports,
                    tarifario
                }
            };

            console.log('✅ Datos exportados desde MongoDB');
            return exportData;
        } catch (error) {
            console.error('❌ Error exportando datos:', error);
            return null;
        }
    }

    async clearAllData() {
        console.error('⚠️ clearAllData() deshabilitado para seguridad. Usa el panel de administración de MongoDB.');
        return { success: false, message: 'Operación no permitida desde el cliente' };
    }

    async resetToDefaults() {
        console.error('⚠️ resetToDefaults() deshabilitado. Usa el backend para reiniciar datos.');
        return { success: false, message: 'Operación no permitida desde el cliente' };
    }

    async createTarifario(tarifarioData) {
        try {
            console.log('📤 Enviando datos de tarifario:', tarifarioData);
            
            const response = await fetch(`${this.API_URL}/tarifario`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(tarifarioData)
            });
            const result = await response.json();

            console.log('📥 Respuesta del servidor:', result);
            
            if (result.success) {
                console.log('✅ Tarifario creado:', result.data.tarifarioId);
                return { success: true, tarifario: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error creando tarifario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateTarifario(tarifarioId, updates) {
        try {
            console.log('📝 Actualizando tarifario:', tarifarioId, updates);
            
            const response = await fetch(`${this.API_URL}/tarifario/${tarifarioId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updates)
            });
            const result = await response.json();

            if (result.success) {
                console.log('✅ Tarifario actualizado');
                return { success: true, tarifario: result.data };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error actualizando tarifario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteTarifario(tarifarioId) {
        try {
            console.log('🗑️ Eliminando tarifario:', tarifarioId);
            
            const response = await fetch(`${this.API_URL}/tarifario/${tarifarioId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();

            if (result.success) {
                console.log('✅ Tarifario eliminado');
                return { success: true };
            }
            
            return { success: false, message: result.message };
        } catch (error) {
            console.error('❌ Error eliminando tarifario:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // === GESTIÓN DE NOTIFICACIONES ===
    async getNotifications(userId) {
        try {
            const response = await fetch(`${this.API_URL}/notifications/user/${userId}`, {
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result.success ? result.data : [];
        } catch (error) {
            console.error('❌ Error obteniendo notificaciones:', error);
            return [];
        }
    }

    async getUnreadNotificationCount(userId) {
        const token = this.token || localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        if (!token || window.AuthSys?._isRedirecting) return 0;
        try {
            const response = await fetch(`${this.API_URL}/notifications/user/${userId}/unread-count`, {
                headers: this.getHeaders()
            });
            if (response.status === 401) {
                if (window.AuthSys && typeof window.AuthSys.handleSessionExpired === 'function') {
                    window.AuthSys.handleSessionExpired();
                }
                return 0;
            }
            const result = await response.json();
            return result.success ? result.count : 0;
        } catch (error) {
            console.error('❌ Error contando notificaciones:', error);
            return 0;
        }
    }

    async createNotification(notifData) {
        try {
            const response = await fetch(`${this.API_URL}/notifications`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(notifData)
            });
            const result = await response.json();
            return result;
        } catch (error) {
            console.error('❌ Error creando notificación:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async markNotificationAsRead(notificationId) {
        try {
            const response = await fetch(`${this.API_URL}/notifications/${notificationId}/read`, {
                method: 'PUT',
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result;
        } catch (error) {
            console.error('❌ Error marcando notificación:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async markAllNotificationsAsRead(userId) {
        try {
            const response = await fetch(`${this.API_URL}/notifications/user/${userId}/read-all`, {
                method: 'PUT',
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result;
        } catch (error) {
            console.error('❌ Error marcando notificaciones:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteNotification(notificationId) {
        try {
            const response = await fetch(`${this.API_URL}/notifications/${notificationId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result;
        } catch (error) {
            console.error('❌ Error eliminando notificación:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    // === GESTIÓN DE CHAT ===
    async getChatHistory(contextId, isReport = false) {
        try {
            const url = `${this.API_URL}/chat/history/${contextId}${isReport ? '?isReport=true' : ''}`;
            const response = await fetch(url, {
                method: 'GET',
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result.success ? result.data : null;
        } catch (error) {
            console.error('❌ Error obteniendo historial de chat:', error);
            return null;
        }
    }

    async sendChatMessage(payload) {
        try {
            const response = await fetch(`${this.API_URL}/chat/send`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(payload)
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error enviando mensaje de chat:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async sendSupportEmail(message) {
        try {
            const response = await fetch(`${this.API_URL}/chat/support-email`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify({ message })
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error enviando email de soporte:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async getUnreadChatCounts(userId) {
        try {
            const response = await fetch(`${this.API_URL}/chat/unread-count/${userId}`, {
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result.success ? result : { totalUnread: 0, bySender: [] };
        } catch (error) {
            console.error('❌ Error obteniendo conteo de no leídos:', error);
            return { totalUnread: 0, bySender: [] };
        }
    }

    async markChatAsRead(senderId) {
        try {
            const response = await fetch(`${this.API_URL}/chat/mark-read/${senderId}`, {
                method: 'PUT',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error marcando chat como leído:', error);
            return { success: false };
        }
    }

    async getLastMessages(userId) {
        try {
            const response = await fetch(`${this.API_URL}/chat/last-messages/${userId}`, {
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result.success ? result.data : [];
        } catch (error) {
            console.error('❌ Error obteniendo últimos mensajes:', error);
            return [];
        }
    }

    async deleteChatMessage(messageId) {
        try {
            const response = await fetch(`${this.API_URL}/chat/message/${messageId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error eliminando mensaje:', error);
            return { success: false };
        }
    }

    // === GESTIÓN DE CALENDARIO ===
    async getCalendarEvents(startDate, endDate, userId) {
        try {
            let url = `${this.API_URL}/calendar/events?`;
            if (startDate) url += `start=${startDate}&`;
            if (endDate) url += `end=${endDate}&`;
            if (userId) url += `userId=${userId}`;
            
            const response = await fetch(url, {
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result.success ? result.data : [];
        } catch (error) {
            console.error('❌ Error obteniendo eventos:', error);
            return [];
        }
    }

    async getCalendarEvent(eventId) {
        try {
            const response = await fetch(`${this.API_URL}/calendar/events/${eventId}`, {
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result.success ? result.data : null;
        } catch (error) {
            console.error('❌ Error obteniendo evento:', error);
            return null;
        }
    }

    async createCalendarEvent(eventData) {
        try {
            const response = await fetch(`${this.API_URL}/calendar/events`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(eventData)
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error creando evento:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async updateCalendarEvent(eventId, updates) {
        try {
            const response = await fetch(`${this.API_URL}/calendar/events/${eventId}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(updates)
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error actualizando evento:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async deleteCalendarEvent(eventId) {
        try {
            const response = await fetch(`${this.API_URL}/calendar/events/${eventId}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error eliminando evento:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async getDaySummary(date) {
        try {
            const response = await fetch(`${this.API_URL}/calendar/day-summary/${date}`, {
                headers: this.getHeaders()
            });
            const result = await response.json();
            return result.success ? result.data : null;
        } catch (error) {
            console.error('❌ Error obteniendo resumen del día:', error);
            return null;
        }
    }

    async rsvpCalendarEvent(eventId, status) {
        try {
            const response = await fetch(`${this.API_URL}/calendar/events/${eventId}/rsvp`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify({ status })
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error actualizando RSVP:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    async sendCalendarInvites(eventId) {
        try {
            const response = await fetch(`${this.API_URL}/calendar/events/${eventId}/invite`, {
                method: 'POST',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('❌ Error enviando invitaciones:', error);
            return { success: false, message: 'Error de conexión' };
        }
    }

    reconstructTimesheetsFromReports(reportsArray, options = {}) {
        if (!reportsArray || !Array.isArray(reportsArray)) return;
        const replaceAll = options.replaceAll !== false;
        const scopedUserId = options.scopedUserId || null;

        // Helper local para decodificar descripción y ticket
        const deserializeDescription = (description, reportTicket = '') => {
            if (reportTicket && reportTicket.trim()) {
                const cleanDesc = description?.replace(/^\[TICKET:.*?\]\s*/, '') || '';
                return {
                    ticket: reportTicket.trim(),
                    detail: cleanDesc
                };
            }
            const match = description?.match(/^\[TICKET:(.*?)\]\s+([\s\S]*)$/);
            if (match) {
                return {
                    ticket: match[1],
                    detail: match[2]
                };
            }
            const matchOnly = description?.match(/^\[TICKET:(.*?)\]$/);
            if (matchOnly) {
                return {
                    ticket: matchOnly[1],
                    detail: ''
                };
            }
            return {
                ticket: '',
                detail: description || ''
            };
        };

        // Group reports by userId and weekStart
        const groups = {};
        
        reportsArray.forEach(report => {
            const userId = report.userId;
            const dateStr = report.reportDate || report.date;
            if (!userId || !dateStr) return;
            
            const baseDateStr = String(dateStr).split('T')[0];
            const [py, pm, pd] = baseDateStr.split('-').map(Number);
            if (!py || !pm || !pd) return;
            const d = new Date(Date.UTC(py, pm - 1, pd));
            if (isNaN(d.getTime())) return;
            
            // Calculate Monday (UTC calendar math, immune to browser TZ/DST)
            const day = d.getUTCDay();
            const diff = day === 0 ? -6 : 1 - day;
            d.setUTCDate(d.getUTCDate() + diff);
            const y = d.getUTCFullYear();
            const m = String(d.getUTCMonth() + 1).padStart(2, '0');
            const dayNum = String(d.getUTCDate()).padStart(2, '0');
            const weekStartStr = `${y}-${m}-${dayNum}`;
            
            const key = `${userId}_${weekStartStr}`;
            if (!groups[key]) {
                groups[key] = {
                    userId,
                    weekStart: weekStartStr,
                    reports: []
                };
            }
            groups[key].reports.push(report);
        });
        
        // Load current arvic_timesheets (prefer in-memory full cache over lightweight localStorage copy)
        let timesheets = {};
        if (this._timesheetsMemory && typeof this._timesheetsMemory === 'object') {
            timesheets = { ...this._timesheetsMemory };
        } else {
            try {
                const data = localStorage.getItem('arvic_timesheets');
                if (data) timesheets = JSON.parse(data);
            } catch (e) {
                console.error('Error parsing arvic_timesheets:', e);
            }
        }
        
        // Reconstruct timesheets
        Object.values(groups).forEach(group => {
            const { userId, weekStart, reports } = group;
            
            const [wy, wm, wd] = weekStart.split('-').map(Number);
            const sunday = new Date(Date.UTC(wy, wm - 1, wd + 6));
            const y = sunday.getUTCFullYear();
            const m = String(sunday.getUTCMonth() + 1).padStart(2, '0');
            const d = String(sunday.getUTCDate()).padStart(2, '0');
            const weekEndStr = `${y}-${m}-${d}`;
            
            const timesheetId = `ts_${userId}_${weekStart.replace(/-/g, '')}`;
            const existing = timesheets[timesheetId] || {};
            
            // Build entries
            const entriesMap = {};
            let totalWeekHours = 0;
            const generatedReportIds = [];
            const pendingReportIds = [];
            const validatedReportIds = [];
            const approvedUnlockableReportIds = [];
            const overtimeReportIds = [];
            const overtimeStatusesSet = new Set();
            const overtimeNotesSet = new Set();
            const preApprovedByNamesSet = new Set();
            const preApprovalNotesSet = new Set();
            
            let hasPending = false;
            let hasValidated = false;
            let hasRejected = false;
            let hasBorrador = false;
            let hasApproved = false;
            let rejectionReason = null;

            // Determinar si la semana ya tiene reportes enviados (Pendiente/Validado/Aprobado/Rechazado)
            const hasSubmittedReports = reports.some(r => {
                const st = r.status || r.estado || 'Pendiente';
                return st !== 'Borrador';
            });

            // Si ya existen reportes enviados/aprobados en esa semana, ignorar borradores huérfanos residuales para no duplicar horas ni revertir estado a Borrador
            const effectiveReports = hasSubmittedReports
                ? reports.filter(r => (r.status || r.estado || 'Pendiente') !== 'Borrador')
                : reports;
            
            effectiveReports.forEach(report => {
                const reportId = report.reportId || report.id || report._id;
                const isLocked = Boolean(report.periodLocked || report.billingStatus === 'Cerrado');
                generatedReportIds.push(reportId);
                
                const repStatus = report.status || report.estado || 'Pendiente';
                if (repStatus === 'Pendiente' || repStatus === 'Resubmitted') {
                    hasPending = true;
                    if (!isLocked) pendingReportIds.push(reportId);
                } else if (repStatus === 'Validado') {
                    hasValidated = true;
                    if (!isLocked) validatedReportIds.push(reportId);
                    if (report.preApprovedByName) preApprovedByNamesSet.add(String(report.preApprovedByName).trim());
                } else if (repStatus === 'Rechazado') {
                    hasRejected = true;
                    if (report.feedback) {
                        rejectionReason = report.feedback;
                    }
                } else if (repStatus === 'Aprobado') {
                    hasApproved = true;
                    if (!isLocked) approvedUnlockableReportIds.push(reportId);
                    if (report.preApprovedByName) preApprovedByNamesSet.add(String(report.preApprovedByName).trim());
                } else if (repStatus === 'Borrador') {
                    hasBorrador = true;
                }

                if (report.preApprovalNote && String(report.preApprovalNote).trim()) {
                    preApprovalNotesSet.add(String(report.preApprovalNote).trim());
                }

                if (report.isOvertime) {
                    overtimeReportIds.push(reportId);
                    overtimeStatusesSet.add(report.overtimeStatus || 'Pendiente Autorización');
                    if (report.overtimeNote && String(report.overtimeNote).trim()) {
                        overtimeNotesSet.add(String(report.overtimeNote).trim());
                    }
                }
                
                const hours = parseFloat(report.hours) || 0;
                totalWeekHours += hours;
                
                const assignmentId = report.assignmentId;
                const { ticket, detail } = deserializeDescription(report.description, report.ticket);

                // Extraer el rowId real desde el campo report.rowId o desde reportId de borrador
                // rep_draft_${userId}_${rowId}_${YYYYMMDD}
                let extractedRowId = report.rowId || null;
                if (!extractedRowId) {
                    const draftMatch = String(reportId || '').match(/^rep_draft_.+?_(row_[^_]+_[^_]+)_\d{8}$/);
                    if (draftMatch) {
                        extractedRowId = draftMatch[1];
                    }
                }

                // Usar rowId real si existe (permite múltiples filas de la misma asignación y/o mismo ticket);
                // si no existe (reportes legacy), agrupar por assignmentId+ticket
                const groupKey = extractedRowId || `${assignmentId}_${ticket}`;
                
                if (!entriesMap[groupKey]) {
                    let label = report.title || assignmentId;
                    if (label.includes(' — ')) {
                        label = label.split(' — ')[1];
                    }
                    entriesMap[groupKey] = {
                        rowId: extractedRowId || `row_${assignmentId}_${ticket.replace(/[^a-zA-Z0-9]/g, '')}`,
                        assignmentId,
                        assignmentType: report.assignmentType || 'support',
                        assignmentLabel: label,
                        ticket: ticket,
                        days: {
                            mon: { hours: 0, detail: '', evidence: [] },
                            tue: { hours: 0, detail: '', evidence: [] },
                            wed: { hours: 0, detail: '', evidence: [] },
                            thu: { hours: 0, detail: '', evidence: [] },
                            fri: { hours: 0, detail: '', evidence: [] },
                            sat: { hours: 0, detail: '', evidence: [] },
                            sun: { hours: 0, detail: '', evidence: [] }
                        },
                        totalHours: 0
                    };
                }
                
                const repDateStr = String(report.date || report.reportDate).split('T')[0];
                const [ry, rm, rd] = repDateStr.split('-').map(Number);
                const repDate = new Date(Date.UTC(ry, rm - 1, rd));
                const dayIndex = repDate.getUTCDay();
                const dayKey = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][dayIndex];
                const cell = entriesMap[groupKey].days[dayKey];
                const hadPrevious = (Number(cell.hours) || 0) > 0 && Boolean(cell.reportId);

                const rawDesc = detail || '';
                const cleanDesc = (rawDesc === 'JUSTIFICACION_PENDIENTE' || rawDesc.startsWith('Horas registradas:')) ? '' : rawDesc;
                const repEvidence = Array.isArray(report.evidence)
                    ? report.evidence.map(ev => (ev && typeof ev === 'object' ? { ...ev, _reportId: ev._reportId || reportId } : ev))
                    : [];

                if (hadPrevious) {
                    // Acumular cuando hay más de un reporte el mismo día/asignación (ej. Horas Adicionales)
                    cell.hours = Number(((Number(cell.hours) || 0) + hours).toFixed(2));
                    if (cleanDesc) {
                        if (!cell.detail) cell.detail = cleanDesc;
                        else if (!cell.detail.includes(cleanDesc)) cell.detail = `${cell.detail}\n---\n${cleanDesc}`;
                    }
                    if (repEvidence.length > 0) {
                        cell.evidence = [...(Array.isArray(cell.evidence) ? cell.evidence : []), ...repEvidence];
                    }
                    const existingIds = Array.isArray(cell.reportIds) ? cell.reportIds : [cell.reportId];
                    cell.reportIds = [...existingIds, reportId];
                    // Priorizar estado más activo si hay mezcla (Rechazado > Pendiente > Validado > Aprobado)
                    if (repStatus === 'Rechazado' || cell.status === 'Rechazado') cell.status = 'Rechazado';
                    else if (repStatus === 'Pendiente' || repStatus === 'Resubmitted' || cell.status === 'Pendiente' || cell.status === 'Resubmitted') cell.status = 'Pendiente';
                    else if (repStatus === 'Validado' || cell.status === 'Validado') cell.status = 'Validado';
                    else cell.status = repStatus;
                    cell.isOvertime = Boolean(cell.isOvertime || report.isOvertime);
                    cell.overtimeHours = Number(((Number(cell.overtimeHours) || 0) + (Number(report.overtimeHours) || 0)).toFixed(2));
                    if (report.isOvertime) {
                        cell.overtimeStatus = report.overtimeStatus || cell.overtimeStatus || 'Pendiente Autorización';
                        if (report.overtimeNote) cell.overtimeNote = report.overtimeNote;
                    }
                    cell.periodLocked = Boolean(cell.periodLocked && isLocked);
                    cell.hasLockedPart = Boolean(cell.hasLockedPart || cell.periodLocked || isLocked);
                    cell.isAdditionalSubmission = Boolean(cell.isAdditionalSubmission || report.isAdditionalSubmission);
                } else {
                    cell.hours = hours;
                    cell.detail = cleanDesc;
                    cell.evidence = repEvidence;
                    cell.status = repStatus;
                    cell.reportId = reportId;
                    cell.reportIds = [reportId];
                    cell.isOvertime = Boolean(report.isOvertime);
                    cell.overtimeHours = Number(report.overtimeHours) || 0;
                    cell.overtimeStatus = report.overtimeStatus || 'Ninguna';
                    cell.overtimeNote = report.overtimeNote || '';
                    cell.periodLocked = isLocked;
                    cell.hasLockedPart = isLocked;
                    cell.isAdditionalSubmission = Boolean(report.isAdditionalSubmission);
                }
                entriesMap[groupKey].totalHours = Number(((entriesMap[groupKey].totalHours || 0) + hours).toFixed(2));
            });
            
            let status = 'Borrador';
            if (hasRejected) {
                status = 'Rechazado';
            } else if (hasPending) {
                status = 'Pendiente';
            } else if (hasValidated) {
                status = 'Validado';
            } else if (hasApproved) {
                status = 'Aprobado';
            } else if (!hasBorrador) {
                status = 'Aprobado';
            }

            const totalOvertimeHours = effectiveReports.reduce((sum, r) => sum + (r.isOvertime ? (Number(r.overtimeHours) || 0) : 0), 0);
            const hasPendingOvertime = effectiveReports.some(r => r.isOvertime && r.overtimeStatus === 'Pendiente Autorización');
            const isPeriodLocked = effectiveReports.some(r => r.periodLocked || r.billingStatus === 'Cerrado');
            const allPeriodLocked = effectiveReports.length > 0 && effectiveReports.every(r => r.periodLocked || r.billingStatus === 'Cerrado');
            const isLateSubmission = effectiveReports.some(r => r.isLateSubmission);
            const hasAdditionalSubmission = effectiveReports.some(r => r.isAdditionalSubmission);
            
            // Resolve userName
            let userName = existing.userName || '';
            if (!userName) {
                try {
                    const session = JSON.parse(localStorage.getItem('arvic_current_session'));
                    if (session && session.user && session.user.userId === userId) {
                        userName = session.user.name;
                    }
                } catch(e) {}
            }
            if (!userName && this.cache && this.cache.users && this.cache.users[userId]) {
                userName = this.cache.users[userId].name;
            }
            
            timesheets[timesheetId] = {
                timesheetId,
                userId,
                userName,
                weekStart,
                weekEnd: weekEndStr,
                entries: Object.values(entriesMap),
                totalWeekHours: Number(totalWeekHours.toFixed(2)),
                status,
                totalOvertimeHours: Number(totalOvertimeHours.toFixed(2)),
                hasPendingOvertime,
                overtimeReportIds,
                overtimeStatuses: Array.from(overtimeStatusesSet),
                overtimeNotes: Array.from(overtimeNotesSet),
                isPeriodLocked,
                allPeriodLocked,
                isLateSubmission,
                hasAdditionalSubmission,
                generatedReportIds,
                pendingReportIds,
                validatedReportIds,
                approvedUnlockableReportIds,
                preApprovedByNames: Array.from(preApprovedByNamesSet),
                preApprovalNotes: Array.from(preApprovalNotesSet),
                submittedAt: existing.submittedAt || reports[0].createdAt || new Date().toISOString(),
                reviewedAt: existing.reviewedAt || null,
                reviewedBy: existing.reviewedBy || null,
                rejectionReason: rejectionReason || existing.rejectionReason || null,
                createdAt: existing.createdAt || reports[0].createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
        });

        // Sincronizar con la verdad de MongoDB: eliminar timesheets fantasma/obsoletos
        // que ya no tienen ningún reporte en la base de datos (evita datos residuales de localStorage)
        const usersInBatch = new Set(reportsArray.map(r => r.userId));

        Object.keys(timesheets).forEach(tsId => {
            const ts = timesheets[tsId];
            if (!ts) {
                delete timesheets[tsId];
                return;
            }

            const groupKey = `${ts.userId}_${ts.weekStart}`;
            if (groups[groupKey]) return; // Existe en MongoDB y acaba de reconstruirse arriba

            if (replaceAll) {
                // Si el snapshot es de un usuario específico (Consultor), eliminar otros usuarios siempre
                if (scopedUserId && ts.userId !== scopedUserId) {
                    delete timesheets[tsId];
                    return;
                }
                // Conservar únicamente borradores locales aún no enviados al servidor del propio consultor
                const isUnsavedLocalDraft = Boolean(
                    scopedUserId &&
                    ts.userId === scopedUserId &&
                    ts.status === 'Borrador' &&
                    (!Array.isArray(ts.generatedReportIds) || ts.generatedReportIds.length === 0) &&
                    Array.isArray(ts.entries) && ts.entries.length > 0
                );
                if (!isUnsavedLocalDraft) {
                    delete timesheets[tsId];
                }
                return;
            }

            if (!usersInBatch.has(ts.userId)) return;
            if (ts.status === 'Borrador') {
                ts.entries = [];
                ts.totalWeekHours = 0;
                ts.generatedReportIds = [];
                ts.updatedAt = new Date().toISOString();
            }
        });
        this._persistTimesheetsSafe(timesheets);
    }

    _stripHeavyEvidenceForStorage(timesheets) {
        const lightweight = {};
        Object.keys(timesheets || {}).forEach(tsId => {
            const ts = timesheets[tsId];
            if (!ts) return;
            lightweight[tsId] = {
                ...ts,
                entries: Array.isArray(ts.entries) ? ts.entries.map(entry => {
                    const cleanDays = {};
                    if (entry && entry.days) {
                        Object.keys(entry.days).forEach(dk => {
                            const cell = entry.days[dk];
                            if (!cell) return;
                            const cleanEv = Array.isArray(cell.evidence)
                                ? cell.evidence.filter(ev => ev && ev.url && !String(ev.url).startsWith('data:'))
                                : [];
                            cleanDays[dk] = { ...cell, evidence: cleanEv };
                        });
                    }
                    return { ...entry, days: cleanDays };
                }) : []
            };
        });
        return lightweight;
    }

    _persistTimesheetsSafe(timesheets) {
        // Mantener siempre la copia completa (con imágenes base64 de evidencias) en memoria RAM
        this._timesheetsMemory = timesheets || {};
        try {
            // En localStorage guardar versión ligera (sin data:image base64) para no agotar la cuota de 5MB
            const light = this._stripHeavyEvidenceForStorage(this._timesheetsMemory);
            localStorage.setItem('arvic_timesheets', JSON.stringify(light));
        } catch (err) {
            console.warn('⚠️ Cuota de localStorage alcanzada al guardar arvic_timesheets, liberando cachés temporales:', err.message);
            try {
                localStorage.removeItem('arvic_admin_prefetched_data');
                localStorage.removeItem('arvic_consultor_prefetched_data');
                localStorage.removeItem('arvic_cliente_prefetched_data');
                const light = this._stripHeavyEvidenceForStorage(this._timesheetsMemory);
                localStorage.setItem('arvic_timesheets', JSON.stringify(light));
            } catch (retryErr) {
                console.warn('⚠️ Usando caché de timesheets solo en memoria:', retryErr.message);
            }
        }
    }

    async syncTimesheetsFromDB(userId) {
        if (userId) {
            await this.getReportsByUser(userId);
        } else {
            await this.getReports();
        }
    }

    // === GESTIÓN DE TIMESHEETS SEMANALES (memoria completa + localStorage ligero) ===
    getTimesheets() {
        if (this._timesheetsMemory && typeof this._timesheetsMemory === 'object') {
            return this._timesheetsMemory;
        }
        try {
            const data = localStorage.getItem('arvic_timesheets');
            const parsed = data ? JSON.parse(data) : {};
            this._timesheetsMemory = parsed;
            return parsed;
        } catch (e) {
            console.error('Error reading timesheets:', e);
            return {};
        }
    }

    getTimesheetsByUser(userId) {
        const timesheets = this.getTimesheets();
        return Object.values(timesheets).filter(ts => ts.userId === userId);
    }

    getTimesheetByWeek(userId, weekStart) {
        const timesheets = this.getTimesheets();
        return Object.values(timesheets).find(ts => 
            ts.userId === userId && ts.weekStart === weekStart
        ) || null;
    }

    createTimesheet(tsData) {
        const timesheets = this.getTimesheets();
        const timesheetId = (tsData.userId && tsData.weekStart)
            ? `ts_${tsData.userId}_${tsData.weekStart.replace(/-/g, '')}`
            : `ts_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

        // Limpiar cualquier timesheet duplicado para el mismo userId y weekStart
        if (tsData.userId && tsData.weekStart) {
            Object.keys(timesheets).forEach(id => {
                const item = timesheets[id];
                if (item && item.userId === tsData.userId && item.weekStart === tsData.weekStart && id !== timesheetId) {
                    delete timesheets[id];
                }
            });
        }

        const newTimesheet = {
            timesheetId,
            userId: tsData.userId,
            userName: tsData.userName || '',
            weekStart: tsData.weekStart,
            weekEnd: tsData.weekEnd,
            entries: tsData.entries || [],
            totalWeekHours: tsData.totalWeekHours || 0,
            status: tsData.status || 'Borrador',
            generatedReportIds: tsData.generatedReportIds || [],
            submittedAt: tsData.submittedAt || null,
            reviewedAt: null,
            reviewedBy: null,
            rejectionReason: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        timesheets[timesheetId] = newTimesheet;
        this._persistTimesheetsSafe(timesheets);
        return { success: true, timesheet: newTimesheet };
    }

    async getNextTicket(companyId, assignmentId, projectId, supportId, assignmentType) {
        try {
            const token = localStorage.getItem('arvic_token');
            const query = new URLSearchParams();
            if (companyId) query.set('companyId', companyId);
            if (assignmentId) query.set('assignmentId', assignmentId);
            if (projectId) query.set('projectId', projectId);
            if (supportId) query.set('supportId', supportId);
            if (assignmentType) query.set('assignmentType', assignmentType);

            const res = await fetch(`${this.API_URL}/reports/next-ticket?${query.toString()}`, {
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json'
                }
            });
            return await res.json();
        } catch (e) {
            console.error('Error fetching next ticket:', e);
            return { success: false, message: e.message };
        }
    }

    updateTimesheet(timesheetId, updateData) {
        const timesheets = this.getTimesheets();
        if (!timesheets[timesheetId]) {
            return { success: false, message: 'Timesheet no encontrado' };
        }

        timesheets[timesheetId] = {
            ...timesheets[timesheetId],
            ...updateData,
            updatedAt: new Date().toISOString()
        };
        this._persistTimesheetsSafe(timesheets);
        return { success: true, timesheet: timesheets[timesheetId] };
    }

    deleteTimesheet(timesheetId) {
        const timesheets = this.getTimesheets();
        if (!timesheets[timesheetId]) {
            return { success: false, message: 'Timesheet no encontrado' };
        }
        delete timesheets[timesheetId];
        this._persistTimesheetsSafe(timesheets);
        return { success: true };
    }

    // ============================================
    // EXPEDIENTES Y DOCUMENTOS FISCALES / CONTRACTUALES
    // ============================================

    async getExpediente(entityType, entityId) {
        try {
            const token = localStorage.getItem('arvic_token');
            const response = await fetch(`${this.API_URL}/expedientes/${entityType}/${entityId}`, {
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json'
                }
            });
            return await response.json();
        } catch (error) {
            console.error('Error en getExpediente:', error);
            return { success: false, message: error.message };
        }
    }

    async uploadExpedienteDoc(docData) {
        try {
            const token = localStorage.getItem('arvic_token');
            const response = await fetch(`${this.API_URL}/expedientes/upload`, {
                method: 'POST',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(docData)
            });
            return await response.json();
        } catch (error) {
            console.error('Error en uploadExpedienteDoc:', error);
            return { success: false, message: error.message };
        }
    }

    async reviewExpedienteDoc(docId, reviewData) {
        try {
            const token = localStorage.getItem('arvic_token');
            const response = await fetch(`${this.API_URL}/expedientes/${docId}/review`, {
                method: 'PUT',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(reviewData)
            });
            return await response.json();
        } catch (error) {
            console.error('Error en reviewExpedienteDoc:', error);
            return { success: false, message: error.message };
        }
    }

    async getExpedientesMatrix() {
        try {
            const token = localStorage.getItem('arvic_token');
            const response = await fetch(`${this.API_URL}/expedientes/matrix/overview`, {
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json'
                }
            });
            return await response.json();
        } catch (error) {
            console.error('Error en getExpedientesMatrix:', error);
            return { success: false, message: error.message };
        }
    }

    async parseCSF(parsePayload) {
        try {
            const token = localStorage.getItem('arvic_token');
            const response = await fetch(`${this.API_URL}/expedientes/parse-csf`, {
                method: 'POST',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(parsePayload)
            });
            return await response.json();
        } catch (error) {
            console.error('Error en parseCSF:', error);
            return { success: false, message: error.message };
        }
    }

    async updateAccountInfo(userId, accountData) {
        try {
            const token = localStorage.getItem('arvic_token');
            const response = await fetch(`${this.API_URL}/users/${userId}/account-info`, {
                method: 'PUT',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(accountData)
            });
            return await response.json();
        } catch (error) {
            console.error('Error en updateAccountInfo:', error);
            return { success: false, message: error.message };
        }
    }

    async getAdminUserPassword(userId) {
        try {
            const token = localStorage.getItem('arvic_token');
            const response = await fetch(`${this.API_URL}/users/${encodeURIComponent(userId)}/admin-password`, {
                method: 'GET',
                cache: 'no-store',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                }
            });
            return await response.json();
        } catch (error) {
            console.error('Error en getAdminUserPassword:', error);
            return { success: false, message: error.message };
        }
    }

    async resendActivationEmail(userId) {
        try {
            const response = await fetch(`${this.API_URL}/users/${userId}/resend-activation`, {
                method: 'POST',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('Error en resendActivationEmail:', error);
            return { success: false, message: error.message };
        }
    }

    async getAllClienteData() {
        const token = this.token || localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        if (!token || window.AuthSys?._isRedirecting) {
            return { success: false, status: 401, message: 'Sesión no autenticada' };
        }
        try {
            const response = await fetch(`${this.API_URL}/all-data/cliente`, {
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            let result = null;
            try {
                result = await response.json();
            } catch (_) {
                return { success: false, status: response.status, message: `Respuesta inválida del servidor (HTTP ${response.status})` };
            }
            if (!response.ok && result && result.success !== false) {
                return { ...result, success: false, status: response.status };
            }
            return { ...result, status: response.status };
        } catch (error) {
            console.error('Error en getAllClienteData:', error);
            return { success: false, status: 0, message: error.message };
        }
    }

    prefillAdminCacheFromAllData(data) {
        if (!data) return;
        this.cache.users = (data.users || []).reduce((acc, u) => { acc[u.userId || u.id] = u; return acc; }, {});
        this.cache.companies = (data.companies || []).reduce((acc, c) => { acc[c.companyId || c.id] = c; return acc; }, {});
        this.cache.supports = (data.supports || []).reduce((acc, s) => { acc[s.supportId || s.id] = s; return acc; }, {});
        this.cache.modules = (data.modules || []).reduce((acc, m) => { acc[m.moduleId || m.id] = m; return acc; }, {});
        this.cache.projects = (data.projects || []).reduce((acc, p) => { acc[p.projectId || p.id] = p; return acc; }, {});
        this.cache.assignments = (data.assignments || []).reduce((acc, a) => { acc[a.assignmentId || a.id] = a; return acc; }, {});
        this.cache.projectAssignments = (data.projectAssignments || []).reduce((acc, a) => { acc[a.projectAssignmentId || a.id] = a; return acc; }, {});
        this.cache.taskAssignments = (data.taskAssignments || []).reduce((acc, a) => { acc[a.taskAssignmentId || a.id] = a; return acc; }, {});
        this.cache.reports = (data.reports || []).reduce((acc, r) => { acc[r.reportId || r.id] = r; return acc; }, {});
        this.cache.tarifario = (data.tarifario || []).reduce((acc, t) => { acc[t.tarifarioId || t.id] = t; return acc; }, {});
    }

    prefillConsultorCacheFromAllData(data) {
        if (!data) return;
        this.cache.companies = (data.companies || []).reduce((acc, c) => { acc[c.companyId || c.id] = c; return acc; }, {});
        this.cache.supports = (data.supports || []).reduce((acc, s) => { acc[s.supportId || s.id] = s; return acc; }, {});
        this.cache.modules = (data.modules || []).reduce((acc, m) => { acc[m.moduleId || m.id] = m; return acc; }, {});
        this.cache.projects = (data.projects || []).reduce((acc, p) => { acc[p.projectId || p.id] = p; return acc; }, {});
        this.cache.assignments = (data.assignments || []).reduce((acc, a) => { acc[a.assignmentId || a.id] = a; return acc; }, {});
        this.cache.projectAssignments = (data.projectAssignments || []).reduce((acc, a) => { acc[a.projectAssignmentId || a.id] = a; return acc; }, {});
        this.cache.taskAssignments = (data.taskAssignments || []).reduce((acc, a) => { acc[a.taskAssignmentId || a.id] = a; return acc; }, {});
        this.cache.reports = (data.reports || []).reduce((acc, r) => { acc[r.reportId || r.id] = r; return acc; }, {});
    }

    prefillClienteCacheFromAllData(data) {
        if (!data) return;
        this.cache.companies = (data.companies || (data.company ? [data.company] : [])).reduce((acc, c) => { acc[c.companyId || c.id] = c; return acc; }, {});
        this.cache.supports = (data.supports || []).reduce((acc, s) => { acc[s.supportId || s.id] = s; return acc; }, {});
        this.cache.modules = (data.modules || []).reduce((acc, m) => { acc[m.moduleId || m.id] = m; return acc; }, {});
        this.cache.projects = (data.projects || []).reduce((acc, p) => { acc[p.projectId || p.id] = p; return acc; }, {});
        this.cache.assignments = (data.assignments || []).reduce((acc, a) => { acc[a.assignmentId || a.id] = a; return acc; }, {});
        this.cache.projectAssignments = (data.projectAssignments || []).reduce((acc, a) => { acc[a.projectAssignmentId || a.id] = a; return acc; }, {});
        this.cache.taskAssignments = (data.taskAssignments || []).reduce((acc, a) => { acc[a.taskAssignmentId || a.id] = a; return acc; }, {});
        this.cache.reports = (data.reports || []).reduce((acc, r) => { acc[r.reportId || r.id] = r; return acc; }, {});
        this.cache.tarifario = (data.tarifario || []).reduce((acc, t) => { acc[t.tarifarioId || t.id] = t; return acc; }, {});
        this.cache.projectDocs = data.projectDocs || [];
    }

    // =========================================================================
    // === MÓDULO DE FACTURACIÓN Y CONCILIACIÓN FINANCIERA (FASE 5) ===
    // =========================================================================

    /**
     * Obtener vista previa de conciliación con cruce de tarifas
     */
    async reconcileBillingPreview(params) {
        try {
            const res = await fetch(`${this.API_URL}/billing/reconcile-preview`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(params)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Error en preview de conciliación');
            return data.data;
        } catch (error) {
            console.error('Error reconcileBillingPreview:', error);
            throw error;
        }
    }

    /**
     * Crear y guardar un corte de facturación / periodo formal
     */
    async createBillingPeriod(periodData) {
        try {
            const res = await fetch(`${this.API_URL}/billing/periods`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(periodData)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Error guardando corte de facturación');
            return data.data;
        } catch (error) {
            console.error('Error createBillingPeriod:', error);
            throw error;
        }
    }

    /**
     * Listar periodos de facturación históricos
     */
    async getBillingPeriods(filters = {}) {
        try {
            const query = new URLSearchParams();
            if (filters.companyId) query.append('companyId', filters.companyId);
            if (filters.status) query.append('status', filters.status);

            const url = `${this.API_URL}/billing/periods${query.toString() ? '?' + query.toString() : ''}`;
            const res = await fetch(url, {
                headers: this.getHeaders()
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Error listando periodos');
            return data.data || [];
        } catch (error) {
            console.error('Error getBillingPeriods:', error);
            throw error;
        }
    }

    /**
     * Obtener detalle completo de un periodo
     */
    async getBillingPeriod(periodId) {
        try {
            const res = await fetch(`${this.API_URL}/billing/periods/${periodId}`, {
                headers: this.getHeaders()
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Error obteniendo periodo');
            return data.data;
        } catch (error) {
            console.error('Error getBillingPeriod:', error);
            throw error;
        }
    }

    /**
     * Actualizar estado del periodo (Conciliado, Facturado, Cerrado)
     */
    async updateBillingPeriodStatus(periodId, statusData) {
        try {
            const res = await fetch(`${this.API_URL}/billing/periods/${periodId}/status`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(statusData)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Error actualizando estado del periodo');
            return data.data;
        } catch (error) {
            console.error('Error updateBillingPeriodStatus:', error);
            throw error;
        }
    }

    /**
     * Obtener métricas financieras y KPIs para el dashboard de administración
     */
    async getBillingMetrics() {
        try {
            const res = await fetch(`${this.API_URL}/billing/metrics`, {
                headers: this.getHeaders()
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Error obteniendo métricas financieras');
            return data.data;
        } catch (error) {
            console.error('Error getBillingMetrics:', error);
            throw error;
        }
    }

    /**
     * Obtener URL para descarga de Excel de facturación
     */
    getBillingExcelUrl(periodId) {
        const token = this.token || localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token') || '';
        const query = token ? `?token=${encodeURIComponent(token)}` : '';
        return `${this.API_URL}/billing/periods/${periodId}/export-excel${query}`;
    }

    // ============================================
    // CATÁLOGO DE TICKETS PENDIENTES (IMPORTACIÓN EXCEL)
    // ============================================

    async getPendingTickets(params = {}) {
        try {
            const query = new URLSearchParams();
            if (params.status) query.set('status', params.status);
            if (params.companyId) query.set('companyId', params.companyId);
            const qs = query.toString() ? `?${query.toString()}` : '';
            const res = await fetch(`${this.API_URL}/tickets${qs}`, {
                headers: this.getHeaders(),
                cache: 'no-store'
            });
            return await res.json();
        } catch (error) {
            console.error('Error getPendingTickets:', error);
            return { success: false, data: [], hoursByTicket: {}, message: error.message };
        }
    }

    async importPendingTicketsExcel(fileBase64, fileName, defaults = {}) {
        try {
            const res = await fetch(`${this.API_URL}/tickets/import-excel`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify({
                    fileBase64,
                    fileName,
                    defaultCompanyId: defaults.defaultCompanyId || null,
                    defaultSupportId: defaults.defaultSupportId || null,
                    defaultProjectId: defaults.defaultProjectId || null
                })
            });
            return await res.json();
        } catch (error) {
            console.error('Error importPendingTicketsExcel:', error);
            return { success: false, message: error.message || 'Error de conexión al importar Excel' };
        }
    }

    async createPendingTicket(payload) {
        try {
            const res = await fetch(`${this.API_URL}/tickets`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (error) {
            console.error('Error createPendingTicket:', error);
            return { success: false, message: error.message };
        }
    }

    async updatePendingTicket(ticketId, payload) {
        try {
            const res = await fetch(`${this.API_URL}/tickets/${encodeURIComponent(ticketId)}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (error) {
            console.error('Error updatePendingTicket:', error);
            return { success: false, message: error.message };
        }
    }

    async deletePendingTicket(ticketId) {
        try {
            const res = await fetch(`${this.API_URL}/tickets/${encodeURIComponent(ticketId)}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            return await res.json();
        } catch (error) {
            console.error('Error deletePendingTicket:', error);
            return { success: false, message: error.message };
        }
    }

    async bulkDeletePendingTickets(ticketIds = []) {
        try {
            const res = await fetch(`${this.API_URL}/tickets/bulk-delete`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify({ ticketIds })
            });
            return await res.json();
        } catch (error) {
            console.error('Error bulkDeletePendingTickets:', error);
            return { success: false, message: error.message };
        }
    }

    async getTicketBreakdown(ticketCode) {
        try {
            const res = await fetch(`${this.API_URL}/tickets/${encodeURIComponent(ticketCode)}/breakdown`, {
                method: 'GET',
                headers: this.getHeaders()
            });
            return await res.json();
        } catch (error) {
            console.error('Error getTicketBreakdown:', error);
            return { success: false, message: error.message || 'Error consultando desglose del ticket' };
        }
    }

    async getTicketsReportSummary(params = {}) {
        try {
            const q = new URLSearchParams();
            Object.entries(params || {}).forEach(([k, v]) => {
                if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
            });
            const query = q.toString() ? `?${q.toString()}` : '';
            const res = await fetch(`${this.API_URL}/tickets/report-summary${query}`, {
                method: 'GET',
                headers: this.getHeaders()
            });
            return await res.json();
        } catch (error) {
            console.error('Error getTicketsReportSummary:', error);
            return { success: false, message: error.message || 'Error consultando reporte de tickets' };
        }
    }

    async exportCorporateReportExcel(payload) {
        try {
            const res = await fetch(`${this.API_URL}/generatedReports/export-excel`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(payload)
            });
            if (!res.ok) {
                const errJson = await res.json().catch(() => ({}));
                return { success: false, message: errJson.message || `Error HTTP ${res.status}` };
            }
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = payload.fileName || 'Reporte_ARVIC.xlsx';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            return { success: true };
        } catch (error) {
            console.error('Error exportCorporateReportExcel:', error);
            return { success: false, message: error.message || 'Error descargando Excel corporativo' };
        }
    }

    getPendingTicketsTemplateUrl() {
        const token = this.token || localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token') || '';
        const query = token ? `?token=${encodeURIComponent(token)}` : '';
        return `${this.API_URL}/tickets/template${query}`;
    }
}


// Crear instancia global de la base de datos en navegador
if (typeof window !== 'undefined') {
    window.PortalDB = new PortalDatabase();
    console.log('✅ Sistema de Base de Datos Portal ARVIC inicializado con MongoDB');
    console.log('📡 Conectado a API:', window.PortalDB.API_URL);
    console.log('🔐 Token presente:', !!window.PortalDB.token);

    // Helper universal para resolución de URLs de API (soporta Live Server puerto 5500, localhost:3000 y producción)
    window.getArvicApiUrl = function(endpoint) {
        const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const isLiveServer = isDev && window.location.port !== '3000' && window.location.port !== '';
        let base = (window.PortalDB && window.PortalDB.API_URL) 
            ? window.PortalDB.API_URL 
            : (isLiveServer ? 'http://localhost:3000/api' : `${window.location.origin}/api`);
        
        base = base.replace(/\/+$/, '');
        let path = String(endpoint || '').trim();
        if (!path.startsWith('/')) path = '/' + path;
        if (path.startsWith('/api/')) {
            path = path.substring(4);
        }
        return base + path;
    };
}

// Exportar para uso en módulos si es necesario
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PortalDatabase;
}