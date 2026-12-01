/**
 * === LÓGICA DE ACTIVACIÓN DE CUENTA Y ONBOARDING ===
 * Valida el token de activación, permite al usuario fijar su contraseña y acceder directamente.
 */

document.addEventListener('DOMContentLoaded', async function() {
    const isDevelopment = window.location.hostname === 'localhost' || 
                         window.location.hostname === '127.0.0.1';
    const API_URL = isDevelopment 
        ? 'http://localhost:3000/api'
        : `${window.location.origin}/api`;

    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    const loadingView = document.getElementById('loadingView');
    const activationForm = document.getElementById('activationForm');
    const tokenErrorView = document.getElementById('tokenErrorView');
    const successView = document.getElementById('successView');
    const errorMessage = document.getElementById('errorMessage');
    const successMessage = document.getElementById('successMessage');

    if (!token) {
        loadingView.style.display = 'none';
        tokenErrorView.style.display = 'block';
        return;
    }

    // Verificar token en el backend
    try {
        const verifyRes = await fetch(`${API_URL}/auth/verify-activation-token/${token}`);
        const verifyData = await verifyRes.json();

        loadingView.style.display = 'none';

        if (!verifyData.success || !verifyData.user) {
            tokenErrorView.style.display = 'block';
            return;
        }

        const user = verifyData.user;
        const roleNames = {
            admin: 'Administrador',
            admin_operativo: 'Project Manager',
            consultor: 'Consultor Profesional',
            cliente: 'Cliente / Empresa'
        };

        // Mostrar datos en el formulario
        document.getElementById('roleBadge').textContent = roleNames[user.role] || user.role;
        document.getElementById('userGreeting').textContent = `¡Hola, ${user.name || 'Usuario'}!`;
        document.getElementById('userEmailDisplay').textContent = user.email;
        document.getElementById('userNameInput').value = user.name || '';

        activationForm.style.display = 'block';

    } catch (err) {
        console.error('Error verificando token:', err);
        loadingView.style.display = 'none';
        tokenErrorView.style.display = 'block';
        return;
    }

    // Modal de lectura del Aviso de Privacidad Integral
    const privacyModal = document.getElementById('privacyNoticeModal');
    const privacyModalBody = document.getElementById('privacyNoticeModalBody');
    const openPrivacyBtn = document.getElementById('openPrivacyNoticeBtn');
    const closePrivacyBtn = document.getElementById('closePrivacyModalBtn');
    const closePrivacyFooterBtn = document.getElementById('closePrivacyModalFooterBtn');
    const acceptPrivacyBtn = document.getElementById('acceptPrivacyModalBtn');
    let privacyNoticeLoaded = false;

    const voluntaryConsents = {
        shareWithProspects: false,
        keepForFutureProjects: false,
        receiveCommunications: false
    };

    function syncPrivacyModalFromForm() {
        if (!privacyModalBody) return;

        // Sincronizar radios Sí/No del modal con el estado elegido en el aviso
        Object.entries(voluntaryConsents).forEach(([key, accepted]) => {
            const targetVal = accepted ? 'yes' : 'no';
            const radio = privacyModalBody.querySelector(`input[data-consent-key="${key}"][value="${targetVal}"]`);
            if (radio) radio.checked = true;
        });

        // Mostrar Nombre completo en vivo
        const nameEl = privacyModalBody.querySelector('#modalPrivacyUserName');
        const currentName = (document.getElementById('userNameInput')?.value || '').trim();
        if (nameEl) {
            nameEl.textContent = currentName || 'Se tomará del campo Nombre Completo';
        }

        // Mostrar estado de firma electrónica
        const sigEl = privacyModalBody.querySelector('#modalPrivacySignature');
        const termsCheckedNow = Boolean(document.getElementById('termsCheck')?.checked);
        if (sigEl) {
            sigEl.textContent = termsCheckedNow
                ? 'Aceptación electrónica marcada — se sellará con tu IP y hora exacta al activar tu cuenta.'
                : 'Se registrará automáticamente con tu aceptación electrónica al activar tu cuenta.';
        }

        // Mostrar fecha actual (se sellará con hora exacta al activar)
        const dateEl = privacyModalBody.querySelector('#modalPrivacyDate');
        if (dateEl) {
            try {
                const todayMx = new Intl.DateTimeFormat('es-MX', {
                    timeZone: 'America/Mexico_City',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                }).format(new Date());
                dateEl.textContent = `${todayMx} (la hora exacta se sellará al activar tu cuenta)`;
            } catch (e) {
                dateEl.textContent = 'Se sellará automáticamente al activar tu cuenta.';
            }
        }
    }

    function bindModalConsentRadios() {
        if (!privacyModalBody) return;
        const radios = privacyModalBody.querySelectorAll('input[data-consent-key]');
        radios.forEach(radio => {
            radio.addEventListener('change', function() {
                const key = this.getAttribute('data-consent-key');
                if (Object.prototype.hasOwnProperty.call(voluntaryConsents, key)) {
                    voluntaryConsents[key] = this.value === 'yes';
                }
            });
        });
    }

    async function openPrivacyModal(ev) {
        if (ev) {
            ev.preventDefault();
            ev.stopPropagation();
        }
        if (!privacyModal) return;
        privacyModal.classList.add('open');

        if (!privacyNoticeLoaded && privacyModalBody) {
            try {
                const res = await fetch(`${API_URL}/auth/privacy-notice?interactive=1`);
                const data = await res.json();
                if (data.success && data.html) {
                    privacyModalBody.innerHTML = data.html;
                    privacyNoticeLoaded = true;
                    bindModalConsentRadios();
                    syncPrivacyModalFromForm();
                } else {
                    privacyModalBody.innerHTML = '<p style="color:#dc2626;">No se pudo cargar el Aviso de Privacidad. Intenta de nuevo.</p>';
                }
            } catch (err) {
                console.error('Error cargando Aviso de Privacidad:', err);
                privacyModalBody.innerHTML = '<p style="color:#dc2626;">Error de conexión al cargar el Aviso de Privacidad.</p>';
            }
        } else {
            syncPrivacyModalFromForm();
        }
    }

    function closePrivacyModal() {
        if (privacyModal) privacyModal.classList.remove('open');
    }

    const termsCheckEl = document.getElementById('termsCheck');
    const termsCheckWrapper = document.getElementById('termsCheckWrapper');

    if (termsCheckEl) {
        termsCheckEl.addEventListener('change', function() {
            if (termsCheckEl.checked && termsCheckWrapper) {
                termsCheckWrapper.classList.remove('terms-error');
            }
            syncPrivacyModalFromForm();
        });
    }

    if (openPrivacyBtn) openPrivacyBtn.addEventListener('click', openPrivacyModal);
    if (closePrivacyBtn) closePrivacyBtn.addEventListener('click', closePrivacyModal);
    if (closePrivacyFooterBtn) closePrivacyFooterBtn.addEventListener('click', closePrivacyModal);
    if (acceptPrivacyBtn) {
        acceptPrivacyBtn.addEventListener('click', function() {
            if (termsCheckEl) termsCheckEl.checked = true;
            if (termsCheckWrapper) termsCheckWrapper.classList.remove('terms-error');
            hideMessages();
            syncPrivacyModalFromForm();
            closePrivacyModal();
        });
    }
    if (privacyModal) {
        privacyModal.addEventListener('click', function(ev) {
            if (ev.target === privacyModal) closePrivacyModal();
        });
    }

    // Medidor de fuerza de contraseña
    const newPasswordInput = document.getElementById('newPassword');
    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', function() {
            updatePasswordStrength(this.value);
        });
    }

    // Enviar formulario de activación
    activationForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const name = document.getElementById('userNameInput').value.trim();
        const phone = document.getElementById('userPhoneInput').value.trim();
        const password = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const termsChecked = document.getElementById('termsCheck').checked;
        const privacyConsents = { ...voluntaryConsents };
        const activateBtn = document.getElementById('activateBtn');

        hideMessages();

        if (!termsChecked) {
            if (termsCheckWrapper) termsCheckWrapper.classList.add('terms-error');
            showError('Debes aceptar el Aviso de Privacidad y los términos y condiciones para poder activar tu cuenta.');
            const errEl = document.getElementById('errorMessage');
            if (errEl) errEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        if (password.length < 10) {
            showError('La contraseña debe tener al menos 10 caracteres.');
            return;
        }

        if (password !== confirmPassword) {
            showError('Las contraseñas no coinciden.');
            document.getElementById('confirmPassword').focus();
            return;
        }

        activateBtn.classList.add('loading');
        activateBtn.disabled = true;
        activateBtn.innerHTML = '<span>Activando cuenta...</span>';

        try {
            const response = await fetch(`${API_URL}/auth/activate-account`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token,
                    password,
                    name,
                    phone,
                    privacyAccepted: termsChecked,
                    privacyConsents
                })
            });

            const data = await response.json();

            if (data.success && data.token) {
                // Guardar token y sesión de usuario
                localStorage.setItem('arvic_token', data.token);
                localStorage.setItem('arvic_user', JSON.stringify(data.user));
                localStorage.setItem('arvic_current_session', JSON.stringify({
                    token: data.token,
                    user: data.user,
                    role: data.user.role,
                    userId: data.user.userId,
                    loginTime: new Date().toISOString()
                }));

                activationForm.style.display = 'none';
                successView.style.display = 'block';

                let targetDashboard = '/consultor/dashboard.html';
                if (data.user.role === 'admin' || data.user.role === 'admin_operativo') {
                    targetDashboard = '/admin/dashboard.html';
                } else if (data.user.role === 'cliente') {
                    targetDashboard = '/cliente/dashboard.html';
                }

                const link = document.getElementById('successDashboardLink');
                if (link) link.href = targetDashboard;

                // Redirigir automáticamente en 2 segundos
                setTimeout(() => {
                    window.location.href = targetDashboard;
                }, 2000);


            } else {
                showError(data.message || 'Error al activar la cuenta.');
                activateBtn.classList.remove('loading');
                activateBtn.disabled = false;
                activateBtn.innerHTML = '<i class="fas fa-shield-check"></i> Activar mi Cuenta y Entrar';
            }
        } catch (error) {
            console.error('Error en activación:', error);
            showError('Error de conexión. Intente nuevamente.');
            activateBtn.classList.remove('loading');
            activateBtn.disabled = false;
            activateBtn.innerHTML = '<i class="fas fa-shield-check"></i> Activar mi Cuenta y Entrar';
        }
    });
});

