/**
 * === LÓGICA DE LA PÁGINA DE LOGIN ===
 * Maneja el formulario de inicio de sesión y redirecciones
 */

document.addEventListener('DOMContentLoaded', function () {
    // Verificar si ya hay una sesión activa y si el token sigue siendo válido
    if (window.AuthSys && window.AuthSys.isAuthenticated()) {
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        if (!token || window.AuthSys.isTokenExpired(token)) {
            console.log('🔄 Token expirado o ausente detectado en login. Limpiando sesión...');
            window.AuthSys.clearSession();
        } else {
            redirectToUserDashboard();
            return;
        }
    }

    initializeLoginForm();
    setupEventListeners();
});

function initializeLoginForm() {
    const form = document.getElementById('loginForm');
    const userIdInput = document.getElementById('userId');
    const passwordInput = document.getElementById('password');

    // Limpiar formulario
    if (form) form.reset();
    hideMessages();

    // Auto-focus en el primer campo disponible
    if (userIdInput) {
        userIdInput.focus();
    } else if (passwordInput) {
        passwordInput.focus();
    }
}

function setupEventListeners() {
    const form = document.getElementById('loginForm');
    if (form) {
        form.addEventListener('submit', handleLogin);
    }

    // Toggle visibilidad contraseña
    const toggleBtn = document.getElementById('togglePasswordBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            togglePasswordVisibility(e);
        });
    }

    // Enter key navigation (simplificado)
    setupKeyboardNavigation();
}


function setupKeyboardNavigation() {
    const inputs = ['userId', 'password'];

    inputs.forEach((inputId, index) => {
        const input = document.getElementById(inputId);
        if (!input) return; // Protección adicional

        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();

                if (index < inputs.length - 1) {
                    const nextInput = document.getElementById(inputs[index + 1]);
                    if (nextInput) nextInput.focus();
                } else {
                    handleLogin(e);
                }
            }
        });
    });
}

function safeSetPrefetchCache(key, payload) {
    try {
        // Limpiar cachés de prefetch anteriores de cualquier rol para liberar cuota
        localStorage.removeItem('arvic_admin_prefetched_data');
        localStorage.removeItem('arvic_consultor_prefetched_data');
        localStorage.removeItem('arvic_cliente_prefetched_data');
        localStorage.setItem(key, JSON.stringify(payload));
    } catch (storageErr) {
        try { localStorage.removeItem(key); } catch (e) { }
        console.warn(`⚠️ Prefetch omitido para ${key} (cuota de almacenamiento excedida); el panel cargará directo desde el servidor.`);
    }
}

let pending2FATempToken = null;
let pending2FAUserId = null;
let resend2FACooldownTimer = null;

async function completePostLoginFlow(user, userId, activeButton) {
    showLoadingState(activeButton, true, 'Cargando datos del sistema...');

    // Pre-cargar datos del portal según el rol (Consolidado, tolerante a cuota de localStorage)
    if (user.role === 'admin' || user.role === 'admin_operativo') {
        const res = await window.PortalDB.getAllAdminData();
        if (res && res.success && res.data) {
            window.PortalDB.prefillCacheFromAllData(res.data);

            safeSetPrefetchCache('arvic_admin_prefetched_data', {
                users: window.PortalDB.cache.users,
                companies: window.PortalDB.cache.companies,
                projects: window.PortalDB.cache.projects,
                assignments: window.PortalDB.cache.assignments,
                supports: window.PortalDB.cache.supports,
                modules: window.PortalDB.cache.modules,
                reports: window.PortalDB.cache.reports,
                projectAssignments: window.PortalDB.cache.projectAssignments,
                taskAssignments: window.PortalDB.cache.taskAssignments,
                tarifario: window.PortalDB.cache.tarifario,
                timestamp: Date.now()
            });
        } else {
            throw new Error(res ? res.message : 'Error al precargar datos de Admin');
        }
    } else if (user.role === 'consultor') {
        const res = await window.PortalDB.getAllConsultorData();
        if (res && res.success && res.data) {
            window.PortalDB.prefillConsultorCacheFromAllData(res.data);

            safeSetPrefetchCache('arvic_consultor_prefetched_data', {
                supportAssignmentsData: Object.values(window.PortalDB.cache.assignments || {}),
                allProjectAssignments: Object.values(window.PortalDB.cache.projectAssignments || {}),
                allTaskAssignments: Object.values(window.PortalDB.cache.taskAssignments || {}),
                companiesList: Object.values(window.PortalDB.cache.companies || {}),
                supportsList: Object.values(window.PortalDB.cache.supports || {}),
                modulesList: Object.values(window.PortalDB.cache.modules || {}),
                projectsList: Object.values(window.PortalDB.cache.projects || {}),
                allReportsList: Object.values(window.PortalDB.cache.reports || {}),
                timestamp: Date.now()
            });
        } else {
            throw new Error(res ? res.message : 'Error al precargar datos de Consultor');
        }
    } else if (user.role === 'cliente') {
        const res = await window.PortalDB.getAllClienteData();
        if (res && res.success && res.data) {
            window.PortalDB.prefillClienteCacheFromAllData(res.data);

            safeSetPrefetchCache('arvic_cliente_prefetched_data', {
                company: res.data.company,
                companiesList: Object.values(window.PortalDB.cache.companies || {}),
                supportsList: Object.values(window.PortalDB.cache.supports || {}),
                modulesList: Object.values(window.PortalDB.cache.modules || {}),
                projectsList: Object.values(window.PortalDB.cache.projects || {}),
                allReportsList: Object.values(window.PortalDB.cache.reports || {}),
                allTarifarioList: Object.values(window.PortalDB.cache.tarifario || {}),
                timestamp: Date.now()
            });
        } else {
            console.warn('Advertencia al precargar datos de Cliente:', res?.message);
        }
    }

    showSuccess(`¡Bienvenido ${user.name}! Redirigiendo...`);

    // Guardar último usuario exitoso
    try { localStorage.setItem('arvic_last_user_id', userId || user.userId || ''); } catch (e) { }

    setTimeout(() => {
        redirectToUserDashboard(user);
    }, 800);
}

async function handleLogin(e) {
    e.preventDefault();

    const submitButton = document.querySelector('#loginForm .login-btn');
    if (submitButton && submitButton.disabled) return;
    const userId = document.getElementById('userId').value.trim();
    const password = document.getElementById('password').value;

    // Limpiar mensajes anteriores
    hideMessages();

    // Validaciones básicas
    if (!validateLoginForm(userId, password)) {
        return;
    }

    // Mostrar estado de carga
    showLoadingState(submitButton, true, 'Iniciando sesión...');

    try {
        // LOGIN SIMPLIFICADO - sin parámetro userType
        const result = await window.AuthSys.login(userId, password);

        if (result.success && result.requires2FA) {
            pending2FATempToken = result.tempToken;
            pending2FAUserId = userId;
            showLoadingState(submitButton, false);
            toggleTwoFactorView(true, {
                mode: result.twoFactorMode || 'verify',
                qrDataUrl: result.qrDataUrl || null,
                manualKey: result.manualKey || '',
                accountLabel: result.accountLabel || ''
            });
            return;
        }

        if (result.success && result.user) {
            await completePostLoginFlow(result.user, userId, submitButton);
        } else {
            showError(result.message);
            showLoadingState(submitButton, false);

            // Focus en el campo apropiado
            if (result.message && (result.message.includes('Usuario') || result.message.includes('usuario'))) {
                document.getElementById('userId').focus();
            } else {
                document.getElementById('password').focus();
            }
        }

    } catch (error) {
        console.error('Login/Prefetch error:', error);
        showError('Error de conexión o al cargar datos del sistema. Intente nuevamente.');
        showLoadingState(submitButton, false);
    }
}

// ✅ SIMPLIFICAR validateLoginForm() en login.js
function validateLoginForm(userId, password) {
    if (!userId) {
        showError('El usuario es requerido');
        document.getElementById('userId').focus();
        return false;
    }

    if (!password) {
        showError('La contraseña es requerida');
        document.getElementById('password').focus();
        return false;
    }

    return true;
}