function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const icon = btn.querySelector('i');

    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

function updatePasswordStrength(password) {
    const fill = document.getElementById('strengthFill');
    const text = document.getElementById('strengthText');
    if (!fill || !text) return;

    if (!password) {
        fill.style.width = '0%';
        fill.style.backgroundColor = 'transparent';
        text.textContent = 'Seguridad de la contraseña';
        text.style.color = '#94a3b8';
        return;
    }

    let score = 0;
    if (password.length >= 10) score += 25;
    if (password.length >= 14) score += 15;
    if (/[A-Z]/.test(password)) score += 20;
    if (/[a-z]/.test(password)) score += 15;
    if (/[0-9]/.test(password)) score += 15;
    if (/[^A-Za-z0-9]/.test(password)) score += 10;

    let color = '#ef4444';
    let label = 'Débil (mínimo 10 caracteres)';

    if (score >= 75) {
        color = '#10b981';
        label = 'Muy Fuerte';
    } else if (score >= 50) {
        color = '#0284c7';
        label = 'Fuerte';
    } else if (score >= 35) {
        color = '#f59e0b';
        label = 'Media';
    }

    fill.style.width = Math.min(score, 100) + '%';
    fill.style.backgroundColor = color;
    text.textContent = label;
    text.style.color = color;
}

function showError(message) {
    const errorEl = document.getElementById('errorMessage');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.style.display = 'block';
    }
}

function showSuccess(message) {
    const successEl = document.getElementById('successMessage');
    if (successEl) {
        successEl.textContent = message;
        successEl.style.display = 'block';
    }
}

function hideMessages() {
    const errorEl = document.getElementById('errorMessage');
    const successEl = document.getElementById('successMessage');
    if (errorEl) errorEl.style.display = 'none';
    if (successEl) successEl.style.display = 'none';
}