function redirectToUserDashboard(user = null) {
    const currentUser = user || window.AuthSys.getCurrentUser();

    if (!currentUser) {
        showError('Error: No se pudo determinar el tipo de usuario');
        return;
    }

    // Redireccionar según el rol (usando replace para evitar ciclos con el historial del navegador)
    switch (currentUser.role) {
        case 'admin':
        case 'admin_operativo':
            window.location.replace('admin/dashboard.html');
            break;
        case 'consultor':
            window.location.replace('consultor/dashboard.html');
            break;
        case 'cliente':
            window.location.replace('cliente/dashboard.html');
            break;
        default:
            showError('Tipo de usuario no válido');
            break;
    }
}


function showLoadingState(button, isLoading, text = 'Iniciando sesión...') {
    if (isLoading) {
        button.classList.add('loading');
        button.disabled = true;
        button.innerHTML = `<span>${text}</span>`;
    } else {
        button.classList.remove('loading');
        button.disabled = false;
        button.innerHTML = 'Iniciar Sesión';
    }
}

function showError(message) {
    if (window.ArvicToast) {
        window.ArvicToast.error('Error de Acceso', message, 5000);
    } else {
        // Fallback básico
        const errorDiv = document.getElementById('errorMessage');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'flex';
            setTimeout(() => errorDiv.style.display = 'none', 5000);
        }
    }
}

function showSuccess(message) {
    if (window.ArvicToast) {
        window.ArvicToast.success('Éxito', message, 3000);
    } else {
        // Fallback básico
        const successDiv = document.getElementById('successMessage');
        if (successDiv) {
            successDiv.textContent = message;
            successDiv.style.display = 'flex';
        }
    }
}

function hideMessages() {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');

    if (errorDiv) errorDiv.style.display = 'none';
    if (successDiv) successDiv.style.display = 'none';
}

// === FUNCIONES DE UTILIDAD ===

// Detectar si el usuario viene de un logout
function checkLogoutMessage() {
    const urlParams = new URLSearchParams(window.location.search);
    const logoutMessage = urlParams.get('logout');

    if (logoutMessage === 'success') {
        showSuccess('Sesión cerrada correctamente');
        // Limpiar URL
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}

// Verificar si hay mensajes en el localStorage
function checkStoredMessages() {
    const storedMessage = localStorage.getItem('login_message');
    const storedType = localStorage.getItem('login_message_type');

    if (storedMessage && storedType) {
        if (storedType === 'error') {
            showError(storedMessage);
        } else if (storedType === 'success') {
            showSuccess(storedMessage);
        }

        // Limpiar mensajes almacenados
        localStorage.removeItem('login_message');
        localStorage.removeItem('login_message_type');
    }
}

// Prevenir el envío del formulario con Enter en campos específicos
function preventFormSubmissionOnSpecificKeys() {
    const form = document.getElementById('loginForm');

    form.addEventListener('keydown', function (e) {
        // Prevenir envío accidental con Ctrl+Enter o similar
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
        }
    });
}

// Función para manejar errores de conexión
function handleConnectionError() {
    showError('Error de conexión. Verifique su conexión a internet e intente nuevamente.');
}

// Auto-completar último usuario usado (opcional)
function loadLastUser() {
    const lastUserId = localStorage.getItem('arvic_last_user_id');

    if (lastUserId) {
        const userIdField = document.getElementById('userId');
        if (userIdField) {
            userIdField.value = lastUserId;
            // Focus en contraseña ya que usuario ya está lleno
            const passwordField = document.getElementById('password');
            if (passwordField) passwordField.focus();
        }
    }
}

function saveLastUser(userId, userType) {
    localStorage.setItem('arvic_last_user_id', userId);
}

// === INICIALIZACIÓN ADICIONAL ===

// Ejecutar verificaciones adicionales cuando la página esté lista
document.addEventListener('DOMContentLoaded', function () {
    checkLogoutMessage();
    checkStoredMessages();
    preventFormSubmissionOnSpecificKeys();

    // Cargar último usuario solo si no hay sesión activa
    if (!window.AuthSys.isAuthenticated()) {
        loadLastUser();
    }

    // === RECUPERACIÓN DE CONTRASEÑA Y VERIFICACIÓN 2FA ===
    setupForgotPassword();
    setupTwoFactorForm();
});

// === SISTEMA DE VERIFICACIÓN EN 2 PASOS (APP AUTENTICADORA / QR TOTP) ===

let pending2FAMode = 'verify';

function setupTwoFactorForm() {
    const codeInput = document.getElementById('twoFactorCodeInput');
    const verifyBtn = document.getElementById('verifyTwoFactorBtn');
    const copyBtn = document.getElementById('copyTwoFactorKeyBtn');
    const backLink = document.getElementById('backFromTwoFactorLink');

    if (codeInput) {
        codeInput.addEventListener('input', function() {
            this.value = this.value.replace(/\D/g, '').slice(0, 6);
        });
        codeInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleVerifyTwoFactor();
            }
        });
    }

    if (verifyBtn) {
        verifyBtn.addEventListener('click', handleVerifyTwoFactor);
    }

    if (copyBtn) {
        copyBtn.addEventListener('click', async function() {
            const keyEl = document.getElementById('twoFactorManualKey');
            const rawKey = (keyEl?.textContent || '').replace(/\s+/g, '');
            if (!rawKey) return;
            try {
                await navigator.clipboard.writeText(rawKey);
                showSuccess('Clave copiada al portapapeles');
            } catch (_) {
                showSuccess('Clave lista: ' + rawKey);
            }
        });
    }

    if (backLink) {
        backLink.addEventListener('click', function(e) {
            e.preventDefault();
            toggleTwoFactorView(false);
        });
    }
}

function toggleTwoFactorView(show2FA, info = {}) {
    const loginForm = document.getElementById('loginForm');
    const forgotSection = document.getElementById('forgotPasswordSection');
    const forgotForm = document.getElementById('forgotPasswordForm');
    const twoFactorForm = document.getElementById('twoFactorForm');
    const welcomeText = document.querySelector('.welcome-text');
    const qrBox = document.getElementById('twoFactorQrSetupBox');
    const qrImg = document.getElementById('twoFactorQrImg');
    const manualKeyEl = document.getElementById('twoFactorManualKey');
    const titleEl = document.getElementById('twoFactorTitle');
    const subtitleEl = document.getElementById('twoFactorSubtitle');
    const labelEl = document.getElementById('twoFactorCodeLabel');
    const verifyBtn = document.getElementById('verifyTwoFactorBtn');
    const helpHint = document.getElementById('twoFactorHelpHint');

    hideMessages();

    if (show2FA) {
        const isSetup = info.mode === 'setup' && Boolean(info.qrDataUrl);
        pending2FAMode = isSetup ? 'setup' : 'verify';

        if (loginForm) loginForm.style.display = 'none';
        if (forgotSection) forgotSection.style.display = 'none';
        if (forgotForm) forgotForm.style.display = 'none';
        if (twoFactorForm) twoFactorForm.style.display = 'block';
        if (welcomeText) welcomeText.textContent = isSetup ? 'Configurar Autenticador' : 'Verificación en Dos Pasos';

        if (titleEl) {
            titleEl.innerHTML = isSetup
                ? '<i class="fas fa-qrcode" style="color:#0284c7;"></i> Vincular App Autenticadora'
                : '<i class="fas fa-shield-halved" style="color:#0284c7;"></i> Verificación en 2 Pasos';
        }
        if (subtitleEl) {
            subtitleEl.textContent = isSetup
                ? 'Esta configuración se realiza una sola vez para proteger tu cuenta.'
                : 'Abre Google Authenticator o Microsoft Authenticator e ingresa el código de 6 dígitos.';
        }
        if (labelEl) {
            labelEl.textContent = isSetup
                ? '2. Ingresa el código de 6 dígitos que muestra la app'
                : 'Código de la App Autenticadora (6 dígitos)';
        }
        if (verifyBtn) {
            verifyBtn.disabled = false;
            verifyBtn.classList.remove('loading');
            verifyBtn.innerHTML = isSetup
                ? '<i class="fas fa-check-circle"></i> Activar y Entrar'
                : '<i class="fas fa-check-circle"></i> Verificar y Entrar';
        }
        if (qrBox) {
            qrBox.style.display = isSetup ? 'block' : 'none';
        }
        if (qrImg) {
            qrImg.src = isSetup ? info.qrDataUrl : '';
        }
        if (manualKeyEl) {
            manualKeyEl.textContent = isSetup ? (info.manualKey || '') : '';
        }
        if (helpHint) {
            helpHint.style.display = isSetup ? 'none' : 'block';
        }

        const codeInput = document.getElementById('twoFactorCodeInput');
        if (codeInput) {
            codeInput.value = '';
            setTimeout(() => codeInput.focus(), 60);
        }
    } else {
        pending2FATempToken = null;
        pending2FAUserId = null;
        pending2FAMode = 'verify';
        if (qrImg) qrImg.src = '';
        if (qrBox) qrBox.style.display = 'none';
        if (twoFactorForm) twoFactorForm.style.display = 'none';
        if (forgotForm) forgotForm.style.display = 'none';
        if (loginForm) loginForm.style.display = 'block';
        if (forgotSection) forgotSection.style.display = 'block';
        if (welcomeText) welcomeText.textContent = 'Portal de Gestión y Servicios';

        const passwordInput = document.getElementById('password');
        if (passwordInput) {
            passwordInput.value = '';
            passwordInput.focus();
        }
    }
}

async function handleVerifyTwoFactor() {
    const codeInput = document.getElementById('twoFactorCodeInput');
    const verifyBtn = document.getElementById('verifyTwoFactorBtn');
    if (!codeInput || !verifyBtn || verifyBtn.disabled) return;

    const code = codeInput.value.replace(/\D/g, '').trim();
    hideMessages();

    if (!pending2FATempToken) {
        showError('Tu sesión de verificación expiró. Inicia sesión nuevamente.');
        toggleTwoFactorView(false);
        return;
    }

    if (code.length !== 6) {
        showError('Ingresa los 6 dígitos que muestra tu app autenticadora.');
        codeInput.focus();
        return;
    }

    const defaultBtnHtml = pending2FAMode === 'setup'
        ? '<i class="fas fa-check-circle"></i> Activar y Entrar'
        : '<i class="fas fa-check-circle"></i> Verificar y Entrar';

    verifyBtn.classList.add('loading');
    verifyBtn.disabled = true;
    verifyBtn.innerHTML = '<span>Verificando código...</span>';

    try {
        const result = await window.AuthSys.verifyTwoFactor(pending2FATempToken, code);
        if (result.success && result.user) {
            await completePostLoginFlow(result.user, pending2FAUserId, verifyBtn);
        } else {
            showError(result.message || 'Código de verificación incorrecto.');
            verifyBtn.classList.remove('loading');
            verifyBtn.disabled = false;
            verifyBtn.innerHTML = defaultBtnHtml;

            if (result.code === '2FA_SESSION_EXPIRED' || result.code === '2FA_INVALID_TOKEN') {
                setTimeout(() => toggleTwoFactorView(false), 1200);
            } else {
                codeInput.select();
                codeInput.focus();
            }
        }
    } catch (error) {
        console.error('Error en verify 2FA:', error);
        showError('Error de conexión o al cargar datos del sistema. Intente nuevamente.');
        verifyBtn.classList.remove('loading');
        verifyBtn.disabled = false;
        verifyBtn.innerHTML = defaultBtnHtml;
    }
}

// === SISTEMA DE RECUPERACIÓN DE CONTRASEÑA ===

function setupForgotPassword() {
    const forgotLink = document.getElementById('forgotPasswordLink');
    const backToLoginLink = document.getElementById('backToLoginLink');
    const sendRecoveryBtn = document.getElementById('sendRecoveryBtn');
    const recoveryEmailInput = document.getElementById('recoveryEmail');

    if (forgotLink) {
        forgotLink.addEventListener('click', function (e) {
            e.preventDefault();
            toggleForgotPasswordView(true);
        });
    }

    if (backToLoginLink) {
        backToLoginLink.addEventListener('click', function (e) {
            e.preventDefault();
            toggleForgotPasswordView(false);
        });
    }

    if (sendRecoveryBtn) {
        sendRecoveryBtn.addEventListener('click', handleForgotPassword);
    }

    // Enter key en el campo de email
    if (recoveryEmailInput) {
        recoveryEmailInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleForgotPassword();
            }
        });
    }
}

function toggleForgotPasswordView(showForgot) {
    const loginForm = document.getElementById('loginForm');
    const forgotSection = document.getElementById('forgotPasswordSection');
    const forgotForm = document.getElementById('forgotPasswordForm');

    if (showForgot) {
        // Ocultar login, mostrar recuperación
        loginForm.style.display = 'none';
        forgotSection.style.display = 'none';
        forgotForm.style.display = 'block';
        hideMessages();

        // Focus en email
        const emailInput = document.getElementById('recoveryEmail');
        if (emailInput) emailInput.focus();

        // Cambiar texto de bienvenida
        const welcomeText = document.querySelector('.welcome-text');
        if (welcomeText) welcomeText.textContent = 'Recuperar Contraseña';
    } else {
        // Mostrar login, ocultar recuperación
        loginForm.style.display = 'block';
        forgotSection.style.display = 'block';
        forgotForm.style.display = 'none';
        hideMessages();

        // Restaurar texto de bienvenida
        const welcomeText = document.querySelector('.welcome-text');
        if (welcomeText) welcomeText.textContent = 'Portal de Gestión y Servicios';

        // Focus en usuario
        const userIdInput = document.getElementById('userId');
        if (userIdInput) userIdInput.focus();
    }
}

async function handleForgotPassword() {
    const email = document.getElementById('recoveryEmail').value.trim();
    const sendBtn = document.getElementById('sendRecoveryBtn');

    hideMessages();

    if (!email) {
        showError('Ingrese su correo electrónico.');
        document.getElementById('recoveryEmail').focus();
        return;
    }

    // Validación básica de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showError('Ingrese un correo electrónico válido.');
        document.getElementById('recoveryEmail').focus();
        return;
    }

    // Estado de carga
    sendBtn.classList.add('loading');
    sendBtn.disabled = true;
    sendBtn.innerHTML = '<span>Enviando...</span>';

    try {
        const isDevelopment = window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1';
        const API_URL = isDevelopment
            ? 'http://localhost:3000/api'
            : `${window.location.origin}/api`;

        const response = await fetch(`${API_URL}/auth/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });

        const data = await response.json();

        if (data.success) {
            showSuccess(data.message || 'Se ha enviado un enlace a tu correo electrónico para restablecer tu contraseña.');
            // Limpiar campo
            document.getElementById('recoveryEmail').value = '';
        } else {
            showError(data.message || 'El correo electrónico no se encuentra registrado en el sistema.');
        }

    } catch (error) {
        console.error('Error en recuperación:', error);
        showError('Error de conexión. Intente nuevamente.');
    } finally {
        // Restaurar botón
        sendBtn.classList.remove('loading');
        sendBtn.disabled = false;
        sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar Enlace de Recuperación';
    }
}

// === MANEJO DE ERRORES GLOBALES ===

// Capturar errores en consola sin bloquear la interfaz
window.addEventListener('error', function (e) {
    console.error('Error no manejado en login:', e.error || e.message);
});

// Capturar promesas rechazadas no manejadas en consola
window.addEventListener('unhandledrejection', function (e) {
    console.error('Promesa rechazada en login:', e.reason);
});

// === ACCESIBILIDAD ===

// Mejorar accesibilidad con navegación por teclado
document.addEventListener('keydown', function (e) {
    // Escape para limpiar mensajes
    if (e.key === 'Escape') {
        hideMessages();
    }
});

function togglePasswordVisibility(e) {
    if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
        e.stopPropagation();
    }
    const passwordInput = document.getElementById('password');
    const icon = document.getElementById('togglePasswordIcon');
    if (!passwordInput) return;

    const isPassword = (passwordInput.getAttribute('type') === 'password' || passwordInput.type === 'password');
    if (isPassword) {
        passwordInput.setAttribute('type', 'text');
        passwordInput.type = 'text';
        if (icon) {
            icon.className = 'fa-solid fa-eye-slash';
        }
    } else {
        passwordInput.setAttribute('type', 'password');
        passwordInput.type = 'password';
        if (icon) {
            icon.className = 'fa-solid fa-eye';
        }
    }
}
window.togglePasswordVisibility = togglePasswordVisibility;
