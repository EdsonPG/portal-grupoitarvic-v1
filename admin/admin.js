// Asegurar convertModuleToAcronym para evitar errores si no se carga el script o se carga fuera de orden
if (typeof window.convertModuleToAcronym !== 'function') {
    window.convertModuleToAcronym = function(moduleName) {
        if (!moduleName || moduleName === 'N/A') return 'N/A';
        // Limpiar y separar por espacios
        const words = moduleName.trim().split(/\s+/).filter(word => word.length > 0);
        // Excluir conectores
        const wordsToIgnore = ['a', 'de', 'del', 'la', 'el', 'los', 'las', 'y', 'o', 'u', 'en', 'con', 'sin', 'por', 'para', 'al'];
        const acronym = words
            .filter(word => !wordsToIgnore.includes(word.toLowerCase()))
            .map(word => {
                const cleaned = word.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ0-9]/g, '');
                return cleaned.charAt(0).toUpperCase();
            })
            .filter(char => char.length > 0)
            .join('');
        return acronym.length > 0 ? acronym : moduleName.charAt(0).toUpperCase();
    };
}

// === PANEL DE AYUDA ===
function toggleHelpPanel() {
    const panel = document.getElementById('helpPanel');
    const btn = document.querySelector('.nav-action-btn[title="Ayuda"]');
    if (!panel) return;

    // Cerrar panel de notificaciones si está abierto para evitar encimamientos
    const notifPanel = document.getElementById('notificationsPanel');
    if (notifPanel && notifPanel.classList.contains('active')) {
        notifPanel.classList.remove('active');
        document.querySelector('.nav-action-btn[title="Notificaciones"]')?.classList.remove('active');
    }

    const isOpen = panel.classList.contains('active');
    
    if (isOpen) {
        panel.classList.remove('active');
        if (btn) btn.classList.remove('active');
        document.removeEventListener('click', closeHelpOnOutsideClick);
    } else {
        panel.classList.add('active');
        if (btn) btn.classList.add('active');
        // Cerrar al hacer click fuera (con delay para evitar cierre inmediato)
        setTimeout(() => {
            document.addEventListener('click', closeHelpOnOutsideClick);
        }, 100);
    }
}

function closeHelpOnOutsideClick(e) {
    const panel = document.getElementById('helpPanel');
    const btn = document.querySelector('.nav-action-btn[title="Ayuda"]');
    if (!panel) return;
    
    if (!panel.contains(e.target) && (!btn || !btn.contains(e.target))) {
        panel.classList.remove('active');
        if (btn) btn.classList.remove('active');
        document.removeEventListener('click', closeHelpOnOutsideClick);
    }
}

function toggleFaq(questionElement) {
    const faqItem = questionElement.closest('.help-faq-item');
    if (!faqItem) return;
    faqItem.classList.toggle('open');
}

function filterHelpItems(query) {
    const items = document.querySelectorAll('.help-faq-item');
    const normalizedQuery = query.toLowerCase().trim();
    let visibleCount = 0;
    
    items.forEach(item => {
        if (!normalizedQuery) {
            item.classList.remove('hidden');
            visibleCount++;
            return;
        }
        const searchData = (item.getAttribute('data-search') || '') + ' ' + (item.textContent || '');
        if (searchData.toLowerCase().includes(normalizedQuery)) {
            item.classList.remove('hidden');
            visibleCount++;
        } else {
            item.classList.add('hidden');
        }
    });

    const faqList = document.getElementById('helpFaqList');
    if (faqList) {
        let emptyEl = document.getElementById('helpFaqEmptyMsg');
        if (visibleCount === 0 && normalizedQuery) {
            if (!emptyEl) {
                emptyEl = document.createElement('div');
                emptyEl.id = 'helpFaqEmptyMsg';
                emptyEl.style.cssText = 'text-align:center; padding:16px 10px; font-size:0.84rem; color:#64748b;';
                emptyEl.innerHTML = '<i class="fa-solid fa-magnifying-glass" style="display:block; margin-bottom:6px; opacity:0.6;"></i>Sin coincidencias. Prueba preguntarle al <strong>Asistente IA</strong>.';
                faqList.appendChild(emptyEl);
            }
            emptyEl.style.display = 'block';
        } else if (emptyEl) {
            emptyEl.style.display = 'none';
        }
    }
}

function navigateFromHelp(sectionName) {
    // Cerrar panel de ayuda
    toggleHelpPanel();
    // Navegar a la sección
    const menuItem = document.querySelector(`.sidebar-menu-item[data-section="${sectionName}"]`);
    if (menuItem) {
        menuItem.click();
    } else if (typeof showSection === 'function') {
        showSection(sectionName);
    }
}

function showDocumentationModal() {
    const helpPanel = document.getElementById('helpPanel');
    if (helpPanel && helpPanel.classList.contains('active')) {
        toggleHelpPanel();
    }

    const docHtml = `
        <div style="padding: 8px; display: flex; flex-direction: column; gap: 16px;">
            <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); color: white; padding: 18px; border-radius: 10px;">
                <h3 style="margin: 0 0 6px; font-size: 1.15rem; color: white;">
                    <i class="fa-solid fa-book-open"></i> Guía Rápida — Portal ARVIC v1.2.0
                </h3>
                <p style="margin: 0; font-size: 0.85rem; color: #cbd5e1; line-height: 1.45;">
                    Consulta los flujos principales de administración, control de horas, evidencias y facturación.
                </p>
            </div>

            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px;">
                <h4 style="margin: 0 0 6px; color: #0f172a; font-size: 0.95rem;">
                    <i class="fa-solid fa-users" style="color: #2563eb;"></i> 1. Usuarios, Empresas y Expedientes
                </h4>
                <p style="margin: 0 0 10px; font-size: 0.84rem; color: #475569; line-height: 1.5;">
                    Da de alta consultores y cuentas cliente, gestiona expedientes documentales, contratos dinámicos y lectura automática de Constancia de Situación Fiscal (CSF).
                </p>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-sm btn-secondary" onclick="if(window.SideDrawerUtils) SideDrawerUtils.close(); showSection('consultores');">Ir a Usuarios</button>
                    <button type="button" class="btn btn-sm btn-secondary" onclick="if(window.SideDrawerUtils) SideDrawerUtils.close(); showSection('empresas');">Ir a Empresas</button>
                </div>
            </div>

            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px;">
                <h4 style="margin: 0 0 6px; color: #0f172a; font-size: 0.95rem;">
                    <i class="fa-solid fa-link" style="color: #0284c7;"></i> 2. Asignaciones y Tarifario
                </h4>
                <p style="margin: 0 0 10px; font-size: 0.84rem; color: #475569; line-height: 1.5;">
                    Define precios por hora en el Tarifario (tarifa consultor, tarifa cliente y margen) y asigna soportes, proyectos o tareas con límite de horas.
                </p>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-sm btn-secondary" onclick="if(window.SideDrawerUtils) SideDrawerUtils.close(); showSection('tarifario');">Ir a Tarifario</button>
                    <button type="button" class="btn btn-sm btn-secondary" onclick="if(window.SideDrawerUtils) SideDrawerUtils.close(); showSection('crear-asignacion');">Crear Asignación</button>
                </div>
            </div>

            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px;">
                <h4 style="margin: 0 0 6px; color: #0f172a; font-size: 0.95rem;">
                    <i class="fa-solid fa-clock" style="color: #e11d48;"></i> 3. Timesheets Semanales, Permisos y Horas Extras
                </h4>
                <p style="margin: 0 0 10px; font-size: 0.84rem; color: #475569; line-height: 1.5;">
                    Los consultores capturan sus horas con evidencia y detalle obligatorios en horario oficial de México (ventana viernes–sábado). Desde Timesheets Semanales puedes revisar <strong>Detalle y Evidencias</strong>, aprobar/rechazar, autorizar permisos de fin de semana o prórrogas, resolver horas extras y consultar consultores pendientes de envío.
                </p>
                <button type="button" class="btn btn-sm btn-secondary" onclick="if(window.SideDrawerUtils) SideDrawerUtils.close(); showSection('timesheets-semanales');">Ir a Timesheets Semanales</button>
            </div>

            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px;">
                <h4 style="margin: 0 0 6px; color: #0f172a; font-size: 0.95rem;">
                    <i class="fa-solid fa-file-invoice-dollar" style="color: #ea580c;"></i> 4. Facturación y Exportación
                </h4>
                <p style="margin: 0 0 10px; font-size: 0.84rem; color: #475569; line-height: 1.5;">
                    Genera reportes en Excel/PDF y controla periodos de facturación con cierre y congelamiento de horas aprobadas.
                </p>
                <button type="button" class="btn btn-sm btn-secondary" onclick="if(window.SideDrawerUtils) SideDrawerUtils.close(); showSection('reportes-aprobados');">Ir a Reportes</button>
            </div>

            <div style="text-align: center; font-size: 0.8rem; color: #64748b; padding-top: 6px; border-top: 1px solid #e2e8f0;">
                ¿Necesitas ayuda adicional? Escribe a <strong>soporte@grupoitarvic.com</strong>
            </div>
        </div>
    `;

    if (window.SideDrawerUtils) {
        SideDrawerUtils.open('Documentación del Portal ARVIC', docHtml);
    } else if (typeof showNotification === 'function') {
        showNotification('Consulta la guía en el Centro de Ayuda o escribe a soporte@grupoitarvic.com', 'info');
    }
}

function contactAdvisor() {
    const helpPanel = document.getElementById('helpPanel');
    if (helpPanel && helpPanel.classList.contains('active')) {
        toggleHelpPanel();
    }

    const contactHtml = `
        <div style="padding: 8px; display: flex; flex-direction: column; gap: 16px;">
            <div style="background: #0f172a; color: white; padding: 18px; border-radius: 10px;">
                <h3 style="margin: 0 0 6px; font-size: 1.1rem; color: white;">
                    <i class="fa-solid fa-headset"></i> Soporte y Asesoría ARVIC
                </h3>
                <p style="margin: 0; font-size: 0.84rem; color: #cbd5e1; line-height: 1.45;">
                    Elige el canal más rápido para resolver dudas técnicas o contactar al equipo de soporte.
                </p>
            </div>

            <div style="display: flex; flex-direction: column; gap: 12px;">
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                    <div>
                        <strong style="color: #0f172a; display: block; font-size: 0.92rem;"><i class="fa-solid fa-robot" style="color: #2563eb;"></i> Asistente Virtual IA</strong>
                        <span style="font-size: 0.82rem; color: #64748b;">Respuestas inmediatas y envío de tickets técnicos.</span>
                    </div>
                    <button type="button" class="btn btn-sm btn-primary" onclick="if(window.SideDrawerUtils) SideDrawerUtils.close(); if(window.supportBot) window.supportBot.togglePanel(true);">
                        Abrir IA
                    </button>
                </div>

                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                    <div>
                        <strong style="color: #0f172a; display: block; font-size: 0.92rem;"><i class="fa-solid fa-comments" style="color: #0284c7;"></i> Chat Interno en Tiempo Real</strong>
                        <span style="font-size: 0.82rem; color: #64748b;">Comunícate directamente con tu equipo y consultores.</span>
                    </div>
                    <button type="button" class="btn btn-sm btn-secondary" onclick="if(window.SideDrawerUtils) SideDrawerUtils.close(); if(window.chatWidget) window.chatWidget.toggleChat(true);">
                        Abrir Chat
                    </button>
                </div>

                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                    <div>
                        <strong style="color: #0f172a; display: block; font-size: 0.92rem;"><i class="fa-solid fa-envelope" style="color: #16a34a;"></i> Correo de Soporte Técnico</strong>
                        <span style="font-size: 0.82rem; color: #64748b;">soporte@grupoitarvic.com</span>
                    </div>
                    <a href="mailto:soporte@grupoitarvic.com?subject=Soporte%20Portal%20ARVIC" class="btn btn-sm btn-secondary" style="text-decoration: none;">
                        Enviar Correo
                    </a>
                </div>
            </div>
        </div>
    `;

    if (window.SideDrawerUtils) {
        SideDrawerUtils.open('Contactar a un Asesor', contactHtml);
    } else if (window.supportBot) {
        window.supportBot.togglePanel(true);
    }
}

window.showDocumentationModal = showDocumentationModal;
window.contactAdvisor = contactAdvisor;
window.navigateFromHelp = navigateFromHelp;
window.toggleHelpPanel = toggleHelpPanel;

// === PANEL DE NOTIFICACIONES ===
let notifCurrentUserId = null;

function toggleNotificationsPanel() {
    const panel = document.getElementById('notificationsPanel');
    const btn = document.querySelector('.nav-action-btn[title="Notificaciones"]');
    if (!panel) return;

    // Close help panel if open
    const helpPanel = document.getElementById('helpPanel');
    if (helpPanel && helpPanel.classList.contains('active')) {
        toggleHelpPanel();
    }

    const isOpen = panel.classList.contains('active');
    
    if (isOpen) {
        panel.classList.remove('active');
        if (btn) btn.classList.remove('active');
        document.removeEventListener('click', closeNotifOnOutsideClick);
    } else {
        panel.classList.add('active');
        if (btn) btn.classList.add('active');
        loadNotifications();
        setTimeout(() => {
            document.addEventListener('click', closeNotifOnOutsideClick);
        }, 100);
    }
}

function closeNotifOnOutsideClick(e) {
    const panel = document.getElementById('notificationsPanel');
    const btn = document.querySelector('.nav-action-btn[title="Notificaciones"]');
    if (!panel) return;
    
    if (!panel.contains(e.target) && !btn.contains(e.target)) {
        panel.classList.remove('active');
        if (btn) btn.classList.remove('active');
        document.removeEventListener('click', closeNotifOnOutsideClick);
    }
}

async function loadNotifications() {
    const userId = notifCurrentUserId || 'admin';
    try {
        const notifications = await window.PortalDB.getNotifications(userId);
        renderNotifications(notifications);
    } catch (error) {
        console.error('Error cargando notificaciones:', error);
    }
}

let _cachedNotifications = [];
let _currentNotifTab = 'all';

function filterNotifTab(tab, btn) {
    _currentNotifTab = tab;
    document.querySelectorAll('.notif-tab').forEach(t => t.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderNotifications(_cachedNotifications, true);
}

function getNotificationRelatedStatus(n) {
    if (!n) return null;
    const relId = n.relatedId || '';

    // 1. Si apunta a un timesheet semanal (ts_...)
    const allTs = (window.PortalDB && typeof window.PortalDB.getTimesheets === 'function')
        ? window.PortalDB.getTimesheets() || {}
        : {};
    if (relId && allTs[relId]) {
        return allTs[relId].status || null;
    }

    // 2. Si apunta a un reporte individual
    if (relId && currentData && currentData.reports) {
        const rep = currentData.reports[relId] ||
            Object.values(currentData.reports).find(r => r.reportId === relId || r.id === relId);
        if (rep && rep.status) return rep.status;
    }

    // 3. Compatibilidad con notificaciones legacy de reportes/timesheet sin relatedId
    if (!relId && n.type === 'report_created') {
        const msg = (n.message || '').toLowerCase();
        const uidMatch = (n.message || '').match(/\b(USR\d+|ADM\d+)\b/i);
        const extractedUid = uidMatch ? uidMatch[1].toUpperCase() : '';
        const userTimesheets = Object.values(allTs).filter(ts => {
            if (extractedUid && String(ts.userId || '').toUpperCase() === extractedUid) return true;
            const uName = (ts.userName || '').trim().toLowerCase();
            return uName && uName.length >= 4 && msg.includes(uName);
        });
        if (userTimesheets.length > 0 && !userTimesheets.some(ts => ts.status === 'Pendiente')) {
            const latest = userTimesheets.sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart))[0];
            if (latest && (latest.status === 'Aprobado' || latest.status === 'Rechazado')) {
                return latest.status;
            }
        }
    }

    return null;
}

function deleteNotificationSilently(notificationId) {
    if (!notificationId || !window.PortalDB || !window.PortalDB.API_URL) return Promise.resolve();
    const headers = typeof window.PortalDB.getHeaders === 'function'
        ? window.PortalDB.getHeaders()
        : { 'Authorization': `Bearer ${localStorage.getItem('arvic_token') || ''}` };
    return fetch(`${window.PortalDB.API_URL}/notifications/${notificationId}`, {
        method: 'DELETE',
        headers
    }).catch(() => {});
}

function renderNotifications(notifications, isFilterOnly = false) {
    const container = document.getElementById('notificationsList');
    if (!container) return;

    if (!isFilterOnly) {
        const rawList = notifications || [];
        const activeList = [];
        const staleToDelete = [];

        rawList.forEach(n => {
            const isCorrectionRequest = n.type === 'report_resubmitted' &&
                ((n.title || '').toLowerCase().includes('corrección') || (n.title || '').toLowerCase().includes('solicitud'));
            const relStatus = (n.type === 'report_created' || n.type === 'report_resubmitted')
                ? getNotificationRelatedStatus(n)
                : null;
            if (isCorrectionRequest) {
                // La solicitud de corrección aplica sobre un timesheet Aprobado; solo se depura cuando ya fue reabierto (Rechazado)
                if (relStatus === 'Rechazado') {
                    staleToDelete.push(n.notificationId);
                } else {
                    activeList.push(n);
                }
            } else if (relStatus === 'Aprobado' || relStatus === 'Rechazado') {
                staleToDelete.push(n.notificationId);
            } else {
                activeList.push(n);
            }
        });

        _cachedNotifications = activeList;

        // Depurar en segundo plano las notificaciones ya resueltas que hubieran quedado en BD
        if (staleToDelete.length > 0) {
            Promise.all(staleToDelete.map(id => deleteNotificationSilently(id))).then(() => {
                updateNotificationBadge();
            });
        }
    }

    const allBadge = document.getElementById('notifTabAllBadge');
    if (allBadge) {
        const unreadCount = _cachedNotifications.filter(n => !n.read).length;
        allBadge.textContent = unreadCount;
    }

    let filtered = _cachedNotifications;
    if (_currentNotifTab === 'pending') {
        filtered = _cachedNotifications.filter(n =>
            !n.read || n.type === 'report_created' || n.type === 'report_resubmitted' || n.type === 'contract_signed'
        );
    } else if (_currentNotifTab === 'system') {
        filtered = _cachedNotifications.filter(n => n.type === 'system');
    }

    if (!filtered || filtered.length === 0) {
        container.innerHTML = `
            <div class="notif-empty">
                <i class="fa-solid fa-bell-slash"></i>
                <p>No hay notificaciones</p>
            </div>
        `;
        return;
    }

    const iconMap = {
        'report_created': 'fa-solid fa-clock',
        'report_approved': 'fa-solid fa-circle-check',
        'report_rejected': 'fa-solid fa-circle-xmark',
        'report_resubmitted': 'fa-solid fa-rotate',
        'assignment_new': 'fa-solid fa-clipboard-list',
        'contract_assigned': 'fa-solid fa-file-signature',
        'contract_signed': 'fa-solid fa-file-lines',
        'user_registered': 'fa-solid fa-user-plus',
        'system': 'fa-solid fa-gear'
    };

    container.innerHTML = filtered.map(n => {
        const relStatus = getNotificationRelatedStatus(n);
        let actionButtons = '';
        if (n.type === 'contract_signed' || n.type === 'contract_assigned') {
            actionButtons = `<button class="notif-action-btn" onclick="event.stopPropagation(); handleNotificationClick('${n.notificationId}', '${n.type}', '${n.relatedId || ''}', this.closest('.notif-item'))">Ver Documento</button>`;
        } else if (n.type === 'report_created' || n.type === 'report_validated') {
            if (relStatus === 'Aprobado') {
                actionButtons = `<span style="display:inline-flex; align-items:center; gap:5px; font-size:0.75rem; font-weight:600; color:#047857; background:#ecfdf5; border:1px solid #a7f3d0; padding:3px 10px; border-radius:999px;"><i class="fa-solid fa-circle-check"></i> Aprobado</span>`;
            } else if (relStatus === 'Rechazado') {
                actionButtons = `<span style="display:inline-flex; align-items:center; gap:5px; font-size:0.75rem; font-weight:600; color:#b91c1c; background:#fef2f2; border:1px solid #fecaca; padding:3px 10px; border-radius:999px;"><i class="fa-solid fa-circle-xmark"></i> Rechazado</span>`;
            } else if (relStatus === 'Validado' && isOperationalAdminUser()) {
                actionButtons = `<span class="status-badge-validated"><i class="fa-solid fa-clipboard-check"></i> Validado</span>`;
            } else {
                const approveBtnLabel = isOperationalAdminUser()
                    ? 'Validar'
                    : (n.type === 'report_validated' || relStatus === 'Validado' ? 'Aprobación Final' : 'Aprobar');
                actionButtons = `
                    <div class="notif-actions-group" onclick="event.stopPropagation()">
                        <button class="notif-action-btn primary" onclick="handleNotificationReportAction('${n.notificationId}', '${n.relatedId || ''}', 'approve', this.closest('.notif-item'))">${approveBtnLabel}</button>
                        <button class="notif-action-btn secondary" onclick="handleNotificationReportAction('${n.notificationId}', '${n.relatedId || ''}', 'reject', this.closest('.notif-item'))">Rechazar</button>
                    </div>`;
            }
        } else if (n.type === 'report_resubmitted') {
            actionButtons = `<button class="notif-action-btn" onclick="event.stopPropagation(); handleNotificationClick('${n.notificationId}', '${n.type}', '${n.relatedId || ''}', this.closest('.notif-item'))">Ver Historial</button>`;
        }

        let resolvedIcon = n.icon || iconMap[n.type] || 'fa-solid fa-bell';
        const titleLower = (n.title || '').toLowerCase();
        const relStr = String(n.relatedId || '');
        if (!n.icon) {
            if (relStr.startsWith('chat_') || titleLower.includes('chat')) {
                resolvedIcon = 'fa-solid fa-comments';
            } else if (relStr.startsWith('perm_') || titleLower.includes('fin de semana') || titleLower.includes('extemporáneo')) {
                resolvedIcon = 'fa-solid fa-key';
            } else if (titleLower.includes('horas extras')) {
                resolvedIcon = 'fa-solid fa-triangle-exclamation';
            }
        }

        return `
            <div class="notif-item ${n.read ? '' : 'unread'}" 
                 data-notif-id="${n.notificationId}"
                 data-type="${n.type}"
                 onclick="handleNotificationClick('${n.notificationId}', '${n.type}', '${n.relatedId || ''}', this)">
                <div class="notif-icon type-${n.type}">
                    <i class="${resolvedIcon}"></i>
                </div>
                <div class="notif-body">
                    <div class="notif-header-line">
                        <span class="notif-title">${n.title}</span>
                        <span class="notif-time">${timeAgo(n.createdAt)}</span>
                    </div>
                    <div class="notif-message">${n.message}</div>
                    ${actionButtons ? `<div class="notif-actions-wrapper">${actionButtons}</div>` : ''}
                </div>
                ${!n.read ? '<span class="notif-unread-dot"></span>' : ''}
            </div>
        `;
    }).join('');
}

function timeAgo(dateStr) {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'Ahora mismo';
    if (diffMin < 60) return `Hace ${diffMin} min`;
    if (diffHr < 24) return `Hace ${diffHr} hr${diffHr > 1 ? 's' : ''}`;
    if (diffDay < 7) return `Hace ${diffDay} día${diffDay > 1 ? 's' : ''}`;
    return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

async function handleNotificationClick(notifId, type, relatedId, element) {
    // 1. Marcar como leída
    try {
        await window.PortalDB.markNotificationAsRead(notifId);
        if (element) {
            element.classList.remove('unread');
            const dot = element.querySelector('.notif-unread-dot');
            if (dot) dot.remove();
        }
        updateNotificationBadge();
    } catch (error) {
        console.error('Error marcando notificación:', error);
    }

    // 2. Cerrar el panel de notificaciones
    const panel = document.getElementById('notificationsPanel') || document.getElementById('notifPanel');
    const notifBtn = document.querySelector('.nav-action-btn[title="Notificaciones"]');
    if (panel) panel.classList.remove('active');
    if (notifBtn) notifBtn.classList.remove('active');

    // Recuperar metadatos reales de la notificación (sin mezclar texto de botones)
    const notifObj = (_cachedNotifications || []).find(n => n.notificationId === notifId) || null;
    const rawTitle = notifObj?.title || element?.querySelector('.notif-title')?.textContent || '';
    const rawMsg = notifObj?.message || element?.querySelector('.notif-message')?.textContent || '';
    const combinedText = `${rawTitle} ${rawMsg}`.toLowerCase();
    const relId = (relatedId || notifObj?.relatedId || '').trim();
    const actionUrl = (notifObj?.actionUrl || '').trim();

    // A) NOTIFICACIONES DE CHAT EN VIVO → abrir el widget en la conversación exacta
    const isChatNotif = relId.startsWith('chat_') || actionUrl === 'chat' ||
        combinedText.includes('mensaje de chat') || combinedText.includes('nuevo mensaje de');
    if (isChatNotif) {
        let chatUserId = relId.startsWith('chat_') ? relId.replace(/^chat_/, '') : '';
        if (!chatUserId) {
            const idMatch = rawMsg.match(/\b(USR\d+|ADM\d+|CLI\d+|admin)\b/i);
            if (idMatch) chatUserId = idMatch[1];
        }
        if (window.chatWidget && typeof window.chatWidget.openChatWithUser === 'function') {
            await window.chatWidget.openChatWithUser(chatUserId);
            return;
        }
        if (window.chatWidget && typeof window.chatWidget.toggleChat === 'function') {
            window.chatWidget.toggleChat(true);
            return;
        }
    }

    // B) PERMISOS DE TIMESHEET (Fin de semana / Prórroga extemporánea)
    if (actionUrl === 'permisos-timesheet' || relId.startsWith('perm_') || combinedText.includes('fin de semana') || combinedText.includes('extemporáneo') || combinedText.includes('prórroga')) {
        if (typeof showSection === 'function') await showSection('permisos-timesheet');
        return;
    }

    // C) TARIFAS PENDIENTES (creadas por Project Manager)
    if (actionUrl === 'tarifario' || combinedText.includes('pendiente de tarifa')) {
        if (typeof showSection === 'function') await showSection('tarifario');
        return;
    }

    // D) TIMESHEET SEMANAL (ts_...) O HORAS EXTRAS
    if (relId.startsWith('ts_')) {
        if (typeof showSection === 'function') await showSection('timesheets-semanales');
        if (typeof viewAdminTimesheetDetail === 'function') {
            await viewAdminTimesheetDetail(relId);
        }
        return;
    }

    // E) REPORTES DE HORAS / TIMESHEETS (con relatedId de reporte o legacy sin relatedId)
    const isReportNotif = ['report_created', 'report_validated', 'report_resubmitted', 'report_approved', 'report_rejected'].includes(type) ||
        relId.startsWith('REP') || relId.startsWith('rep_') ||
        combinedText.includes('reporte de horas') || combinedText.includes('reportes de horas') || combinedText.includes('timesheet');

    if (isReportNotif) {
        try {
            if (window.PortalDB && typeof window.PortalDB.getReports === 'function') {
                await window.PortalDB.getReports();
            }
            const allTs = (window.PortalDB && typeof window.PortalDB.getTimesheets === 'function')
                ? (window.PortalDB.getTimesheets() || {})
                : {};
            const tsList = Object.values(allTs);

            // 1. Si el relatedId pertenece a un Timesheet semanal, abrir exactamente ese Timesheet
            let matchedTs = null;
            if (relId) {
                matchedTs = allTs[relId] || tsList.find(t => Array.isArray(t.generatedReportIds) && t.generatedReportIds.includes(relId));
            }
            // 2. Si es notificación legacy sin relatedId (ej. "El consultor ... (USR1399) envió 8.0 hrs..."), emparejar por userId o nombre
            if (!matchedTs) {
                const userIdMatch = rawMsg.match(/\b(USR\d+|ADM\d+)\b/i);
                const extractedUid = userIdMatch ? userIdMatch[1].toUpperCase() : '';
                const candidates = tsList.filter(t => {
                    if (extractedUid && String(t.userId || '').toUpperCase() === extractedUid) return true;
                    const uName = (t.userName || '').trim().toLowerCase();
                    return uName && uName.length >= 4 && rawMsg.toLowerCase().includes(uName);
                }).sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart));
                matchedTs = candidates.find(t => t.status === 'Pendiente') || candidates[0] || null;
            }

            if (matchedTs && typeof viewAdminTimesheetDetail === 'function') {
                if (typeof showSection === 'function') await showSection('timesheets-semanales');
                await viewAdminTimesheetDetail(matchedTs.timesheetId);
                return;
            }

            // 3. Si es reporte individual fuera de timesheet, abrir su modal exacto con viewReport()
            if (relId) {
                if (!currentData.reports || !currentData.reports[relId]) {
                    await loadCurrentData();
                }
                const rep = currentData.reports?.[relId] ||
                    Object.values(currentData.reports || {}).find(r => r.reportId === relId || r.id === relId);
                if (rep) {
                    const targetSec = (rep.status === 'Aprobado' || rep.status === 'Rechazado') ? 'reportes-aprobados' : 'timesheets-semanales';
                    if (typeof showSection === 'function') await showSection(targetSec);
                    if (typeof viewReport === 'function') {
                        await viewReport(rep.reportId || rep.id || relId);
                        return;
                    }
                }
            }
        } catch (repErr) {
            console.warn('No se pudo abrir detalle exacto de reporte/timesheet:', repErr);
        }
    }

    // E) DOCUMENTO FIRMADO / CONVENIO / PROYECTO / SOPORTE → abrir el expediente exacto del proyecto o soporte
    const isContractNotif = type === 'contract_signed' || type === 'contract_assigned' ||
        combinedText.includes('documento firmado') || combinedText.includes('formalizado') ||
        combinedText.includes('convenio') || combinedText.includes('contrato') || combinedText.includes('sow');

    if (isContractNotif) {
        try {
            if (!currentData.projects || Object.keys(currentData.projects).length === 0) {
                await loadCurrentData();
            }
            const projects = Object.values(currentData.projects || {});
            const supports = Object.values(currentData.supports || {});

            // Extraer nombre entre paréntesis en el título, ej: "Documento Firmado Subido (PEGE-S Truncking)"
            const parenMatch = rawTitle.match(/\(([^)]+)\)/);
            const parenName = parenMatch ? parenMatch[1].trim().toLowerCase() : '';

            let matchedProject = projects.find(p =>
                (relId && (p.projectId === relId || p.id === relId)) ||
                (parenName && (p.name || '').trim().toLowerCase() === parenName) ||
                (p.name && p.name.length >= 4 && combinedText.includes(p.name.toLowerCase()))
            );
            let matchedSupport = !matchedProject ? supports.find(s =>
                (relId && (s.supportId === relId || s.id === relId)) ||
                (parenName && (s.name || '').trim().toLowerCase() === parenName) ||
                (s.name && s.name.length >= 4 && combinedText.includes(s.name.toLowerCase()))
            ) : null;

            if (matchedProject) {
                if (typeof showSection === 'function') await showSection('proyectos');
                if (typeof openProjectExpediente === 'function') {
                    await openProjectExpediente(matchedProject.projectId || matchedProject.id, matchedProject.name);
                    return;
                }
            }
            if (matchedSupport) {
                if (typeof showSection === 'function') await showSection('soportes');
                if (typeof openSupportExpediente === 'function') {
                    await openSupportExpediente(matchedSupport.supportId || matchedSupport.id, matchedSupport.name);
                    return;
                }
            }
        } catch (docErr) {
            console.warn('No se pudo abrir expediente exacto del documento:', docErr);
        }
    }

    // 3. Fallback a la sección correspondiente
    const sectionMap = {
        'report_created':      'timesheets-semanales',
        'report_resubmitted':  'timesheets-semanales',
        'report_approved':     'reportes-aprobados',
        'report_rejected':     'reportes-aprobados',
        'assignment_new':      'lista-asignaciones',
        'contract_assigned':   'proyectos',
        'contract_signed':     'proyectos',
        'user_registered':     'consultores',
        'system':              'panel-general'
    };

    let section = sectionMap[type];
    if (combinedText.includes('machote') || combinedText.includes('plantilla')) {
        section = 'machotes';
    } else if (combinedText.includes('empresa') || combinedText.includes('rfc') || combinedText.includes('domicilio')) {
        section = 'empresas';
    } else if (combinedText.includes('proyecto') || combinedText.includes('sow') || combinedText.includes('contrato') || combinedText.includes('firmado')) {
        section = 'proyectos';
    } else if (combinedText.includes('reporte') || combinedText.includes('hora') || combinedText.includes('timesheet')) {
        section = 'timesheets-semanales';
    } else if (combinedText.includes('consultor')) {
        section = 'consultores';
    }

    if (!section) section = 'panel-general';

    if (typeof showSection === 'function') {
        await showSection(section);
    }
}

async function handleNotificationReportAction(notifId, relatedId, action, element) {
    // 1. Marcar notificación como leída
    try {
        await window.PortalDB.markNotificationAsRead(notifId);
        if (element) {
            element.classList.remove('unread');
            const dot = element.querySelector('.notif-unread-dot');
            if (dot) dot.remove();
        }
        updateNotificationBadge();
    } catch (error) {
        console.error('Error marcando notificación:', error);
    }

    // 2. Cerrar el panel de notificaciones
    const panel = document.getElementById('notificationsPanel') || document.getElementById('notifPanel');
    const notifBtn = document.querySelector('.nav-action-btn[title="Notificaciones"]');
    if (panel) panel.classList.remove('active');
    if (notifBtn) notifBtn.classList.remove('active');

    const notifObj = (_cachedNotifications || []).find(n => n.notificationId === notifId) || null;
    const rawMsg = notifObj?.message || element?.querySelector('.notif-message')?.textContent || '';
    let targetRelId = (relatedId || notifObj?.relatedId || '').trim();

    // 3. Si es una notificación de Timesheet semanal (ts_...) o legacy sin relatedId
    if (!targetRelId || targetRelId.startsWith('ts_')) {
        if (typeof showSection === 'function') {
            await showSection('timesheets-semanales');
        }
        if (window.PortalDB && typeof window.PortalDB.getReports === 'function') {
            try { await window.PortalDB.getReports(); } catch (e) {}
        }
        const allTs = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
        let ts = targetRelId ? allTs[targetRelId] : null;

        // Resolver timesheet para notificaciones legacy sin relatedId
        if (!ts && !targetRelId) {
            const uidMatch = rawMsg.match(/\b(USR\d+|ADM\d+)\b/i);
            const extractedUid = uidMatch ? uidMatch[1].toUpperCase() : '';
            const candidates = Object.values(allTs).filter(t => {
                if (extractedUid && String(t.userId || '').toUpperCase() === extractedUid) return true;
                const uName = (t.userName || '').trim().toLowerCase();
                return uName && uName.length >= 4 && rawMsg.toLowerCase().includes(uName);
            }).sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart));
            ts = candidates.find(t => t.status === 'Pendiente') || candidates[0] || null;
            if (ts) targetRelId = ts.timesheetId;
        }

        if (!ts) {
            if (typeof showNotification === 'function') {
                showNotification('No se encontró un timesheet pendiente asociado a esta notificación.', 'info');
            }
            await deleteNotificationSilently(notifId);
            loadNotifications();
            updateNotificationBadge();
            return;
        }

        const canActOnTs = isSuperAdminUser()
            ? (ts.status === 'Pendiente' || ts.status === 'Validado')
            : (ts.status === 'Pendiente');

        if (!canActOnTs) {
            if (typeof showNotification === 'function') {
                showNotification(`Este timesheet ya fue procesado (estado actual: ${ts.status}).`, 'info');
            }
            await deleteNotificationSilently(notifId);
            loadNotifications();
            updateNotificationBadge();
            return;
        }

        let ok = false;
        if (action === 'approve' && typeof approveTimesheet === 'function') {
            ok = await approveTimesheet(ts.timesheetId);
        } else if (action === 'reject' && typeof rejectTimesheet === 'function') {
            ok = await rejectTimesheet(ts.timesheetId);
        }
        if (ok) {
            await deleteNotificationSilently(notifId);
            loadNotifications();
            updateNotificationBadge();
        }
        return;
    }

    // 4. Si es un reporte individual, navegar a timesheets semanales y ejecutar acción
    if (typeof showSection === 'function') {
        await showSection('timesheets-semanales');
    }

    try {
        await loadCurrentData(true);
        const report = currentData.reports?.[targetRelId] ||
            Object.values(currentData.reports || {}).find(r => r.reportId === targetRelId || r.id === targetRelId);

        if (!report) {
            if (typeof showNotification === 'function') {
                showNotification('Este reporte ya no existe o fue reemplazado.', 'info');
            }
            await deleteNotificationSilently(notifId);
            loadNotifications();
            updateNotificationBadge();
            return;
        }

        const canActOnRep = isSuperAdminUser()
            ? (report.status === 'Pendiente' || report.status === 'Resubmitted' || report.status === 'Validado')
            : (report.status === 'Pendiente' || report.status === 'Resubmitted');

        if (!canActOnRep) {
            if (typeof showNotification === 'function') {
                showNotification(`Este reporte ya fue procesado (estado actual: ${report.status}).`, 'info');
            }
            await deleteNotificationSilently(notifId);
            loadNotifications();
            updateNotificationBadge();
            return;
        }

        const targetId = report.reportId || report.id || targetRelId;
        if (action === 'approve' && typeof approveReport === 'function') {
            await approveReport(targetId);
        } else if (action === 'reject' && typeof rejectReport === 'function') {
            await rejectReport(targetId);
        }
        await deleteNotificationSilently(notifId);
        loadNotifications();
        updateNotificationBadge();
    } catch (error) {
        console.error('Error ejecutando acción desde notificación:', error);
    }
}

window.filterNotifTab = filterNotifTab;
window.handleNotificationReportAction = handleNotificationReportAction;

// Mantener compatibilidad por si se llama desde otro lado
async function markNotificationRead(notifId, element) {
    await handleNotificationClick(notifId, null, null, element);
}

async function markAllNotificationsRead() {
    const userId = notifCurrentUserId || 'admin';
    try {
        await window.PortalDB.markAllNotificationsAsRead(userId);
        console.log('Todas las notificaciones marcadas como leídas');
        loadNotifications();
        updateNotificationBadge();
    } catch (error) {
        console.error('Error marcando todas:', error);
    }
}

async function updateNotificationBadge() {
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    if (!token || window.AuthSys?._isRedirecting) return;

    const userId = notifCurrentUserId || 'admin';
    try {
        const count = await window.PortalDB.getUnreadNotificationCount(userId);
        const badge = document.getElementById('notifyBadge');
        if (badge) {
            if (count > 0) {
                badge.textContent = count > 99 ? '99+' : count;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        }
    } catch (error) {
        console.error('Error actualizando badge:', error);
    }
}

// Auto-actualizar badge cada 30 segundos (pausado si la pestaña está oculta o cerrando sesión)
setInterval(() => {
    const hasToken = !!(localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token'));
    if (window.PortalDB && !document.hidden && hasToken && !window.AuthSys?._isRedirecting) {
        updateNotificationBadge();
    }
}, 30000);

// Iniciar badge al cargar
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        // Detectar userId del admin
        const user = window.AuthSys?.getCurrentUser?.();
        if (user) {
            notifCurrentUserId = user.userId;
        }
        updateNotificationBadge();
    }, 2000);
});

// Función helper para crear notificaciones desde otros flujos
async function sendNotification(userId, type, title, message, relatedId = null) {
    try {
        const iconMap = {
            'report_created': 'fa-solid fa-file-circle-plus',
            'report_approved': 'fa-solid fa-circle-check',
            'report_rejected': 'fa-solid fa-circle-xmark',
            'report_resubmitted': 'fa-solid fa-rotate',
            'assignment_new': 'fa-solid fa-clipboard-list',
            'user_registered': 'fa-solid fa-user-plus',
            'system': 'fa-solid fa-gear'
        };

        await window.PortalDB.createNotification({
            userId,
            type,
            title,
            message,
            icon: iconMap[type] || 'fa-solid fa-bell',
            relatedId
        });
    } catch (error) {
        console.error('Error enviando notificación:', error);
    }
}

let dataCacheTimestamp = null;
let currentReportFilter = 'all';
let currentApprovedReportFilter = 'all';
const CACHE_DURATION = 5 * 60 * 1000;

// Aquí se configuran la sección de reportes de Arvic
const ARVIC_REPORTS = {
    'consolidado-tickets': {
        name: 'Consolidado por Tickets / Requerimientos',
        icon: '<i class="fa-solid fa-ticket"></i>',
        tone: 'violet',
        category: 'control',
        badge: 'NUEVO · 2 Hojas',
        isNew: true,
        description: 'Cruce completo de tickets abiertos, consultores, horas acumuladas, costos, cobros y margen con bitácora de actividades',
        audience: '<i class="fa-solid fa-crown"></i> Seguimiento y Facturación',
        filters: ['client', 'support', 'time'],
        structure: ['TICKET', 'DESCRIPCIÓN', 'EMPRESA / SERVICIO', 'CONSULTORES', 'ACTIVIDADES', 'HORAS', 'COSTO', 'COBRO', 'MARGEN'],
        editableFields: [],
        excelTitle: 'CONSOLIDADO POR TICKETS Y REQUERIMIENTOS',
        specialFormat: 'tickets-consolidado'
    },
    'remanente': {
        name: 'Reporte Remanente',
        icon: '<i class="fa-solid fa-chart-pie"></i>',
        tone: 'blue',
        category: 'control',
        badge: 'Semanal + Bolsa',
        description: 'Control mensual dividido por semanas con seguimiento automático de bolsa de horas contratada, saldo remanente y proyectos',
        audience: '<i class="fa-solid fa-crown"></i> Seguimiento de Bolsa',
        filters: ['client', 'supportType', 'month', 'project'],
        structure: ['Total de Horas', 'SEMANA 1', 'SEMANA 2', 'SEMANA 3', 'SEMANA 4'],
        editableFields: ['TIEMPO', 'TARIFA'],
        excelTitle: 'REPORTE REMANENTE',
        specialFormat: 'weekly'
    },
    'proyecto-general': {
        name: 'Proyecto (General)',
        icon: '<i class="fa-solid fa-folder-open"></i>',
        tone: 'teal',
        category: 'control',
        badge: 'Excel 2 Hojas + PDF',
        description: 'Consolidado de todos los proyectos con recursos asignados, horas aprobadas y cálculo de totales',
        audience: '<i class="fa-solid fa-crown"></i> Administradores y Gerentes',
        filters: ['time', 'project'],
        structure: ['ID EMPRESA', 'CONSULTOR', 'ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL'],
        editableFields: ['TIEMPO', 'TARIFA'],
        excelTitle: 'PROYECTO GENERAL'
    },
    'pago-consultor-general': { 
        name: 'Pago Consultor Soporte (General)',
        icon: '<i class="fa-solid fa-money-bill-wave"></i>',
        tone: 'emerald',
        category: 'pagos',
        badge: 'Excel 2 Hojas + PDF',
        description: 'Resumen global de soportes y tareas con cálculo de honorarios a pagar para todos los consultores',
        audience: '<i class="fa-solid fa-crown"></i> Nómina / Pagos',
        filters: ['time', 'support'],
        structure: ['ID EMPRESA', 'CONSULTOR', 'SOPORTE', 'ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL'],
        editableFields: ['TIEMPO', 'TARIFA'],  
        excelTitle: 'RESUMEN DE PAGO A CONSULTOR'
    },
    'pago-consultor-especifico': {
        name: 'Pago Consultor Soporte (Consultor)',
        icon: '<i class="fa-solid fa-user-tie"></i>',
        tone: 'emerald',
        category: 'pagos',
        badge: 'Excel 2 Hojas + PDF',
        description: 'Desglose individual de soportes y tareas de un consultor específico con filtros por periodo',
        audience: '<i class="fa-solid fa-user"></i> Pago Individual',
        filters: ['consultant', 'support', 'time'],
        structure: ['ID EMPRESA', 'CONSULTOR', 'SOPORTE', 'ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL'],
        editableFields: ['TIEMPO', 'TARIFA'],
        excelTitle: 'PAGO A CONSULTOR'
    },
    'proyecto-consultor': {
        name: 'Proyecto (Consultor)',
        icon: '<i class="fa-solid fa-user-gear"></i>',
        tone: 'emerald',
        category: 'pagos',
        badge: 'Excel 2 Hojas + PDF',
        description: 'Horas y pagos en proyectos asignados a un consultor específico para control individual',
        audience: '<i class="fa-solid fa-user"></i> Pago Proyectos',
        filters: ['consultant', 'project', 'time'],
        structure: ['ID EMPRESA', 'CONSULTOR', 'ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL'],
        editableFields: ['TIEMPO', 'TARIFA'],
        excelTitle: 'PROYECTO POR CONSULTOR'
    },
    'cliente-soporte': {
        name: 'Cliente Soporte (Cliente)',
        icon: '<i class="fa-solid fa-headset"></i>',
        tone: 'amber',
        category: 'clientes',
        badge: 'Entregable + Detalle',
        description: 'Soportes y tareas brindados a un cliente específico con tabla resumen y bitácora de actividades',
        audience: '<i class="fa-solid fa-building"></i> Clientes',
        filters: ['client', 'support', 'time'],
        structure: ['SOPORTE', 'ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL'],
        editableFields: ['TIEMPO', 'TARIFA'],
        excelTitle: 'REPORTE DE SOPORTE A CLIENTE'
    },
    'proyecto-cliente': {
        name: 'Proyecto (Cliente)',
        icon: '<i class="fa-solid fa-building"></i>',
        tone: 'amber',
        category: 'clientes',
        badge: 'Entregable + Detalle',
        description: 'Proyectos de un cliente específico con presentación ejecutiva para validación externa',
        audience: '<i class="fa-solid fa-building"></i> Clientes',
        filters: ['client', 'project', 'time'],
        structure: ['ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL'],
        editableFields: ['TIEMPO', 'TARIFA'],
        excelTitle: 'REPORTE DE PROYECTO A CLIENTE'
    },
    'reporte-actividades': {
        name: 'Reporte de Actividades',
        icon: '<i class="fa-solid fa-file-lines"></i>',
        tone: 'blue',
        category: 'clientes',
        badge: 'Semanal o Por Rango',
        description: 'Formato oficial con firmas (2 hojas: Reporte + Detalle) por semana de consultor o por rango de fechas / cliente',
        audience: '<i class="fa-solid fa-users"></i> Consultores y Clientes',
        filters: ['consultant', 'timesheetWeek'],
        structure: ['CLIENTE', 'MÓDULO', 'TICKET', 'FECHA', 'ACTIVIDAD', 'DIAS', 'HORAS', 'LIDER'],
        editableFields: [],
        excelTitle: 'REPORTE DE ACTIVIDADES',
        specialFormat: 'activity-report'
    }
};

// Variables globales para el nuevo sistema de reportes
let currentReportType = null;
let currentReportData = null;
let currentReportConfig = null;
let editablePreviewData = {};



function diagnosticCompleteAdmin() {
    console.log('🔍 === DIAGNÓSTICO COMPLETO ===');
    
    // Verificar que estamos en la página correcta
    console.log('📄 URL actual:', window.location.href);
    console.log('📄 Título:', document.title);
    
    // Verificar todas las secciones
    const allSections = document.querySelectorAll('[id$="-section"]');
    console.log('📝 Secciones encontradas:');
    allSections.forEach(section => {
        console.log(`  - ${section.id} (display: ${getComputedStyle(section).display})`);
    });
    
    // Verificar la sección específica
    const createSection = document.getElementById('crear-asignacion-section');
    if (createSection) {
        console.log('✅ crear-asignacion-section encontrada');
        console.log('  - Display:', getComputedStyle(createSection).display);
        console.log('  - Clases:', createSection.className);
        
        // Buscar todos los selects dentro de esta sección
        const selectsInSection = createSection.querySelectorAll('select');
        console.log(`  - Selects encontrados: ${selectsInSection.length}`);
        selectsInSection.forEach((select, index) => {
            console.log(`    ${index + 1}. ID: "${select.id}" Name: "${select.name}"`);
        });
    } else {
        console.error('❌ crear-asignacion-section NO encontrada');
    }
    
    // Verificar cada elemento específico
    const targetElements = ['assignUser', 'assignCompany', 'assignSupport', 'assignModule'];
    targetElements.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            console.log(`✅ ${id}: Encontrado (${element.tagName})`);
            console.log(`    - Parent: ${element.parentElement?.className || 'unknown'}`);
            console.log(`    - Visible: ${getComputedStyle(element).display !== 'none'}`);
        } else {
            console.error(`❌ ${id}: NO ENCONTRADO`);
        }
    });
    
    // Buscar elementos similares por nombre
    const allSelects = document.querySelectorAll('select');
    console.log('🔍 Todos los selects en la página:');
    allSelects.forEach((select, index) => {
        console.log(`  ${index + 1}. ID: "${select.id}" Name: "${select.name}" Class: "${select.className}"`);
    });
}

function debugDropdowns() {
    console.log('🔍 Diagnosticando elementos del DOM...');
    
    const elements = [
        'assignUser',
        'assignCompany', 
        'assignSupport',
        'assignModule'
    ];
    
    elements.forEach(id => {
        const element = document.getElementById(id);
        console.log(`Element ${id}:`, element ? '✅ Exists' : '❌ NOT FOUND');
        if (element) {
            console.log(`  - Type: ${element.tagName}`);
            console.log(`  - Parent: ${element.parentElement?.id || 'unknown'}`);
        }
    });
    
    // Verificar si la sección está visible
    const section = document.getElementById('crear-asignacion-section');
    console.log('Crear asignación section:', section ? '✅ Exists' : '❌ NOT FOUND');
    if (section) {
        console.log('  - Display:', getComputedStyle(section).display);
        console.log('  - Has active class:', section.classList.contains('active'));
    }
}

/// === GESTIÓN DE ASIGNACIONES ===
async function createAssignment() {
    // Capturar valores básicos
    const userId = document.getElementById('assignUser').value;
    const companyId = document.getElementById('assignCompany').value;
    const supportId = document.getElementById('assignSupport').value;
    const moduleId = document.getElementById('assignModule').value;
    const descripcionInput = document.getElementById('assignDescription');
    const descripcion = descripcionInput ? descripcionInput.value.trim() : '';
    
    // Capturar tarifas - CRÍTICO
    const tarifaConsultorInput = document.getElementById('assignTarifaConsultor');
    const tarifaClienteInput = document.getElementById('assignTarifaCliente');
    
    const tarifaConsultor = tarifaConsultorInput ? parseFloat(tarifaConsultorInput.value) || 0 : 0;
    const tarifaCliente = tarifaClienteInput ? parseFloat(tarifaClienteInput.value) || 0 : 0;
    
    // Validar campos básicos
    if (!userId || !companyId || !supportId || !moduleId) {
        window.NotificationUtils.error('Todos los campos son requeridos');
        return;
    }
    
    const isPM = isOperationalAdminUser();
    if (isPM && !descripcion) {
        window.NotificationUtils.error('Debes describir brevemente lo que trabajará el consultor para que el Super Admin pueda asignar la tarifa.');
        descripcionInput?.focus();
        return;
    }
    // Validar tarifas solo para Super Administrador (el Project Manager nunca captura tarifas)
    if (!isPM && (tarifaConsultor <= 0 || tarifaCliente <= 0)) {
        window.NotificationUtils.error('Las tarifas deben ser mayores a 0');
        return;
    }
    
    const timestamp = Date.now().toString().slice(-4);
    const assignmentId = `ASG${timestamp}`;

    // Crear objeto de datos
    const assignmentData = {
        assignmentId: assignmentId,
        userId: userId,
        companyId: companyId,
        supportId: supportId,
        moduleId: moduleId,
        descripcion: descripcion
    };
    if (!isPM) {
        assignmentData.tarifaConsultor = tarifaConsultor;
        assignmentData.tarifaCliente = tarifaCliente;
    }
    
    console.log('ENVIANDO A DATABASE:', assignmentData);
    
    // Crear asignación
    const result = await window.PortalDB.createAssignment(assignmentData);
    
    if (result.success) {
        window.NotificationUtils.success(isPM ? 'Asignación creada. Se notificó al Super Admin para configurar la tarifa.' : 'Asignación creada exitosamente');
        await loadCurrentData(true);
        updateUI();

        // Limpiar formulario
        document.getElementById('assignUser').value = '';
        document.getElementById('assignCompany').value = (isPM && selectedPMCompanyId !== 'all') ? selectedPMCompanyId : '';
        document.getElementById('assignSupport').value = '';
        document.getElementById('assignModule').value = '';
        if (descripcionInput) descripcionInput.value = '';
        if (tarifaConsultorInput) tarifaConsultorInput.value = '';
        if (tarifaClienteInput) tarifaClienteInput.value = '';
        
        // Resetear margen
        if (typeof updateAssignMargen === 'function') {
            updateAssignMargen();
        }
    } else {
        window.NotificationUtils.error('Error: ' + result.message);
    }
}

async function deleteProjectAssignment(assignmentId) {
    const ok = await window.ArvicDialog.confirm({
        title: 'Eliminar Asignación de Proyecto',
        message: '¿Estás seguro de eliminar esta asignación de proyecto?',
        confirmText: 'Eliminar',
        variant: 'danger',
        icon: 'fa-trash-can'
    });
    if (!ok) {
        return;
    }
    
    const result = await window.PortalDB.deleteProjectAssignment(assignmentId);
    
    if (result.success) {
        window.NotificationUtils.success('Asignación de proyecto eliminada');
        loadAllData();
    } else {
        window.NotificationUtils.error('Error: ' + result.message);
    }
}

async function deleteAssignment(assignmentId) {
    const ok = await window.ArvicDialog.confirm({
        title: 'Eliminar Asignación',
        message: '¿Estás seguro de eliminar esta asignación?',
        confirmText: 'Eliminar',
        variant: 'danger',
        icon: 'fa-trash-can'
    });
    if (!ok) {
        return;
    }

    const result = await window.PortalDB.deleteAssignment(assignmentId);

    if (result.success) {
        window.NotificationUtils.success('Asignación eliminada correctamente');
        loadAllData();
    } else {
        window.NotificationUtils.error('Error al eliminar asignación: ' + result.message);
    }
}

// (loadAllData canónica se define e inicializa más abajo junto a la lógica de inicialización del panel)


async function updateUI() {
    console.log('=== ACTUALIZANDO UI ===');
    
    try {
        await updateSidebarCounts();
        await updateCurrentSectionData();
        
        console.log('UI actualizada correctamente');
    } catch (error) {
        console.error('Error actualizando UI:', error);
    }
}

async function updateCurrentSectionData() {
    if (!currentSection) {
        console.log('currentSection no definida');
        return;
    }

    console.log(`Actualizando datos para sección actual: ${currentSection}`);
    await loadSectionData(currentSection);
}

function updateStats() {
    /*
    const stats = window.PortalDB.getStats();

    document.getElementById('usersCount').textContent = stats.totalUsers;
    document.getElementById('companiesCount').textContent = stats.totalCompanies;
    document.getElementById('projectsCount').textContent = stats.totalProjects;
    document.getElementById('assignmentsCount').textContent = stats.totalAssignments;
    */
}

async function updateSidebarCounts() {
    if (!currentData || !currentData.users || Object.keys(currentData.users).length === 0) {
        await loadCurrentData();
    }
    
    try {
        const users = currentData.users || {};
        const companies = currentData.companies || {};
        const projects = currentData.projects || {};
        const supports = currentData.supports || {};
        const modules = currentData.modules || {};
        const assignments = currentData.assignments || {};
        const reports = currentData.reports || {};
        const tarifario = currentData.tarifario || {};
        const projectAssignments = currentData.projectAssignments || {};
        const taskAssignments = currentData.taskAssignments || {};

        // Contar consultores y administradores activos (excluyendo al admin del sistema principal; PM cuenta solo consultores)
        const consultorCount = isOperationalAdminUser()
            ? Object.values(users).filter(u => u.role === 'consultor' && u.isActive !== false).length
            : Object.values(users).filter(u => (u.role === 'consultor' || u.role === 'admin' || u.role === 'admin_operativo') && u.userId !== 'admin' && u.isActive !== false).length;
        const empresaCount = Object.values(companies).filter(c => c.isActive !== false).length;
        const proyectoCount = Object.values(projects).filter(p => p.isActive !== false).length;
        const soporteCount = Object.values(supports).filter(s => s.isActive !== false).length;
        const moduloCount = Object.values(modules).filter(m => m.isActive !== false).length;
        const tarifarioCount = Object.keys(tarifario).length;
        const supportAssignCount = Object.keys(assignments).length;
        const projectAssignCount = Object.keys(projectAssignments).length;
        const taskCount = Object.values(taskAssignments).filter(t => t.isActive !== false).length;
        const totalAssignmentsCount = supportAssignCount + projectAssignCount + taskCount;
        const pendingReports = Object.values(reports).filter(r =>
            isSuperAdminUser()
                ? (r.status === 'Pendiente' || r.status === 'Resubmitted' || r.status === 'Validado')
                : (r.status === 'Pendiente' || r.status === 'Resubmitted')
        ).length;
        const timesheets = currentData.timesheets || {};
        const pendingTimesheets = Object.values(timesheets).filter(t =>
            isSuperAdminUser()
                ? (t.status === 'Pendiente' || t.status === 'Validado')
                : (t.status === 'Pendiente')
        ).length;

        // Obtener contadores del historial de reportes generados desde MongoDB
        let generatedReportsCount = 0;
        try {
            const generatedReports = await window.PortalDB.getGeneratedReports();
            generatedReportsCount = Object.values(generatedReports || {}).length;
        } catch (e) {
            console.error('Error al actualizar contador del historial de reportes:', e);
        }

        // Sidebar badges
        const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setEl('sidebarConsultoresCount', consultorCount);
        setEl('sidebarEmpresasCount', empresaCount);
        setEl('sidebarProyectosCount', proyectoCount);
        setEl('sidebarSoportesCount', soporteCount);
        setEl('sidebarModulosCount', moduloCount);
        setEl('sidebarTarifarioCount', tarifarioCount);
        setEl('sidebarAssignmentsCount', totalAssignmentsCount);
        setEl('sidebarSupportAssignmentsCount', supportAssignCount);
        setEl('sidebarProjectAssignmentsCount', projectAssignCount);
        setEl('sidebarTaskCount', taskCount);
        setEl('sidebarReportsCount', pendingReports);
        setEl('sidebarTimesheetsCount', pendingTimesheets || Object.keys(timesheets).length);
        
        const approvedCount = Object.values(reports).filter(r => r.status === 'Aprobado').length;
        setEl('sidebarApprovedReportsCount', approvedCount);
        setEl('sidebarGeneratedReportsCount', generatedReportsCount);

        if (typeof updatePMValidatedTabBadge === 'function') {
            updatePMValidatedTabBadge();
        }

        console.log('Contadores de sidebar actualizados (unificado):', {
            consultorCount, empresaCount, proyectoCount, soporteCount, moduloCount,
            tarifarioCount, supportAssignCount, projectAssignCount, taskCount, pendingReports,
            pendingTimesheets, approvedCount, generatedReportsCount
        });
    } catch (error) {
        console.error('Error updateSidebarCounts:', error);
    }
}

async function updateSupportsList() {
    await loadCurrentData();
    // Intentar obtener el contenedor original o el de Gestión Maestra
    const container = document.getElementById('supportsList') || document.getElementById('supportsMasterList');
    
    if (!container) {
        console.warn('Contenedor para lista de soportes no encontrado');
        return;
    }

    if (!currentData.supports) {
        console.warn('currentData.supports es undefined');
        currentData.supports = {};
    }

    const supports = Object.values(currentData.supports);

    if (supports.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon"><i class="fa-solid fa-headset"></i></div>
                <div class="empty-state-title">No hay soportes</div>
                <div class="empty-state-desc">Cree el primer soporte</div>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    supports.forEach(support => {
        const supportDiv = document.createElement('div');
        supportDiv.className = 'item hover-lift';

        const assignedConsultors = Object.values(currentData.assignments || {}).filter(a =>
            a.supportId === support.supportId && a.isActive !== false
        );

        supportDiv.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 0; width: 100%;">
                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding-bottom: 16px; margin-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="item-id">${support.supportId}</span>
                        <strong style="font-size: 1rem;">${support.name}</strong>
                        ${assignedConsultors.length > 0
                            ? `<span class="custom-badge badge-info">ACTIVO</span>`
                            : `<span class="custom-badge badge-warning">SIN ASIGNAR</span>`}
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-sm btn-primary" onclick="editSupport('${support.supportId}')" title="Editar soporte">
                            <i class="fa-solid fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteSupport('${support.supportId}')" title="Eliminar soporte">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px 0 -20px;
                            border-top: 1px solid var(--gray-200); background: var(--gray-50);">
                    <small style="color: var(--gray-600); font-weight: 500; font-size: 0.8rem;">
                        Consultores asignados: <strong>${assignedConsultors.length}</strong>
                    </small>
                    <small style="color: var(--gray-600); font-weight: 500; font-size: 0.8rem;">
                        ${support.description ? `<i class="fa-solid fa-file-alt" style="color:var(--gray-500);"></i> ${window.TextUtils.truncate(support.description, 50)}` : '<span style="color:var(--gray-400);">Sin descripción</span>'}
                    </small>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px -20px -20px;
                            border-top: 1px solid var(--gray-200); background: var(--gray-0, #ffffff);">
                    <small style="color: var(--gray-500); font-weight: 500; font-size: 0.75rem;">
                        <i class="fa-solid fa-calendar" style="color: var(--success-color);"></i>
                        ${window.DateUtils.formatDate(support.createdAt)}
                    </small>
                    <small style="color: transparent; font-size: 0.75rem;">—</small>
                </div>
            </div>
        `;
        container.appendChild(supportDiv);
    });
}

async function updateApprovedReportsList() {
    const approvedReportsTableBody = document.getElementById('approvedReportsTableBody');
    const timeFilter = document.getElementById('timeFilter');
    const customDateRange = document.getElementById('customDateRange');
    const startDate = document.getElementById('startDate');
    const endDate = document.getElementById('endDate');
    const filterInfo = document.getElementById('filterInfo');
    
    if (!approvedReportsTableBody) {
        console.warn('⚠️ No se encontró approvedReportsTableBody');
        return;
    }
    
    // Aseguramos de que se cargan los datos antes de usarlos
    await loadCurrentData();
    
    // Mostrar/ocultar rango personalizado
    if (timeFilter && customDateRange) {
        if (timeFilter.value === 'custom') {
            customDateRange.style.display = 'flex';
        } else {
            customDateRange.style.display = 'none';
        }
    }
    
    const reports = Object.values(currentData.reports || {});
    const approvedReports = reports.filter(r => r.status === 'Aprobado' && matchesPMSelectedCompany(r.companyId));
    
    console.log('📊 Total reportes aprobados:', approvedReports.length);
    
    // Filtrar reportes por fecha
    let filteredReports = [];
    const now = new Date();
    let filterText = '';
    
    if (timeFilter) {
        switch(timeFilter.value) {
            case 'week': {
                const mondayISO = typeof getAdminCurrentWeekMondayISO === 'function'
                    ? getAdminCurrentWeekMondayISO()
                    : (() => {
                        const d = new Date(now);
                        const dow = d.getDay();
                        d.setDate(d.getDate() - dow + (dow === 0 ? -6 : 1));
                        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    })();
                const [wy, wm, wd] = mondayISO.split('-').map(Number);
                const startOfWeek = new Date(wy, wm - 1, wd, 0, 0, 0, 0);
                const endOfWeek = new Date(wy, wm - 1, wd + 6, 23, 59, 59, 999);
                const sundayISO = `${endOfWeek.getFullYear()}-${String(endOfWeek.getMonth() + 1).padStart(2, '0')}-${String(endOfWeek.getDate()).padStart(2, '0')}`;

                filteredReports = approvedReports.filter(report => {
                    const rawDate = String(report.reportDate || report.date || '').split('T')[0];
                    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
                        return rawDate >= mondayISO && rawDate <= sundayISO;
                    }
                    const reportDate = new Date(report.createdAt);
                    return reportDate >= startOfWeek && reportDate <= endOfWeek;
                });

                filterText = `Esta semana (${window.DateUtils.formatDate(startOfWeek)} - ${window.DateUtils.formatDate(endOfWeek)})`;
                break;
            }
                
            case 'month':
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                endOfMonth.setHours(23, 59, 59, 999);
                
                filteredReports = approvedReports.filter(report => {
                    const reportDate = new Date(report.createdAt);
                    return reportDate >= startOfMonth && reportDate <= endOfMonth;
                });
                
                const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
                filterText = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
                break;
                
            case 'custom':
                if (startDate && endDate && startDate.value && endDate.value) {
                    const customStart = new Date(startDate.value);
                    customStart.setHours(0, 0, 0, 0);
                    
                    const customEnd = new Date(endDate.value);
                    customEnd.setHours(23, 59, 59, 999);
                    
                    filteredReports = approvedReports.filter(report => {
                        const reportDate = new Date(report.createdAt);
                        return reportDate >= customStart && reportDate <= customEnd;
                    });
                    
                    filterText = `${window.DateUtils.formatDate(customStart)} - ${window.DateUtils.formatDate(customEnd)}`;
                } else {
                    filteredReports = approvedReports;
                    filterText = 'Rango personalizado (seleccione fechas)';
                }
                break;
                
            default:
                filteredReports = approvedReports;
                filterText = 'Todas las fechas';
                break;
        }
    } else {
        filteredReports = approvedReports;
        filterText = 'Esta semana';
    }
    
    // Filtrar por categoría si existe
    let categoryFilteredReports = filteredReports;
    if (typeof currentApprovedReportFilter !== 'undefined' && currentApprovedReportFilter !== 'all') {
        categoryFilteredReports = filteredReports.filter(report => {
            const category = getReportCategory(report);
            return category === currentApprovedReportFilter;
        });
    }
    
    // Actualizar contadores si existe la función
    if (typeof updateApprovedReportCategoryCounts === 'function') {
        updateApprovedReportCategoryCounts(filteredReports);
    }

    // Actualizar texto informativo
    if (filterInfo) {
        filterInfo.textContent = `Mostrando: ${filterText}`;
    }
    
    if (categoryFilteredReports.length === 0) {
        const pmPendingFinalCount = isOperationalAdminUser()
            ? reports.filter(r => r.status === 'Validado' && matchesPMSelectedCompany(r.companyId)).length
            : 0;
        const pmHintHtml = pmPendingFinalCount > 0
            ? `<div style="margin-top:10px; font-size:0.86rem; color:#4338ca;">
                    Tienes <strong>${pmPendingFinalCount} reporte${pmPendingFinalCount > 1 ? 's' : ''} validado${pmPendingFinalCount > 1 ? 's' : ''}</strong> en espera de aprobación final del Super Administrador.
                    <button type="button" class="btn btn-sm btn-secondary" style="margin-left:8px; background:#eef2ff; color:#3730a3; border:1px solid #c7d2fe;" onclick="showSection('reportes-validados')">
                        <i class="fa-solid fa-clipboard-check"></i> Ver Validados (${pmPendingFinalCount})
                    </button>
               </div>`
            : '';
        approvedReportsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-cell">
                    <i class="fa-solid fa-inbox"></i> No hay reportes aprobados para los filtros seleccionados
                    ${pmHintHtml}
                </td>
            </tr>
        `;
        return;
    }
    
    const assignmentSummary = {};
    const reportCounts = {};
    
    categoryFilteredReports.forEach(report => {
        const assignmentId = report.assignmentId;
        
        if (!assignmentId) {
            console.warn('⚠️ Reporte sin assignmentId:', report.id);
            return;
        }
        
        let assignment = null;
        let user = null;
        let company = null;
        let module = null;
        let workName = 'No asignado';
        
        if (report.assignmentType === 'task') {
            assignment = currentData.taskAssignments?.[assignmentId];
            if (assignment) {
                user = currentData.users[assignment.consultorId];
                company = currentData.companies[assignment.companyId];
                module = currentData.modules[assignment.moduleId];
                const support = currentData.supports[assignment.linkedSupportId];
                workName = support ? `${support.name} (Tarea)` : 'Tarea sin soporte';
            }
        } else if (report.assignmentType === 'project') {
            assignment = currentData.projectAssignments?.[assignmentId];
            if (assignment) {
                user = currentData.users[assignment.consultorId || assignment.userId];
                company = currentData.companies[assignment.companyId];
                module = currentData.modules[assignment.moduleId];
                const project = currentData.projects[assignment.projectId];
                workName = project ? project.name : 'Proyecto no encontrado';
            }
        } else {
            assignment = currentData.assignments?.[assignmentId];
            if (assignment) {
                user = currentData.users[assignment.userId];
                company = currentData.companies[assignment.companyId];
                module = currentData.modules[assignment.moduleId];
                const support = currentData.supports[assignment.supportId];
                workName = support ? support.name : 'Soporte no encontrado';
            }
        }
        
        if (!assignment || !user || !company || !module) {
            console.warn('⚠️ Datos incompletos para reporte:', report.id);
            return;
        }
        
        const key = assignmentId;
        
        if (!reportCounts[key]) {
            reportCounts[key] = 0;
        }
        reportCounts[key]++;
        
        if (!assignmentSummary[key]) {
            assignmentSummary[key] = {
                assignmentId: assignmentId,
                consultantId: user.userId,
                consultantName: user.name,
                companyId: company.companyId,
                companyName: company.name,
                workName: workName,
                moduleName: module.name,
                totalHours: 0
            };
        }
        
        assignmentSummary[key].totalHours += parseFloat(report.hours || 0);
    });
    
    console.log('📊 Resumen de asignaciones:', Object.keys(assignmentSummary).length);
    
    // Generar tabla con el mismo diseño limpio y compacto que Timesheets Semanales
    approvedReportsTableBody.innerHTML = '';
    Object.values(assignmentSummary).forEach(summary => {
        const reportCount = reportCounts[summary.assignmentId];
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>
                <strong>${escapeAdminHtml(summary.consultantName)}</strong>
                <small style="display:block; color:#64748b; font-size:0.74rem; font-family:monospace;">${escapeAdminHtml(summary.consultantId)}</small>
            </td>
            <td>
                <strong style="font-weight:600;">${escapeAdminHtml(summary.companyName)}</strong>
                <small style="display:block; color:#64748b; font-size:0.74rem; font-family:monospace;">${escapeAdminHtml(summary.companyId)}</small>
            </td>
            <td>${escapeAdminHtml(summary.workName)}</td>
            <td>${escapeAdminHtml(summary.moduleName)}</td>
            <td style="text-align:center;">
                <span class="crud-status-badge active" style="font-size:0.76rem;">
                    ${reportCount} reporte${reportCount > 1 ? 's' : ''}
                </span>
            </td>
            <td style="text-align:center; font-weight:700; font-size:0.95rem;">
                ${summary.totalHours.toFixed(1)} hrs
            </td>
        `;
        approvedReportsTableBody.appendChild(row);
    });
    
    console.log('✅ Tabla de reportes aprobados actualizada');
}

// === REPORTES VALIDADOS POR PROJECT MANAGER (EN REVISIÓN DEL SUPER ADMIN) ===
let currentValidatedReportFilter = 'all';

function updatePMValidatedTabBadge() {
    if (!isOperationalAdminUser()) return;
    const reports = Object.values(currentData.reports || {});
    const count = reports.filter(r => r.status === 'Validado' && matchesPMSelectedCompany(r.companyId)).length;
    document.querySelectorAll('.hub-tab-btn[data-tab-id="reportes-validados"]').forEach(btn => {
        btn.innerHTML = count > 0
            ? `<span>Validados (En Revisión)</span> <span style="margin-left:6px; background:#4f46e5; color:#ffffff; border-radius:999px; padding:1px 7px; font-size:0.72rem; font-weight:700;">${count}</span>`
            : `<span>Validados (En Revisión)</span>`;
    });
}
window.updatePMValidatedTabBadge = updatePMValidatedTabBadge;

function filterValidatedReportsByCategory(category) {
    currentValidatedReportFilter = category || 'all';
    document.querySelectorAll('[data-validated-category]').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-validated-category') === currentValidatedReportFilter);
    });
    updateValidatedReportsList();
}
window.filterValidatedReportsByCategory = filterValidatedReportsByCategory;

function filterValidatedReportsSearch() {
    const query = (document.getElementById('searchValidatedReports')?.value || '').toLowerCase().trim();
    const tbody = document.getElementById('validatedReportsTableBody');
    if (!tbody) return;
    tbody.querySelectorAll('tr[data-searchable]').forEach(row => {
        const text = row.getAttribute('data-searchable') || '';
        row.style.display = (!query || text.includes(query)) ? '' : 'none';
    });
}
window.filterValidatedReportsSearch = filterValidatedReportsSearch;

async function updateValidatedReportsList() {
    const tbody = document.getElementById('validatedReportsTableBody');
    if (!tbody) return;

    await loadCurrentData();

    const reports = Object.values(currentData.reports || {});
    const validatedAll = reports
        .filter(r => r.status === 'Validado' && matchesPMSelectedCompany(r.companyId))
        .sort((a, b) => new Date(b.preApprovedAt || b.updatedAt || b.date || 0) - new Date(a.preApprovedAt || a.updatedAt || a.date || 0));

    const soporteCount = validatedAll.filter(r => getReportCategory(r) === 'soporte').length;
    const proyectoCount = validatedAll.filter(r => getReportCategory(r) === 'proyecto').length;
    const totalHours = validatedAll.reduce((sum, r) => sum + (parseFloat(r.hours) || 0), 0);

    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setEl('validatedFilterCountAll', validatedAll.length);
    setEl('validatedFilterCountSoporte', soporteCount);
    setEl('validatedFilterCountProyecto', proyectoCount);
    setEl('pmValidatedCountBadge', validatedAll.length);
    setEl('pmValidatedHoursBadge', totalHours.toFixed(1));
    updatePMValidatedTabBadge();

    const filtered = currentValidatedReportFilter === 'all'
        ? validatedAll
        : validatedAll.filter(r => getReportCategory(r) === currentValidatedReportFilter);

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-cell">
                    <i class="fa-solid fa-clipboard-check"></i> No hay reportes validados pendientes de revisión del Super Administrador para los filtros actuales.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filtered.map(report => {
        const reportIdSafe = escapeAdminHtml(report.reportId || report.id || '');
        const user = currentData.users?.[report.userId];
        const company = currentData.companies?.[report.companyId];
        const moduleObj = currentData.modules?.[report.moduleId];

        let workName = report.title || 'Sin asignar';
        let workIcon = 'fa-briefcase';
        if (report.assignmentType === 'project') {
            const prj = currentData.projects?.[report.projectId];
            workName = prj ? prj.name : workName;
            workIcon = 'fa-folder-open';
        } else if (report.assignmentType === 'support') {
            const sup = currentData.supports?.[report.supportId];
            workName = sup ? sup.name : workName;
            workIcon = 'fa-headset';
        } else if (report.assignmentType === 'task') {
            const taskAsg = currentData.taskAssignments?.[report.assignmentId];
            const sup = taskAsg ? currentData.supports?.[taskAsg.linkedSupportId] : null;
            workName = sup ? `${sup.name} (Tarea)` : (taskAsg?.descripcion || workName);
            workIcon = 'fa-list-check';
        }

        const rawDesc = String(report.description || 'Sin descripción');
        const legacyTicketMatch = rawDesc.match(/^\[TICKET:(.*?)\]/i);
        const ticketVal = String(report.ticket || '').trim() || (legacyTicketMatch ? legacyTicketMatch[1].trim() : '');
        const cleanDesc = rawDesc.replace(/^\[TICKET:.*?\]\s*/i, '').trim() || 'Sin descripción';
        const displayDate = /^\d{4}-\d{2}-\d{2}/.test(String(report.reportDate || report.date || ''))
            ? String(report.reportDate || report.date).split('T')[0]
            : (report.createdAt ? new Date(report.createdAt).toISOString().split('T')[0] : '—');
        const validatedBy = report.preApprovedByName || 'Project Manager';
        const validatedAtStr = report.preApprovedAt
            ? new Date(report.preApprovedAt).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
            : '';

        const searchStr = `${user?.name || ''} ${report.userId || ''} ${company?.name || ''} ${workName} ${moduleObj?.name || ''} ${ticketVal} ${cleanDesc} ${validatedBy}`.toLowerCase();

        return `
            <tr data-searchable="${escapeAdminHtml(searchStr)}">
                <td>
                    <strong>${escapeAdminHtml(user?.name || report.userId || 'Consultor')}</strong>
                    <small style="display:block; color:#64748b; font-size:0.74rem; font-family:monospace;">${escapeAdminHtml(report.userId || '')}</small>
                </td>
                <td>${escapeAdminHtml(company?.name || report.companyId || '—')}</td>
                <td>
                    <div><i class="fa-solid ${workIcon}" style="color:#4f46e5; margin-right:4px;"></i>${escapeAdminHtml(workName)}</div>
                    ${ticketVal ? `<span style="display:inline-block; margin-top:3px; background:#e0f2fe; color:#0369a1; padding:1px 6px; border-radius:4px; font-size:0.72rem; font-weight:700; font-family:monospace;">${escapeAdminHtml(ticketVal)}</span>` : ''}
                </td>
                <td>${escapeAdminHtml(moduleObj?.name || report.moduleId || '—')}</td>
                <td style="max-width:260px;">
                    <div style="overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; font-size:0.84rem; color:#334155;" title="${escapeAdminHtml(cleanDesc)}">
                        ${escapeAdminHtml(cleanDesc)}
                    </div>
                </td>
                <td style="text-align:center; font-weight:700; color:#0f172a;">${(parseFloat(report.hours) || 0).toFixed(1)}</td>
                <td style="text-align:center; white-space:nowrap; font-size:0.84rem; color:#475569;">${escapeAdminHtml(displayDate)}</td>
                <td style="text-align:center;">
                    <div style="display:flex; flex-direction:column; align-items:center; gap:4px;">
                        <span class="status-badge-validated" style="white-space:nowrap;">
                            <i class="fa-solid fa-clipboard-check"></i> Validado
                        </span>
                        <small style="font-size:0.72rem; color:#4338ca; font-weight:600;">Por ${escapeAdminHtml(validatedBy)}${validatedAtStr ? ' · ' + escapeAdminHtml(validatedAtStr) : ''}</small>
                        <span style="display:inline-flex; align-items:center; gap:4px; background:#fef3c7; color:#92400e; border:1px solid #fde68a; padding:1px 7px; border-radius:999px; font-size:0.69rem; font-weight:700; white-space:nowrap;">
                            <i class="fa-solid fa-hourglass-half"></i> Falta Super Admin
                        </span>
                    </div>
                </td>
                <td style="text-align:center;">
                    <button type="button" class="crud-action-btn" style="background:#e0f2fe; color:#0369a1;" title="Ver detalle y evidencias" onclick="viewReport('${reportIdSafe}')">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    filterValidatedReportsSearch();
}
window.updateValidatedReportsList = updateValidatedReportsList;


// === SOLUCIÓN SIMPLE: HEADERS Y COLUMNAS DINÁMICAS ===

/**
 * 1. NUEVA FUNCIÓN: Actualiza headers dinámicamente según filtro (manteniendo exactamente 10 columnas alineadas)
 */
function updateTableHeaders() {
    const thead = document.querySelector('#reportsTable thead tr');
    if (!thead) return;
    
    const workLabel = currentReportFilter === 'proyecto'
        ? 'Proyecto'
        : currentReportFilter === 'soporte'
            ? 'Soporte'
            : 'Soporte / Proyecto';

    thead.innerHTML = `
        <th style="width: 36px; text-align: center;">
            <input type="checkbox" id="selectAllReports" onclick="toggleAllReportsSelection(this)">
        </th>
        <th>Consultor</th>
        <th>Cliente</th>
        <th>${workLabel}</th>
        <th>Módulo</th>
        <th>Descripción</th>
        <th style="text-align: center;">Horas</th>
        <th>Fecha</th>
        <th>Estado</th>
        <th style="text-align: center;">Acciones</th>
    `;
}

async function updateCompaniesList() {
    await loadCurrentData();
    const container = document.getElementById('companiesList');
    const companies = Object.values(currentData.companies);

    const validCompanies = companies.filter(company =>
        company.companyId &&
        company.companyId !== 'undefined'
    );

    if (validCompanies.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon"><i class="fa-solid fa-building"></i></div>
                <div class="empty-state-title">No hay empresas</div>
                <div class="empty-state-desc">Registre la primera empresa cliente</div>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    validCompanies.forEach(company => {
        const companyDiv = document.createElement('div');
        companyDiv.className = 'item hover-lift';

        const assignedCount = Object.values(currentData.assignments || {}).filter(a =>
            a.companyId === company.companyId && a.isActive !== false
        ).length + Object.values(currentData.projectAssignments || {}).filter(a =>
            a.companyId === company.companyId && a.isActive !== false
        ).length;

        companyDiv.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 0; width: 100%;">
                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding-bottom: 16px; margin-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="item-id">${company.companyId}</span>
                        <strong style="font-size: 1rem;">${company.name}</strong>
                        ${assignedCount > 0
                            ? `<span class="custom-badge badge-info">CLIENTE ACTIVO</span><span class="custom-badge badge-primary">${assignedCount}</span>`
                            : `<span class="custom-badge badge-warning">SIN ASIGNACIONES</span>`}
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-sm btn-primary" onclick="editCompany('${company.companyId}')" title="Editar empresa">
                            <i class="fa-solid fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteCompany('${company.companyId}')" title="Eliminar empresa">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px 0 -20px;
                            border-top: 1px solid #e5e7eb; background: #f9fafb;">
                    <small style="color: #555; font-weight: 500; font-size: 0.8rem;">
                        Asignaciones activas: <strong>${assignedCount}</strong>
                    </small>
                    <small style="color: #555; font-weight: 500; font-size: 0.8rem;">
                        ${company.description ? `<i class="fa-solid fa-file-alt" style="color:#6b7280;"></i> ${window.TextUtils.truncate(company.description, 50)}` : '<span style="color:#9ca3af;">Sin descripción</span>'}
                    </small>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px -20px -20px;
                            border-top: 1px solid #e5e7eb; background: #ffffff;">
                    <small style="color: #666; font-weight: 500; font-size: 0.75rem;">
                        <i class="fa-solid fa-calendar" style="color: #10b981;"></i>
                        ${window.DateUtils.formatDate(company.createdAt)}
                    </small>
                    <small style="color: transparent; font-size: 0.75rem;">—</small>
                </div>
            </div>
        `;
        container.appendChild(companyDiv);
    });
}

async function updateProjectsList() {
    await loadCurrentData();
    const container = document.getElementById('projectsList');
    const projects = Object.values(currentData.projects);

    if (projects.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon"><i class="fa-solid fa-folder-open"></i></div>
                <div class="empty-state-title">No hay proyectos</div>
                <div class="empty-state-desc">Cree el primer proyecto</div>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    for (const project of projects) {
        const projectDiv = document.createElement('div');
        projectDiv.className = 'item hover-lift';

        const assignedConsultors = Object.values(currentData.projectAssignments || {}).filter(a =>
            a.projectId === project.projectId && a.isActive !== false
        );

        // Calculate consumed hours for this project
        const hoursInfo = getProjectHoursConsumed(project.projectId);
        const maxH = project.maxHours || 0;
        const pct = maxH > 0 ? Math.round((hoursInfo.total / maxH) * 100) : 0;
        const barClass = pct >= 100 ? 'exceeded' : pct >= 90 ? 'danger' : pct >= 70 ? 'warning' : '';

        let hoursHTML = '';
        if (maxH > 0) {
            hoursHTML = `
                <div style="padding:8px 20px; margin:0 -20px; border-top:1px solid #e5e7eb; background:#f0fdf4;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <small style="font-weight:600; color:#374151; font-size:0.8rem;">
                            <i class="fa-solid fa-clock" style="color:${pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'}"></i>
                            ${hoursInfo.total.toFixed(1)} / ${maxH} hrs (${pct}%)
                        </small>
                        <small style="color:#6b7280; font-size:0.72rem;">${hoursInfo.consultors} consultor(es)</small>
                    </div>
                    <div class="project-hours-bar ${barClass}" style="height:6px; background:#e5e7eb; border-radius:3px; overflow:hidden;">
                        <div style="height:100%; width:${Math.min(pct,100)}%; border-radius:3px; transition:width 0.3s;
                            background:${pct >= 100 ? '#ef4444' : pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'};"></div>
                    </div>
                </div>`;
        }

        projectDiv.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 0; width: 100%;">
                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding-bottom: 16px; margin-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="item-id">${project.projectId}</span>
                        <strong style="font-size: 1rem;">${project.name}</strong>
                        ${assignedConsultors.length > 1
                            ? `<span class="custom-badge badge-info">MÚLTIPLE</span><span class="custom-badge badge-primary">${assignedConsultors.length}</span>`
                            : assignedConsultors.length === 1
                            ? `<span class="custom-badge badge-success">EN CURSO</span><span class="custom-badge badge-primary">1</span>`
                            : `<span class="custom-badge badge-warning">SIN ASIGNAR</span>`}
                        ${maxH > 0 ? `<span class="custom-badge" style="background:${pct >= 90 ? '#fef2f2' : '#f0fdf4'}; color:${pct >= 90 ? '#ef4444' : '#059669'}; font-size:0.7rem;">${maxH}h límite</span>` : ''}
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-sm btn-primary" onclick="editProject('${project.projectId}')" title="Editar proyecto">
                            <i class="fa-solid fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteProject('${project.projectId}')" title="Eliminar proyecto">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>

                ${hoursHTML}

                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px 0 -20px;
                            border-top: 1px solid #e5e7eb; background: #f9fafb;">
                    <small style="color: #555; font-weight: 500; font-size: 0.8rem;">
                        Consultores: <strong>${assignedConsultors.length}</strong>
                    </small>
                    <small style="color: #555; font-weight: 500; font-size: 0.8rem;">
                        ${project.description ? `<i class="fa-solid fa-file-alt" style="color:#6b7280;"></i> ${window.TextUtils.truncate(project.description, 50)}` : '<span style="color:#9ca3af;">Sin descripción</span>'}
                    </small>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px -20px -20px;
                            border-top: 1px solid #e5e7eb; background: #ffffff;">
                    <small style="color: #666; font-weight: 500; font-size: 0.75rem;">
                        <i class="fa-solid fa-calendar" style="color: #10b981;"></i>
                        ${window.DateUtils.formatDate(project.createdAt)}
                    </small>
                    <small style="color: transparent; font-size: 0.75rem;">—</small>
                </div>
            </div>
        `;
        container.appendChild(projectDiv);
    }
}

/**
 * Calculate total hours consumed for a project across all consultors and timesheets
 */
function getProjectHoursConsumed(projectId) {
    let total = 0;
    const consultorSet = new Set();
    const timesheets = window.PortalDB.getTimesheets();
    const projectAssignments = Object.values(currentData.projectAssignments || {}).filter(a =>
        a.projectId === projectId && a.isActive !== false
    );
    const paIds = new Set(projectAssignments.map(a => a.projectAssignmentId || a.id));

    Object.values(timesheets).forEach(ts => {
        if (!ts.entries) return;
        ts.entries.forEach(entry => {
            if (paIds.has(entry.assignmentId)) {
                total += entry.totalHours || 0;
                if (ts.userId) consultorSet.add(ts.userId);
            }
        });
    });
    return { total, consultors: consultorSet.size };
}

/**
 * Get a detailed breakdown of hours consumed by each consultor in a project
 */
function getProjectHoursBreakdown(projectId) {
    const breakdown = {};
    const timesheets = window.PortalDB.getTimesheets();
    const users = window.PortalDB.getUsers();
    const projectAssignments = Object.values(currentData.projectAssignments || {}).filter(a =>
        a.projectId === projectId && a.isActive !== false
    );
    const paIds = new Set(projectAssignments.map(a => a.projectAssignmentId || a.id));

    Object.values(timesheets).forEach(ts => {
        if (!ts.entries) return;
        ts.entries.forEach(entry => {
            if (paIds.has(entry.assignmentId)) {
                const uid = ts.userId;
                if (!breakdown[uid]) {
                    const usr = users[uid];
                    breakdown[uid] = {
                        name: usr ? usr.name : 'Desconocido',
                        hours: 0
                    };
                }
                breakdown[uid].hours += entry.totalHours || 0;
            }
        });
    });

    return Object.values(breakdown);
}


function updateTasksList() {
    const container = document.getElementById('tasksList');
    const tasks = Object.values(currentData.tasks);
    
    if (tasks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon"><i class="fa-solid fa-check"></i></div>
                <div class="empty-state-title">No hay tareas</div>
                <div class="empty-state-desc">Cree la primera tarea</div>
            </div>
        `;
        return;
    }
    
    container.innerHTML = '';
    tasks.forEach(task => {
        const taskDiv = document.createElement('div');
        taskDiv.className = 'item hover-lift';
        
        // Determinar colores según estado y prioridad
        const statusColors = {
            'Pendiente': '#f39c12',
            'En Progreso': '#3498db',
            'Completada': '#27ae60'
        };
        
        const priorityColors = {
            'Baja': '#95a5a6',
            'Media': '#f39c12',
            'Alta': '#e74c3c'
        };
        
        taskDiv.innerHTML = `
            <div>
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 5px;">
                    <span class="item-id">${task.taskAssignmentId}</span>
                    <strong>${task.name}</strong>
                    <span class="custom-badge" style="background: ${statusColors[task.status]}20; color: ${statusColors[task.status]}; border: 1px solid ${statusColors[task.status]};">
                        ${task.status}
                    </span>
                    ${task.priority ? `
                        <span class="custom-badge" style="background: ${priorityColors[task.priority]}20; color: ${priorityColors[task.priority]}; border: 1px solid ${priorityColors[task.priority]}; font-size: 11px;">
                            ${task.priority}
                        </span>
                    ` : ''}
                </div>
                <small style="color: #666;">
                    <i class="fa-solid fa-calendar"></i> Creada: ${window.DateUtils.formatDate(task.createdAt)}
                    ${task.description ? `<br><i class="fa-solid fa-file-alt"></i> ${window.TextUtils.truncate(task.description, 60)}` : ''}
                </small>
            </div>
            <button class="delete-btn" onclick="deleteTask('${task.taskAssignmentId}')" title="Eliminar tarea">
                <i class="fa-solid fa-trash"></i>
            </button>
        `;
        container.appendChild(taskDiv);
    });
}

async function updateModulesList() {
    await loadCurrentData();
    // Intentar obtener el contenedor original o el de Gestión Maestra
    const container = document.getElementById('modulesList') || document.getElementById('modulesMasterList');

    if (!container) {
        console.warn('Contenedor para lista de módulos no encontrado');
        return;
    }

    if (!currentData.modules) {
        console.warn('currentData.modules es undefined');
        currentData.modules = {};
    }

    const modules = Object.values(currentData.modules);

    if (modules.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon"><i class="fa-solid fa-puzzle-piece"></i></div>
                <div class="empty-state-title">No hay módulos</div>
                <div class="empty-state-desc">Cree el primer módulo</div>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    modules.forEach(module => {
        const moduleDiv = document.createElement('div');
        moduleDiv.className = 'item hover-lift';

        const usageCount = Object.values(currentData.assignments || {}).filter(a =>
            a.moduleId === module.moduleId && a.isActive !== false
        ).length + Object.values(currentData.projectAssignments || {}).filter(a =>
            a.moduleId === module.moduleId && a.isActive !== false
        ).length;

        moduleDiv.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 0; width: 100%;">
                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding-bottom: 16px; margin-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="item-id">${module.moduleId}</span>
                        <strong style="font-size: 1rem;">${module.name}</strong>
                        ${usageCount > 0
                            ? `<span class="custom-badge badge-info">EN USO</span><span class="custom-badge badge-primary">${usageCount}</span>`
                            : `<span class="custom-badge badge-warning">SIN USAR</span>`}
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-sm btn-primary" onclick="editModule('${module.moduleId}')" title="Editar módulo">
                            <i class="fa-solid fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteModule('${module.moduleId}')" title="Eliminar módulo">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px 0 -20px;
                            border-top: 1px solid #e5e7eb; background: #f9fafb;">
                    <small style="color: #555; font-weight: 500; font-size: 0.8rem;">
                        Asignaciones activas: <strong>${usageCount}</strong>
                    </small>
                    <small style="color: #555; font-weight: 500; font-size: 0.8rem;">
                        ${module.description ? `<i class="fa-solid fa-file-alt" style="color:#6b7280;"></i> ${window.TextUtils.truncate(module.description, 50)}` : '<span style="color:#9ca3af;">Sin descripción</span>'}
                    </small>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px -20px -20px;
                            border-top: 1px solid #e5e7eb; background: #ffffff;">
                    <small style="color: #666; font-weight: 500; font-size: 0.75rem;">
                        <i class="fa-solid fa-calendar" style="color: #10b981;"></i>
                        ${window.DateUtils.formatDate(module.createdAt)}
                    </small>
                    <small style="color: transparent; font-size: 0.75rem;">—</small>
                </div>
            </div>
        `;
        container.appendChild(moduleDiv);
    });
}

async function updateProjectAssignmentDropdowns() {
    console.log('🔄 Actualizando dropdowns de asignación de proyectos...');
    await loadCurrentData();
    
    // Verificar datos básicos
    if (!currentData || !currentData.users || !currentData.companies || !currentData.projects || !currentData.modules) {
        console.error('❌ Datos no disponibles para asignación de proyectos');
        return;
    }
    
    // Configuración con los campos ID correctos
    const elementsConfig = [
        {
            id: 'assignProjectConsultor',
            defaultOption: 'Seleccionar consultor',
            data: Object.values(currentData.users).filter(user => 
                user.role === 'consultor' && user.isActive !== false
            ),
            getLabel: (user) => `${user.name} (${user.userId})`,
            valueField: 'userId'  // ✅ ESPECIFICAR EL CAMPO ID
        },
        {
            id: 'assignProjectProject',
            defaultOption: 'Seleccionar proyecto',
            data: Object.values(currentData.projects),
            getLabel: (project) => `${project.name}`,
            valueField: 'projectId'  // ✅ ESPECIFICAR EL CAMPO ID
        },
        {
            id: 'assignProjectCompany',
            defaultOption: 'Seleccionar empresa cliente',
            data: Object.values(currentData.companies),
            getLabel: (company) => `${company.name} (${company.companyId})`,
            valueField: 'companyId'  // ✅ ESPECIFICAR EL CAMPO ID
        },
        {
            id: 'assignProjectModule',
            defaultOption: 'Seleccionar módulo',
            data: Object.values(currentData.modules),
            getLabel: (module) => `${module.name} (${module.moduleId})`,
            valueField: 'moduleId'  // ✅ ESPECIFICAR EL CAMPO ID
        }
    ];
    
    // Actualizar cada dropdown
    elementsConfig.forEach(config => {
        try {
            const element = document.getElementById(config.id);
            if (!element) {
                console.error(`❌ ${config.id} no encontrado`);
                return;
            }
            
            // Limpiar y agregar opción por defecto
            element.innerHTML = `<option value="">${config.defaultOption}</option>`;
            
            // Agregar opciones de datos
            if (config.data && config.data.length > 0) {
                const seenIds = new Set();
                config.data.forEach(item => {
                    const id = item[config.valueField];
                    if (seenIds.has(id)) return; // ← saltar duplicado
                    seenIds.add(id);
                    const option = document.createElement('option');
                    option.value = id;
                    option.textContent = config.getLabel(item);
                    element.appendChild(option);
                });
            }
        } catch (error) {
            console.error(`❌ Error actualizando ${config.id}:`, error);
        }
    });
}

function updateConsultorsList() {
    const container = document.getElementById('consultorsListContainer');
    if (!container) return;
    
    const consultors = Object.values(currentData.users).filter(user => 
        user.role === 'consultor' && user.isActive !== false
    );
    
    if (consultors.length === 0) {
        container.innerHTML = '<p>No hay consultores disponibles</p>';
        return;
    }
    
    container.innerHTML = '';
    consultors.forEach(consultor => {
        const checkboxDiv = document.createElement('div');
        checkboxDiv.className = 'consultor-checkbox-item';
        checkboxDiv.innerHTML = `
            <label class="consultor-checkbox-label">
                <input type="checkbox" 
                       name="selectedConsultors" 
                       value="${consultor.id}" 
                       class="consultor-checkbox">
                <span class="checkbox-text">${consultor.name} (${consultor.id})</span>
            </label>
        `;
        container.appendChild(checkboxDiv);
    });
}

async function updateProjectAssignmentsList() {
    console.log('🔄 Actualizando lista de proyectos asignados...');
    const searchInput = document.getElementById('searchProjectAssignments');
    if (searchInput) searchInput.value = '';
    await loadCurrentData(); 
    const container = document.getElementById('projectAssignmentsList');
    
    if (!container) {
        console.error('❌ Container projectAssignmentsList no encontrado');
        return;
    }
    
    // Obtener todas las asignaciones de proyecto
    const assignments = Object.values(currentData.projectAssignments || {})
        .filter(a => matchesPMSelectedCompany(a.companyId))
        .map(a => ({
            ...a,
            assignmentType: 'project'
        }));
    
    console.log('📊 Proyectos asignados:', assignments.length);
    
    // Si no hay asignaciones
    if (assignments.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🎯</div>
                <div class="empty-state-title">No hay proyectos asignados</div>
                <div class="empty-state-desc">Los proyectos asignados aparecerán aquí</div>
            </div>
        `;
        return;
    }
    
    // Limpiar contenedor
    container.innerHTML = '';
    
    // Renderizar cada asignación de proyecto usando el layout unificado
    assignments.forEach(assignment => {
        container.appendChild(createAssignmentListCard(assignment));
    });
    
    console.log('✅ Lista de proyectos asignados actualizada');
}

async function updateSupportAssignmentsList() {
    console.log('🔄 Actualizando lista de soportes asignados...');
    const searchInput = document.getElementById('searchSupportAssignments');
    if (searchInput) searchInput.value = '';
    await loadCurrentData();
    const container = document.getElementById('supportAssignmentsList');
    
    if (!container) {
        console.error('❌ Container supportAssignmentsList no encontrado');
        return;
    }
    
    // Obtener todas las asignaciones de soporte
    const assignments = Object.values(currentData.assignments || {})
        .filter(a => matchesPMSelectedCompany(a.companyId))
        .map(a => ({
            ...a,
            assignmentType: 'support'
        }));
    
    console.log('📊 Soportes asignados:', assignments.length);
    
    // Si no hay asignaciones
    if (assignments.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon"> <i class="fa-solid fa-headset"></i> </div>
                <div class="empty-state-title">No hay soportes asignados</div>
                <div class="empty-state-desc">Los soportes asignados aparecerán aquí</div>
            </div>
        `;
        return;
    }
    
    // Limpiar contenedor
    container.innerHTML = '';
    
    // Renderizar cada asignación de soporte usando el layout unificado
    assignments.forEach(assignment => {
        container.appendChild(createAssignmentListCard(assignment));
    });
    
    console.log('✅ Lista de soportes asignados actualizada');
}

async function updateAssignmentsList() {
    console.log('🔄 Actualizando lista de asignaciones...');
    const searchRecentInput = document.getElementById('searchRecentAssignments');
    if (searchRecentInput) searchRecentInput.value = '';
    await loadCurrentData();
    const container = document.getElementById('assignmentsList');
    const recentContainer = document.getElementById('recentAssignments');
    
    if (!container) {
        console.error('❌ Container assignmentsList no encontrado');
        return;
    }
    
    // 🔄 COMBINAR asignaciones de soporte, proyecto Y tareas
    const supportAssignments = Object.values(currentData.assignments || {}).map(a => ({
        ...a,
        assignmentType: 'support'
    }));
    
    const projectAssignments = Object.values(currentData.projectAssignments || {}).map(a => ({
        ...a,
        assignmentType: 'project'
    }));
    
    const taskAssignments = Object.values(currentData.taskAssignments || {}).map(a => ({
        ...a,
        assignmentType: 'task'
    }));
    
    const allAssignments = [...supportAssignments, ...projectAssignments, ...taskAssignments]
        .filter(a => matchesPMSelectedCompany(a.companyId))
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    
    console.log('📊 Total asignaciones:', {
        soporte: supportAssignments.length,
        proyecto: projectAssignments.length,
        tareas: taskAssignments.length,
        total: allAssignments.length
    });
    
    // ============================================================
    // LISTA COMPLETA
    // ============================================================
    updateAssignmentsFilterCounts(allAssignments);

    if (allAssignments.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🎯</div>
                <div class="empty-state-title">No hay asignaciones</div>
                <div class="empty-state-desc">Las asignaciones creadas aparecerán aquí</div>
            </div>
        `;
        const pagination = document.getElementById('assignmentsPagination');
        if (pagination) pagination.style.display = 'none';
    } else {
        container.innerHTML = '';

        allAssignments.forEach(assignment => {
            container.appendChild(createAssignmentListCard(assignment));
        });
        assignmentsListPage = 1;
        applyAssignmentsListView();
    }
    
    // ============================================================
    // ASIGNACIONES RECIENTES (últimas 5)
    // ============================================================
    if (recentContainer) {
        const recentAssignments = allAssignments
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);
        
        if (recentAssignments.length === 0) {
            recentContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🎯</div>
                    <div class="empty-state-title">Sin asignaciones</div>
                    <div class="empty-state-desc">Las asignaciones recientes aparecerán aquí</div>
                </div>
            `;
        } else {
            recentContainer.innerHTML = '';
            recentAssignments.forEach(assignment => {
                recentContainer.appendChild(createAssignmentListCard(assignment));
            });
        }
    }
    
    console.log('✅ Lista de asignaciones actualizada');
}

function resolveAssignmentListModel(assignment) {
    let assignmentId = 'N/A';
    let consultor = null;
    let company = null;
    let workName = 'No encontrado';
    let moduleName = 'No asignado';
    let typeLabel = 'Asignación';
    let typeIcon = 'fa-link';
    let typeClass = 'support';
    let deleteHandler = '';
    let editHandler = '';

    if (assignment.assignmentType === 'support') {
        assignmentId = assignment.assignmentId;
        consultor = currentData.users?.[assignment.userId];
        company = currentData.companies?.[assignment.companyId];
        const support = currentData.supports?.[assignment.supportId];
        const mod = currentData.modules?.[assignment.moduleId];
        workName = support?.name || 'Soporte no encontrado';
        moduleName = mod?.name || 'No asignado';
        typeLabel = 'Soporte';
        typeIcon = 'fa-headset';
        typeClass = 'support';
        deleteHandler = `deleteAssignment('${assignmentId}')`;
        editHandler = `editSupportAssignment('${assignmentId}')`;
    } else if (assignment.assignmentType === 'project') {
        assignmentId = assignment.projectAssignmentId;
        consultor = currentData.users?.[assignment.consultorId];
        company = currentData.companies?.[assignment.companyId];
        const project = currentData.projects?.[assignment.projectId];
        const mod = currentData.modules?.[assignment.moduleId];
        workName = project?.name || 'Proyecto no encontrado';
        moduleName = mod?.name || 'No asignado';
        typeLabel = 'Proyecto';
        typeIcon = 'fa-folder-open';
        typeClass = 'project';
        deleteHandler = `deleteProjectAssignment('${assignmentId}')`;
        editHandler = `editProjectAssignment('${assignmentId}')`;
    } else if (assignment.assignmentType === 'task') {
        assignmentId = assignment.taskAssignmentId;
        consultor = currentData.users?.[assignment.consultorId];
        company = currentData.companies?.[assignment.companyId];
        const mod = currentData.modules?.[assignment.moduleId];
        workName = assignment.descripcion ? window.TextUtils.truncate(assignment.descripcion, 72) : 'Tarea sin descripción';
        moduleName = mod?.name || 'No asignado';
        typeLabel = 'Tarea';
        typeIcon = 'fa-list-check';
        typeClass = 'task';
        deleteHandler = `deactivateTask('${assignmentId}')`;
        editHandler = `editTask('${assignmentId}')`;
    }

    const consultorRate = Number(assignment.tarifaConsultor || assignment.costoConsultor || 0);
    const clientRate = Number(assignment.tarifaCliente || assignment.costoCliente || 0);
    const margin = clientRate - consultorRate;
    const displayId = assignmentId && assignmentId !== 'N/A' ? assignmentId.slice(-6).toUpperCase() : 'N/A';
    const consultorId = assignment.userId || assignment.consultorId || 'N/A';
    const searchable = normalizeAssignmentSearchText([
        assignmentId,
        displayId,
        typeLabel,
        workName,
        consultor?.name,
        consultorId,
        company?.name,
        moduleName,
        consultorRate,
        clientRate,
        margin
    ].filter(Boolean).join(' '));

    return {
        assignmentId,
        displayId,
        type: assignment.assignmentType,
        typeLabel,
        typeIcon,
        typeClass,
        workName,
        consultorName: consultor?.name || 'No asignado',
        consultorId,
        companyName: company?.name || 'No asignado',
        moduleName,
        consultorRate,
        clientRate,
        margin,
        deleteHandler,
        editHandler,
        searchable
    };
}

function createAssignmentListCard(assignment) {
    const model = resolveAssignmentListModel(assignment);
    const card = document.createElement('article');
    card.className = `assignment-list-card assignment-list-card--${model.typeClass}`;
    card.dataset.assignmentType = model.type;
    card.dataset.searchable = model.searchable;
    card.dataset.filteredOut = 'false';
    card.title = `${model.typeLabel}: ${model.workName} | ${model.consultorName} (${model.consultorId}) | ${model.companyName} | ${model.moduleName}`;

    const isPendingRate = Boolean(assignment.needsRateReview || (model.consultorRate <= 0 && model.clientRate <= 0));
    const moneySectionHtml = isPendingRate
        ? `<div class="assignment-list-money" style="display:flex; align-items:center; gap:8px;">
                <span style="display:inline-flex; align-items:center; gap:5px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:4px 10px; border-radius:999px; font-size:0.75rem; font-weight:700; white-space:nowrap;">
                    <i class="fa-solid fa-tag"></i> Pendiente de Tarifa
                </span>
                <button type="button" class="btn btn-sm" style="background:#d97706; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:0.74rem; cursor:pointer; white-space:nowrap;" onclick="showSection('tarifario')">Fijar en Tarifario</button>
           </div>`
        : `<div class="assignment-list-money">
                <span><small>Consultor</small><strong>$${model.consultorRate.toFixed(2)}/hr</strong></span>
                <span><small>Cliente</small><strong>$${model.clientRate.toFixed(2)}/hr</strong></span>
                <span><small>Margen</small><strong class="${model.margin >= 0 ? 'positive' : 'negative'}">$${model.margin.toFixed(2)}/hr</strong></span>
           </div>`;

    card.innerHTML = `
        <div class="assignment-list-main">
            <div class="assignment-list-title-row">
                <span class="assignment-type-pill assignment-type-pill--${model.typeClass}">
                    <i class="fa-solid ${model.typeIcon}"></i> ${model.typeLabel}
                </span>
                <h3>${model.workName}</h3>
                <span class="assignment-id-pill">${model.displayId}</span>
                ${assignment.createdAt ? `<span class="assignment-time-badge" style="margin-left: 8px; font-size: 0.72rem; color: #10b981; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;"><i class="fa-solid fa-clock"></i> ${window.DateUtils?.formatRelativeTime(assignment.createdAt) || 'Reciente'}</span>` : ''}
            </div>
            <div class="assignment-list-meta">
                <span><i class="fa-solid fa-user"></i> ${model.consultorName} <em>(${model.consultorId})</em></span>
                <span><i class="fa-solid fa-building"></i> ${model.companyName}</span>
                <span><i class="fa-solid fa-puzzle-piece"></i> ${model.moduleName}</span>
            </div>
            ${assignment.descripcion && model.type !== 'task' ? `<div style="margin-top:6px; font-size:0.8rem; color:#475569; background:#f8fafc; padding:5px 9px; border-radius:6px; border-left:3px solid #6366f1;"><strong>Alcance:</strong> ${escapeAdminHtml(assignment.descripcion)}</div>` : ''}
        </div>
        ${moneySectionHtml}
        <div class="assignment-list-actions">
            ${model.editHandler ? `<button type="button" class="crud-action-btn edit" onclick="${model.editHandler}" title="Editar" aria-label="Editar asignación ${model.displayId}"><i class="fa-solid fa-pen"></i></button>` : ''}
            <button type="button" class="crud-action-btn delete" onclick="${model.deleteHandler}" title="Eliminar" aria-label="Eliminar asignación ${model.displayId}"><i class="fa-solid fa-trash"></i></button>
        </div>
    `;

    return card;
}

function normalizeAssignmentSearchText(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function filterAssignmentsInContainer(containerId, query) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const normalizedQuery = normalizeAssignmentSearchText(query);
    const cards = Array.from(container.querySelectorAll('.assignment-list-card'));
    let matchCount = 0;
    
    cards.forEach(card => {
        const searchable = card.dataset.searchable || '';
        const matches = !normalizedQuery || searchable.includes(normalizedQuery);
        card.style.display = matches ? 'grid' : 'none';
        if (matches) matchCount++;
    });
    
    let noResults = container.querySelector('.assignment-no-results');
    if (matchCount === 0 && cards.length > 0) {
        if (!noResults) {
            noResults = document.createElement('div');
            noResults.className = 'assignment-no-results';
            noResults.innerHTML = `
                <div class="empty-state" style="padding: 20px;">
                    <div class="empty-state-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
                    <div class="empty-state-title">Sin coincidencias</div>
                    <div class="empty-state-desc">Intenta con otros términos de búsqueda</div>
                </div>
            `;
            container.appendChild(noResults);
        }
        noResults.style.display = 'block';
    } else if (noResults) {
        noResults.style.display = 'none';
    }
}

function updateAssignmentsFilterCounts(assignments) {
    const counts = {
        all: assignments.length,
        support: assignments.filter(a => a.assignmentType === 'support').length,
        project: assignments.filter(a => a.assignmentType === 'project').length,
        task: assignments.filter(a => a.assignmentType === 'task').length
    };

    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    };

    setText('assignmentsFilterAll', counts.all);
    setText('assignmentsFilterSupport', counts.support);
    setText('assignmentsFilterProject', counts.project);
    setText('assignmentsFilterTask', counts.task);
}

function setAssignmentsFilter(type) {
    assignmentsListFilter = type;
    assignmentsListPage = 1;
    document.querySelectorAll('.assignment-filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.assignmentFilter === type);
    });
    applyAssignmentsListView();
}

function setAssignmentsPageSize(size) {
    assignmentsListPageSize = parseInt(size, 10) || 10;
    assignmentsListPage = 1;
    applyAssignmentsListView();
}

function changeAssignmentsPage(delta) {
    assignmentsListPage = Math.max(1, assignmentsListPage + delta);
    applyAssignmentsListView();
}

function filterAssignmentsList() {
    assignmentsListPage = 1;
    applyAssignmentsListView();
}

function applyAssignmentsListView() {
    const container = document.getElementById('assignmentsList');
    if (!container) return;

    const search = normalizeAssignmentSearchText(document.getElementById('searchAssignmentsList')?.value || '');
    const cards = Array.from(container.querySelectorAll('.assignment-list-card'));
    if (cards.length === 0) return;

    const matchingCards = cards.filter(card => {
        const matchesType = assignmentsListFilter === 'all' || card.dataset.assignmentType === assignmentsListFilter;
        const matchesSearch = !search || (card.dataset.searchable || '').includes(search);
        return matchesType && matchesSearch;
    });

    const totalPages = Math.max(1, Math.ceil(matchingCards.length / assignmentsListPageSize));
    assignmentsListPage = Math.min(assignmentsListPage, totalPages);
    const start = (assignmentsListPage - 1) * assignmentsListPageSize;
    const end = start + assignmentsListPageSize;
    const visible = new Set(matchingCards.slice(start, end));

    cards.forEach(card => {
        card.style.display = visible.has(card) ? 'grid' : 'none';
    });

    let noResults = container.querySelector('.assignment-no-results');
    if (!noResults) {
        noResults = document.createElement('div');
        noResults.className = 'assignment-no-results';
        noResults.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
                <div class="empty-state-title">Sin coincidencias</div>
                <div class="empty-state-desc">Ajusta la búsqueda o cambia el filtro de tipo</div>
            </div>
        `;
        container.appendChild(noResults);
    }
    noResults.style.display = matchingCards.length === 0 ? 'block' : 'none';

    const pagination = document.getElementById('assignmentsPagination');
    const status = document.getElementById('assignmentsPaginationStatus');
    const prev = document.getElementById('assignmentsPrevPage');
    const next = document.getElementById('assignmentsNextPage');
    if (pagination && status && prev && next) {
        const firstShown = matchingCards.length === 0 ? 0 : start + 1;
        const lastShown = Math.min(end, matchingCards.length);
        status.textContent = `${firstShown}-${lastShown} de ${matchingCards.length}`;
        pagination.style.display = cards.length > assignmentsListPageSize || matchingCards.length !== cards.length ? 'flex' : 'none';
        prev.disabled = assignmentsListPage <= 1;
        next.disabled = assignmentsListPage >= totalPages;
    }
}

async function updateReportsList() {
    const reportsTableBody = document.getElementById('reportsTableBody');
    
    if (!reportsTableBody) return;
    
    // ✅ CARGAR DATOS ANTES DE USARLOS
    await loadCurrentData();
    
    const allReports = Object.values(currentData.reports);
    const pendingReports = allReports.filter(r => r.status === 'Pendiente');
    
    if (pendingReports.length === 0) {
        reportsTableBody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-table-message">
                    <div class="empty-state">
                        <div class="empty-state-icon"><i class="fa-solid fa-file-alt"></i></div>
                        <div class="empty-state-title">No hay reportes pendientes</div>
                        <div class="empty-state-desc">Los reportes pendientes aparecerán aquí para su revisión</div>
                    </div>
                </td>
            </tr>
        `;
    } else {
        reportsTableBody.innerHTML = '';
        pendingReports.forEach(report => {
            const user = currentData.users[report.userId];
            
            let assignment = null;
            let company = null;
            let support = null;
            let module = null;
            
            if (report.assignmentId) {
                assignment = currentData.assignments[report.assignmentId];
                if (assignment) {
                    company = currentData.companies[assignment.companyId];
                    support = currentData.supports[assignment.supportId];
                    module = currentData.modules[assignment.moduleId];
                }
            } else {
                assignment = Object.values(currentData.assignments).find(a => a.userId === report.userId && a.isActive);
                if (assignment) {
                    company = currentData.companies[assignment.companyId];
                    support = currentData.supports[assignment.supportId];
                    module = currentData.modules[assignment.moduleId];
                }
            }
            
            if (user) {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><span class="consultant-id">${user.userId}</span></td>
                    <td><span class="consultant-name">${user.name}</span></td>
                    <td><span class="company-name">${company ? company.name : 'Sin asignación'}</span></td>
                    <td><span class="project-name">${support ? support.name : 'Sin soporte'}</span></td>
                    <td>${module ? module.name : 'Sin módulo'}</td>
                    <td><span class="hours-reported">${report.hours || '0'} hrs</span></td>
                    <td><span class="report-date">${window.DateUtils.formatDate(report.createdAt)}</span></td>
                    <td>
                        <span class="status-badge status-${report.status.toLowerCase()}">
                            ${report.status}
                        </span>
                    </td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn btn-approve" onclick="approveReport('${report.id}')" title="Aprobar reporte">
                                <i class="fa-solid fa-check"></i> Aprobar
                            </button>
                            <button class="action-btn btn-reject" onclick="rejectReport('${report.id}')" title="Rechazar reporte">
                                <i class="fa-solid fa-xmark"></i> Rechazar
                            </button>
                            <button class="action-btn btn-view" onclick="viewReport('${report.id}')" title="Ver detalles">
                                <i class="fa-solid fa-eye"></i> Ver
                            </button>
                        </div>
                    </td>
                `;
                reportsTableBody.appendChild(row);
            }
        });
    }
}

async function approveReport(reportId) {
    const runApprove = async () => {
        const isOpAdmin = isOperationalAdminUser();
        const targetStatus = isOpAdmin ? 'Validado' : 'Aprobado';
        console.log(`✅ ${isOpAdmin ? 'Validando' : 'Aprobando'} reporte: ${reportId}`);
        
        try {
            // Confirmar acción
            const confirmText = isOpAdmin
                ? '¿Validar este reporte y enviarlo al Super Administrador para aprobación final?'
                : '¿Estás seguro de dar Aprobación Final a este reporte?';
            const ok = await window.ArvicDialog.confirm({
                title: isOpAdmin ? 'Validar Reporte' : 'Aprobación Final de Reporte',
                message: confirmText,
                confirmText: isOpAdmin ? 'Validar' : 'Aprobar',
                variant: 'success',
                icon: 'fa-circle-check'
            });
            if (!ok) {
                return;
            }
            
            // Actualizar estado del reporte en MongoDB
            const updatePayload = isOpAdmin
                ? { status: 'Validado' }
                : {
                    status: 'Aprobado',
                    approvedAt: new Date().toISOString(),
                    approvedBy: window.AuthSys?.getCurrentUser()?.userId || 'admin'
                };
            const result = await window.PortalDB.updateReport(reportId, updatePayload);
            
            if (result.success) {
                console.log(`Reporte ${targetStatus.toLowerCase()} exitosamente`);
                const successMsg = isOpAdmin
                    ? 'Reporte validado y enviado al Super Administrador para aprobación final'
                    : 'Reporte aprobado exitosamente';
                
                // Mostrar notificación
                if (typeof showNotification === 'function') {
                    showNotification(successMsg, 'success');
                } else {
                    alert(successMsg);
                }
                
                // ⭐ RECARGAR DATOS Y ACTUALIZAR VISTAS + NOTIFICACIONES
                await loadCurrentData(true);
                await updateReportsList();
                if (typeof renderAdminTimesheets === 'function') {
                    await renderAdminTimesheets();
                }
                if (typeof updateSidebarCounts === 'function') {
                    updateSidebarCounts();
                }
                if (typeof loadNotifications === 'function') loadNotifications();
                if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
                
            } else {
                console.error('Error aprobando reporte:', result.message);
                alert('Error al aprobar el reporte: ' + result.message);
            }
            
        } catch (error) {
            console.error('Error en approveReport:', error);
            alert('Error al aprobar el reporte');
        }
    };

    if (typeof window.withActionLock === 'function') {
        await window.withActionLock(`approve_report_${reportId}`, null, null, runApprove);
    } else {
        await runApprove();
    }
}

async function rejectReport(reportId) {
    const runReject = async () => {
        console.log(`Rechazando reporte: ${reportId}`);
        
        try {
            // Pedir razón del rechazo
            const reason = await window.ArvicDialog.prompt({
                title: 'Rechazar Reporte',
                message: 'Indica el motivo del rechazo para que el consultor pueda corregirlo:',
                placeholder: 'Escribe el motivo del rechazo...',
                confirmText: 'Rechazar Reporte',
                variant: 'danger',
                icon: 'fa-circle-xmark',
                multiline: true,
                required: true
            });
            
            if (!reason) {
                console.log('Rechazo cancelado - no se proporcionó razón');
                return;
            }
            
            // Actualizar estado del reporte en MongoDB
            const result = await window.PortalDB.updateReport(reportId, {
                status: 'Rechazado',
                rejectedAt: new Date().toISOString(),
                rejectedBy: window.AuthSys?.getCurrentUser()?.userId || 'admin',
                feedback: reason
            });
            
            if (result.success) {
                console.log('Reporte rechazado exitosamente');
                
                // Mostrar notificación
                if (typeof showNotification === 'function') {
                    showNotification('Reporte rechazado', 'warning');
                } else {
                    alert('Reporte rechazado');
                }
                
                // ⭐ RECARGAR DATOS Y ACTUALIZAR VISTAS + NOTIFICACIONES
                await loadCurrentData(true);
                await updateReportsList();
                if (typeof renderAdminTimesheets === 'function') {
                    await renderAdminTimesheets();
                }
                if (typeof updateSidebarCounts === 'function') {
                    updateSidebarCounts();
                }
                if (typeof loadNotifications === 'function') loadNotifications();
                if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
                
            } else {
                console.error('Error rechazando reporte:', result.message);
                alert('Error al rechazar el reporte: ' + result.message);
            }
            
        } catch (error) {
            console.error('Error en rejectReport:', error);
            alert('Error al rechazar el reporte');
        }
    };

    if (typeof window.withActionLock === 'function') {
        await window.withActionLock(`reject_report_${reportId}`, null, null, runReject);
    } else {
        await runReject();
    }
}

function updateDropdowns() {
    console.log('🔄 === INICIANDO updateDropdowns ULTRA-DEFENSIVO ===');
    
    // Verificar que currentData esté disponible
    if (!currentData) {
        console.error('❌ currentData no está disponible');
        return;
    }
    
    // Inicializar datos si no existen
    currentData.users = currentData.users || {};
    currentData.companies = currentData.companies || {};
    currentData.supports = currentData.supports || {};
    currentData.modules = currentData.modules || {};
    currentData.assignments = currentData.assignments || {};

    // ✅ AGREGAR ESTA FUNCIÓN HELPER AQUÍ
    const getItemId = (item, type) => {
        switch(type) {
            case 'user': return item.userId;
            case 'company': return item.companyId;
            case 'support': return item.supportId;
            case 'module': return item.moduleId;
            case 'project': return item.projectId;
            default: return item.id;
        }
    };
    // ✅ FIN DE LA FUNCIÓN HELPER
    
    // Lista de elementos que vamos a actualizar
    const elementsToUpdate = [
        {
        id: 'assignUser',
        type: 'user',
        defaultOption: 'Seleccionar usuario',
        getData: () => Object.values(currentData.users).filter(user => 
            user.role === 'consultor' && 
            user.isActive !== false &&
            user.userId &&  // ✅ AGREGAR ESTA LÍNEA
            user.userId !== 'undefined'  // ✅ AGREGAR ESTA LÍNEA
        ),
        getLabel: (user) => {
            const userAssignments = Object.values(currentData.assignments).filter(a => 
                a.userId === user.userId && a.isActive
            );
            return `${user.name} (${user.userId})${userAssignments.length > 0 ? 
                ` - ${userAssignments.length} asignación(es)` : ''}`;
        }
    },
        {
    id: 'assignCompany',
    type: 'company',
    defaultOption: 'Seleccionar empresa',
    getData: () => Object.values(currentData.companies).filter(company =>
        company.companyId &&  // ✅ AGREGAR
        company.companyId !== 'undefined'  // ✅ AGREGAR
    ),
    getLabel: (company) => `${company.name} (${company.companyId})`
    },
    {
        id: 'assignSupport',
        type: 'support',
        defaultOption: 'Seleccionar Soporte',
        getData: () => Object.values(currentData.supports).filter(support =>
            support.supportId &&  // ✅ AGREGAR
            support.supportId !== 'undefined'  // ✅ AGREGAR
        ),
        getLabel: (support) => `${support.name} (${support.supportId})`
    },
    {
        id: 'assignModule',
        type: 'module',
        defaultOption: 'Seleccionar Módulo',
        getData: () => Object.values(currentData.modules).filter(module =>
            module.moduleId &&  // ✅ AGREGAR
            module.moduleId !== 'undefined'  // ✅ AGREGAR
        ),
        getLabel: (module) => `${module.name} (${module.moduleId})`
    }
  ];
    
    // VERIFICACIÓN PREVIA: Verificar que TODOS los elementos existen
    console.log('🔍 === VERIFICACIÓN PREVIA DE ELEMENTOS ===');
    const missingElements = [];
    elementsToUpdate.forEach(config => {
        const element = document.getElementById(config.id);
        if (element) {
            console.log(`✅ ${config.id}: Encontrado (${element.tagName})`);
            console.log(`    - Parent: ${element.parentElement?.tagName || 'unknown'}`);
            console.log(`    - Display: ${getComputedStyle(element).display}`);
            console.log(`    - Visible: ${element.offsetParent !== null}`);
        } else {
            console.error(`❌ ${config.id}: NO ENCONTRADO`);
            missingElements.push(config.id);
        }
    });
    
    if (missingElements.length > 0) {
        console.error(`❌ Elementos faltantes: ${missingElements.join(', ')}`);
        console.error('🚨 Abortando updateDropdowns debido a elementos faltantes');
        return;
    }
    
    console.log('✅ Todos los elementos encontrados, procediendo con actualización...');
    
    // ACTUALIZACIÓN CON VERIFICACIONES MÚLTIPLES
    elementsToUpdate.forEach((config, index) => {
        console.log(`🔄 === ACTUALIZANDO ${config.id} (${index + 1}/${elementsToUpdate.length}) ===`);
        
        try {
            // VERIFICACIÓN 1: Verificar que el elemento aún existe
            let element = document.getElementById(config.id);
            if (!element) {
                console.error(`❌ CRÍTICO: ${config.id} ya no existe al momento de actualizar`);
                return;
            }
            console.log(`✅ Verificación 1: ${config.id} existe`);
            
            // VERIFICACIÓN 2: Verificar que el elemento es válido
            if (!(element instanceof HTMLSelectElement)) {
                console.error(`❌ CRÍTICO: ${config.id} no es un elemento select válido, es: ${element.constructor.name}`);
                return;
            }
            console.log(`✅ Verificación 2: ${config.id} es un select válido`);
            
            // VERIFICACIÓN 3: Verificar que innerHTML es accesible
            try {
                const testInnerHTML = element.innerHTML;
                console.log(`✅ Verificación 3: ${config.id} innerHTML es accesible (length: ${testInnerHTML.length})`);
            } catch (error) {
                console.error(`❌ CRÍTICO: ${config.id} innerHTML no es accesible:`, error);
                return;
            }
            
            // ACTUALIZACIÓN SEGURA
            console.log(`🔄 Limpiando contenido de ${config.id}...`);
            
            // VERIFICACIÓN 4: Re-verificar elemento antes de modificar innerHTML
            element = document.getElementById(config.id);
            if (!element) {
                console.error(`❌ CRÍTICO: ${config.id} desapareció justo antes de innerHTML`);
                return;
            }
            
            // *** AQUÍ ES DONDE PROBABLEMENTE ESTÁ FALLANDO ***
            console.log(`🔄 Estableciendo innerHTML para ${config.id}...`);
            console.log(`    Element:`, element);
            console.log(`    Element type:`, typeof element);
            console.log(`    Element constructor:`, element.constructor.name);
            console.log(`    Element parentNode:`, element.parentNode);
            console.log(`    Default option:`, config.defaultOption);
            
            // INTENTO DE ACTUALIZACIÓN CON CAPTURA DE ERROR ESPECÍFICA
            try {
                element.innerHTML = `<option value="">${config.defaultOption}</option>`;
                console.log(`✅ innerHTML establecido exitosamente para ${config.id}`);
            } catch (innerHTMLError) {
                console.error(`❌ ERROR ESPECÍFICO AL ESTABLECER innerHTML para ${config.id}:`, innerHTMLError);
                console.error(`    Element en el momento del error:`, element);
                console.error(`    Element.innerHTML en el momento del error:`, element.innerHTML);
                console.error(`    Element.parentNode en el momento del error:`, element.parentNode);
                throw innerHTMLError; // Re-lanzar para captura externa
            }
            
            // Obtener datos y crear opciones
            const data = config.getData();
            console.log(`📊 Datos obtenidos para ${config.id}: ${data.length} elementos`);
            
            if (data && data.length > 0) {
                const seenIds = new Set();
                data.forEach(item => {
                    const id = getItemId(item, config.type);
                    if (seenIds.has(id)) return; // ← saltar duplicado
                    seenIds.add(id);
                    const option = document.createElement('option');
                    option.value = id;
                    option.textContent = config.getLabel(item);
                    element.appendChild(option);
                });
            } else {
                console.log(`⚠️ ${config.id} actualizado pero sin datos`);
            }
            
        } catch (error) {
            console.error(`❌ ERROR GENERAL actualizando ${config.id}:`, error);
            console.error(`    Error stack:`, error.stack);
            
            // INFORMACIÓN ADICIONAL DE DEBUG
            const elementAtError = document.getElementById(config.id);
            console.error(`    Element en momento de error:`, elementAtError);
            console.error(`    Document readyState:`, document.readyState);
            console.error(`    Current section:`, currentSection);
            
            // NO lanzar el error, continuar con el siguiente elemento
        }
    });
    
    console.log('✅ === updateDropdowns COMPLETADO ===');
}

// FUNCIÓN ADICIONAL PARA VERIFICAR EL ESTADO DEL DOM
function verifyDOMState() {
    console.log('🔍 === VERIFICACIÓN DE ESTADO DEL DOM ===');
    console.log('Document readyState:', document.readyState);
    console.log('Document URL:', document.URL);
    console.log('Current section:', currentSection);
    
    // Verificar si hay elementos duplicados
    const elements = ['assignUser', 'assignCompany', 'assignSupport', 'assignModule'];
    elements.forEach(id => {
        const allElements = document.querySelectorAll(`#${id}`);
        console.log(`${id}: ${allElements.length} elemento(s) encontrado(s)`);
        if (allElements.length > 1) {
            console.error(`❌ DUPLICADO: Hay ${allElements.length} elementos con ID ${id}`);
            allElements.forEach((el, index) => {
                console.log(`  ${index + 1}. Parent:`, el.parentElement);
            });
        }
    });
    
    // Verificar la sección activa
    const activeSection = document.querySelector('.content-section.active');
    console.log('Sección activa:', activeSection ? activeSection.id : 'ninguna');
    
    // Verificar si hay conflictos de CSS que puedan estar ocultando elementos
    const createSection = document.getElementById('crear-asignacion-section');
    if (createSection) {
        console.log('crear-asignacion-section:');
        console.log('  - Display:', getComputedStyle(createSection).display);
        console.log('  - Visibility:', getComputedStyle(createSection).visibility);
        console.log('  - Opacity:', getComputedStyle(createSection).opacity);
        console.log('  - Position:', getComputedStyle(createSection).position);
    }
}

// FUNCIÓN PARA LLAMAR DESDE LA CONSOLA
window.verifyDOMState = verifyDOMState;
window.ultraDefensiveUpdate = updateDropdowns;

// === GESTIÓN DE MODALES ===
function openUserModal() {
    if (window.userModule && typeof window.userModule.createUser === 'function') {
        window.userModule.createUser();
        return;
    }
    const nameEl = document.getElementById('userName');
    if (nameEl) nameEl.focus();
    window.ModalUtils.open('userModal');
}

function openCompanyModal() {
    const form = document.getElementById('companyForm');
    if (form) form.reset();
    const editIdEl = document.getElementById('editCompanyId');
    if (editIdEl) editIdEl.value = '';
    const titleEl = document.getElementById('companyModalTitle');
    if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-building"></i> Registrar Nueva Empresa';
    const btn = document.getElementById('btnSaveCompany');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Registrar Empresa';

    window.ModalUtils.open('companyModal');
    setTimeout(() => {
        const nameEl = document.getElementById('companyName');
        if (nameEl) nameEl.focus();
    }, 100);
}


function openProjectModal() {
    document.getElementById('projectName').focus();
    window.ModalUtils.open('projectModal');
}

function openTaskModal() {
    document.getElementById('taskName').focus();
    window.ModalUtils.open('taskModal');
}

function openModuleModal() {
    document.getElementById('moduleName').focus();
    window.ModalUtils.open('moduleModal');
}

function openTarifarioModal() {
    // Si existe el ID, enfocarlo
    const el = document.getElementById('tarifaEmpresa');
    if (el) el.focus();
    window.ModalUtils.open('tarifarioModal');
}

function openSupportModal() {
    const el = document.getElementById('supportName');
    if (el) el.focus();
    window.ModalUtils.open('supportModal');
}

function closeModal(modalId) {
    window.ModalUtils.close(modalId);
}

function closeAllModals() {
    window.ModalUtils.closeAll();
}

// === FUNCIONES DE UTILIDAD ===
function logout() {
    window.AuthSys.logout();
}

/**
 * Detecta la categoría de un reporte (soporte o proyecto)
 * @param {Object} report - Objeto del reporte
 * @returns {string} - 'soporte', 'proyecto', o 'unknown'
 */
function getReportCategory(report) {
    // ✅ Usar assignmentType para determinar categoría
    if (report.assignmentType === 'project') {
        return 'proyecto';
    } else if (report.assignmentType === 'task' || report.assignmentType === 'support') {
        return 'soporte';
    }
    
    // Fallback: buscar en las asignaciones
    const assignment = currentData.assignments[report.assignmentId];
    const projectAssignment = currentData.projectAssignments?.[report.assignmentId];
    const taskAssignment = currentData.taskAssignments?.[report.assignmentId];
    
    if (projectAssignment) return 'proyecto';
    if (assignment || taskAssignment) return 'soporte';
    
    return 'soporte'; // Default
}

// 🆕 AGREGAR ESTA FUNCIÓN COMPLETA
/**
 * Filtra reportes aprobados por categoría 
 * @param {string} category - 'all', 'soporte', 'proyecto'
 */
function filterApprovedReportsByCategory(category) {
    console.log(`Filtrando reportes aprobados por categoría: ${category}`);

    currentApprovedReportFilter = category;
    
    // Actualizar botones activos
    updateApprovedCategoryFilterButtons(category);
    
    // Actualizar tabla con filtro aplicado
    updateApprovedReportsList();
}

/**
 * Actualiza el estado visual de los botones de filtro para reportes aprobados
 */
function updateApprovedCategoryFilterButtons(activeCategory) {
    // Buscar solo los botones de la sección de reportes aprobados
    const approvedSection = document.getElementById('reportes-aprobados-section');
    if (approvedSection) {
        approvedSection.querySelectorAll('.category-filter-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.category === activeCategory) {
                btn.classList.add('active');
            }
        });
    }
}

/**
 * Actualiza contadores de reportes aprobados por categoría
 */
function updateApprovedReportCategoryCounts(reports) {
    const counts = {
        all: reports.length,
        soporte: 0,
        proyecto: 0
    };
    
    reports.forEach(report => {
        const category = getReportCategory(report);
        if (category === 'soporte') {
            counts.soporte++;
        } else if (category === 'proyecto') {
            counts.proyecto++;
        }
    });
    
    // Actualizar badges
    const allCountElement = document.getElementById('approvedFilterCountAll');
    const soporteCountElement = document.getElementById('approvedFilterCountSoporte');
    const proyectoCountElement = document.getElementById('approvedFilterCountProyecto');
    
    if (allCountElement) allCountElement.textContent = counts.all;
    if (soporteCountElement) soporteCountElement.textContent = counts.soporte;
    if (proyectoCountElement) proyectoCountElement.textContent = counts.proyecto;
}

/**
 * Filtra reportes por categoría y actualiza la interfaz
 * @param {string} category - 'all', 'soporte', 'proyecto'
 */
function filterReportsByCategory(category) {
    console.log(`🔍 Filtrando reportes por categoría: ${category}`);
    
    currentReportFilter = category;
    
    // Actualizar botones activos
    updateCategoryFilterButtons(category);

    // Actualizar encabezados de la tabla
    updateTableHeaders();
    
    // Actualizar tabla con filtro aplicado
    updateReportsListWithFilter();
    
    // Animación de filtrado
    const table = document.querySelector('.reports-table');
    if (table) {
        table.classList.add('filtering');
        setTimeout(() => {
            table.classList.remove('filtering');
        }, 300);
    }
}

/**
 * Actualiza el estado visual de los botones de filtro
 * @param {string} activeCategory - Categoría activa
 */
function updateCategoryFilterButtons(activeCategory) {
    document.querySelectorAll('.category-filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.category === activeCategory) {
            btn.classList.add('active');
        }
    });
}

/**
 * Actualiza la lista de reportes aplicando el filtro actual
 */
function updateReportsListWithFilter() {
    const reportsTableBody = document.getElementById('reportsTableBody');
    if (!reportsTableBody) {
        console.warn('⚠️ No se encontró reportsTableBody');
        return;
    }
    
    const allReports = Object.values(currentData.reports || {});
    const pendingReports = allReports.filter(r =>
        matchesPMSelectedCompany(r.companyId) && (
            isSuperAdminUser()
                ? (r.status === 'Pendiente' || r.status === 'Resubmitted' || r.status === 'Validado')
                : (r.status === 'Pendiente' || r.status === 'Resubmitted')
        )
    );
    
    console.log('📊 Total reportes:', allReports.length);
    console.log('📊 Reportes pendientes:', pendingReports.length);
    
    // Aplicar filtro por categoría
    let filteredReports = pendingReports;
    if (currentReportFilter !== 'all') {
        filteredReports = pendingReports.filter(report => {
            const category = getReportCategory(report);
            return category === currentReportFilter;
        });
    }
    
    console.log('📊 Reportes filtrados:', filteredReports.length);
    
    // Actualizar contadores
    updateReportCategoryCounts(pendingReports);
    
    // Renderizar reportes filtrados
    if (filteredReports.length === 0) {
        const emptyMessage = getEmptyStateMessage(currentReportFilter);
        reportsTableBody.innerHTML = `
            <tr>
                <td colspan="10" class="empty-cell">
                    <i class="fa-solid fa-inbox"></i> ${emptyMessage.title}
                </td>
            </tr>
        `;
    } else {
        reportsTableBody.innerHTML = '';
        filteredReports.forEach(report => {
            const reportRow = createReportTableRow(report);
            if (reportRow) {  // ✅ Solo agregar si la fila no es null
                reportsTableBody.appendChild(reportRow);
            } else {
                console.warn('⚠️ createReportTableRow devolvió null para:', report.id);
            }
        });
    }
}

/**
 * Actualiza los contadores en los botones de filtro
 * @param {Array} allPendingReports - Todos los reportes pendientes
 */
function updateReportCategoryCounts(allPendingReports) {
    const counts = {
        all: allPendingReports.length,
        soporte: 0,
        proyecto: 0
    };
    
    allPendingReports.forEach(report => {
        const category = getReportCategory(report);
        if (counts[category] !== undefined) {
            counts[category]++;
        }
    });
    
    // Actualizar elementos del DOM
    const allCountElement = document.getElementById('filterCountAll');
    const soporteCountElement = document.getElementById('filterCountSoporte');
    const proyectoCountElement = document.getElementById('filterCountProyecto');
    
    if (allCountElement) allCountElement.textContent = counts.all;
    if (soporteCountElement) soporteCountElement.textContent = counts.soporte;
    if (proyectoCountElement) proyectoCountElement.textContent = counts.proyecto;
}

/**
 * Genera el mensaje de estado vacío según la categoría
 * @param {string} category - Categoría actual
 * @returns {Object} - Objeto con icon, title y desc
 */
function getEmptyStateMessage(category) {
    switch (category) {
        case 'soporte':
            return {
                icon: '<i class="fa-solid fa-phone"></i>',
                title: 'No hay reportes de soporte pendientes',
                desc: 'Los reportes de soporte aparecerán aquí para su revisión'
            };
        case 'proyecto':
            return {
                icon: '<i class="fa-solid fa-clipboard"></i>',
                title: 'No hay reportes de proyecto pendientes',
                desc: 'Los reportes de proyecto aparecerán aquí para su revisión'
            };
        default:
            return {
                icon: '<i class="fa-solid fa-file-alt"></i>',
                title: 'No hay reportes pendientes',
                desc: 'Los reportes enviados por consultores aparecerán aquí'
            };
    }
}

/**
 * Crea una fila de la tabla para un reporte
 * @param {Object} report - Objeto del reporte
 * @returns {HTMLElement} - Elemento tr de la tabla
 */

function createReportTableRow(report) {
    const user = currentData.users[report.userId];
    
    if (!user) {
        console.warn('❌ Usuario no encontrado para reporte:', report.id);
        return null; // ← Esto causa que no se muestre
    }
    
    let assignment = null;
    let company = null;
    let support = null;
    let project = null;
    let module = null;
    let asignacionContent = 'Sin asignación';
    
    // ✅ CORRECCIÓN: Determinar tipo de asignación CORRECTAMENTE
    if (report.assignmentId) {
        // 1. Verificar si es una TAREA
        if (report.assignmentType === 'task') {
            console.log('🔍 Buscando tarea:', report.assignmentId);
            
            const taskAssignments = currentData.taskAssignments || {};
            assignment = taskAssignments[report.assignmentId];
            
            if (assignment) {
                console.log('✅ Tarea encontrada:', assignment);
                company = currentData.companies[assignment.companyId];
                support = currentData.supports[assignment.linkedSupportId];
                module = currentData.modules[assignment.moduleId];
                asignacionContent = `<i class="fa-solid fa-tasks"></i> Tarea: ${assignment.descripcion || assignment.taskName || 'Sin nombre'}`;
            } else {
                console.warn('⚠️ Tarea no encontrada:', report.assignmentId);
                asignacionContent = '<i class="fa-solid fa-tasks"></i> Tarea no encontrada';
            }
        } 
        // 2. Verificar si es un PROYECTO
        else if (report.assignmentType === 'project') {
            console.log('🔍 Buscando proyecto:', report.assignmentId);
            
            const projectAssignments = currentData.projectAssignments || {};
            assignment = projectAssignments[report.assignmentId];
            
            if (assignment) {
                console.log('✅ Proyecto encontrado:', assignment);
                project = currentData.projects[assignment.projectId];
                company = currentData.companies[assignment.companyId];
                module = currentData.modules[assignment.moduleId];
                asignacionContent = project ? `<i class="fa-solid fa-folder-open"></i> ${project.name}` : 'Proyecto no encontrado';
            } else {
                console.warn('⚠️ Proyecto no encontrado:', report.assignmentId);
                asignacionContent = '<i class="fa-solid fa-folder-open"></i> Proyecto no encontrado';
            }
        }
        // 3. Es un SOPORTE (asignación normal)
        else {
            console.log('🔍 Buscando soporte:', report.assignmentId);
            assignment = currentData.assignments[report.assignmentId];
            
            if (assignment) {
                console.log('✅ Soporte encontrado:', assignment);
                company = currentData.companies[assignment.companyId];
                support = currentData.supports[assignment.supportId];
                module = currentData.modules[assignment.moduleId];
                asignacionContent = support ? `<i class="fa-solid fa-headset"></i> ${support.name}` : 'Soporte no encontrado';
            } else {
                console.warn('⚠️ Soporte no encontrado:', report.assignmentId);
                asignacionContent = '<i class="fa-solid fa-headset"></i> Soporte no encontrado';
            }
        }
    }
    
    const row = document.createElement('tr');

    // Columna de descripción limpia (sin prefijo interno [TICKET:...])
    const rawDesc = String(report.description || report.title || 'Sin descripción');
    const cleanDesc = rawDesc.replace(/^\[TICKET:.*?\]\s*/i, '').trim() || rawDesc;
    const rawReportDate = String(report.reportDate || report.date || '').split('T')[0];
    const displayDate = /^\d{4}-\d{2}-\d{2}$/.test(rawReportDate)
        ? rawReportDate
        : (window.DateUtils ? window.DateUtils.formatDate(report.createdAt) : new Date(report.createdAt).toLocaleDateString('es-MX'));
    const reportId = report.reportId || report.id;

    const isOpAdmin = isOperationalAdminUser();
    const isValidated = report.status === 'Validado';
    const statusCellHtml = isValidated
        ? `<span class="status-badge-validated" title="${escapeAdminHtml(report.preApprovedByName ? 'Validado por ' + report.preApprovedByName : 'Validado operativamente')}"><i class="fa-solid fa-clipboard-check"></i> Validado</span>${report.preApprovedByName ? `<small style="display:block;color:#4f46e5;font-size:0.7rem;margin-top:2px;">Por ${escapeAdminHtml(report.preApprovedByName)}</small>` : ''}`
        : `<span class="crud-status-badge">${escapeAdminHtml(report.status || 'Pendiente')}</span>`;
    const primaryBtnClass = isOpAdmin ? 'btn-validate-op' : '';
    const primaryBtnStyle = isOpAdmin
        ? 'padding:4px 9px; border-radius:4px; cursor:pointer; margin-right:3px;'
        : 'background:#10b981; color:white; padding:4px 9px; border:none; border-radius:4px; cursor:pointer; margin-right:3px;';
    const primaryBtnTitle = isOpAdmin
        ? 'Validar reporte (enviar a Super Admin)'
        : (isValidated ? 'Dar Aprobación Final' : 'Aprobar reporte');

    row.innerHTML = `
        <td style="text-align: center;">
            <input type="checkbox" class="report-checkbox" value="${reportId}" onchange="toggleReportSelection()">
        </td>
        <td>
            <strong>${escapeAdminHtml(user.name)}</strong>
            <small style="display:block; color:#64748b; font-size:0.74rem; font-family:monospace;">${escapeAdminHtml(user.userId)}</small>
        </td>
        <td>${escapeAdminHtml(company ? company.name : 'Sin asignación')}</td>
        <td>${asignacionContent}</td>
        <td><small>${escapeAdminHtml(module ? module.name : 'Sin módulo')}</small></td>
        <td>
            <div class="compact-report-desc" title="${escapeAdminHtml(cleanDesc)}">${escapeAdminHtml(cleanDesc)}</div>
        </td>
        <td style="text-align: center; font-weight: 700; white-space: nowrap;">${(parseFloat(report.hours) || 0).toFixed(1)}</td>
        <td style="white-space: nowrap;"><small>${displayDate}</small></td>
        <td>${statusCellHtml}</td>
        <td style="white-space: nowrap; text-align: center;">
            <button class="btn btn-sm ${primaryBtnClass}" style="${primaryBtnStyle}" onclick="approveReport('${reportId}')" title="${primaryBtnTitle}">
                <i class="fa-solid ${isOpAdmin ? 'fa-clipboard-check' : 'fa-check'}"></i>
            </button>
            <button class="btn btn-sm" style="background:#ef4444; color:white; padding:4px 9px; border:none; border-radius:4px; cursor:pointer; margin-right:3px;" onclick="rejectReport('${reportId}')" title="Rechazar reporte">
                <i class="fa-solid fa-times"></i>
            </button>
            <button class="btn btn-sm" style="background:#0284c7; color:white; padding:4px 9px; border:none; border-radius:4px; cursor:pointer;" onclick="viewReport('${reportId}')" title="Ver detalle del reporte">
                <i class="fa-solid fa-eye"></i>
            </button>
        </td>
    `;
    
    return row;
}

/**
 * Modifica la función existente updateReportsList para usar el nuevo sistema
 */
async function updateReportsList() {
    console.log('📊 Actualizando lista de reportes con sistema de filtros...');
    
    // ✅ USAR AWAIT para esperar que los datos se carguen
    await loadCurrentData();
    
    // Aplicar filtro actual
    updateReportsListWithFilter();
}

async function initializeReportsFilters() {
    console.log('🎯 Inicializando filtros de reportes...');
    
    // Resetear filtro a 'all'
    currentReportFilter = 'all';
    
    // Actualizar botones
    updateCategoryFilterButtons('all');
    
    // ✅ USAR AWAIT para cargar reportes
    await updateReportsList();
}

/**

 * === LÓGICA DEL PANEL DE ADMINISTRADOR REORGANIZADO ===
 * Maneja todas las funciones administrativas del portal con sidebar
 */

// Variables globales
let currentData = {
    users: {},
    companies: {},
    projects: {},
    assignments: {},
    tasks: {},
    modules: {},
    reports: {}
};

let currentSection = 'panel-general';
let pendingAdminRealtimeRefresh = false;
let assignmentsListFilter = 'all';
let assignmentsListPage = 1;
let assignmentsListPageSize = 10;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    console.log('Iniciando Panel del Administrador');

    // Verificar autenticación de administrador
    if (!window.AuthSys || !window.AuthSys.requireAdmin()) {
        console.error('Fallo de autenticación');
        return;
    }

    try {
        // Inicializar en orden específico
        initializeAdminPanel();
        setupEventListeners();
        setupSidebarNavigation();
        initializeTablePaginationObserver();
        
        // Cargar datos de inmediato si el DOM está listo
        console.log('Cargando datos iniciales...');
        loadAllData();
        
        console.log('Inicialización completada');
        
    } catch (error) {
        console.error('Error durante inicialización:', error);
    }

    // Inicializar listeners de tarifas
    initializeTarifaListeners();
    initializeProjectTarifaListeners();
    
    console.log('Listeners de tarifas inicializados');

    // Verificar asignaciones sin tarifas
    verificarTarifasAlCargar();

    console.log('Panel de administrador completamente inicializado');

});

async function loadAllData() {
    console.log('🚀 Cargando TODOS los datos del sistema (2)...');
    
    const overlay = document.getElementById('portalLoadingOverlay');
    const loadingState = document.getElementById('portalLoadingState');
    const errorCard = document.getElementById('portalLoadingErrorCard');
    
    // Si el overlay ya está visible (porque estamos reintentando tras un error),
    // mostramos el spinner y ocultamos el mensaje de error.
    if (overlay && overlay.style.display === 'flex') {
        if (loadingState) loadingState.style.display = 'block';
        if (errorCard) errorCard.style.display = 'none';
    } else {
        // De lo contrario, aseguramos que esté oculto al inicio.
        if (overlay) overlay.style.display = 'none';
    }
    
    try {
        let users, companies, projects, assignments, supports, modules, reports, projectAssignments, taskAssignments, tarifario;
        
        // Intentar leer de los datos precargados desde el login
        const prefetchedRaw = localStorage.getItem('arvic_admin_prefetched_data');
        let parsed = null;
        if (prefetchedRaw) {
            try {
                parsed = JSON.parse(prefetchedRaw);
            } catch (e) {
                console.error('Error parsing prefetched data:', e);
            }
        }
        
        // Validar que los datos precargados existan, sean frescos (menos de 30 segundos) y tengan usuarios válidos
        const hasValidPrefetched = parsed && parsed.timestamp && 
            (Date.now() - parsed.timestamp < 30000) && 
            parsed.users && Object.keys(parsed.users).length > 0;

        if (hasValidPrefetched) {
            console.log('⚡ Usando datos precargados desde el login (Admin)...');
            users = parsed.users;
            companies = parsed.companies;
            projects = parsed.projects;
            assignments = parsed.assignments;
            supports = parsed.supports;
            modules = parsed.modules;
            reports = parsed.reports;
            projectAssignments = parsed.projectAssignments;
            taskAssignments = parsed.taskAssignments;
            tarifario = parsed.tarifario;
            
            // Consumido, borrar para próximas recargas normales (F5)
            localStorage.removeItem('arvic_admin_prefetched_data');

            // Sincronizar también la caché de PortalDB en esta pestaña
            if (window.PortalDB) {
                window.PortalDB.cache = window.PortalDB.cache || {};
                window.PortalDB.cache.users = users || {};
                window.PortalDB.cache.companies = companies || {};
                window.PortalDB.cache.projects = projects || {};
                window.PortalDB.cache.assignments = assignments || {};
                window.PortalDB.cache.supports = supports || {};
                window.PortalDB.cache.modules = modules || {};
                window.PortalDB.cache.reports = reports || {};
                window.PortalDB.cache.projectAssignments = projectAssignments || {};
                window.PortalDB.cache.taskAssignments = taskAssignments || {};
                window.PortalDB.cache.tarifario = tarifario || {};
                const now = Date.now();
                window.PortalDB.cacheTimestamps = {
                    users: now, companies: now, projects: now, assignments: now,
                    supports: now, modules: now, reports: now, projectAssignments: now,
                    taskAssignments: now, tarifario: now
                };
                if (typeof window.PortalDB.reconstructTimesheetsFromReports === 'function') {
                    window.PortalDB.reconstructTimesheetsFromReports(Object.values(reports || {}), { replaceAll: true });
                }
            }
        } else {
            console.log('📡 Fetching consolidated system data from server (Admin)...');
            let res = null;
            const retryDelays = [1200, 2500];
            for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
                res = await window.PortalDB.getAllAdminData();
                if (res && res.success && res.data) {
                    break;
                }
                // No reintentar si el servidor respondió explícitamente 401/403 (sesión inválida/sin permiso)
                if (res && (res.status === 401 || res.status === 403)) {
                    break;
                }
                if (attempt < retryDelays.length) {
                    console.warn(`⚠️ Reintentando carga inicial de datos (${attempt + 1}/${retryDelays.length}) en ${retryDelays[attempt]}ms...`, res?.message || '');
                    await new Promise(resolve => setTimeout(resolve, retryDelays[attempt]));
                }
            }

            if (res && res.success && res.data) {
                window.PortalDB.prefillCacheFromAllData(res.data);
                
                users = window.PortalDB.cache.users;
                companies = window.PortalDB.cache.companies;
                projects = window.PortalDB.cache.projects;
                assignments = window.PortalDB.cache.assignments;
                supports = window.PortalDB.cache.supports;
                modules = window.PortalDB.cache.modules;
                reports = window.PortalDB.cache.reports;
                projectAssignments = window.PortalDB.cache.projectAssignments;
                taskAssignments = window.PortalDB.cache.taskAssignments;
                tarifario = window.PortalDB.cache.tarifario;
            } else {
                throw new Error(res?.message || 'Error al obtener datos consolidados del servidor');
            }
        }
        
        if (!users || Object.keys(users).length === 0) {
            throw new Error('No se recibieron datos de usuarios. Posible problema de conexión.');
        }
        
        currentData.users = users || {};
        currentData.companies = companies || {};
        currentData.projects = projects || {};
        currentData.assignments = assignments || {};
        currentData.supports = supports || {};
        currentData.modules = modules || {};
        currentData.reports = reports || {};
        currentData.projectAssignments = projectAssignments || {};
        currentData.taskAssignments = taskAssignments || {};
        currentData.tarifario = tarifario || {};
        currentData.timesheets = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
        
        // Sincronizar timestamp de caché para que loadCurrentData() no re-ejecute llamadas
        dataCacheTimestamp = Date.now();

        console.log('📊 Datos cargados:', {
            usuarios: Object.keys(currentData.users).length,
            empresas: Object.keys(currentData.companies).length,
            reportes: Object.keys(currentData.reports).length
        });

        // Actualizar Panel General de inmediato si es la sección activa
        if (typeof renderPanelGeneral === 'function') {
            renderPanelGeneral();
        }
        if (!isOperationalAdminUser() && window.billingModule && typeof window.billingModule.loadFinancialKPIsInDashboard === 'function') {
            window.billingModule.loadFinancialKPIsInDashboard();
        }

        // Actualizar UI general
        await updateSidebarCounts();
        
        // Actualizar la sección actual dinámicamente si es distinta a panel-general
        if (currentSection !== 'panel-general') {
            await updateCurrentSectionData();
        }
        updateNotificationBadge();

        // Ocultar overlay con transición suave
        if (overlay) {
            overlay.style.opacity = '0';
            overlay.style.visibility = 'hidden';
            setTimeout(() => {
                overlay.style.display = 'none';
            }, 400);
        }

        // Quitar la clase de carga inicial para mostrar todo al mismo tiempo
        document.body.classList.remove('portal-loading-active');

    } catch (error) {
        console.error('❌ Error en loadAllData (2):', error);
        document.body.classList.remove('portal-loading-active');
        if (overlay) {
            overlay.style.display = 'flex';
            overlay.style.opacity = '1';
            overlay.style.visibility = 'visible';
        }
        if (loadingState) loadingState.style.display = 'none';
        if (errorCard) errorCard.style.display = 'block';
    }
}

console.log('Admin.js cargado, funciones mejoradas');

// === HELPERS DE ROL (SUPER ADMIN VS ADMIN OPERATIVO) ===
function isSuperAdminUser() {
    const u = window.AuthSys?.getCurrentUser?.();
    return u?.role === 'admin';
}

function isOperationalAdminUser() {
    const u = window.AuthSys?.getCurrentUser?.();
    return u?.role === 'admin_operativo';
}

const OPERATIONAL_ADMIN_ALLOWED_SECTIONS = [
    'panel-general',
    'consultores',
    'proyectos',
    'soportes',
    'modulos',
    'tickets-abiertos',
    'lista-asignaciones',
    'lista-soportes-asignados',
    'lista-proyectos-asignados',
    'taskAssignments',
    'asignaciones-recientes',
    'crear-asignacion',
    'asignar-proyectos',
    'timesheets-semanales',
    'permisos-timesheet',
    'reportes-pendientes',
    'reportes-validados',
    'reportes-aprobados',
    'calendario',
    'mi-cuenta'
];

let selectedPMCompanyId = 'all';

function matchesPMSelectedCompany(companyId) {
    if (!isOperationalAdminUser() || !selectedPMCompanyId || selectedPMCompanyId === 'all') return true;
    return String(companyId || '') === String(selectedPMCompanyId);
}

function timesheetMatchesPMCompany(ts) {
    if (!isOperationalAdminUser() || !selectedPMCompanyId || selectedPMCompanyId === 'all') return true;
    const reportsMap = currentData.reports || {};
    const ids = Array.isArray(ts?.generatedReportIds) ? ts.generatedReportIds : [];
    if (ids.length > 0) {
        return ids.some(id => {
            const rep = reportsMap[id];
            return rep && String(rep.companyId || '') === String(selectedPMCompanyId);
        });
    }
    return true;
}

function populatePMCompanySwitcher() {
    if (!isOperationalAdminUser()) return;
    const select = document.getElementById('pmActiveCompanySelect');
    if (!select) return;

    const companies = Object.values(currentData.companies || {}).filter(c => c.isActive !== false);
    const prevValue = selectedPMCompanyId;
    select.innerHTML = `<option value="all">Todas mis empresas (${companies.length})</option>` +
        companies.map(c => {
            const cid = c.companyId || c.id;
            return `<option value="${escapeAdminHtml(cid)}">${escapeAdminHtml(c.name || cid)}</option>`;
        }).join('');

    if (prevValue !== 'all' && companies.some(c => (c.companyId || c.id) === prevValue)) {
        select.value = prevValue;
    } else {
        selectedPMCompanyId = 'all';
        select.value = 'all';
    }

    const hintEl = document.getElementById('pmSwitcherSummaryHint');
    if (hintEl) {
        if (selectedPMCompanyId === 'all') {
            hintEl.textContent = `Mostrando ${companies.length} empresa(s) asignada(s)`;
        } else {
            const activeComp = companies.find(c => (c.companyId || c.id) === selectedPMCompanyId);
            hintEl.innerHTML = `Filtrando todo el panel por <strong>${escapeAdminHtml(activeComp?.name || selectedPMCompanyId)}</strong>`;
        }
    }
}

function renderPMCompaniesCards() {
    if (!isOperationalAdminUser()) return;
    const grid = document.getElementById('pmCompaniesCardsGrid');
    if (!grid) return;

    const companies = Object.values(currentData.companies || {}).filter(c => c.isActive !== false);
    if (companies.length === 0) {
        grid.innerHTML = '<div style="padding:14px; border-radius:10px; background:#fef3c7; color:#92400e; font-size:0.86rem;"><i class="fa-solid fa-circle-info"></i> Aún no tienes empresas asignadas. Solicita al Super Administrador que asigne empresas a tu perfil.</div>';
        return;
    }

    const reports = Object.values(currentData.reports || {});
    const allAssigns = [
        ...Object.values(currentData.assignments || {}),
        ...Object.values(currentData.projectAssignments || {}),
        ...Object.values(currentData.taskAssignments || {})
    ];

    grid.innerHTML = companies.map(c => {
        const cid = c.companyId || c.id;
        const compReports = reports.filter(r => r.companyId === cid);
        const pendingReps = compReports.filter(r => r.status === 'Pendiente' || r.status === 'Resubmitted').length;
        const validatedReps = compReports.filter(r => r.status === 'Validado').length;
        const compAssigns = allAssigns.filter(a => a.companyId === cid && a.isActive !== false).length;
        const totalHrs = compReports.reduce((sum, r) => sum + (Number(r.hours) || 0), 0);
        const isActive = selectedPMCompanyId === cid;

        return `
            <div class="pm-company-card ${isActive ? 'active' : ''}" onclick="setPMActiveCompany('${escapeAdminHtml(cid)}', 'timesheets-semanales')" title="Entrar a los timesheets y operación de ${escapeAdminHtml(c.name || cid)}">
                <div class="pm-company-card-title">
                    <span><i class="fa-solid fa-building" style="color:#4f46e5; margin-right:6px;"></i>${escapeAdminHtml(c.name || cid)}</span>
                    <i class="fa-solid fa-arrow-right" style="color:#6366f1; font-size:0.82rem;"></i>
                </div>
                <div class="pm-company-card-stats">
                    <span><i class="fa-solid fa-clock" style="color:#d97706;"></i> ${pendingReps} pendientes</span>
                    <span><i class="fa-solid fa-clipboard-check" style="color:#4f46e5;"></i> ${validatedReps} validados</span>
                    <span><i class="fa-solid fa-link" style="color:#0284c7;"></i> ${compAssigns} asig.</span>
                    <span><i class="fa-solid fa-hourglass-half" style="color:#10b981;"></i> ${totalHrs.toFixed(1)}h</span>
                </div>
            </div>
        `;
    }).join('');
}

async function setPMActiveCompany(companyId, navigateToSection = null) {
    selectedPMCompanyId = companyId || 'all';
    populatePMCompanySwitcher();
    renderPMCompaniesCards();

    // Preseleccionar empresa en formularios de asignación si aplica
    if (selectedPMCompanyId !== 'all') {
        ['assignCompany', 'assignProjectCompany', 'taskCompany'].forEach(selId => {
            const sel = document.getElementById(selId);
            if (sel && Array.from(sel.options).some(o => o.value === selectedPMCompanyId)) {
                sel.value = selectedPMCompanyId;
            }
        });
    }

    if (navigateToSection) {
        await showSection(navigateToSection);
        return;
    }

    // Refrescar la vista actual con el filtro de empresa
    if (currentSection === 'timesheets-semanales') {
        await renderAdminTimesheets();
    } else if (currentSection === 'permisos-timesheet') {
        if (typeof renderPermisosTimesheetSection === 'function') await renderPermisosTimesheetSection();
    } else if (currentSection === 'reportes-pendientes') {
        updateReportsListWithFilter();
    } else if (currentSection === 'reportes-validados') {
        if (typeof updateValidatedReportsList === 'function') await updateValidatedReportsList();
    } else if (currentSection === 'reportes-aprobados') {
        if (typeof updateApprovedReportsList === 'function') await updateApprovedReportsList();
    } else if (currentSection === 'lista-asignaciones' || currentSection === 'asignaciones-recientes') {
        await updateAssignmentsList();
    } else if (currentSection === 'lista-soportes-asignados') {
        if (typeof updateSupportAssignmentsList === 'function') await updateSupportAssignmentsList();
    } else if (currentSection === 'lista-proyectos-asignados') {
        if (typeof updateProjectAssignmentsList === 'function') await updateProjectAssignmentsList();
    } else if (currentSection === 'taskAssignments') {
        if (typeof filterTasks === 'function') await filterTasks();
    } else if (currentSection === 'tickets-abiertos') {
        if (typeof renderTicketsAbiertosSection === 'function') await renderTicketsAbiertosSection();
    } else if (currentSection === 'panel-general') {
        renderPanelGeneral();
    }
}
window.setPMActiveCompany = setPMActiveCompany;

// === INICIALIZACIÓN ===
function initializeAdminPanel() {
    const currentUser = window.AuthSys.getCurrentUser();
    if (currentUser) {
        // Usar el nombre real del administrador logueado
        document.getElementById('adminUserName').textContent = currentUser.name || 'Administrador';
    }

    if (isOperationalAdminUser()) {
        document.body.classList.add('role-admin-operativo');
        const banner = document.getElementById('opAdminScopeBanner');
        if (banner) banner.style.display = 'flex';

        const switcherBar = document.getElementById('pmCompanySwitcherBar');
        if (switcherBar) switcherBar.style.display = 'flex';

        // Adaptar menú Catálogos para Project Manager (Consultores, Proyectos, Soportes y Tickets)
        const catalogMenu = document.querySelector('.sidebar-menu-item[data-hub="catalogos"]');
        if (catalogMenu) {
            catalogMenu.setAttribute('data-section', 'consultores');
            const labelEl = catalogMenu.querySelector('.menu-text');
            if (labelEl) labelEl.textContent = 'Consultores y Proyectos';
        }

        // Adaptar encabezado y controles de la sección de Consultores para Project Manager
        const consultoresSec = document.getElementById('consultores-section');
        if (consultoresSec) {
            const titleEl = consultoresSec.querySelector('.section-title');
            if (titleEl) {
                titleEl.innerHTML = '<i class="fa-solid fa-users"></i> Gestión de Consultores';
            }
            const addBtnEl = consultoresSec.querySelector('.add-btn');
            if (addBtnEl) {
                addBtnEl.innerHTML = '<i class="fa-solid fa-user-plus"></i> Nuevo Consultor';
            }
            const searchEl = document.getElementById('searchConsultores');
            if (searchEl) {
                searchEl.placeholder = 'Buscar consultores por nombre, correo o ID...';
            }
            const headerEl = consultoresSec.querySelector('.section-header');
            if (headerEl && !document.getElementById('pmConsultoresScopeNote')) {
                const noteEl = document.createElement('div');
                noteEl.id = 'pmConsultoresScopeNote';
                noteEl.style.cssText = 'margin-top:6px; font-size:0.82rem; color:#4338ca; background:#eef2ff; border:1px solid #c7d2fe; border-radius:8px; padding:7px 12px; display:inline-flex; align-items:center; gap:8px;';
                noteEl.innerHTML = '<i class="fa-solid fa-user-shield"></i> <span>Aquí puedes crear y gestionar <strong>usuarios consultores</strong>. Todos los consultores que registres se sincronizan automáticamente con el Super Administrador.</span>';
                headerEl.appendChild(noteEl);
            }
        }

        // Eliminar del DOM las secciones, pestañas y elementos del sidebar no disponibles para Project Manager
        document.querySelectorAll('.sidebar-menu-item[data-hub="facturacion"]').forEach(el => el.remove());
        [
            'empresas-section',
            'tarifario-section',
            'machotes-section',
            'generar-reporte-section',
            'historial-reportes-section',
            'facturacion-section'
        ].forEach(secId => {
            const secEl = document.getElementById(secId);
            if (secEl) secEl.remove();
        });
        document.querySelectorAll('.hub-tab-btn').forEach(btn => {
            const tabId = btn.getAttribute('data-tab-id');
            if (tabId && !OPERATIONAL_ADMIN_ALLOWED_SECTIONS.includes(tabId)) {
                btn.remove();
            }
        });
        // Eliminar FAQs de Tarifario / Excel financiero del panel de ayuda para PM (mantener ayuda de Consultores)
        document.querySelectorAll('#helpFaqList .help-faq-item').forEach(item => {
            const ds = (item.getAttribute('data-search') || '').toLowerCase();
            if (ds.includes('tarifa') || ds.includes('generar reporte excel')) {
                item.remove();
            }
        });

        // Quitar atributo required de campos de tarifas ocultos para que PM pueda crear/editar asignaciones sin tarifas
        [
            'assignTarifaConsultor', 'assignTarifaCliente',
            'projectAssignTarifaConsultor', 'projectAssignTarifaCliente',
            'taskTarifaConsultor', 'taskTarifaCliente',
            'editSupportTarifaConsultor', 'editSupportTarifaCliente',
            'editProjectTarifaConsultor', 'editProjectTarifaCliente'
        ].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.removeAttribute('required');
        });

        const btnBulk = document.getElementById('btnApproveSelected');
        if (btnBulk) {
            btnBulk.innerHTML = '<i class="fa-solid fa-clipboard-check"></i> Validar Seleccionados (<span id="selectedReportsCount">0</span>)';
        }

        // Desactivar clic únicamente en la tarjeta de Empresas (Consultores y Módulos quedan habilitados para PM)
        ['.stat-card--empresas'].forEach(sel => {
            const card = document.querySelector(sel);
            if (card) {
                card.removeAttribute('onclick');
                card.style.cursor = 'default';
            }
        });
    } else {
        document.body.classList.remove('role-admin-operativo');
    }

    // Mostrar mensaje de bienvenida
    window.NotificationUtils.success(
        isOperationalAdminUser()
            ? 'Bienvenido al panel de Project Manager'
            : 'Bienvenido al panel de administración',
        3000
    );
}

window.forceUpdateDropdowns = function() {
    console.log('Forzando actualización de dropdowns...');
    updateDropdowns();
};

window.debugAdmin = function() {
    console.log('Debug completo del admin...');
    debugDropdowns();
    console.log('Current data:', currentData);
    console.log('Current section:', currentSection);
};

function setupEventListeners() {
    // Formularios
    document.getElementById('userForm').addEventListener('submit', handleCreateUser);
    document.getElementById('companyForm').addEventListener('submit', handleCreateCompany);
    document.getElementById('projectForm').addEventListener('submit', handleCreateProject);
    document.getElementById('supportForm').addEventListener('submit', handleCreateSupport); 
    document.getElementById('moduleForm').addEventListener('submit', handleCreateModule);

    // Cerrar modales con ESC
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });

    // Auto-actualización silenciosa cada 30 segundos (pausada si la pestaña está oculta o cerrando sesión)
    setInterval(async () => {
        const hasToken = !!(localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token'));
        if (document.hidden || !hasToken || window.AuthSys?._isRedirecting) return;
        if (!isAdminInteracting()) {
            if (pendingAdminRealtimeRefresh) {
                console.log('🔄 Ejecutando refresco en tiempo real pospuesto para el Admin...');
                pendingAdminRealtimeRefresh = false;
                await silentAdminRefresh();
                if (currentSection === 'timesheets-semanales') {
                    await renderAdminTimesheets();
                } else if (currentSection === 'permisos-timesheet') {
                    if (typeof renderPermisosTimesheetSection === 'function') await renderPermisosTimesheetSection();
                } else if (currentSection === 'panel-general') {
                    renderPanelGeneral();
                } else if (currentSection === 'reportes-pendientes') {
                    if (typeof initializeReportsFilters === 'function') {
                        await initializeReportsFilters();
                    }
                }
            } else {
                await silentAdminRefresh();
            }
        }
    }, 30000);

    // Escuchar eventos en tiempo real via SSE para actualizaciones de timesheet
    document.addEventListener('timesheetUpdated', async (e) => {
        const data = e.detail;
        console.log('🔔 Evento de timesheetUpdated capturado en Admin:', data);
        
        if (!isAdminInteracting()) {
            console.log('🔄 Actualizando datos del admin de inmediato via SSE...');
            pendingAdminRealtimeRefresh = false;
            await silentAdminRefresh();
            
            // Re-renderizar si es necesario
            if (currentSection === 'timesheets-semanales') {
                await renderAdminTimesheets();
            } else if (currentSection === 'permisos-timesheet') {
                if (typeof renderPermisosTimesheetSection === 'function') await renderPermisosTimesheetSection();
            } else if (currentSection === 'panel-general') {
                renderPanelGeneral();
            } else if (currentSection === 'reportes-pendientes') {
                if (typeof initializeReportsFilters === 'function') {
                    await initializeReportsFilters();
                }
            }
            if (typeof refreshAdminPermRequestsBadge === 'function') {
                refreshAdminPermRequestsBadge();
            }
        } else {
            console.log('⏳ Admin interactuando, posponiendo actualización en tiempo real.');
            pendingAdminRealtimeRefresh = true;
        }
    });
}

// Detectar si el admin está interactuando
function isAdminInteracting() {
    // Verificar modales abiertos
    const modals = document.querySelectorAll('.modal, .modal-overlay');
    for (let modal of modals) {
        if (modal.style.display === 'block' || modal.style.display === 'flex') {
            return true;
        }
    }
    
    // Verificar inputs con foco
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName === 'INPUT' || 
        activeElement.tagName === 'TEXTAREA' || 
        activeElement.tagName === 'SELECT')) {
        return true;
    }
    
    // No interrumpir si está en reportes pendientes
    if (currentSection === 'reportes-pendientes' || 
        currentSection === 'reportes-aprobados' ||
        currentSection === 'generar-reporte') {
        return true;
    }
    
    return false;
}

// Actualización silenciosa en segundo plano
let isSilentAdminRefreshing = false;
async function silentAdminRefresh() {
    if (isSilentAdminRefreshing || document.hidden) return;
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    if (!token || window.AuthSys?._isRedirecting) {
        if (!token && window.AuthSys && !window.AuthSys._isRedirecting) {
            window.AuthSys.redirectToLogin();
        }
        return;
    }

    isSilentAdminRefreshing = true;
    console.log('🔄 Actualización silenciosa en segundo plano...');
    
    try {
        const res = await window.PortalDB.getAllAdminData();
        if (res && res.status === 401) {
            if (window.AuthSys && typeof window.AuthSys.handleSessionExpired === 'function') {
                window.AuthSys.handleSessionExpired();
            }
            return;
        }
        if (res && res.success && res.data) {
            window.PortalDB.prefillCacheFromAllData(res.data);
            
            currentData.users = window.PortalDB.cache.users || {};
            currentData.companies = window.PortalDB.cache.companies || {};
            currentData.projects = window.PortalDB.cache.projects || {};
            currentData.assignments = window.PortalDB.cache.assignments || {};
            currentData.supports = window.PortalDB.cache.supports || {};
            currentData.modules = window.PortalDB.cache.modules || {};
            currentData.reports = window.PortalDB.cache.reports || {};
            currentData.projectAssignments = window.PortalDB.cache.projectAssignments || {};
            currentData.taskAssignments = window.PortalDB.cache.taskAssignments || {};
            currentData.tarifario = window.PortalDB.cache.tarifario || {};
            currentData.timesheets = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
            
            updateSidebarCounts();

            // Autorrecuperación: si el overlay de error de conexión estaba visible, cerrarlo y repintar el panel
            const overlay = document.getElementById('portalLoadingOverlay');
            const errorCard = document.getElementById('portalLoadingErrorCard');
            if (overlay && errorCard && errorCard.style.display === 'block') {
                errorCard.style.display = 'none';
                overlay.style.opacity = '0';
                overlay.style.visibility = 'hidden';
                overlay.style.display = 'none';
                document.body.classList.remove('portal-loading-active');
                if (typeof renderPanelGeneral === 'function') renderPanelGeneral();
                if (currentSection && currentSection !== 'panel-general' && typeof updateCurrentSectionData === 'function') {
                    await updateCurrentSectionData();
                }
            }
            
            console.log('✅ Datos actualizados en segundo plano');
        }
    } catch (error) {
        console.error('Error en actualización silenciosa:', error);
    } finally {
        isSilentAdminRefreshing = false;
    }
}

function setupSidebarNavigation() {
    // Agregar listeners a todos los elementos del sidebar
    document.querySelectorAll('.sidebar-menu-item').forEach(item => {
        const section = item.getAttribute('data-section');
        if (section) {
            item.addEventListener('click', () => {
                showSection(section);
            });
        }
    });

    document.addEventListener('click', function(e) {
        if (e.target.closest('[data-section="generar-reporte"]')) {
            setTimeout(ensureReportSelectorInitialized, 100);
        }
    });

    // Iniciar funcionalidad de redimensionamiento del sidebar
    const sidebar = document.querySelector('.admin-sidebar');
    if (sidebar && !sidebar.querySelector('.sidebar-resizer')) {
        const resizer = document.createElement('div');
        resizer.className = 'sidebar-resizer';
        resizer.id = 'sidebarResizer';
        sidebar.appendChild(resizer);
        setupSidebarResize(sidebar, resizer);
    }

    // Agregar funcionalidad de colapso a las secciones del sidebar
    document.querySelectorAll('.sidebar-section').forEach(section => {
        const title = section.querySelector('.sidebar-section-title');
        const menu = section.querySelector('.sidebar-menu');
        
        if (title && menu) {
            title.style.cursor = 'pointer';
            
            // Agregar flecha (chevron) si no existe ya
            let chevron = title.querySelector('.section-toggle-icon');
            if (!chevron) {
                chevron = document.createElement('i');
                chevron.className = 'fa-solid fa-chevron-down section-toggle-icon';
                chevron.style.marginLeft = 'auto';
                chevron.style.transition = 'transform 0.3s ease';
                title.appendChild(chevron);
            }
            
            // Determinar si contiene el item activo actualmente
            const hasActiveItem = section.querySelector('.sidebar-menu-item.active') || 
                                  section.querySelector('.sidebar-menu-item[data-section="' + currentSection + '"]');
            
            // UX: Por defecto, colapsar todas excepto la de "Administración" (que contiene panel-general)
            // o la sección que tenga el item activo.
            const isAdministration = title.textContent.trim().includes('Administración');
            
            if (hasActiveItem || isAdministration) {
                section.classList.remove('collapsed');
                chevron.style.transform = 'rotate(0deg)';
            } else {
                section.classList.add('collapsed');
                chevron.style.transform = 'rotate(-90deg)';
            }
            
            // Toggle click listener
            title.addEventListener('click', (e) => {
                const isCollapsed = section.classList.toggle('collapsed');
                if (isCollapsed) {
                    chevron.style.transform = 'rotate(-90deg)';
                } else {
                    chevron.style.transform = 'rotate(0deg)';
                }
            });
        }
    });
}

// === NAVEGACIÓN DE SECCIONES ===
async function showSection(sectionName) {
    console.log(`🔄 === CAMBIANDO A SECCIÓN: ${sectionName} ===`);

    // Flujo unificado: toda revisión y aprobación de pendientes/validados ocurre en Timesheets Semanales
    if (sectionName === 'reportes-pendientes') {
        sectionName = 'timesheets-semanales';
    } else if (sectionName === 'reportes-validados') {
        const tsFilterEl = document.getElementById('tsFilterStatus');
        if (tsFilterEl) tsFilterEl.value = 'Validado';
        _adminTsFilterUserSelected = true;
        sectionName = 'timesheets-semanales';
    }

    if (isOperationalAdminUser() && !OPERATIONAL_ADMIN_ALLOWED_SECTIONS.includes(sectionName)) {
        window.NotificationUtils?.warning?.('Esta sección es exclusiva del Super Administrador.');
        sectionName = 'timesheets-semanales';
    }
    
    // Cerrar menú móvil si está abierto en móviles
    const layoutWrapper = document.querySelector('.admin-layout-wrapper');
    if (layoutWrapper) {
        layoutWrapper.classList.remove('sidebar-open');
    }
    
    // Guardar sección anterior ANTES de cambiar
    const previousSection = currentSection;
    
    // Si está saliendo de generar-reporte, resetear
    if (previousSection === 'generar-reporte' && sectionName !== 'generar-reporte') {
        console.log('👋 Saliendo de generar-reporte, limpiando estado...');
        if (typeof resetReportGenerator === 'function') {
            resetReportGenerator();
        }
    }

    currentSection = sectionName;
    
    // Ocultar todas las secciones
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });

    // Mostrar sección seleccionada con fallback seguro
    let targetSection = document.getElementById(`${sectionName}-section`);
    if (!targetSection) {
        console.warn(`⚠️ Sección ${sectionName}-section no encontrada en el DOM. Redirigiendo a panel-general.`);
        sectionName = 'panel-general';
        targetSection = document.getElementById('panel-general-section');
    }

    if (targetSection) {
        targetSection.classList.add('active');
        console.log(`✅ Sección ${sectionName} activada`);
    } else {
        console.error(`❌ Sección de emergencia panel-general no encontrada`);
        return;
    }

    // Actualizar navegación activa en el sidebar
    if (typeof updateActiveSidebarItem === 'function') {
        updateActiveSidebarItem(sectionName);
    }

    // ✅ CARGAR DATOS ESPECÍFICOS DE LA SECCIÓN CON AWAIT
    await loadSectionData(sectionName);
    
    // CASO ESPECIAL: Crear asignación - ESPERAR ANIMACIÓN
    if (sectionName === 'crear-asignacion') {
        console.log('📝 Preparando sección crear-asignacion - ESPERANDO ANIMACIÓN...');

        setTimeout(() => {
            console.log('🔄 Ejecutando updateDropdowns desde showSection...');
            if (typeof updateDropdowns === 'function') {
                updateDropdowns();
            }
        }, 300);
        
        // Esperar a que la animación CSS termine completamente
        if (typeof waitForAnimationComplete === 'function') {
            waitForAnimationComplete(targetSection, () => {
                console.log('🎬 Animación terminada, actualizando dropdowns...');
                
                const finalCheck = ['assignUser', 'assignCompany', 'assignSupport', 'assignModule'];
                const stillMissing = finalCheck.filter(id => !document.getElementById(id));
                
                if (stillMissing.length > 0) {
                    console.error(`❌ Elementos aún faltantes después de animación: ${stillMissing.join(', ')}`);
                } else {
                    console.log('✅ Todos los elementos verificados después de animación, actualizando...');
                    if (typeof updateDropdowns === 'function') {
                        updateDropdowns();
                    }
                }
            });
        }
    }

    // No se requiere lógica especial para Panel General
}


const SECTION_TO_HUB_MAP = {
    'panel-general': 'panel-general',
    'calendario': 'calendario',
    
    // Catálogos
    'consultores': 'catalogos',
    'empresas': 'catalogos',
    'proyectos': 'catalogos',
    'soportes': 'catalogos',
    'modulos': 'catalogos',
    'tarifario': 'catalogos',
    'machotes': 'catalogos',
    'tickets-abiertos': 'catalogos',
    
    // Asignaciones
    'lista-asignaciones': 'asignaciones',
    'lista-soportes-asignados': 'asignaciones',
    'lista-proyectos-asignados': 'asignaciones',
    'taskAssignments': 'asignaciones',
    'asignaciones-recientes': 'asignaciones',
    'crear-asignacion': 'asignaciones',
    'asignar-proyectos': 'asignaciones',
    
    // Reportes
    'timesheets-semanales': 'reportes',
    'permisos-timesheet': 'reportes',
    'reportes-pendientes': 'reportes',
    'reportes-validados': 'reportes',
    'reportes-aprobados': 'reportes',
    'generar-reporte': 'reportes',
    'historial-reportes': 'reportes'
};

function updateActiveSidebarItem(activeSection) {
    const targetHub = SECTION_TO_HUB_MAP[activeSection] || activeSection;
    
    document.querySelectorAll('.admin-sidebar .sidebar-menu-item').forEach(item => {
        const itemHub = item.getAttribute('data-hub') || item.getAttribute('data-section');
        const itemSec = item.getAttribute('data-section');
        
        if (itemHub === targetHub || itemSec === activeSection) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Actualizar pestaña activa en el banner superior
    document.querySelectorAll('.hub-tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const currentSectionEl = document.getElementById(`${activeSection}-section`);
    if (currentSectionEl) {
        const activeTab = currentSectionEl.querySelector(`.hub-tab-btn[data-tab-id="${activeSection}"]`);
        if (activeTab) {
            activeTab.classList.add('active');
        }
    }
}

async function loadSectionData(sectionName) {
    console.log(`Cargando datos para sección: ${sectionName}`);
    
    try {
        switch(sectionName) {
            case 'usuarios':
                await updateUsersList();
                break;
                
            case 'consultores':
                renderConsultoresList();
                refreshUsersUI({ fetchFromServer: true });
                break;
                
            case 'empresas':
                renderEmpresasList();
                break;
                
            case 'proyectos':
                renderProyectosList();
                break;
                
            case 'soportes':
                renderSoportesList();
                break;
                
            case 'modulos':
                renderModulosList();
                if (typeof refreshModulesUI === 'function') refreshModulesUI({ fetchFromServer: true });
                break;
                
            case 'tarifario':
                await loadTarifario();
                break;

            case 'machotes':
                await renderMachotesSection();
                break;

            case 'tickets-abiertos':
                await renderTicketsAbiertosSection();
                break;
                
            case 'lista-asignaciones':
            case 'asignaciones-recientes':
                await updateAssignmentsList();
                break;
                
            case 'reportes-pendientes':
                console.log('📊 Cargando reportes pendientes...');
                if (typeof initializeReportsFilters === 'function') {
                    await initializeReportsFilters();
                }
                break;
                
            case 'asignar-proyectos':
                await updateProjectAssignmentDropdowns();
                break;
                
            case 'lista-soportes-asignados':
                await updateSupportAssignmentsList();
                break;
                
            case 'lista-proyectos-asignados':
                await updateProjectAssignmentsList();
                break;
                
            case 'taskAssignments':
                await loadTaskAssignments();
                break;
                
            case 'reportes-validados':
                console.log('📋 Cargando reportes validados en revisión del Super Admin...');
                if (typeof updateValidatedReportsList === 'function') {
                    await updateValidatedReportsList();
                }
                break;

            case 'reportes-aprobados':
                console.log('✅ Cargando reportes aprobados...');
                if (typeof updateApprovedReportsList === 'function') {
                    await updateApprovedReportsList();
                }
                break;
                
            case 'crear-asignacion':
                console.log('📝 Sección crear-asignacion - dropdowns se actualizarán por separado');
                break;
                
            case 'panel-general':
                renderPanelGeneral();
                if (!isOperationalAdminUser() && window.billingModule) {
                    window.billingModule.loadFinancialKPIsInDashboard();
                }
                break;

            case 'facturacion':
                if (window.billingModule) {
                    await window.billingModule.init();
                }
                break;

            case 'expedientes-matrix':
                if (window.ExpedientesMatrix) {
                    await window.ExpedientesMatrix.loadMatrix();
                }
                break;

            case 'mi-cuenta':
                if (window.AccountWorkspace) {
                    await window.AccountWorkspace.render('accountWorkspaceRoot', 'personal');
                }
                break;
                
            case 'timesheets-semanales':
                console.log('📊 Cargando timesheets semanales...');
                await renderAdminTimesheets();
                break;

            case 'permisos-timesheet':
                console.log('🔑 Cargando pestaña de Permisos y Prórrogas...');
                if (typeof renderPermisosTimesheetSection === 'function') {
                    await renderPermisosTimesheetSection();
                }
                break;
                
            case 'generar-reporte':
                console.log('🔄 Forzando recarga de datos para generar-reporte...');
                if (typeof window.PortalDB?.invalidateCache === 'function') window.PortalDB.invalidateCache();
                currentData.reports = await window.PortalDB.getReports() || {};
                currentData.users = await window.PortalDB.getUsers() || {};
                currentData.companies = await window.PortalDB.getCompanies() || {};
                currentData.projects = await window.PortalDB.getProjects() || {};
                currentData.assignments = await window.PortalDB.getAssignments() || {};
                currentData.supports = await window.PortalDB.getSupports() || {};
                currentData.modules = await window.PortalDB.getModules() || {};
                currentData.projectAssignments = await window.PortalDB.getProjectAssignments() || {};
                currentData.taskAssignments = await window.PortalDB.getTaskAssignments() || {};
                currentData.tarifario = await window.PortalDB.getTarifario() || {};
                
                console.log('📊 Datos recargados para generar-reporte:', {
                    reportes: Object.keys(currentData.reports).length,
                    usuarios: Object.keys(currentData.users).length,
                    empresas: Object.keys(currentData.companies).length,
                    asignaciones: Object.keys(currentData.assignments).length,
                    soportes: Object.keys(currentData.supports).length,
                    modulos: Object.keys(currentData.modules).length,
                    proyectoAsignaciones: Object.keys(currentData.projectAssignments).length,
                    tareaAsignaciones: Object.keys(currentData.taskAssignments).length
                });
                
                if (typeof initializeReportSelector === 'function') {
                    initializeReportSelector();
                }
                
                setTimeout(() => {
                    const timeFilter = document.getElementById('timeFilter');
                    if (timeFilter) {
                        timeFilter.value = 'all';
                        console.log('⏰ Filtro de tiempo configurado a: all');
                    }
                }, 200);
                break;
                
            case 'historial-reportes':
                await updateGeneratedReportsList();
                break;

            default:
                console.log(`ℹ️ Sección ${sectionName} no tiene carga de datos específica`);
        }
    } catch (error) {
        console.error(`❌ Error cargando datos para ${sectionName}:`, error);
    }
}

// === GESTIÓN DE USUARIOS ===
async function handleCreateUser(event) {
    event.preventDefault();
    
    try {
        const name = document.getElementById('userName').value.trim();
        const email = document.getElementById('userEmail').value.trim();
        
        if (!name) {
            alert('El nombre es requerido');
            return;
        }

        // Generar userId basado en timestamp (más simple y seguro)
        const timestamp = Date.now().toString().slice(-4);
        const userId = `USR${timestamp}`;  // Ejemplo: USR1234
        
        // Generar contraseña segura aleatoria
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
        let tempPassword = '';
        tempPassword += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
        tempPassword += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
        tempPassword += '0123456789'[Math.floor(Math.random() * 10)];
        tempPassword += '!@#$%^&*'[Math.floor(Math.random() * 8)];
        for (let i = 0; i < 8; i++) {
            tempPassword += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        tempPassword = tempPassword.split('').sort(() => 0.5 - Math.random()).join('');

        const userRoleInput = document.getElementById('userRole');
        const role = userRoleInput ? userRoleInput.value : 'consultor';

        const userData = {
            userId: userId,
            name: name,
            email: email || `${userId.toLowerCase()}@grupoitarvic.com`,
            password: tempPassword,
            role: role,
            isActive: true
        };

        console.log('📤 Creando usuario:', userData);

        // Crear usuario
        const result = await window.PortalDB.createUser(userData);
        
        console.log('📥 Resultado:', result);

        if (result.success) {
            alert(`✅ Usuario creado exitosamente!\n\n` +
                  `ID: ${userId}\n` +
                  `Nombre: ${name}\n` +
                  `Email: ${userData.email}\n` +
                  `Contraseña: ${tempPassword}\n\n` +
                  `⚠️ IMPORTANTE: Guarde estas credenciales, no se mostrarán nuevamente.`);
            
            closeModal('userModal');
            document.getElementById('userForm').reset();
            await loadAllData();
        } else {
            alert('Error: ' + (result.message || 'No se pudo crear el usuario'));
        }
    } catch (error) {
        console.error('❌ Error creando usuario:', error);
        alert('Error al crear usuario: ' + error.message);
    }
}

/**
 * Función para editar un usuario existente (con arquitectura limpia)
 */
function editUser(userId) {
    window.userModule.editUser(userId);
}

/**
 * Procesar la edición del usuario
 */
async function handleEditUser() {
    try {
        const userId = document.getElementById('editUserId').value;
        const name = document.getElementById('editUserName').value.trim();
        const email = document.getElementById('editUserEmail').value.trim();
        const newPassword = document.getElementById('editUserPassword').value.trim();
        
        // ✅ Obtener contraseña actual del modal
        const modal = document.getElementById('editUserModal');
        const currentPassword = modal ? modal.dataset.currentPassword : '';
        
        // Validaciones básicas
        if (!name) {
            window.NotificationUtils.error('El nombre es requerido');
            return;
        }
        
        if (name.length < 3) {
            window.NotificationUtils.error('El nombre debe tener al menos 3 caracteres');
            return;
        }
        
        // Validar contraseña si se proporcionó una nueva
        if (newPassword) {
            // ✅ VALIDACIÓN 1: Verificar si es la misma contraseña actual
            if (newPassword === currentPassword) {
                window.NotificationUtils.error(
                    'La contraseña ingresada es la misma que la actual.\n\n' +
                    'Por favor ingrese una contraseña diferente o deje el campo vacío para mantener la actual.'
                );
                return;
            }
            
            // ✅ VALIDACIÓN 2: Verificar longitud mínima
            if (newPassword.length < 6) {
                window.NotificationUtils.error(
                    'La contraseña debe tener al menos 6 caracteres.\n\n' +
                    'Use el botón "Generar" para crear una automáticamente.'
                );
                return;
            }
            
            // ✅ VALIDACIÓN 3: Verificar que no esté repetida por otro usuario
            const existingPasswords = Object.values(currentData.users)
                .filter(u => u.userId !== userId) // Excluir al usuario actual
                .map(u => u.password);
            
            if (existingPasswords.includes(newPassword)) {
                window.NotificationUtils.error(
                    'Esta contraseña ya está en uso por otro consultor.\n\n' +
                    'Por seguridad y trazabilidad, cada consultor debe tener una contraseña única.\n\n' +
                    'Use el botón "Generar" para crear una nueva contraseña automáticamente.'
                );
                return;
            }
        }
        
        // Preparar datos de actualización
        const updateData = {
            name: name,
            email: email || `${userId.toLowerCase()}@grupoitarvic.com`,
            updatedAt: new Date().toISOString()
        };
        
        // Solo actualizar contraseña si se proporcionó una nueva
        if (newPassword) {
            updateData.password = newPassword;
        }
        
        console.log('📤 Actualizando usuario:', userId, updateData);
        
        const result = await window.PortalDB.updateUser(userId, updateData);
        
        console.log('📥 Resultado:', result);
        
        if (result.success) {
            // Mensaje diferente si se cambió contraseña
            if (newPassword) {
                window.NotificationUtils.success(
                    `Usuario actualizado exitosamente.\n\n` +
                    `Nueva contraseña: ${newPassword}\n\n` +
                    `IMPORTANTE: Comparta esta contraseña de forma segura con el consultor.`
                );
            } else {
                window.NotificationUtils.success('Usuario actualizado correctamente');
            }
            
            // ✅ Cerrar modal específicamente
            closeEditUserModal();
            
            // Recargar datos
            await loadAllData();
        } else {
            window.NotificationUtils.error('Error: ' + (result.message || 'No se pudo actualizar el usuario'));
        }
        
    } catch (error) {
        console.error('❌ Error actualizando usuario:', error);
        window.NotificationUtils.error('Error al actualizar usuario: ' + error.message);
    }
}

function generateRandomPasswordForEdit() {
    // Obtener todas las contraseñas existentes
    const existingPasswords = Object.values(currentData.users)
        .map(u => u.password)
        .filter(p => p); // Filtrar undefined/null
    
    let newPassword;
    let attempts = 0;
    const maxAttempts = 100;
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    
    // Generar hasta encontrar una única
    do {
        let tempPassword = '';
        tempPassword += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
        tempPassword += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
        tempPassword += '0123456789'[Math.floor(Math.random() * 10)];
        tempPassword += '!@#$%^&*'[Math.floor(Math.random() * 8)];
        for (let i = 0; i < 8; i++) {
            tempPassword += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        newPassword = tempPassword.split('').sort(() => 0.5 - Math.random()).join('');
        attempts++;
        
        if (attempts >= maxAttempts) {
            window.NotificationUtils.error('No se pudo generar una contraseña única. Intente nuevamente.');
            return;
        }
    } while (existingPasswords.includes(newPassword));
    
    // Establecer en el input
    document.getElementById('editUserPassword').value = newPassword;
    
    // Feedback visual
    window.NotificationUtils.success(`✅ Contraseña generada: ${newPassword}`);
}

function validateConsultorPassword(password) {
    // Ya no se requiere un formato específico, solo longitud mínima
    return password && password.length >= 6;
}

function closeEditUserModal() {
    const modal = document.getElementById('editUserModal');
    if (modal) {
        modal.remove();
    }
}

function showUserCredentials(user) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'block';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h2 class="modal-title"><i class="fa-solid fa-check"></i> Usuario Creado Exitosamente</h2>
                <button class="close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="p-3">
                <div class="message message-success">
                    <strong>Credenciales del nuevo usuario:</strong>
                </div>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 15px 0;">
                    <p><strong>Nombre:</strong> ${user.name}</p>
                    <p><strong>ID de Usuario:</strong> <code style="background: #e9ecef; padding: 4px 8px; border-radius: 4px;">${user.userId}</code></p>
                    <p><strong>Contraseña Única:</strong> <code style="background: #e9ecef; padding: 4px 8px; border-radius: 4px;">${user.password}</code></p>
                    ${user.email ? `<p><strong>Email:</strong> ${user.email}</p>` : ''}
                </div>
                <div class="message message-info">
                    <strong>Importante:</strong> Esta contraseña es única y se generó automáticamente.
                </div>
                <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Entendido</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// ✅ Función deleteUser (con arquitectura limpia)
async function deleteUser(userId) {
    await window.userModule.deleteUser(userId);
}

// === GESTIÓN DE EMPRESAS ===
async function handleCreateCompany(event) {
    event.preventDefault();
    
    try {
        const editCompanyId = document.getElementById('editCompanyId')?.value.trim();
        const name = document.getElementById('companyName').value.trim();
        const description = document.getElementById('companyDescription')?.value.trim() || '';
        
        if (!name) {
            window.NotificationUtils?.error?.('El nombre comercial de la empresa es requerido') || alert('El nombre de la empresa es requerido');
            return;
        }

        const companyData = {
            name: name,
            description: description,
            rfc: document.getElementById('companyRfc')?.value.trim().toUpperCase() || null,
            razonSocial: document.getElementById('companyRazonSocial')?.value.trim() || null,
            regimenFiscal: document.getElementById('companyRegimenFiscal')?.value.trim() || null,
            codigoPostalFiscal: document.getElementById('companyCpFiscal')?.value.trim() || null,
            calleFiscal: document.getElementById('companyCalleFiscal')?.value.trim() || null,
            numExtFiscal: document.getElementById('companyNumExtFiscal')?.value.trim() || null,
            numIntFiscal: document.getElementById('companyNumIntFiscal')?.value.trim() || null,
            coloniaFiscal: document.getElementById('companyColoniaFiscal')?.value.trim() || null,
            municipioFiscal: document.getElementById('companyMunicipioFiscal')?.value.trim() || null,
            estadoFiscal: document.getElementById('companyEstadoFiscal')?.value.trim() || null,
            contactName: document.getElementById('companyContactName')?.value.trim() || null,
            contactPosition: document.getElementById('companyContactPosition')?.value.trim() || null,
            contactEmail: document.getElementById('companyContactEmail')?.value.trim() || null,
            contactPhone: document.getElementById('companyContactPhone')?.value.trim() || null,
            isActive: true
        };

        let result;
        if (editCompanyId) {
            console.log('📝 Actualizando empresa:', editCompanyId, companyData);
            result = await window.PortalDB.updateCompany(editCompanyId, companyData);
        } else {
            const timestamp = Date.now().toString().slice(-4);
            companyData.companyId = `EMP${timestamp}`;
            console.log('📤 Creando empresa:', companyData);
            result = await window.PortalDB.createCompany(companyData);
        }

        if (result.success) {
            window.NotificationUtils?.success?.(editCompanyId ? 'Empresa actualizada exitosamente' : 'Empresa creada exitosamente') || alert('Operación exitosa');
            closeModal('companyModal');
            document.getElementById('companyForm').reset();
            await loadAllData();
        } else {
            window.NotificationUtils?.error?.(result.message || 'Error al procesar empresa') || alert(result.message || 'Error al procesar empresa');
        }
    } catch (error) {
        console.error('❌ Error guardando empresa:', error);
        window.NotificationUtils?.error?.('Error: ' + error.message) || alert('Error: ' + error.message);
    }
}


async function deleteCompany(companyId) { 
    const ok = await window.ArvicDialog.confirm({
        title: 'Eliminar Empresa',
        message: '¿Estás seguro de eliminar esta empresa?\nSe eliminarán también todas las asignaciones relacionadas.',
        confirmText: 'Eliminar Empresa',
        variant: 'danger',
        icon: 'fa-building-circle-xmark'
    });
    if (!ok) {
        return;
    }

    try {
        const result = await window.PortalDB.deleteCompany(companyId); 
        
        if (result.success) {
            window.NotificationUtils.success('Empresa eliminada correctamente');
            await loadAllData();
        } else {
            window.NotificationUtils.error('Error: ' + result.message);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        window.NotificationUtils.error('Error al eliminar empresa');
    }
}

// === GESTIÓN DE PROYECTOS ===
async function handleCreateProject(event) {
    event.preventDefault();
    
    try {
        const name = document.getElementById('projectName').value.trim();
        const description = document.getElementById('projectDescription')?.value.trim() || '';
        const maxHoursVal = document.getElementById('projectMaxHours')?.value;
        
        if (!name) {
            alert('El nombre del proyecto es requerido');
            return;
        }

        const timestamp = Date.now().toString().slice(-4);
        const projectId = `PRJ${timestamp}`;
        
        const projectData = {
            projectId: projectId,
            name: name,
            description: description,
            maxHours: maxHoursVal ? parseInt(maxHoursVal) : 0,
            isActive: true
        };

        console.log('📤 Creando proyecto:', projectData);
        const result = await window.PortalDB.createProject(projectData);
        console.log('📥 Resultado:', result);

        if (result.success) {
            alert(`✅ Proyecto creado exitosamente!\n\nID: ${projectId}\nNombre: ${name}${maxHoursVal ? '\nLímite: ' + maxHoursVal + ' horas' : ''}`);
            closeModal('projectModal');
            document.getElementById('projectForm').reset();
            await loadAllData();
        } else {
            alert('Error: ' + (result.message || 'No se pudo crear el proyecto'));
        }
    } catch (error) {
        console.error('❌ Error creando proyecto:', error);
        alert('Error al crear proyecto: ' + error.message);
    }
}

async function deleteProject(projectId) {
    const ok = await window.ArvicDialog.confirm({
        title: 'Eliminar Proyecto',
        message: '¿Estás seguro de eliminar este proyecto?\nSe eliminarán también todas las asignaciones relacionadas.',
        confirmText: 'Eliminar Proyecto',
        variant: 'danger',
        icon: 'fa-trash-can'
    });
    if (!ok) {
        return;
    }

    try {
        const result = await window.PortalDB.deleteProject(projectId);

        if (result.success) {
            window.NotificationUtils.success('Proyecto eliminado correctamente');
            await loadAllData();
        } else {
            window.NotificationUtils.error('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        window.NotificationUtils.error('Error al eliminar proyecto');
    }
}

// === GESTIÓN DE SOPORTES ===
function toggleSupportHoursInput(inputId, isUnlimited) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (isUnlimited) {
        input.value = '';
        input.disabled = true;
    } else {
        input.disabled = false;
        input.focus();
    }
}
window.toggleSupportHoursInput = toggleSupportHoursInput;

async function handleCreateSupport(event) {  // ✅ Agrega async
    event.preventDefault();
    
    try {
        const name = document.getElementById('supportName').value.trim();
        const description = document.getElementById('supportDescription')?.value.trim() || '';
        const isUnlimited = Boolean(document.getElementById('supportUnlimitedHours')?.checked);
        const maxHoursRaw = document.getElementById('supportMaxHours')?.value;
        const maxHours = isUnlimited ? 0 : Math.max(0, parseFloat(maxHoursRaw) || 0);
        
        if (!name) {
            alert('El nombre del soporte es requerido');
            return;
        }
        if (!isUnlimited && maxHours <= 0) {
            alert('Ingresa un límite de horas mayor a 0 o marca "Libre (sin límite de horas)".');
            return;
        }

        // Generar supportId automáticamente
        const timestamp = Date.now().toString().slice(-4);
        const supportId = `SUP${timestamp}`;  // Ejemplo: SUP1234
        
        const supportData = {
            supportId: supportId,  // ✅ Agregar supportId
            name: name,
            description: description,
            maxHours: maxHours,
            isActive: true
        };

        console.log('📤 Creando soporte:', supportData);

        const result = await window.PortalDB.createSupport(supportData);  // ✅ await
        
        console.log('📥 Resultado:', result);

        if (result.success) {
            const limitLabel = maxHours > 0 ? `${maxHours} hrs` : 'Libre (sin límite)';
            if (window.NotificationUtils) {
                window.NotificationUtils.success(`Soporte "${name}" creado (${limitLabel})`);
            } else {
                alert(`✅ Soporte creado exitosamente!\n\nID: ${supportId}\nNombre: ${name}\nLímite: ${limitLabel}`);
            }
            
            closeModal('supportModal');
            document.getElementById('supportForm').reset();
            const unlimChk = document.getElementById('supportUnlimitedHours');
            const maxInp = document.getElementById('supportMaxHours');
            if (unlimChk) unlimChk.checked = true;
            if (maxInp) { maxInp.value = ''; maxInp.disabled = true; }
            await loadAllData();
        } else {
            alert('Error: ' + (result.message || 'No se pudo crear el soporte'));
        }
    } catch (error) {
        console.error('❌ Error creando soporte:', error);
        alert('Error al crear soporte: ' + error.message);
    }
}

async function deleteSupport(supportId) {
    const ok = await window.ArvicDialog.confirm({
        title: 'Eliminar Soporte',
        message: '¿Estás seguro de eliminar este soporte?',
        confirmText: 'Eliminar Soporte',
        variant: 'danger',
        icon: 'fa-trash-can'
    });
    if (!ok) {
        return;
    }

    try {
        const result = await window.PortalDB.deleteSupport(supportId);

        if (result.success) {
            window.NotificationUtils.success('Soporte eliminado correctamente');
            await loadAllData();
        } else {
            window.NotificationUtils.error('Error: ' + result.message);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        window.NotificationUtils.error('Error al eliminar soporte');
    }
}

function openSupportModal() {
    const form = document.getElementById('supportForm');
    if (form) form.reset();
    const unlimChk = document.getElementById('supportUnlimitedHours');
    const maxInp = document.getElementById('supportMaxHours');
    if (unlimChk) unlimChk.checked = true;
    if (maxInp) { maxInp.value = ''; maxInp.disabled = true; }
    window.ModalUtils.open('supportModal');
    const nameEl = document.getElementById('supportName');
    if (nameEl) nameEl.focus();
}

// === GESTIÓN DE MÓDULOS ===
async function refreshModulesUI({ upsertModule = null, removeModuleId = null, fetchFromServer = true } = {}) {
    currentData.modules = currentData.modules || {};
    if (window.PortalDB) {
        window.PortalDB.cache = window.PortalDB.cache || {};
        window.PortalDB.cache.modules = window.PortalDB.cache.modules || {};
    }

    let highlightModuleId = null;
    if (upsertModule && (upsertModule.moduleId || upsertModule.id)) {
        const mid = upsertModule.moduleId || upsertModule.id;
        const normalized = { ...currentData.modules[mid], ...upsertModule, moduleId: mid, id: mid };
        currentData.modules[mid] = normalized;
        if (window.PortalDB?.cache?.modules) {
            window.PortalDB.cache.modules[mid] = normalized;
            if (window.PortalDB.cacheTimestamps) window.PortalDB.cacheTimestamps.modules = Date.now();
        }
        highlightModuleId = mid;
    }

    if (removeModuleId) {
        delete currentData.modules[removeModuleId];
        if (window.PortalDB?.cache?.modules) {
            delete window.PortalDB.cache.modules[removeModuleId];
        }
    }

    const applyModuleRenders = () => {
        if (typeof renderModulosList === 'function') renderModulosList();
        if (typeof renderPanelGeneral === 'function') renderPanelGeneral();
        if (typeof updateDropdowns === 'function') {
            try { updateDropdowns(); } catch (_) {}
        }
        if (typeof updateProjectAssignmentDropdowns === 'function') {
            try { updateProjectAssignmentDropdowns(); } catch (_) {}
        }
        const searchInput = document.getElementById('searchModulos');
        if (searchInput && searchInput.value.trim() && typeof filterCrudTable === 'function') {
            filterCrudTable('modulos');
        }
        if (highlightModuleId) {
            const row = document.querySelector(`#modulosTableBody tr[data-module-id="${CSS.escape(highlightModuleId)}"]`);
            if (row) {
                row.style.transition = 'background-color 0.6s ease';
                row.style.backgroundColor = '#dcfce7';
                setTimeout(() => { row.style.backgroundColor = ''; }, 2200);
            }
        }
    };

    applyModuleRenders();

    if (fetchFromServer && window.PortalDB && typeof window.PortalDB.getModules === 'function') {
        try {
            if (typeof window.PortalDB.invalidateCache === 'function') {
                window.PortalDB.invalidateCache('modules');
            }
            const freshModules = await window.PortalDB.getModules();
            if (freshModules && Object.keys(freshModules).length > 0) {
                currentData.modules = freshModules;
                highlightModuleId = null;
                applyModuleRenders();
            }
        } catch (err) {
            console.warn('⚠️ Sincronización ligera de módulos omitida:', err?.message || err);
        }
    }
}
window.refreshModulesUI = refreshModulesUI;

async function handleCreateModule(event) {  // ✅ Agrega async
    event.preventDefault();
    
    try {
        const name = document.getElementById('moduleName').value.trim();
        const description = document.getElementById('moduleDescription')?.value.trim() || '';
        
        if (!name) {
            window.NotificationUtils?.error?.('El nombre del módulo es requerido') || alert('El nombre del módulo es requerido');
            return;
        }

        // Generar moduleId automáticamente (el backend garantiza unicidad si hay colisión)
        const timestamp = Date.now().toString().slice(-4);
        const moduleId = `MOD${timestamp}`;
        
        const moduleData = {
            moduleId: moduleId,
            name: name,
            description: description,
            isActive: true
        };

        console.log('📤 Creando módulo:', moduleData);

        const result = await window.PortalDB.createModule(moduleData);
        
        console.log('📥 Resultado:', result);

        if (result.success) {
            const savedMod = result.module || result.data || moduleData;
            window.NotificationUtils?.success?.(`Módulo "${savedMod.name}" (${savedMod.moduleId}) creado correctamente`);
            
            closeModal('moduleModal');
            document.getElementById('moduleForm').reset();
            await refreshModulesUI({ upsertModule: savedMod });
        } else {
            window.NotificationUtils?.error?.(result.message || 'No se pudo crear el módulo') || alert('Error: ' + (result.message || 'No se pudo crear el módulo'));
        }
    } catch (error) {
        console.error('❌ Error creando módulo:', error);
        window.NotificationUtils?.error?.('Error al crear módulo: ' + error.message) || alert('Error al crear módulo: ' + error.message);
    }
}

async function deleteModule(moduleId) {
    const ok = await window.ArvicDialog.confirm({
        title: 'Eliminar Módulo',
        message: '¿Estás seguro de eliminar este módulo?',
        confirmText: 'Eliminar Módulo',
        variant: 'danger',
        icon: 'fa-trash-can'
    });
    if (!ok) {
        return;
    }

    try {
        const result = await window.PortalDB.deleteModule(moduleId);

        if (result.success) {
            window.NotificationUtils.success('Módulo eliminado correctamente');
            await loadAllData();
        } else {
            window.NotificationUtils.error('Error: ' + result.message);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        window.NotificationUtils.error('Error al eliminar módulo');
    }
}

// ============================================================
// FUNCIONES DE EDICIÓN — Empresa, Proyecto, Soporte, Módulo
// ============================================================
function editCompany(companyId) {
    alert(`Editar empresa ${companyId}\n\n(Funcionalidad en desarrollo)`);
}

async function editProject(projectId) {
    const project = currentData.projects?.[projectId];
    if (!project) {
        alert('Proyecto no encontrado');
        return;
    }

    // Poblar el modal con los datos actuales
    document.getElementById('editProjectId').value = project.projectId;
    document.getElementById('editProjectName').value = project.name || '';
    document.getElementById('editProjectDescription').value = project.description || '';
    document.getElementById('editProjectMaxHours').value = project.maxHours || '';

    window.ModalUtils.open('editProjectModal');
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('editProjectForm');
    if (form) {
        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const projectId = document.getElementById('editProjectId').value;
            const name = document.getElementById('editProjectName').value.trim();
            const description = document.getElementById('editProjectDescription').value.trim();
            const maxHoursVal = document.getElementById('editProjectMaxHours').value;

            if (!name) {
                alert('El nombre del proyecto es requerido');
                return;
            }

            try {
                const result = await window.PortalDB.updateProject(projectId, {
                    name,
                    description,
                    maxHours: maxHoursVal ? parseInt(maxHoursVal) : 0
                });

                if (result.success) {
                    closeModal('editProjectModal');
                    await loadAllData();
                    if (window.NotificationUtils) {
                        window.NotificationUtils.success('Proyecto actualizado correctamente');
                    }
                } else {
                    alert('Error: ' + (result.message || 'No se pudo actualizar el proyecto'));
                }
            } catch (error) {
                console.error('Error actualizando proyecto:', error);
                alert('Error al actualizar proyecto: ' + error.message);
            }
        });
    }
});

async function editSupport(supportId) {
    const support = currentData.supports?.[supportId];
    if (!support) {
        window.NotificationUtils?.warning('Soporte no encontrado');
        return;
    }

    const maxH = Number(support.maxHours) || 0;
    const isUnlimited = maxH <= 0;

    document.getElementById('editSupportId').value = support.supportId || support.id || supportId;
    document.getElementById('editSupportName').value = support.name || '';
    document.getElementById('editSupportDescription').value = support.description || '';

    const unlimChk = document.getElementById('editSupportUnlimitedHours');
    const maxInp = document.getElementById('editSupportMaxHours');
    if (unlimChk) unlimChk.checked = isUnlimited;
    if (maxInp) {
        maxInp.value = isUnlimited ? '' : maxH;
        maxInp.disabled = isUnlimited;
    }

    window.ModalUtils.open('editSupportModal');
}
window.editSupport = editSupport;

document.addEventListener('DOMContentLoaded', () => {
    const supForm = document.getElementById('editSupportForm');
    if (supForm) {
        supForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const supportId = document.getElementById('editSupportId').value;
            const name = document.getElementById('editSupportName').value.trim();
            const description = document.getElementById('editSupportDescription').value.trim();
            const isUnlimited = Boolean(document.getElementById('editSupportUnlimitedHours')?.checked);
            const maxHoursRaw = document.getElementById('editSupportMaxHours')?.value;
            const maxHours = isUnlimited ? 0 : Math.max(0, parseFloat(maxHoursRaw) || 0);

            if (!name) {
                alert('El nombre del soporte es requerido');
                return;
            }
            if (!isUnlimited && maxHours <= 0) {
                alert('Ingresa un límite de horas mayor a 0 o marca "Libre (sin límite de horas)".');
                return;
            }

            try {
                const result = await window.PortalDB.updateSupport(supportId, {
                    name,
                    description,
                    maxHours
                });

                if (result.success) {
                    closeModal('editSupportModal');
                    await loadAllData();
                    if (window.NotificationUtils) {
                        window.NotificationUtils.success('Soporte actualizado correctamente');
                    }
                } else {
                    alert('Error: ' + (result.message || 'No se pudo actualizar el soporte'));
                }
            } catch (error) {
                console.error('Error actualizando soporte:', error);
                alert('Error al actualizar soporte: ' + error.message);
            }
        });
    }
});

function editModule(moduleId) {
    alert(`Editar módulo ${moduleId}\n\n(Funcionalidad en desarrollo)`);
}

// Nueva función para ver detalles del reporte
async function viewReport(reportId) {
    console.log(`👁️ Viendo detalles del reporte: ${reportId}`);
    
    try {
        // Asegurarse de que los datos estén cargados (y recargar si el reporte es recién creado)
        if (!currentData.reports || !currentData.reports[reportId]) {
            await loadCurrentData(true);
        }
        
        const report = currentData.reports?.[reportId];
        
        if (!report) {
            console.error('❌ Reporte no encontrado:', reportId);
            alert('Reporte no encontrado');
            return;
        }

        // Hidratar evidencias completas (base64/url) bajo demanda si llegaron diferidas del listado ligero
        if (Array.isArray(report.evidence) && report.evidence.some(ev => ev && !ev.url) && window.PortalDB?.getReportEvidence) {
            const fullEv = await window.PortalDB.getReportEvidence(report.reportId || reportId);
            if (Array.isArray(fullEv) && fullEv.length > 0) {
                report.evidence = fullEv;
            }
        }
        
        const user = currentData.users[report.userId];
        
        // Obtener información de la asignación
        let assignment = null;
        let company = null;
        let workName = 'No asignado';
        let module = null;
        
        if (report.assignmentType === 'task') {
            assignment = currentData.taskAssignments?.[report.assignmentId];
            if (assignment) {
                company = currentData.companies[assignment.companyId];
                const support = currentData.supports[assignment.linkedSupportId];
                module = currentData.modules[assignment.moduleId];
                workName = support ? `${support.name} (Tarea)` : 'Tarea';
            }
        } else if (report.assignmentType === 'project') {
            assignment = currentData.projectAssignments?.[report.assignmentId];
            if (assignment) {
                company = currentData.companies[assignment.companyId];
                const project = currentData.projects[assignment.projectId];
                module = currentData.modules[assignment.moduleId];
                workName = project ? project.name : 'Proyecto';
            }
        } else {
            assignment = currentData.assignments?.[report.assignmentId];
            if (assignment) {
                company = currentData.companies[assignment.companyId];
                const support = currentData.supports[assignment.supportId];
                module = currentData.modules[assignment.moduleId];
                workName = support ? support.name : 'Soporte';
            }
        }
        
                // Generar desglose por día si existe
        let breakdownHtml = '';
        if (report.days) {
            const daysArr = [
                { key: 'mon', label: 'Lun' },
                { key: 'tue', label: 'Mar' },
                { key: 'wed', label: 'Mié' },
                { key: 'thu', label: 'Jue' },
                { key: 'fri', label: 'Vie' },
                { key: 'sat', label: 'Sáb' },
                { key: 'sun', label: 'Dom' }
            ];
            breakdownHtml = `
            <div style="margin-top:12px; margin-bottom:12px;">
                <p style="margin:0 0 5px 0;"><strong>Desglose por Día:</strong></p>
                <table style="width:100%; font-size:0.85em; border-collapse:collapse;">
                    <tr style="background:#e2e8f0;">
                        ${daysArr.map(d => `<th style="padding:4px; border:1px solid #cbd5e1; text-align:center;">${d.label}</th>`).join('')}
                    </tr>
                    <tr>
                        ${daysArr.map(d => `<td style="padding:4px; border:1px solid #cbd5e1; text-align:center;">${report.days[d.key] || 0}</td>`).join('')}
                    </tr>
                </table>
            </div>`;
        }
        
        // Mostrar modal amplio centrado con detalles del reporte
        const rawDescStr = String(report.description || 'Sin descripción');
        const legacyTicketMatch = rawDescStr.match(/^\[TICKET:(.*?)\]/i);
        const displayTicket = String(report.ticket || '').trim() || (legacyTicketMatch ? legacyTicketMatch[1].trim() : '');
        const cleanDesc = rawDescStr.replace(/^\[TICKET:.*?\]\s*/i, '').trim() || 'Sin descripción';
        const reportIdSafe = report.reportId || report.id;
        const displayDate = /^\d{4}-\d{2}-\d{2}/.test(String(report.reportDate || report.date || ''))
            ? String(report.reportDate || report.date).split('T')[0]
            : (window.DateUtils ? window.DateUtils.formatDate(report.createdAt) : new Date(report.createdAt).toLocaleDateString('es-MX'));

        const modalContent = `
            <div class="report-details-wide">
                <div class="wide-detail-meta-grid">
                    <div class="detail-card" style="background:#f8fafc; padding:14px 16px; border-radius:10px; border:1px solid #e2e8f0; border-left:4px solid #1e3a8a;">
                        <p style="margin:0 0 6px;"><strong><i class="fa-solid fa-user" style="color:#0284c7;"></i> Consultor:</strong> ${escapeAdminHtml(user ? user.name : 'Desconocido')} <span style="color:#64748b; font-size:0.84em;">(${escapeAdminHtml(report.userId)})</span></p>
                        <p style="margin:0 0 6px;"><strong><i class="fa-solid fa-calendar-day" style="color:#0284c7;"></i> Fecha de Trabajo:</strong> ${escapeAdminHtml(displayDate)}</p>
                        <p style="margin:0;"><strong><i class="fa-solid fa-clock-rotate-left" style="color:#64748b;"></i> Registrado:</strong> ${window.DateUtils ? window.DateUtils.formatDateTime(report.createdAt) : report.createdAt}</p>
                    </div>
                    <div class="detail-card" style="background:#f8fafc; padding:14px 16px; border-radius:10px; border:1px solid #e2e8f0; border-left:4px solid #0284c7;">
                        <p style="margin:0 0 6px;"><strong><i class="fa-solid fa-building" style="color:#0284c7;"></i> Cliente:</strong> ${escapeAdminHtml(company ? company.name : 'No asignado')}</p>
                        <p style="margin:0 0 6px;"><strong><i class="fa-solid fa-briefcase" style="color:#0284c7;"></i> Trabajo:</strong> ${escapeAdminHtml(workName)}</p>
                        <p style="margin:0${displayTicket ? ' 0 6px' : ''};"><strong><i class="fa-solid fa-puzzle-piece" style="color:#0284c7;"></i> Módulo:</strong> ${escapeAdminHtml(module ? module.name : 'Sin módulo')}</p>
                        ${displayTicket ? `<p style="margin:0;"><strong><i class="fa-solid fa-ticket" style="color:#0284c7;"></i> Ticket:</strong> <code style="background:#e0f2fe; color:#0369a1; padding:2px 7px; border-radius:5px; font-weight:700;">${escapeAdminHtml(displayTicket)}</code></p>` : ''}
                    </div>
                </div>
                
                <div class="detail-card" style="background:#f8fafc; padding:16px; border-radius:10px; margin-bottom:16px; border:1px solid #e2e8f0; border-left:4px solid #f59e0b;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                        <strong style="font-size:0.98rem; color:#0f172a;"><i class="fa-solid fa-file-lines" style="color:#0284c7;"></i> Justificación y Actividades</strong>
                        <span style="background:#fef3c7; color:#b45309; font-weight:800; padding:4px 12px; border-radius:999px; font-size:0.92rem;">${report.hours || 0} hrs</span>
                    </div>
                    ${breakdownHtml}
                    <div style="background:#ffffff; padding:12px 14px; border-radius:8px; border:1px solid #e2e8f0; min-height:64px; line-height:1.5; color:#334155;">
                        ${escapeAdminHtml(cleanDesc).replace(/\n/g, '<br>')}
                    </div>
                    ${report.evidence && report.evidence.length > 0 ? `
                    <div style="margin-top:14px;">
                        <p style="margin:0 0 8px 0; font-weight:600; color:#475569; font-size:0.86rem;"><i class="fa-solid fa-paperclip"></i> Evidencias y Archivos adjuntos (${report.evidence.length}):</p>
                        <div style="display:flex; flex-wrap:wrap; gap:10px;">
                            ${report.evidence.map(ev => renderAdminEvidenceCard(ev, { size: 96 })).join('')}
                        </div>
                    </div>
                    ` : ''}
                </div>

                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; background:#f1f5f9; padding:14px 16px; border-radius:10px;">
                    <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                        <strong style="color:#334155;">Estado Actual:</strong>
                        ${report.status === 'Validado'
                            ? `<span class="status-badge-validated"><i class="fa-solid fa-clipboard-check"></i> Validado${report.preApprovedByName ? ' por ' + escapeAdminHtml(report.preApprovedByName) : ''}</span>`
                            : `<span class="crud-status-badge ${report.status === 'Aprobado' ? 'active' : (report.status === 'Rechazado' ? 'inactive' : '')}">${escapeAdminHtml(report.status)}</span>`}
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        ${((report.status === 'Pendiente' || report.status === 'Resubmitted') || (report.status === 'Validado' && isSuperAdminUser())) ? `
                            <button class="btn btn-sm ${isOperationalAdminUser() ? 'btn-validate-op' : 'btn-success'}" onclick="closeAdminWideModal(); approveReport('${reportIdSafe}')">
                                <i class="fa-solid ${isOperationalAdminUser() ? 'fa-clipboard-check' : (report.status === 'Validado' ? 'fa-check-double' : 'fa-check')}"></i> ${isOperationalAdminUser() ? 'Validar' : (report.status === 'Validado' ? 'Aprobación Final' : 'Aprobar')}
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="closeAdminWideModal(); rejectReport('${reportIdSafe}')">
                                <i class="fa-solid fa-times"></i> Rechazar
                            </button>
                        ` : ''}
                        <button class="btn btn-sm btn-secondary" onclick="if(window.chatWidget) { window.chatWidget.setContext('${reportIdSafe}', true, 'Chat de Ticket: ${reportIdSafe}'); closeAdminWideModal(); }">
                            <i class="fa-solid fa-comments"></i> Chat de Soporte
                        </button>
                    </div>
                </div>
                
                ${(report.feedback || report.rejectionReason) ? `
                <div style="margin-top:14px; background:#fef2f2; padding:12px 14px; border-radius:10px; border:1px solid #fecaca; border-left:4px solid #ef4444; color:#991b1b;">
                    <p style="margin:0;"><strong><i class="fa-solid fa-circle-exclamation"></i> Observaciones / Motivo de Rechazo:</strong> ${escapeAdminHtml(report.feedback || report.rejectionReason)}</p>
                </div>
                ` : ''}
            </div>
        `;
        
        openAdminWideModal(`Detalle de Reporte — ${user ? user.name : reportIdSafe}`, modalContent);
        
    } catch (error) {
        console.error('❌ Error en viewReport:', error);
        alert('Error al ver los detalles del reporte');
    }
}

// === AGREGAR ESTAS NUEVAS FUNCIONES AL FINAL DE admin.js ===
// Copiar y pegar estas funciones al final del archivo admin.js

// Nueva función para ver todas las asignaciones de un usuario
/**
 * Ver todas las asignaciones de un usuario (SOPORTES + PROYECTOS + TAREAS)
 * @param {string} userId - ID del usuario
 */
function viewUserAssignments(userId) {
    try {
        const user = currentData.users[userId];
        
        if (!user) {
            console.error('❌ Usuario no encontrado:', userId);
            return;
        }

        console.log('👁️ Viendo asignaciones de:', user.name);

        // ✅ BUSCAR EN LAS TRES COLECCIONES
        
        // 1. Asignaciones de SOPORTE (usa 'userId')
        const supportAssignments = Object.values(currentData.assignments || {}).filter(a => 
            a.userId === userId && a.isActive !== false
        );

        // 2. Asignaciones de PROYECTO (usa 'consultorId' ⚠️)
        const projectAssignments = Object.values(currentData.projectAssignments || {}).filter(a => 
            a.consultorId === userId && a.isActive !== false
        );

        // 3. Asignaciones de TAREAS (usa 'consultorId' ⚠️)
        const taskAssignments = Object.values(currentData.taskAssignments || {}).filter(a => 
            a.consultorId === userId && a.isActive !== false
        );

        // Total de asignaciones
        const totalAssignments = supportAssignments.length + projectAssignments.length + taskAssignments.length;

        console.log('📊 Resumen de asignaciones:');
        console.log('  - Soportes:', supportAssignments.length);
        console.log('  - Proyectos:', projectAssignments.length);
        console.log('  - Tareas:', taskAssignments.length);
        console.log('  - TOTAL:', totalAssignments);

        // ✅ CREAR MODAL CON TODAS LAS ASIGNACIONES
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 900px;">
                <div class="modal-header">
                    <h2 class="modal-title">
                        <i class="fa-solid fa-bullseye"></i> Asignaciones de ${user.name}
                    </h2>
                    <button class="close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="p-3">
                    ${totalAssignments === 0 ? `
                        <div class="empty-state">
                            <div class="empty-state-icon"><i class="fa-solid fa-inbox"></i></div>
                            <div class="empty-state-title">No hay asignaciones activas</div>
                            <div class="empty-state-desc">Este usuario no tiene asignaciones activas</div>
                        </div>
                    ` : `
                        <!-- Resumen de contadores -->
                        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 25px;">
                            <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); padding: 15px; border-radius: 10px; color: white; text-align: center;">
                                <div style="font-size: 28px; font-weight: bold;">${supportAssignments.length}</div>
                                <div style="font-size: 12px; opacity: 0.9; margin-top: 5px;">SOPORTES</div>
                            </div>
                            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 15px; border-radius: 10px; color: white; text-align: center;">
                                <div style="font-size: 28px; font-weight: bold;">${projectAssignments.length}</div>
                                <div style="font-size: 12px; opacity: 0.9; margin-top: 5px;">PROYECTOS</div>
                            </div>
                            <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 15px; border-radius: 10px; color: white; text-align: center;">
                                <div style="font-size: 28px; font-weight: bold;">${taskAssignments.length}</div>
                                <div style="font-size: 12px; opacity: 0.9; margin-top: 5px;">TAREAS</div>
                            </div>
                        </div>

                        <!-- SOPORTES -->
                        ${supportAssignments.length > 0 ? `
                            <div style="margin-bottom: 30px;">
                                <h3 style="color: #3b82f6; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-bottom: 15px;">
                                    <i class="fa-solid fa-headset"></i> Asignaciones de Soporte (${supportAssignments.length})
                                </h3>
                                ${supportAssignments.map(assignment => {
                                    const company = currentData.companies[assignment.companyId];
                                    const support = currentData.supports[assignment.supportId];
                                    const module = currentData.modules[assignment.moduleId];
                                    
                                    return `
                                        <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin-bottom: 10px; border-left: 4px solid #3b82f6;">
                                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                                <div>
                                                    <strong style="color: #374151;">Cliente:</strong> ${company ? company.name : 'No encontrado'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Soporte:</strong> ${support ? support.name : 'No encontrado'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Módulo:</strong> ${module ? module.name : 'No encontrado'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Tarifa Consultor:</strong> $${assignment.tarifaConsultor || 0}/hr
                                                </div>
                                                <div style="grid-column: span 2;">
                                                    <strong style="color: #374151;">ID:</strong> <code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-size: 11px;">${assignment.assignmentId}</code>
                                                </div>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        ` : ''}

                        <!-- PROYECTOS -->
                        ${projectAssignments.length > 0 ? `
                            <div style="margin-bottom: 30px;">
                                <h3 style="color: #10b981; border-bottom: 2px solid #10b981; padding-bottom: 10px; margin-bottom: 15px;">
                                    <i class="fa-solid fa-folder-open"></i> Asignaciones de Proyecto (${projectAssignments.length})
                                </h3>
                                ${projectAssignments.map(assignment => {
                                    const company = currentData.companies[assignment.companyId];
                                    const project = currentData.projects[assignment.projectId];
                                    const module = currentData.modules[assignment.moduleId];
                                    
                                    return `
                                        <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin-bottom: 10px; border-left: 4px solid #10b981;">
                                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                                <div>
                                                    <strong style="color: #374151;">Cliente:</strong> ${company ? company.name : 'No encontrado'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Proyecto:</strong> ${project ? project.name : 'No encontrado'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Módulo:</strong> ${module ? module.name : 'No encontrado'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Tarifa Consultor:</strong> $${assignment.tarifaConsultor || 0}/hr
                                                </div>
                                                <div style="grid-column: span 2;">
                                                    <strong style="color: #374151;">ID:</strong> <code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-size: 11px;">${assignment.projectAssignmentId}</code>
                                                </div>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        ` : ''}

                        <!-- TAREAS -->
                        ${taskAssignments.length > 0 ? `
                            <div style="margin-bottom: 30px;">
                                <h3 style="color: #f59e0b; border-bottom: 2px solid #f59e0b; padding-bottom: 10px; margin-bottom: 15px;">
                                    <i class="fa-solid fa-tasks"></i> Asignaciones de Tarea (${taskAssignments.length})
                                </h3>
                                ${taskAssignments.map(assignment => {
                                    const company = currentData.companies[assignment.companyId];
                                    const module = currentData.modules[assignment.moduleId];
                                    
                                    return `
                                        <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin-bottom: 10px; border-left: 4px solid #f59e0b;">
                                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                                <div>
                                                    <strong style="color: #374151;">Cliente:</strong> ${company ? company.name : 'No encontrado'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Tarea:</strong> ${assignment.taskName || 'Sin nombre'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Módulo:</strong> ${module ? module.name : 'No encontrado'}
                                                </div>
                                                <div>
                                                    <strong style="color: #374151;">Tarifa Consultor:</strong> $${assignment.tarifaConsultor || 0}/hr
                                                </div>
                                                <div style="grid-column: span 2;">
                                                    <strong style="color: #374151;">Estado:</strong> 
                                                    <span style="background: ${assignment.isActive ? '#10b981' : '#ef4444'}; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px;">
                                                        ${assignment.isActive ? 'Activa' : 'Inactiva'}
                                                    </span>
                                                </div>
                                                <div style="grid-column: span 2;">
                                                    <strong style="color: #374151;">ID:</strong> <code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-size: 11px;">${assignment.taskAssignmentId}</code>
                                                </div>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        ` : ''}
                    `}
                </div>
                <div class="modal-footer" style="display: flex; justify-content: flex-end; padding: 15px; border-top: 1px solid #e5e7eb;">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fa-solid fa-times"></i> Cerrar
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        console.log('✅ Modal de asignaciones mostrado correctamente');

    } catch (error) {
        console.error('❌ Error en viewUserAssignments:', error);
        if (window.NotificationUtils) {
            window.NotificationUtils.error('Error al ver asignaciones: ' + error.message);
        } else {
            alert('Error al ver asignaciones');
        }
    }
}

function waitForAnimationComplete(element, callback, maxWait = 2000) {
    const startTime = Date.now();
    const checkAnimation = () => {
        const styles = getComputedStyle(element);
        const opacity = parseFloat(styles.opacity);
        const display = styles.display;
        
        console.log(`🎬 Esperando animación... Opacity: ${opacity}, Display: ${display}`);
        
        // Verificar si la animación ha terminado
        if (opacity === 1 && display === 'block') {
            console.log('✅ Animación completada, ejecutando callback...');
            callback();
        } else if (Date.now() - startTime > maxWait) {
            console.warn('⚠️ Timeout esperando animación, ejecutando callback de todas formas...');
            callback();
        } else {
            // Seguir esperando
            setTimeout(checkAnimation, 50);
        }
    };
    
    checkAnimation();
}

function diagnosticAnimationState() {
    console.log('🎬 === DIAGNÓSTICO DE ESTADO DE ANIMACIÓN ===');
    
    const section = document.getElementById('crear-asignacion-section');
    if (section) {
        const styles = getComputedStyle(section);
        console.log('crear-asignacion-section:');
        console.log('  - Display:', styles.display);
        console.log('  - Visibility:', styles.visibility);
        console.log('  - Opacity:', styles.opacity);
        console.log('  - Transform:', styles.transform);
        console.log('  - Transition:', styles.transition);
        console.log('  - Animation:', styles.animation);
        
        // Verificar si hay animaciones activas
        const computedStyle = window.getComputedStyle(section);
        const animationName = computedStyle.getPropertyValue('animation-name');
        const transitionProperty = computedStyle.getPropertyValue('transition-property');
        
        if (animationName && animationName !== 'none') {
            console.log('🎬 Animación CSS activa:', animationName);
        }
        
        if (transitionProperty && transitionProperty !== 'none') {
            console.log('🎬 Transición CSS activa:', transitionProperty);
        }
    }
    
    // Verificar elementos después del diagnóstico
    const elements = ['assignUser', 'assignCompany', 'assignSupport', 'assignModule'];
    elements.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            const elStyles = getComputedStyle(el);
            console.log(`${id}:`);
            console.log(`  - Display: ${elStyles.display}`);
            console.log(`  - Opacity: ${elStyles.opacity}`);
            console.log(`  - Pointer-events: ${elStyles.pointerEvents}`);
        }
    });
}

async function createProjectAssignment() {
    const userId = document.getElementById('assignProjectConsultor').value;
    const projectId = document.getElementById('assignProjectProject').value;
    const companyId = document.getElementById('assignProjectCompany').value;
    const moduleId = document.getElementById('assignProjectModule').value;
    const descripcionInput = document.getElementById('assignProjectDescription');
    const descripcion = descripcionInput ? descripcionInput.value.trim() : '';
    const tarifaConsultor = parseFloat(document.getElementById('projectAssignTarifaConsultor').value) || 0;
    const tarifaCliente = parseFloat(document.getElementById('projectAssignTarifaCliente').value) || 0;
    
    const isPM = isOperationalAdminUser();
    if (!userId || !projectId || !companyId || !moduleId) {
        window.NotificationUtils.error('Todos los campos son requeridos');
        return;
    }
    if (isPM && !descripcion) {
        window.NotificationUtils.error('Debes describir brevemente lo que trabajará el consultor para que el Super Admin pueda asignar la tarifa.');
        descripcionInput?.focus();
        return;
    }
    
    if (!isPM && (tarifaConsultor <= 0 || tarifaCliente <= 0)) {
        window.NotificationUtils.error('Las tarifas deben ser mayores a 0');
        return;
    }

    // ✅ Generar projectAssignmentId automáticamente
    const timestamp = Date.now().toString().slice(-4);
    const projectAssignmentId = `PRJ_ASG${timestamp}`;
    
    const assignmentData = {
        projectAssignmentId: projectAssignmentId,  
        consultorId: userId,
        projectId: projectId,
        companyId: companyId,
        moduleId: moduleId,
        descripcion: descripcion
    };
    if (!isPM) {
        assignmentData.tarifaConsultor = tarifaConsultor;
        assignmentData.tarifaCliente = tarifaCliente;
    }

    console.log('📤 Creando asignación de proyecto:', assignmentData);

    const result = await window.PortalDB.createProjectAssignment(assignmentData);

    if (result.success) {
        window.NotificationUtils.success(isPM ? 'Proyecto asignado. Se notificó al Super Admin para configurar la tarifa.' : 'Proyecto asignado exitosamente con tarifas configuradas');
        await loadAllData();

        // Limpiar formulario
        document.getElementById('assignProjectConsultor').value = '';
        document.getElementById('assignProjectProject').value = '';
        document.getElementById('assignProjectCompany').value = (isPM && selectedPMCompanyId !== 'all') ? selectedPMCompanyId : '';
        document.getElementById('assignProjectModule').value = '';
        if (descripcionInput) descripcionInput.value = '';
        document.getElementById('projectAssignTarifaConsultor').value = '';
        document.getElementById('projectAssignTarifaCliente').value = '';
        updateProjectAssignMargen();
    } else {
        window.NotificationUtils.error('Error al asignar proyecto: ' + result.message);
    }
}


async function updateUsersList() {
    await loadCurrentData();
    // PRIORIZAR el contenedor de Gestión Maestra
    const container = document.getElementById('usersMasterList') || document.getElementById('usersList');
    
    if (!container) {
        console.warn('Contenedor para lista de usuarios no encontrado');
        return;
    }
    
    const users = Object.values(currentData.users);
    
    const consultorUsers = users.filter(user => 
        user.isActive !== false &&
        user.userId &&
        user.userId !== 'undefined'
    );
    
    console.log(`👤 Usuarios filtrados para mostrar: ${consultorUsers.length} de ${users.length} totales`);
    
    if (consultorUsers.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">👤</div>
                <div class="empty-state-title">No hay usuarios</div>
                <div class="empty-state-desc">Cree el primer usuario consultor</div>
            </div>
        `;
        return;
    }
    
    container.innerHTML = '';
    consultorUsers.forEach(user => {
        // Contar los TRES tipos de asignaciones
        const supportAssignments = Object.values(currentData.assignments || {}).filter(a => 
            a.userId === user.userId && a.isActive
        );
        
        const projectAssignments = Object.values(currentData.projectAssignments || {}).filter(a => 
            a.consultorId === user.userId && a.isActive !== false
        );
        
        const taskAssignments = Object.values(currentData.taskAssignments || {}).filter(a => 
            a.consultorId === user.userId && a.isActive !== false
        );
        
        // Total de asignaciones
        const totalAssignments = supportAssignments.length + projectAssignments.length + taskAssignments.length;
        
        const userDiv = document.createElement('div');
        userDiv.className = 'item hover-lift';
        
        userDiv.innerHTML = `
            <!-- CONTENEDOR PRINCIPAL -->
            <div style="display: flex; flex-direction: column; gap: 0; width: 100%;">
                
                <!-- PARTE SUPERIOR: ID, Nombre, Badges y Botones -->
                <div style="display: flex; justify-content: space-between; align-items: center; 
                            padding-bottom: 16px; margin-bottom: 12px;">
                    <!-- Lado izquierdo -->
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="item-id">${user.userId}</span>
                        <strong style="font-size: 1rem;">${user.name}</strong>
                        ${user.role === 'admin' ? 
                           `<span class="custom-badge" style="background-color: var(--color-arvic-primary); color: white;"><i class="fa-solid fa-crown" style="margin-right:4px;"></i> ADMIN</span>` 
                           : ''}
                        ${totalAssignments > 1 ? 
                            `<span class="custom-badge badge-info">MÚLTIPLE</span>
                             <span class="custom-badge badge-primary">${totalAssignments}</span>` : 
                            totalAssignments === 1 ? 
                            `<span class="custom-badge badge-success">ASIGNADO</span>
                             <span class="custom-badge badge-primary">1</span>` : 
                            `<span class="custom-badge badge-warning">SIN ASIGNAR</span>`
                        }
                    </div>
                    
                    <!-- Lado derecho: Botones -->
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-sm btn-primary" onclick="editUser('${user.userId}')" 
                                style="padding: 6px 12px; font-size: 0.875rem;" title="Editar usuario">
                            <i class="fa-solid fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteUser('${user.userId}')" 
                                style="padding: 6px 12px; font-size: 0.875rem;" title="Eliminar usuario">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                        ${totalAssignments > 0 ? 
                            `<button class="btn btn-sm btn-info" onclick="viewUserAssignments('${user.userId}')" 
                                     style="padding: 6px 12px; font-size: 0.875rem;" title="Ver asignaciones">
                                <i class="fa-solid fa-eye"></i>
                            </button>` : ''
                        }
                    </div>
                </div>
                
                <!-- FILA 1: Contadores de asignaciones (solo si tiene) -->
                ${totalAssignments > 0 ? `
                    <div style="display: flex; justify-content: space-between; align-items: center;
                                padding: 12px 20px; margin: 0 -20px 0 -20px;
                                border-top: 1px solid var(--gray-200);
                                background: var(--gray-50);">
                        <small style="color: var(--gray-600); font-weight: 500; font-size: 0.8rem;">
                            Soporte: <strong>${supportAssignments.length}</strong>
                        </small>
                        <small style="color: var(--gray-600); font-weight: 500; font-size: 0.8rem;">
                            Proyectos: <strong>${projectAssignments.length}</strong>
                        </small>
                        <small style="color: var(--gray-600); font-weight: 500; font-size: 0.8rem;">
                            Tareas: <strong>${taskAssignments.length}</strong>
                        </small>
                    </div>
                ` : ''}
                
                <!-- FILA 2: Información del usuario (SIEMPRE visible) -->
                <div style="display: flex; justify-content: space-between; align-items: center;
                            padding: 12px 20px; margin: 0 -20px -20px -20px;
                            border-top: 1px solid var(--gray-200);
                            background: var(--gray-0, #ffffff);">
                    <small style="color: var(--gray-500); font-weight: 500; font-size: 0.75rem;">
                        <i class="fa-solid fa-calendar" style="color: var(--success-color);"></i> 
                        ${window.DateUtils.formatDate(user.createdAt)}
                    </small>
                    
                    <small style="color: var(--gray-500); font-weight: 500; font-size: 0.75rem;">
                        <i class="fa-solid fa-envelope" style="color: var(--primary-light);"></i> 
                        ${user.email || 'Sin correo'}
                    </small>
                    
                    <small style="color: transparent; font-size: 0.75rem;">
                        Reservado
                    </small>
                </div>
            </div>
        `;
        
        container.appendChild(userDiv);
    });
}

// === FUNCIONES PARA GENERACIÓN DE REPORTES ===

window.diagnosticAnimationState = diagnosticAnimationState;
window.waitForAnimationComplete = waitForAnimationComplete;

window.forceUpdateAfterAnimation = () => {
    const section = document.getElementById('crear-asignacion-section');
    if (section) {
        waitForAnimationComplete(section, updateDropdowns);
    }
};

console.log('✅ === CORRECCIÓN DE ANIMACIÓN CSS CARGADA ===');

// === FUNCIONES PARA HISTORIAL DE REPORTES GENERADOS ===

function getDateRangeText(timeFilterId, startDateId, endDateId) {
    const timeFilter = document.getElementById(timeFilterId);
    if (!timeFilter) return 'No especificado';
    
    const today = new Date();
    
    switch(timeFilter.value) {
        case 'week':
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(startOfWeek.getDate() + 6);
            return `${startOfWeek.toLocaleDateString('es-ES')} - ${endOfWeek.toLocaleDateString('es-ES')}`;
            
        case 'month':
            const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
            return `${monthNames[today.getMonth()]} ${today.getFullYear()}`;
            
        case 'custom':
            const startDate = document.getElementById(startDateId);
            const endDate = document.getElementById(endDateId);
            if (startDate && endDate && startDate.value && endDate.value) {
                const customStart = new Date(startDate.value);
                const customEnd = new Date(endDate.value);
                return `${customStart.toLocaleDateString('es-ES')} - ${customEnd.toLocaleDateString('es-ES')}`;
            }
            return 'Rango personalizado';
            
        default:
            return 'Todas las fechas';
    }
}

async function updateGeneratedReportsList() {  // ✅ AGREGADO: async
    const tableBody = document.getElementById('generatedReportsTableBody');
    const timeFilter = document.getElementById('historialTimeFilter');
    const typeFilter = document.getElementById('historialTypeFilter');
    const customDateRange = document.getElementById('historialCustomDateRange');
    const startDate = document.getElementById('historialStartDate');
    const endDate = document.getElementById('historialEndDate');
    const filterInfo = document.getElementById('historialFilterInfo');
    
    if (!tableBody) return;
    
    // Mostrar/ocultar rango personalizado
    if (timeFilter && customDateRange) {
        if (timeFilter.value === 'custom') {
            customDateRange.style.display = 'flex';
        } else {
            customDateRange.style.display = 'none';
        }
    }
    
    const allReportsUnfiltered = Object.values(await window.PortalDB.getGeneratedReports());
    let filteredReports = allReportsUnfiltered;
    
    // Filtrar por fecha
    if (timeFilter) {
        const now = new Date();
        let filterText = '';
        
        switch(timeFilter.value) {
            case 'week': {
                const mondayISO = typeof getAdminCurrentWeekMondayISO === 'function'
                    ? getAdminCurrentWeekMondayISO()
                    : (() => {
                        const d = new Date(now);
                        const dow = d.getDay();
                        d.setDate(d.getDate() - dow + (dow === 0 ? -6 : 1));
                        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    })();
                const [wy, wm, wd] = mondayISO.split('-').map(Number);
                const startOfWeek = new Date(wy, wm - 1, wd, 0, 0, 0, 0);
                const endOfWeek = new Date(wy, wm - 1, wd + 6, 23, 59, 59, 999);
                
                filteredReports = filteredReports.filter(report => {
                    const reportDate = new Date(report.createdAt);
                    return reportDate >= startOfWeek && reportDate <= endOfWeek;
                });
                
                filterText = `Esta semana (${window.DateUtils.formatDate(startOfWeek)} - ${window.DateUtils.formatDate(endOfWeek)})`;
                break;
            }
                
            case 'month':
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                endOfMonth.setHours(23, 59, 59, 999);
                
                filteredReports = filteredReports.filter(report => {
                    const reportDate = new Date(report.createdAt);
                    return reportDate >= startOfMonth && reportDate <= endOfMonth;
                });
                
                const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
                filterText = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
                break;
                
            case 'custom':
                if (startDate && endDate && startDate.value && endDate.value) {
                    const customStart = new Date(startDate.value);
                    customStart.setHours(0, 0, 0, 0);
                    
                    const customEnd = new Date(endDate.value);
                    customEnd.setHours(23, 59, 59, 999);
                    
                    filteredReports = filteredReports.filter(report => {
                        const reportDate = new Date(report.createdAt);
                        return reportDate >= customStart && reportDate <= customEnd;
                    });
                    
                    filterText = `${customStart.toLocaleDateString('es-ES')} - ${customEnd.toLocaleDateString('es-ES')}`;
                } else {
                    filterText = 'Rango personalizado (seleccione fechas)';
                }
                break;
                
            default: // 'all'
                filterText = 'Todos los reportes';
                break;
        }
        
        // Actualizar texto informativo
        if (filterInfo) {
            filterInfo.textContent = `Mostrando: ${filterText}`;
        }
    }
    
    // Filtrar por tipo
    if (typeFilter && typeFilter.value !== 'all') {
        filteredReports = filteredReports.filter(report => report.reportType === typeFilter.value);
    }
    
    // Ordenar por fecha de creación (más recientes primero)
    filteredReports.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    // Generar tabla con el mismo estilo compacto que Timesheets Semanales
    if (filteredReports.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-cell">
                    <i class="fa-solid fa-inbox"></i> No hay reportes generados en el período y filtros seleccionados
                </td>
            </tr>
        `;
    } else {
        tableBody.innerHTML = '';
        filteredReports.forEach(report => {
            const row = document.createElement('tr');
            
            let downloadClass = 'zero';
            if (report.downloadCount > 5) downloadClass = 'high';
            else if (report.downloadCount > 0) downloadClass = '';
            
            row.innerHTML = `
                <td><strong style="font-size:0.82rem; word-break:break-all;">${escapeAdminHtml(report.fileName)}</strong></td>
                <td>
                    <span class="crud-status-badge active" style="font-size:0.74rem; display:inline-flex; align-items:center; gap:5px; white-space:nowrap;">
                        ${getReportTypeLabel(report.reportType)}
                    </span>
                </td>
                <td><small>${escapeAdminHtml(report.dateRange || '—')}</small></td>
                <td style="text-align:center;">${report.recordCount || 0}</td>
                <td style="text-align:center; font-weight:600; white-space:nowrap;">${report.totalHours ? report.totalHours.toFixed(1) : '0.0'} hrs</td>
                <td style="text-align:right; font-weight:600; white-space:nowrap;">${report.totalAmount ? '$' + report.totalAmount.toFixed(2) : '—'}</td>
                <td style="white-space:nowrap;"><small>${window.DateUtils.formatDateTime(report.createdAt)}</small></td>
                <td style="text-align:center;">
                    <span class="download-count ${downloadClass}">${report.downloadCount || 0}</span>
                </td>
                <td style="text-align:center; white-space:nowrap;">
                    <button class="btn btn-sm" style="background:#ef4444; color:white; padding:4px 9px; border:none; border-radius:4px; cursor:pointer;" onclick="deleteGeneratedReportFromHistory('${report.id}')" title="Eliminar del historial">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }
    
    // Actualizar estadísticas
    updateGeneratedReportsStats(allReportsUnfiltered);
}

/**
 * Obtener etiqueta legible del tipo de reporte
 */
function getReportTypeLabel(reportType) {
    const labels = {
        'pago-consultor-general': '<i class="fa-solid fa-money-bill-wave"></i> Pago (General)',
        'pago-consultor-especifico': '<i class="fa-solid fa-user"></i> Pago (Específico)',
        'cliente-soporte': '<i class="fa-solid fa-headset"></i> Cliente Soporte',
        'remanente': '<i class="fa-solid fa-chart-pie"></i> Remanente',
        'proyecto-general': '<i class="fa-solid fa-folder"></i> Proyecto (General)',
        'proyecto-cliente': '<i class="fa-solid fa-building"></i> Proyecto (Cliente)',
        'proyecto-consultor': '<i class="fa-solid fa-user-tie"></i> Proyecto (Consultor)',
        'reporte-actividades': '<i class="fa-solid fa-file-lines"></i> Reporte de Actividades'
    };

    return labels[reportType] || '<i class="fa-solid fa-file"></i> Reporte';
}

function updateGeneratedReportsStats(reports = null) {
    if (!reports) {
        reports = Object.values(window.PortalDB.getGeneratedReports());
    }
    
    // Contar cada tipo de reporte específico
    const counts = {
        'pago-consultor-general': 0,
        'pago-consultor-especifico': 0,
        'cliente-soporte': 0,
        'remanente': 0,
        'proyecto-general': 0,
        'proyecto-cliente': 0,
        'proyecto-consultor': 0
    };
    
    reports.forEach(r => {
        if (counts[r.reportType] !== undefined) {
            counts[r.reportType]++;
        }
    });
    
    // Actualizar elementos del DOM
    const totalElement = document.getElementById('totalGeneratedReports');
    const pagoGeneralEl = document.getElementById('reportPagoGeneral');
    const pagoEspecificoEl = document.getElementById('reportPagoEspecifico');
    const clienteSoporteEl = document.getElementById('reportClienteSoporte');
    const remanenteEl = document.getElementById('reportRemanente');
    const proyectoGeneralEl = document.getElementById('reportProyectoGeneral');
    const proyectoClienteEl = document.getElementById('reportProyectoCliente');
    const proyectoConsultorEl = document.getElementById('reportProyectoConsultor');
    
    if (totalElement) totalElement.textContent = reports.length;
    if (pagoGeneralEl) pagoGeneralEl.textContent = counts['pago-consultor-general'];
    if (pagoEspecificoEl) pagoEspecificoEl.textContent = counts['pago-consultor-especifico'];
    if (clienteSoporteEl) clienteSoporteEl.textContent = counts['cliente-soporte'];
    if (remanenteEl) remanenteEl.textContent = counts['remanente'];
    if (proyectoGeneralEl) proyectoGeneralEl.textContent = counts['proyecto-general'];
    if (proyectoClienteEl) proyectoClienteEl.textContent = counts['proyecto-cliente'];
    if (proyectoConsultorEl) proyectoConsultorEl.textContent = counts['proyecto-consultor'];
}

async function refreshGeneratedReportsList() {
    await updateGeneratedReportsList();
    window.NotificationUtils.info('Lista actualizada');
}

async function deleteGeneratedReportFromHistory(reportId) {
    const ok = await window.ArvicDialog.confirm({
        title: 'Eliminar Reporte del Historial',
        message: '¿Estás seguro de eliminar este reporte del historial?\nEsta acción no eliminará el archivo descargado.',
        confirmText: 'Eliminar',
        variant: 'danger',
        icon: 'fa-trash-can'
    });
    if (!ok) {
        return;
    }
    
    const result = await window.PortalDB.deleteGeneratedReport(reportId);
    if (result.success) {
        window.NotificationUtils.success('Reporte eliminado del historial');
        await updateGeneratedReportsList();
        await updateSidebarCounts();
    } else {
        window.NotificationUtils.error('Error: ' + result.message);
    }
}

// === NUEVO SISTEMA DE REPORTES ARVIC ===

/**
 * Inicializar el selector de reportes dinámico
 */
function initializeReportSelector() {
    console.log('🚀 Inicializando selector de reportes ARVIC...');
    
    const reportGrid = document.getElementById('reportGrid');
    if (!reportGrid) {
        console.error('❌ No se encontró el elemento reportGrid');
        return;
    }

    const selectorContainer = document.getElementById('reportSelectorContainer');
    const legacyTitle = selectorContainer?.querySelector(':scope > h3');
    if (legacyTitle) legacyTitle.style.display = 'none';

    const allReps = Object.values(currentData?.reports || {});
    const approvedCount = allReps.filter(r => r.status === 'Aprobado').length;
    const approvedHours = allReps.filter(r => r.status === 'Aprobado').reduce((s, r) => s + (Number(r.hours) || 0), 0);
    const pendingCount = allReps.filter(r => r.status === 'Pendiente' || r.status === 'Validado' || r.status === 'Resubmitted').length;

    const categories = [
        { id: 'control', label: 'Seguimiento Operativo, Bolsa y Tickets', color: '#7c3aed' },
        { id: 'pagos', label: 'Pagos a Consultores', color: '#059669' },
        { id: 'clientes', label: 'Entregables para Clientes', color: '#0284c7' }
    ];

    reportGrid.classList.add('report-grid-categorized');
    reportGrid.innerHTML = `
        <div class="report-selector-hero">
            <div>
                <h3><i class="fa-solid fa-chart-column" style="color:#38bdf8;"></i> Centro de Reportes Corporativos ARVIC</h3>
                <p>Exporta en Excel corporativo con formato y hoja de detalle por actividad/ticket, o en PDF institucional.</p>
            </div>
            <div class="report-hero-stats">
                <span class="report-hero-pill"><i class="fa-solid fa-circle-check" style="color:#34d399;"></i> ${approvedCount} aprobados (${approvedHours.toFixed(1)} hrs)</span>
                <span class="report-hero-pill"><i class="fa-solid fa-clock" style="color:#fbbf24;"></i> ${pendingCount} en revisión</span>
            </div>
        </div>
    `;

    categories.forEach(cat => {
        const items = Object.entries(ARVIC_REPORTS).filter(([, rep]) => rep.category === cat.id);
        if (items.length === 0) return;

        const block = document.createElement('div');
        block.className = 'report-category-block';
        block.innerHTML = `
            <div class="report-category-header">
                <span class="report-category-dot" style="background:${cat.color};"></span>
                <span>${cat.label}</span>
            </div>
        `;

        const grid = document.createElement('div');
        grid.className = 'report-category-grid';

        items.forEach(([key, report]) => {
            const reportOption = document.createElement('div');
            reportOption.className = 'report-option report-card-v2';
            reportOption.dataset.report = key;
            reportOption.innerHTML = `
                <div class="report-card-v2-top">
                    <div class="report-card-v2-icon tone-${report.tone || 'blue'}">${report.icon}</div>
                    ${report.badge ? `<span class="report-card-v2-badge ${report.isNew ? 'is-new' : ''}">${report.badge}</span>` : ''}
                </div>
                <div class="report-name">${report.name}</div>
                <div class="report-description">${report.description}</div>
                <div class="report-card-v2-footer">
                    <span>${report.audience}</span>
                    <span class="report-card-v2-arrow">Configurar <i class="fa-solid fa-arrow-right"></i></span>
                </div>
            `;
            reportOption.addEventListener('click', () => selectNewReportType(key));
            grid.appendChild(reportOption);
        });

        block.appendChild(grid);
        reportGrid.appendChild(block);
    });

    // SI YA HAY UN REPORTE SELECCIONADO EN CURSO, PRESERVAR LA VISTA Y RETORNAR
    if (currentReportType) {
        console.log('⚠️ Conservando vista del reporte seleccionado actualmente:', currentReportType);
        
        const selector = document.getElementById('reportSelectorContainer');
        if (selector) selector.style.display = 'none';
        
        const configPanel = document.getElementById('reportConfigPanel');
        if (configPanel) configPanel.style.display = 'block';
        
        const previewPanel = document.getElementById('reportPreviewPanel');
        if (previewPanel && previewPanel.innerHTML.trim() !== '') {
            previewPanel.style.display = 'block';
        }
        return;
    }
    
    // Si no hay reporte seleccionado, mostrar el selector y ocultar paneles
    const selector = document.getElementById('reportSelectorContainer');
    if (selector) selector.style.display = 'block';
    
    const configPanel = document.getElementById('reportConfigPanel');
    const previewPanel = document.getElementById('reportPreviewPanel');
    if (configPanel) configPanel.style.display = 'none';
    if (previewPanel) previewPanel.style.display = 'none';
    
    console.log('✅ Selector de reportes inicializado');
}

let _ticketsConsolidadoData = null;

function generateTicketsConsolidadoConfig(configPanel, report) {
    const companies = Object.values(currentData?.companies || {})
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    const companyOpts = '<option value="all">Todas las Empresas</option>' +
        companies.map(c => `<option value="${escapeAdminHtml(c.companyId)}">${escapeAdminHtml(c.name)}</option>`).join('');

    configPanel.innerHTML = `
        <div class="config-header" style="display:flex; align-items:center; gap:15px; margin-bottom:20px; text-align:left;">
            <button class="btn btn-secondary back-to-selector-btn" onclick="backToReportSelector()" style="padding:8px 14px; display:inline-flex; align-items:center; gap:8px; font-weight:600; cursor:pointer; border:1.5px solid #d1d5db; background:white; color:#374151; border-radius:8px;">
                <i class="fa-solid fa-arrow-left"></i> Retroceder
            </button>
            <div>
                <div class="config-title" style="margin:0; display:flex; align-items:center; gap:8px; text-align:left;">${report.icon} ${report.name}</div>
                <div class="config-subtitle" style="margin:4px 0 0 0; text-align:left;">${report.description}</div>
            </div>
        </div>

        <div class="warning-message">
            <strong><i class="fa-solid fa-layer-group"></i> Excel Corporativo de 2 Hojas:</strong>
            Hoja 1: Resumen consolidado por Ticket (horas, consultores, costos, cobros y margen) ·
            Hoja 2: Bitácora detallada por fecha, consultor y actividad.
        </div>

        <div class="config-form">
            <div class="form-row">
                <div class="form-group">
                    <label for="tkRepCompany">Empresa / Cliente:</label>
                    <select id="tkRepCompany" onchange="updateTicketsReportServicesByCompany()">
                        ${companyOpts}
                    </select>
                </div>
                <div class="form-group">
                    <label for="tkRepService">Soporte / Proyecto:</label>
                    <select id="tkRepService">
                        <option value="all">Todos los Servicios</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="tkRepPeriod">Periodo de Tiempo:</label>
                    <select id="tkRepPeriod" onchange="handleTicketsReportPeriodChange()">
                        <option value="all" selected>Todas las Fechas</option>
                        <option value="current-month">Mes Actual</option>
                        <option value="q1">1ª Quincena (1 al 15)</option>
                        <option value="q2">2ª Quincena (16 a fin de mes)</option>
                        <option value="prev-month">Mes Anterior</option>
                        <option value="week">Últimos 7 días</option>
                        <option value="month">Últimos 30 días</option>
                        <option value="custom">Rango Personalizado</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="tkRepTicketStatus">Estado del Ticket:</label>
                    <select id="tkRepTicketStatus">
                        <option value="all" selected>Todos (Abiertos y Cerrados)</option>
                        <option value="active">Solo Abiertos (Pendiente / En Proceso)</option>
                        <option value="Pendiente">Solo Pendiente</option>
                        <option value="En Proceso">Solo En Proceso</option>
                        <option value="Cerrado">Solo Cerrado</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="tkRepHoursStatus">Horas a Incluir:</label>
                    <select id="tkRepHoursStatus">
                        <option value="all_active" selected>Todas las enviadas (Aprobadas + Validado + Pendiente)</option>
                        <option value="approved">Solo Horas Aprobadas (para facturación)</option>
                        <option value="approved_validated">Aprobadas + Validado por PM</option>
                    </select>
                </div>
            </div>
            <div class="form-row" id="tkRepCustomDates" style="display:none;">
                <div class="form-group">
                    <label for="tkRepStartDate">Fecha Inicio:</label>
                    <input type="date" id="tkRepStartDate">
                </div>
                <div class="form-group">
                    <label for="tkRepEndDate">Fecha Fin:</label>
                    <input type="date" id="tkRepEndDate">
                </div>
            </div>

            <div class="actions-row">
                <button class="btn btn-primary" onclick="previewTicketsConsolidadoReport()" id="tkRepPreviewBtn">
                    <i class="fa-solid fa-magnifying-glass-chart"></i> Generar Vista Previa
                </button>
                <button class="btn btn-primary" onclick="exportTicketsConsolidadoExcel()" id="tkRepExcelBtn" disabled style="background:#0f766e; border-color:#0f766e;">
                    <i class="fa-solid fa-file-excel"></i> Descargar Excel Corporativo (2 Hojas)
                </button>
                <button class="btn btn-info" onclick="exportTicketsConsolidadoPDF()" id="tkRepPdfBtn" disabled>
                    <i class="fa-solid fa-file-pdf"></i> Exportar PDF
                </button>
            </div>
        </div>
    `;

    configPanel.style.display = 'block';
    updateTicketsReportServicesByCompany();
}

function updateTicketsReportServicesByCompany() {
    const companyId = document.getElementById('tkRepCompany')?.value || 'all';
    const svcSelect = document.getElementById('tkRepService');
    if (!svcSelect) return;

    const supports = Object.values(currentData?.supports || {})
        .filter(s => companyId === 'all' || s.companyId === companyId);
    const projects = Object.values(currentData?.projects || {})
        .filter(p => companyId === 'all' || p.companyId === companyId);

    let html = '<option value="all">Todos los Servicios</option>';
    if (supports.length > 0) {
        html += '<optgroup label="Soportes">' +
            supports.map(s => `<option value="sup:${escapeAdminHtml(s.supportId)}">${escapeAdminHtml(s.name)}</option>`).join('') +
            '</optgroup>';
    }
    if (projects.length > 0) {
        html += '<optgroup label="Proyectos">' +
            projects.map(p => `<option value="prj:${escapeAdminHtml(p.projectId)}">${escapeAdminHtml(p.name)}</option>`).join('') +
            '</optgroup>';
    }
    svcSelect.innerHTML = html;
}

function handleTicketsReportPeriodChange() {
    const val = document.getElementById('tkRepPeriod')?.value || 'all';
    const wrap = document.getElementById('tkRepCustomDates');
    if (wrap) wrap.style.display = val === 'custom' ? 'flex' : 'none';
}

async function previewTicketsConsolidadoReport() {
    const previewPanel = document.getElementById('reportPreviewPanel');
    if (!previewPanel) return;

    const companyId = document.getElementById('tkRepCompany')?.value || 'all';
    const supportId = document.getElementById('tkRepService')?.value || 'all';
    const ticketStatus = document.getElementById('tkRepTicketStatus')?.value || 'all';
    const reportStatus = document.getElementById('tkRepHoursStatus')?.value || 'all_active';
    const periodKey = document.getElementById('tkRepPeriod')?.value || 'all';
    const bounds = periodKey !== 'all'
        ? resolveQuickPeriodBounds(periodKey, document.getElementById('tkRepStartDate')?.value || '', document.getElementById('tkRepEndDate')?.value || '')
        : null;

    if (periodKey === 'custom' && !bounds) {
        window.NotificationUtils.warning('Selecciona fecha de inicio y fecha fin para el rango personalizado.');
        return;
    }

    previewPanel.style.display = 'block';
    previewPanel.innerHTML = '<div style="text-align:center; padding:40px; color:#64748b;"><i class="fa-solid fa-spinner fa-spin" style="font-size:1.6rem; color:#0284c7;"></i><p style="margin-top:10px;">Generando consolidado de tickets...</p></div>';

    const res = await window.PortalDB.getTicketsReportSummary({
        companyId,
        supportId,
        ticketStatus,
        reportStatus,
        startDate: bounds ? bounds.startISO : '',
        endDate: bounds ? bounds.endISO : ''
    });

    if (!res || !res.success) {
        previewPanel.innerHTML = `<div class="empty-preview"><strong>Error:</strong> ${escapeAdminHtml(res?.message || 'No se pudo consultar el reporte')}</div>`;
        return;
    }

    const companyLabel = document.getElementById('tkRepCompany')?.selectedOptions?.[0]?.text || 'Todas las Empresas';
    const serviceLabel = document.getElementById('tkRepService')?.selectedOptions?.[0]?.text || 'Todos los Servicios';
    const periodLabel = bounds ? bounds.label : 'Todas las fechas';

    _ticketsConsolidadoData = {
        ...res,
        filters: { companyLabel, serviceLabel, periodLabel, ticketStatus, reportStatus }
    };

    const excelBtn = document.getElementById('tkRepExcelBtn');
    const pdfBtn = document.getElementById('tkRepPdfBtn');
    const hasRows = Array.isArray(res.tickets) && res.tickets.length > 0;
    if (excelBtn) excelBtn.disabled = !hasRows;
    if (pdfBtn) pdfBtn.disabled = !hasRows;

    if (!hasRows) {
        showEmptyPreview(previewPanel, ARVIC_REPORTS['consolidado-tickets']);
        return;
    }

    renderTicketsConsolidadoPreview();
    previewPanel.scrollIntoView({ behavior: 'smooth' });
    window.NotificationUtils.success(`Consolidado generado: ${res.tickets.length} ticket(s)`);
}

function renderTicketsConsolidadoPreview() {
    const previewPanel = document.getElementById('reportPreviewPanel');
    if (!previewPanel || !_ticketsConsolidadoData) return;

    const { kpis, tickets, hideFinancials, filters } = _ticketsConsolidadoData;
    const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const rowsHtml = tickets.map(t => {
        const safeCode = escapeAdminHtml(String(t.ticketCode || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
        const stStyle = t.status === 'Cerrado'
            ? 'background:#dcfce7; color:#15803d;'
            : (t.status === 'En Proceso' ? 'background:#dbeafe; color:#1d4ed8;' : 'background:#fef3c7; color:#b45309;');
        return `
            <tr style="cursor:pointer;" onclick="openTicketBreakdownModal('${safeCode}')" title="Clic para ver desglose detallado por consultor y fecha">
                <td>
                    <code style="background:#e0f2fe; color:#0369a1; padding:3px 8px; border-radius:6px; font-weight:700; font-size:0.83rem;">${escapeAdminHtml(t.ticketCode)}</code>
                </td>
                <td style="max-width:260px;">
                    <div style="font-weight:600; font-size:0.84rem;">${escapeAdminHtml(t.title || '—')}</div>
                    <span style="${stStyle} padding:1px 7px; border-radius:999px; font-size:0.7rem; font-weight:700; display:inline-block; margin-top:3px;">${escapeAdminHtml(t.status)}</span>
                    <span style="font-size:0.72rem; color:#64748b; margin-left:6px;">Prioridad: ${escapeAdminHtml(t.priority)}</span>
                </td>
                <td style="font-size:0.82rem;">
                    <div style="font-weight:600;">${escapeAdminHtml(t.companyName || 'General')}</div>
                    ${t.serviceName ? `<div style="color:#64748b; font-size:0.76rem;">${escapeAdminHtml(t.serviceName)}</div>` : ''}
                </td>
                <td style="font-size:0.8rem;">${escapeAdminHtml(t.consultantNames)}</td>
                <td style="text-align:center; font-weight:600;">${t.activitiesCount}</td>
                <td style="text-align:right; font-weight:800; color:#0284c7;">${Number(t.totalHours).toFixed(1)} h</td>
                ${hideFinancials ? '' : `
                    <td style="text-align:right; font-size:0.83rem;">${fmtMoney(t.consultantCost)}</td>
                    <td style="text-align:right; font-size:0.83rem; font-weight:700;">${fmtMoney(t.clientAmount)}</td>
                    <td style="text-align:right; font-size:0.83rem; font-weight:700; color:${Number(t.margin) >= 0 ? '#16a34a' : '#dc2626'};">${fmtMoney(t.margin)}</td>
                `}
            </tr>
        `;
    }).join('');

    previewPanel.innerHTML = `
        <div class="preview-header">
            <div class="preview-title"><i class="fa-solid fa-ticket"></i> Consolidado por Tickets / Requerimientos</div>
            <div class="preview-info">${escapeAdminHtml(filters.companyLabel)} · ${escapeAdminHtml(filters.periodLabel)}</div>
        </div>

        <div class="report-preview-kpis">
            <div class="report-kpi-card">
                <div class="report-kpi-label">Tickets (${kpis.ticketsWithHours} con horas)</div>
                <div class="report-kpi-value">${kpis.totalTickets}</div>
            </div>
            <div class="report-kpi-card">
                <div class="report-kpi-label">Horas Acumuladas</div>
                <div class="report-kpi-value accent-blue">${Number(kpis.totalHours).toFixed(1)} <span style="font-size:0.8rem; font-weight:600;">hrs</span></div>
            </div>
            <div class="report-kpi-card">
                <div class="report-kpi-label">Actividades / Consultores</div>
                <div class="report-kpi-value">${kpis.totalActivities} <span style="font-size:0.78rem; color:#64748b; font-weight:600;">(${kpis.totalConsultants} cons.)</span></div>
            </div>
            ${hideFinancials ? '' : `
                <div class="report-kpi-card">
                    <div class="report-kpi-label">Cobro Cliente</div>
                    <div class="report-kpi-value accent-green">${fmtMoney(kpis.totalClientAmount)}</div>
                </div>
                <div class="report-kpi-card">
                    <div class="report-kpi-label">Margen Bruto</div>
                    <div class="report-kpi-value accent-amber">${fmtMoney(kpis.totalMargin)}</div>
                </div>
            `}
        </div>

        <div style="font-size:0.82rem; color:#64748b; margin-bottom:10px;">
            <i class="fa-solid fa-circle-info" style="color:#0284c7;"></i> Haz clic en cualquier fila de ticket para abrir su desglose interactivo por consultor, fecha y evidencia.
        </div>

        <div style="overflow-x:auto;">
            <table class="preview-table">
                <thead>
                    <tr>
                        <th>TICKET</th>
                        <th>DESCRIPCIÓN / ESTADO</th>
                        <th>EMPRESA / SERVICIO</th>
                        <th>CONSULTORES</th>
                        <th style="text-align:center;">ACT.</th>
                        <th style="text-align:right;">HORAS</th>
                        ${hideFinancials ? '' : '<th style="text-align:right;">COSTO CONS.</th><th style="text-align:right;">COBRO CLIENTE</th><th style="text-align:right;">MARGEN</th>'}
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                    <tr class="total-row" style="font-weight:800; background:#fef3c7;">
                        <td colspan="4">TOTALES (${kpis.totalTickets} tickets)</td>
                        <td style="text-align:center;">${kpis.totalActivities}</td>
                        <td style="text-align:right;">${Number(kpis.totalHours).toFixed(1)} h</td>
                        ${hideFinancials ? '' : `
                            <td style="text-align:right;">${fmtMoney(kpis.totalConsultantCost)}</td>
                            <td style="text-align:right;">${fmtMoney(kpis.totalClientAmount)}</td>
                            <td style="text-align:right;">${fmtMoney(kpis.totalMargin)}</td>
                        `}
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="actions-row" style="margin-top:16px;">
            <button class="btn btn-primary" onclick="exportTicketsConsolidadoExcel()" style="background:#0f766e; border-color:#0f766e;">
                <i class="fa-solid fa-file-excel"></i> Descargar Excel Corporativo (2 Hojas)
            </button>
            <button class="btn btn-info" onclick="exportTicketsConsolidadoPDF()">
                <i class="fa-solid fa-file-pdf"></i> Exportar PDF Corporativo
            </button>
        </div>
    `;
}

async function exportTicketsConsolidadoExcel() {
    if (!_ticketsConsolidadoData || !_ticketsConsolidadoData.tickets?.length) {
        window.NotificationUtils.warning('Genera primero la vista previa del reporte de tickets.');
        return;
    }

    const { kpis, tickets, activities, hideFinancials, filters } = _ticketsConsolidadoData;
    const today = new Date().toISOString().split('T')[0];
    const fileName = `Consolidado_Tickets_ARVIC_${today}.xlsx`;

    const columns = [
        { key: 'ticketCode', header: 'TICKET', width: 16, align: 'center' },
        { key: 'title', header: 'DESCRIPCIÓN', width: 34 },
        { key: 'companyName', header: 'EMPRESA', width: 22 },
        { key: 'serviceName', header: 'SERVICIO', width: 22 },
        { key: 'priority', header: 'PRIORIDAD', width: 12, align: 'center' },
        { key: 'status', header: 'ESTADO', width: 14, align: 'center' },
        { key: 'consultantNames', header: 'CONSULTORES', width: 26 },
        { key: 'activitiesCount', header: 'ACTIVIDADES', width: 13, type: 'number', numFmt: '0' },
        { key: 'totalHours', header: 'HORAS ACUM.', width: 14, type: 'number', numFmt: '0.00' }
    ];
    if (!hideFinancials) {
        columns.push(
            { key: 'consultantCost', header: 'COSTO CONSULTOR', width: 18, type: 'currency' },
            { key: 'clientAmount', header: 'COBRO CLIENTE', width: 18, type: 'currency' },
            { key: 'margin', header: 'MARGEN', width: 16, type: 'currency' }
        );
    }

    const totalsRow = {
        ticketCode: 'TOTALES',
        title: `${kpis.totalTickets} ticket(s)`,
        activitiesCount: kpis.totalActivities,
        totalHours: kpis.totalHours
    };
    if (!hideFinancials) {
        totalsRow.consultantCost = kpis.totalConsultantCost;
        totalsRow.clientAmount = kpis.totalClientAmount;
        totalsRow.margin = kpis.totalMargin;
    }

    window.NotificationUtils.info('Generando Excel corporativo de 2 hojas...', 2000);
    const res = await window.PortalDB.exportCorporateReportExcel({
        reportType: 'consolidado-tickets',
        title: 'CONSOLIDADO POR TICKETS Y REQUERIMIENTOS',
        subtitle: `${filters.companyLabel} — ${filters.periodLabel}`,
        sheetName: 'Resumen por Ticket',
        fileName,
        metadata: [
            { label: 'Empresa', value: filters.companyLabel },
            { label: 'Servicio', value: filters.serviceLabel },
            { label: 'Período', value: filters.periodLabel },
            { label: 'Total Tickets', value: `${kpis.totalTickets} (${kpis.totalHours} hrs)` }
        ],
        columns,
        rows: tickets,
        totalsRow,
        detailRows: activities
    });

    if (res && res.success) {
        window.NotificationUtils.success(`Excel corporativo generado: ${fileName}`);
        saveToReportHistory(fileName, 'consolidado-tickets', kpis.totalHours, hideFinancials ? 0 : kpis.totalClientAmount, tickets.length, filters.periodLabel);
    } else {
        window.NotificationUtils.error(res?.message || 'No se pudo generar el Excel corporativo');
    }
}

async function exportTicketsConsolidadoPDF() {
    if (!_ticketsConsolidadoData || !_ticketsConsolidadoData.tickets?.length) {
        window.NotificationUtils.warning('Genera primero la vista previa del reporte de tickets.');
        return;
    }
    if (window.arvicPDFExporter && typeof window.arvicPDFExporter.exportTicketsSummaryPDF === 'function') {
        await window.arvicPDFExporter.exportTicketsSummaryPDF(_ticketsConsolidadoData);
    } else {
        window.NotificationUtils.error('El exportador PDF de tickets no está disponible.');
    }
}

window.updateTicketsReportServicesByCompany = updateTicketsReportServicesByCompany;
window.handleTicketsReportPeriodChange = handleTicketsReportPeriodChange;
window.previewTicketsConsolidadoReport = previewTicketsConsolidadoReport;
window.exportTicketsConsolidadoExcel = exportTicketsConsolidadoExcel;
window.exportTicketsConsolidadoPDF = exportTicketsConsolidadoPDF;

/**
 * Configuración especial para Reporte de Actividades (Modo Semanal por Consultor O Rango/Cliente)
 */
function generateActivityReportConfig(configPanel, report) {
    let consultorOptions = '<option value="">Seleccionar consultor...</option>';
    let consultorAllOptions = '<option value="all">Todos los Consultores</option>';
    if (currentData.users) {
        Object.values(currentData.users)
            .filter(u => u.role === 'consultor' && u.isActive !== false)
            .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
            .forEach(user => {
                const opt = `<option value="${escapeAdminHtml(user.userId)}">${escapeAdminHtml(user.name)} (${escapeAdminHtml(user.userId)})</option>`;
                consultorOptions += opt;
                consultorAllOptions += opt;
            });
    }

    const companyOptions = '<option value="all">Todas las Empresas</option>' +
        Object.values(currentData?.companies || {})
            .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
            .map(c => `<option value="${escapeAdminHtml(c.companyId)}">${escapeAdminHtml(c.name)}</option>`)
            .join('');

    configPanel.innerHTML = `
        <div class="config-header" style="display: flex; align-items: center; gap: 15px; margin-bottom: 20px; text-align: left;">
            <button class="btn btn-secondary back-to-selector-btn" onclick="backToReportSelector()" style="padding: 8px 14px; display: inline-flex; align-items: center; gap: 8px; font-weight: 600; cursor: pointer; border: 1.5px solid #d1d5db; background: white; color: #374151; border-radius: 8px; transition: all 0.2s;">
                <i class="fa-solid fa-arrow-left"></i> Retroceder
            </button>
            <div>
                <div class="config-title" style="margin: 0; display: flex; align-items: center; gap: 8px; text-align: left;">${report.icon} ${report.name}</div>
                <div class="config-subtitle" style="margin: 4px 0 0 0; text-align: left;">${report.description}</div>
            </div>
        </div>

        <div class="warning-message">
            <strong>Estructura del Reporte:</strong> ${report.structure.join(' | ')}<br>
            <strong>Formato:</strong> 2 hojas — Hoja 1: Tabla oficial con totales y firmas | Hoja 2: Detalle de actividades realizadas y evidencias
        </div>

        <div style="display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap;">
            <button type="button" id="arModeWeekBtn" class="btn btn-primary" onclick="switchActivityReportMode('week')" style="font-size:0.84rem; padding:8px 14px;">
                <i class="fa-solid fa-calendar-week"></i> Por Semana (Timesheet)
            </button>
            <button type="button" id="arModeRangeBtn" class="btn btn-secondary" onclick="switchActivityReportMode('range')" style="font-size:0.84rem; padding:8px 14px;">
                <i class="fa-solid fa-calendar-days"></i> Por Rango / Quincena / Cliente
            </button>
        </div>

        <div class="config-form">
            <div id="arWeekModeFields" class="form-row">
                <div class="form-group">
                    <label for="arConsultantFilter">Seleccionar Consultor: <span style="color: red;">*</span></label>
                    <select id="arConsultantFilter" required onchange="loadTimesheetWeeksForConsultor()">
                        ${consultorOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label for="arTimesheetWeekFilter">Semana (Timesheet): <span style="color: red;">*</span></label>
                    <select id="arTimesheetWeekFilter" required onchange="validateActivityReportFilters()">
                        <option value="">Seleccionar consultor primero...</option>
                    </select>
                </div>
            </div>

            <div id="arRangeModeFields" style="display:none;">
                <div class="form-row">
                    <div class="form-group">
                        <label for="arRangeClient">Empresa / Cliente:</label>
                        <select id="arRangeClient" onchange="validateActivityReportFilters()">
                            ${companyOptions}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="arRangeConsultant">Consultor:</label>
                        <select id="arRangeConsultant" onchange="validateActivityReportFilters()">
                            ${consultorAllOptions}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="arRangePeriod">Período:</label>
                        <select id="arRangePeriod" onchange="handleArRangePeriodChange()">
                            <option value="current-month" selected>Mes Actual</option>
                            <option value="q1">1ª Quincena (1 al 15)</option>
                            <option value="q2">2ª Quincena (16 a fin de mes)</option>
                            <option value="prev-month">Mes Anterior</option>
                            <option value="week">Últimos 7 días</option>
                            <option value="custom">Rango Personalizado</option>
                        </select>
                    </div>
                </div>
                <div class="form-row" id="arRangeCustomDates" style="display:none;">
                    <div class="form-group">
                        <label for="arRangeStart">Fecha Inicio:</label>
                        <input type="date" id="arRangeStart" onchange="validateActivityReportFilters()">
                    </div>
                    <div class="form-group">
                        <label for="arRangeEnd">Fecha Fin:</label>
                        <input type="date" id="arRangeEnd" onchange="validateActivityReportFilters()">
                    </div>
                </div>
            </div>
            
            <div class="actions-row">
                <button class="btn btn-secondary" onclick="resetActivityReportFilters()">
                    <i class="fa-solid fa-rotate-left"></i> Limpiar
                </button>
                <button class="btn btn-primary" onclick="previewActivityReport()" id="arPreviewBtn" disabled>
                    <i class="fa-solid fa-eye"></i> Vista Previa
                </button>
                <button class="btn btn-primary" onclick="downloadActivityReportExcel()" id="arExcelBtn" disabled style="background:#0f766e; border-color:#0f766e;">
                    <i class="fa-solid fa-file-excel"></i> Descargar Excel
                </button>
                <button class="btn btn-info" onclick="downloadActivityReportPDF()" id="arPDFBtn" disabled>
                    <i class="fa-solid fa-file-pdf"></i> Descargar PDF
                </button>
            </div>
        </div>
    `;
    
    window._activityReportMode = 'week';
    configPanel.style.display = 'block';
}

function switchActivityReportMode(mode) {
    window._activityReportMode = mode;
    const weekFields = document.getElementById('arWeekModeFields');
    const rangeFields = document.getElementById('arRangeModeFields');
    const weekBtn = document.getElementById('arModeWeekBtn');
    const rangeBtn = document.getElementById('arModeRangeBtn');
    if (weekFields) weekFields.style.display = mode === 'week' ? '' : 'none';
    if (rangeFields) rangeFields.style.display = mode === 'range' ? 'block' : 'none';
    if (weekBtn) { weekBtn.className = mode === 'week' ? 'btn btn-primary' : 'btn btn-secondary'; }
    if (rangeBtn) { rangeBtn.className = mode === 'range' ? 'btn btn-primary' : 'btn btn-secondary'; }
    validateActivityReportFilters();
}

function handleArRangePeriodChange() {
    const val = document.getElementById('arRangePeriod')?.value;
    const wrap = document.getElementById('arRangeCustomDates');
    if (wrap) wrap.style.display = val === 'custom' ? 'flex' : 'none';
    validateActivityReportFilters();
}
window.switchActivityReportMode = switchActivityReportMode;
window.handleArRangePeriodChange = handleArRangePeriodChange;

/**
 * Cargar semanas de timesheets disponibles para el consultor seleccionado
 */
function loadTimesheetWeeksForConsultor() {
    const consultorId = document.getElementById('arConsultantFilter')?.value;
    const weekSelect = document.getElementById('arTimesheetWeekFilter');
    
    if (!weekSelect) return;
    
    weekSelect.innerHTML = '<option value="">Cargando timesheets...</option>';
    
    if (!consultorId) {
        weekSelect.innerHTML = '<option value="">Seleccionar consultor primero...</option>';
        validateActivityReportFilters();
        return;
    }
    
    try {
        const allTimesheets = window.PortalDB.getTimesheetsByUser(consultorId);
        
        if (!allTimesheets || allTimesheets.length === 0) {
            weekSelect.innerHTML = '<option value="">No hay timesheets para este consultor</option>';
            validateActivityReportFilters();
            return;
        }
        
        // Sort by weekStart descending
        allTimesheets.sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart));
        
        weekSelect.innerHTML = '<option value="">Seleccionar semana...</option>';
        allTimesheets.forEach(ts => {
            const statusEmoji = ts.status === 'Aprobado' ? '✅' : ts.status === 'Rechazado' ? '❌' : '⏳';
            const label = `${statusEmoji} ${ts.weekStart} al ${ts.weekEnd} — ${ts.totalWeekHours?.toFixed(1) || 0}h (${ts.status})`;
            weekSelect.innerHTML += `<option value="${ts.timesheetId}">${label}</option>`;
        });
        
        validateActivityReportFilters();
    } catch (error) {
        console.error('Error cargando timesheets:', error);
        weekSelect.innerHTML = '<option value="">Error al cargar timesheets</option>';
    }
}

/**
 * Validar que los filtros requeridos estén completos
 */
function validateActivityReportFilters() {
    const mode = window._activityReportMode || 'week';
    let isValid = false;

    if (mode === 'range') {
        const periodKey = document.getElementById('arRangePeriod')?.value || 'current-month';
        if (periodKey === 'custom') {
            isValid = Boolean(document.getElementById('arRangeStart')?.value && document.getElementById('arRangeEnd')?.value);
        } else {
            isValid = true;
        }
    } else {
        const consultorId = document.getElementById('arConsultantFilter')?.value;
        const timesheetId = document.getElementById('arTimesheetWeekFilter')?.value;
        isValid = Boolean(consultorId && timesheetId);
    }
    
    const previewBtn = document.getElementById('arPreviewBtn');
    const excelBtn = document.getElementById('arExcelBtn');
    const pdfBtn = document.getElementById('arPDFBtn');
    
    if (previewBtn) previewBtn.disabled = !isValid;
    if (excelBtn) excelBtn.disabled = !isValid;
    if (pdfBtn) pdfBtn.disabled = !isValid;
}

function getActivityRangeOptions() {
    const periodKey = document.getElementById('arRangePeriod')?.value || 'current-month';
    const bounds = resolveQuickPeriodBounds(
        periodKey,
        document.getElementById('arRangeStart')?.value || '',
        document.getElementById('arRangeEnd')?.value || ''
    );
    return {
        companyId: document.getElementById('arRangeClient')?.value || 'all',
        consultantId: document.getElementById('arRangeConsultant')?.value || 'all',
        startDate: bounds ? bounds.startISO : '',
        endDate: bounds ? bounds.endISO : '',
        periodLabel: bounds ? bounds.label : 'Todas las fechas'
    };
}

/**
 * Limpiar filtros del reporte de actividades
 */
function resetActivityReportFilters() {
    const consultorSel = document.getElementById('arConsultantFilter');
    const weekSel = document.getElementById('arTimesheetWeekFilter');
    if (consultorSel) consultorSel.value = '';
    if (weekSel) weekSel.innerHTML = '<option value="">Seleccionar consultor primero...</option>';
    const rClient = document.getElementById('arRangeClient');
    const rCons = document.getElementById('arRangeConsultant');
    const rPer = document.getElementById('arRangePeriod');
    if (rClient) rClient.value = 'all';
    if (rCons) rCons.value = 'all';
    if (rPer) rPer.value = 'current-month';
    handleArRangePeriodChange();
    validateActivityReportFilters();
}

/**
 * Abrir vista previa del reporte de actividades
 */
async function previewActivityReport() {
    if (!window.activityReportGen) {
        window.NotificationUtils.error('El generador de reportes de actividades no está disponible');
        return;
    }
    if (window._activityReportMode === 'range') {
        await window.activityReportGen.openPreviewRange(getActivityRangeOptions());
        return;
    }
    const timesheetId = document.getElementById('arTimesheetWeekFilter')?.value;
    if (!timesheetId) {
        window.NotificationUtils.warning('Seleccione un consultor y una semana');
        return;
    }
    await window.activityReportGen.openPreview(timesheetId);
}

/**
 * Descargar Excel del reporte de actividades
 */
async function downloadActivityReportExcel() {
    if (!window.activityReportGen) {
        window.NotificationUtils.error('El generador de reportes de actividades no está disponible');
        return;
    }
    if (window._activityReportMode === 'range') {
        await window.activityReportGen.exportExcelRange(getActivityRangeOptions());
        return;
    }
    const timesheetId = document.getElementById('arTimesheetWeekFilter')?.value;
    if (!timesheetId) {
        window.NotificationUtils.warning('Seleccione un consultor y una semana');
        return;
    }
    await window.activityReportGen.exportExcel(timesheetId);
}
window.downloadActivityReportExcel = downloadActivityReportExcel;

/**
 * Descargar PDF del reporte de actividades
 */
async function downloadActivityReportPDF() {
    if (!window.activityReportGen) {
        window.NotificationUtils.error('El generador de reportes de actividades no está disponible');
        return;
    }
    if (window._activityReportMode === 'range') {
        await window.activityReportGen.exportPDFRange(getActivityRangeOptions());
        return;
    }
    const timesheetId = document.getElementById('arTimesheetWeekFilter')?.value;
    if (!timesheetId) {
        window.NotificationUtils.warning('Seleccione un consultor y una semana');
        return;
    }
    await window.activityReportGen.exportPDF(timesheetId);
}

/**
 * Seleccionar tipo de reporte nuevo
 */
function selectNewReportType(reportType) {
    console.log('Seleccionando reporte:', reportType);
    
    // Ocultar selector de reportes
    const selector = document.getElementById('reportSelectorContainer');
    if (selector) selector.style.display = 'none';
    
    // Desplazarse al inicio smoothly
    const section = document.getElementById('generar-reporte-section');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
    }
    
    // 1. Ocultar paneles anteriores
    const configPanel = document.getElementById('reportConfigPanel');
    const previewPanel = document.getElementById('reportPreviewPanel');
    
    if (configPanel) configPanel.style.display = 'none';
    if (previewPanel) previewPanel.style.display = 'none';
    
    // 2. Limpiar datos anteriores
    currentReportData = null;
    currentReportConfig = null;
    editablePreviewData = {};
    window.differenceTableData = [];
    
    // 3. Actualizar selector visual
    document.querySelectorAll('.report-option').forEach(option => {
        option.classList.remove('active');
    });
    
    const selectedOption = document.querySelector(`[data-report="${reportType}"]`);
    if (selectedOption) {
        selectedOption.classList.add('active');
    }
    
    // 4. Generar configuración específica
    generateReportConfiguration(reportType);
    
    // 5. Actualizar variable global
    currentReportType = reportType;
    
    console.log('Reporte seleccionado:', ARVIC_REPORTS[reportType].name);
}

/**
 * Generar configuración específica según el tipo de reporte
 */
function generateReportConfiguration(reportType) {
    const report = ARVIC_REPORTS[reportType];
    const configPanel = document.getElementById('reportConfigPanel');
    
    if (!configPanel || !report) return;
    
    console.log('Generando configuración para:', report.name);
    
    // === CASO ESPECIAL: Consolidado por Tickets / Requerimientos ===
    if (reportType === 'consolidado-tickets') {
        generateTicketsConsolidadoConfig(configPanel, report);
        return;
    }

    // === CASO ESPECIAL: Reporte de Actividades ===
    if (reportType === 'reporte-actividades') {
        generateActivityReportConfig(configPanel, report);
        return;
    }
    
    // Generar filtros según el tipo de reporte
    let filtersHTML = '';
    
    // Filtro de tiempo (con accesos rápidos quincenales y mensuales)
    if (report.filters.includes('time')) {
        filtersHTML += `
            <div class="form-group">
                <label for="timeFilter">Periodo de Tiempo:</label>
                <select id="timeFilter" onchange="handleTimeFilterChange()">
                    <option value="current-month">Mes Actual</option>
                    <option value="q1">1ª Quincena (1 al 15)</option>
                    <option value="q2">2ª Quincena (16 a fin de mes)</option>
                    <option value="prev-month">Mes Anterior</option>
                    <option value="week">Últimos 7 días</option>
                    <option value="month">Últimos 30 días</option>
                    <option value="custom">Rango Personalizado</option>
                    <option value="all" selected>Todas las Fechas</option>
                </select>
            </div>
        `;
    }
    
    // Filtro por consultor específico
    if (report.filters.includes('consultant')) {
        filtersHTML += `
            <div class="form-group">
                <label for="consultantFilter">Seleccionar Consultor: <span style="color: red;">*</span></label>
                <select id="consultantFilter" required onchange="validateRequiredFilters()">
                    <option value="">Seleccionar consultor...</option>
                </select>
            </div>
        `;
    }
    
// Filtro por cliente específico
if (report.filters.includes('client')) {
    const clientOnChange = reportType === 'remanente' ? 
        'handleClientFilterChangeRemanente(); validateRequiredFilters();' : 
        'validateRequiredFilters()';
    
    filtersHTML += `
        <div class="form-group">
            <label for="clientFilter">Seleccionar Cliente: <span style="color: red;">*</span></label>
            <select id="clientFilter" required onchange="${clientOnChange}">
                <option value="">Seleccionar cliente...</option>
            </select>
        </div>
    `;
}
    
    // Filtro por soporte
    if (report.filters.includes('support')) {
        filtersHTML += `
            <div class="form-group">
                <label for="supportFilter">Filtrar por Soporte:</label>
                <select id="supportFilter">
                    <option value="all">Todos los Soportes</option>
                </select>
            </div>
        `;
    }
    
    // Filtro por proyecto
if (report.filters.includes('project')) {
    if (reportType === 'remanente') {
        filtersHTML += `
            <div class="form-group">
                <label for="projectFilter">Proyectos del Cliente:</label>
                <select id="projectFilter" onchange="validateRequiredFilters()">
                    <option value="">Seleccionar cliente primero...</option>
                    <option value="ninguno">Sin proyectos</option>
                    <option value="todos">Todos los proyectos</option>
                </select>
                <small style="color: #666; font-size: 0.875rem;">
                    Primero selecciona un cliente para ver sus proyectos
                </small>
            </div>
        `;
    } else {
        filtersHTML += `
            <div class="form-group">
                <label for="projectFilter">Filtrar por Proyecto:</label>
                <select id="projectFilter">
                    <option value="all">Todos los Proyectos</option>
                </select>
            </div>
        `;
    }
}
    
        // Filtros especiales para Reporte Remanente
        if (reportType === 'remanente') {
            filtersHTML += `
                <div class="form-group">
                    <label for="supportTypeFilter">Soporte Específico: <span style="color: red;">*</span></label>
                    <select id="supportTypeFilter" required onchange="validateRequiredFilters()">
                        <option value="">Seleccionar soporte específico...</option>
                    </select>
                </div>
            <div class="form-group">
                <label for="monthFilter">Mes de Análisis: <span style="color: red;">*</span></label>
                <select id="monthFilter" required onchange="validateRequiredFilters()">
                    <option value="">Seleccionar mes...</option>
                </select>
            </div>
        `;
    }
    
    // Rango de fechas personalizado (común)
    let customDateRangeHTML = '';
    if (report.filters.includes('time')) {
        customDateRangeHTML = `
            <div class="form-row" id="customDateRange" style="display: none;">
                <div class="form-group">
                    <label for="startDate">Fecha Inicio:</label>
                    <input type="date" id="startDate">
                </div>
                <div class="form-group">
                    <label for="endDate">Fecha Fin:</label>
                    <input type="date" id="endDate">
                </div>
            </div>
        `;
    }
    
    // Generar HTML completo
    configPanel.innerHTML = `
        <div class="config-header" style="display: flex; align-items: center; gap: 15px; margin-bottom: 20px; text-align: left;">
            <button class="btn btn-secondary back-to-selector-btn" onclick="backToReportSelector()" style="padding: 8px 14px; display: inline-flex; align-items: center; gap: 8px; font-weight: 600; cursor: pointer; border: 1.5px solid #d1d5db; background: white; color: #374151; border-radius: 8px; transition: all 0.2s;">
                <i class="fa-solid fa-arrow-left"></i> Retroceder
            </button>
            <div>
                <div class="config-title" style="margin: 0; display: flex; align-items: center; gap: 8px; text-align: left;">${report.icon} ${report.name}</div>
                <div class="config-subtitle" style="margin: 4px 0 0 0; text-align: left;">${report.description}</div>
            </div>
        </div>

        <div class="warning-message">
            <strong>Estructura del Reporte:</strong> ${report.structure.join(' | ')}<br>
            <strong>Campos Editables:</strong> ${report.editableFields.join(', ')} (modificables en vista previa)
        </div>

        <div class="config-form">
            <div class="form-row">
                ${filtersHTML}
            </div>
            ${customDateRangeHTML}
            
            <div class="actions-row">
                <button class="btn btn-secondary" onclick="resetReportFilters()">
                    Limpiar Filtros
                </button>
                <button class="btn btn-primary" onclick="generateReportPreview()" id="previewBtn" disabled>
                    Vista Previa
                </button>
                <button class="btn btn-primary" onclick="generateFinalReport()" id="generateBtn" disabled>
                    Generar Excel
                </button>
                <button class="btn btn-info" onclick="exportCurrentReportToPDF()" id="exportPDFBtn" disabled>
                    Exportar PDF
                </button>
            </div>
        </div>
    `;
    
    configPanel.style.display = 'block';
    
    // Poblar dropdowns con datos
    populateFilterDropdowns(reportType);
    
    // Validar filtros iniciales
    setTimeout(validateRequiredFilters, 100);
}

/**
 * Poblar dropdowns con datos del sistema
 */
function populateFilterDropdowns(reportType) {
    console.log('Poblando filtros para:', reportType);
    
    // Poblar consultor
    const consultantFilter = document.getElementById('consultantFilter');
    if (consultantFilter && currentData.users) {
        consultantFilter.innerHTML = '<option value="">Seleccionar consultor...</option>';
        Object.values(currentData.users).forEach(user => {
            if (user.role === 'consultor' && user.isActive !== false) {
                const option = document.createElement('option');
                option.value = user.userId;
                option.textContent = `${user.name} (${user.userId})`;
                consultantFilter.appendChild(option);
            }
        });
    }
    
    // Poblar cliente
    const clientFilter = document.getElementById('clientFilter');
    if (clientFilter && currentData.companies) {
        clientFilter.innerHTML = '<option value="">Seleccionar cliente...</option>';
        Object.values(currentData.companies).forEach(company => {
            const option = document.createElement('option');
            option.value = company.companyId;
            option.textContent = company.name;
            clientFilter.appendChild(option);
        });
    }
    
    // Poblar soporte
    const supportFilter = document.getElementById('supportFilter');
    if (supportFilter && currentData.supports) {
        supportFilter.innerHTML = '<option value="all">Todos los Soportes</option>';
        Object.values(currentData.supports).forEach(support => {
            const option = document.createElement('option');
            option.value = support.supportId;
            option.textContent = support.name;
            supportFilter.appendChild(option);
        });
    }
    
    // Poblar proyecto
    const projectFilter = document.getElementById('projectFilter');
    if (projectFilter && currentData.projects) {
        projectFilter.innerHTML = '<option value="all">Todos los Proyectos</option>';
        Object.values(currentData.projects).forEach(project => {
            const option = document.createElement('option');
            option.value = project.projectId;
            option.textContent = project.name;
            projectFilter.appendChild(option);
        });
    }
    
// Poblar soporte específico (para remanente)
const supportTypeFilter = document.getElementById('supportTypeFilter');
if (supportTypeFilter && currentData.supports) {
    supportTypeFilter.innerHTML = '<option value="">Seleccionar soporte específico...</option>';
    Object.values(currentData.supports).forEach(support => {
        const option = document.createElement('option');
        option.value = support.supportId;
        option.textContent = support.name;
        supportTypeFilter.appendChild(option);
    });
}
    
    // Poblar meses (para remanente)
    const monthFilter = document.getElementById('monthFilter');
    if (monthFilter) {
        monthFilter.innerHTML = '<option value="">Seleccionar mes...</option>';
        const currentDate = new Date();
        
        // Últimos 12 meses
        for (let i = 0; i < 12; i++) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
            const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
            const monthName = date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long' });
            const option = document.createElement('option');
            option.value = monthKey;
            option.textContent = monthName.charAt(0).toUpperCase() + monthName.slice(1);
            monthFilter.appendChild(option);
        }
    }
}

/**
 * Manejar cambio en filtro de cliente para reporte remanente
 */
function handleClientFilterChangeRemanente() {
    const clientFilter = document.getElementById('clientFilter');
    const supportTypeFilter = document.getElementById('supportTypeFilter');
    const projectFilter = document.getElementById('projectFilter');
    
    if (!clientFilter || !clientFilter.value) {
        // Si no hay cliente seleccionado, limpiar otros filtros
        if (supportTypeFilter) {
            supportTypeFilter.innerHTML = '<option value="">Seleccionar cliente primero...</option>';
            supportTypeFilter.disabled = true;
        }
        if (projectFilter) {
            projectFilter.innerHTML = '<option value="">Seleccionar cliente primero...</option>';
            projectFilter.disabled = true;
        }
        return;
    }
    
    const clientId = clientFilter.value;
    console.log('🔄 Cliente seleccionado para remanente:', clientId);
    
    // Habilitar filtros
    if (supportTypeFilter) supportTypeFilter.disabled = false;
    if (projectFilter) projectFilter.disabled = false;
    
    // Actualizar filtro de soportes específicos del cliente
    updateSupportTypeFilterByClient(clientId);
    
    // Actualizar filtro de proyectos del cliente
    updateProjectFilterByClient(clientId);
    
    // Revalidar
    validateRequiredFilters();
}

/**
 * Actualizar filtro de soporte específico por cliente
 */
function updateSupportTypeFilterByClient(clientId) {
    const supportTypeFilter = document.getElementById('supportTypeFilter');
    if (!supportTypeFilter) return;
    
    // Limpiar opciones actuales
    supportTypeFilter.innerHTML = '<option value="">Seleccionar soporte específico...</option>';
    
    // Buscar asignaciones de soporte del cliente
    const clientAssignments = Object.values(currentData.assignments || {}).filter(assignment => 
        assignment.companyId === clientId && assignment.isActive
    );
    
    // Obtener soportes únicos
    const uniqueSupports = new Set();
    clientAssignments.forEach(assignment => {
        if (assignment.supportId) {
            const support = currentData.supports?.[assignment.supportId];
            if (support) {
                uniqueSupports.add(JSON.stringify({
                    supportId: support.supportId,
                    name: support.name
                }));
            }
        }
    });
    
    // Agregar opciones al filtro
    Array.from(uniqueSupports).forEach(supportStr => {
        const support = JSON.parse(supportStr);
        const option = document.createElement('option');
        option.value = support.supportId;
        option.textContent = support.name;
        supportTypeFilter.appendChild(option);
    });
    
    console.log(`🔄 ${uniqueSupports.size} soportes encontrados para cliente ${clientId}`);
}

/**
 * Actualizar filtro de proyectos por cliente
 */
function updateProjectFilterByClient(clientId) {
    const projectFilter = document.getElementById('projectFilter');
    if (!projectFilter) return;
    
    // Opciones base
    projectFilter.innerHTML = `
        <option value="ninguno">Sin proyectos</option>
        <option value="todos">Todos los proyectos</option>
    `;
    
    // Buscar asignaciones de proyecto del cliente
    const projectAssignments = Object.values(currentData.projectAssignments || {}).filter(assignment => 
        assignment.companyId === clientId && assignment.isActive
    );
    
    // Obtener proyectos únicos
    const uniqueProjects = new Set();
    projectAssignments.forEach(assignment => {
        if (assignment.projectId) {
            const project = currentData.projects?.[assignment.projectId];
            if (project) {
                uniqueProjects.add(JSON.stringify({
                    projectId: project.projectId,
                    name: project.name
                }));
            }
        }
    });
    
    // Agregar proyectos específicos
    Array.from(uniqueProjects).forEach(projectStr => {
        const project = JSON.parse(projectStr);
        const option = document.createElement('option');
        option.value = project.projectId;
        option.textContent = project.name;
        projectFilter.appendChild(option);
    });
    
    console.log(`🔄 ${uniqueProjects.size} proyectos encontrados para cliente ${clientId}`);
}

/**
 * Validar filtros requeridos y habilitar/deshabilitar botones
 */
function validateRequiredFilters() {
    const report = ARVIC_REPORTS[currentReportType];
    if (!report) return;
    
    let isValid = true;
    let missingFields = [];
    
    // Validar consultor requerido
    if (report.filters.includes('consultant')) {
        const consultantFilter = document.getElementById('consultantFilter');
        if (!consultantFilter?.value) {
            isValid = false;
            missingFields.push('Consultor');
        }
    }
    
    // Validar cliente requerido
    if (report.filters.includes('client')) {
        const clientFilter = document.getElementById('clientFilter');
        if (!clientFilter?.value) {
            isValid = false;
            missingFields.push('Cliente');
        }
    }
    
    // Validaciones especiales para remanente
    if (currentReportType === 'remanente') {
        const supportTypeFilter = document.getElementById('supportTypeFilter');
        const monthFilter = document.getElementById('monthFilter');
        
        if (!supportTypeFilter?.value) {
            isValid = false;
            missingFields.push('Soporte Específico');
        }
        if (!monthFilter?.value) {
            isValid = false;
            missingFields.push('Mes');
        }
    }
    
    // Actualizar estado de botones
    const previewBtn = document.getElementById('previewBtn');
    const generateBtn = document.getElementById('generateBtn');
    
    if (previewBtn) {
        previewBtn.disabled = !isValid;
        previewBtn.title = isValid ? 'Generar vista previa' : `Faltan campos: ${missingFields.join(', ')}`;
    }
    
    if (generateBtn) {
        generateBtn.disabled = true; // Solo se habilita después de vista previa
    }
    const exportPDFBtn = document.getElementById('exportPDFBtn');
    if (exportPDFBtn) {
        exportPDFBtn.disabled = true;
    }
    
    console.log('🔍 Validación de filtros:', isValid ? '✅ Válido' : `❌ Faltan: ${missingFields.join(', ')}`);
}

function getReportFilterEl(id) {
    const configPanel = document.getElementById('reportConfigPanel');
    return configPanel?.querySelector(`#${id}`) || document.getElementById(id);
}

/**
 * Manejar cambio en filtro de tiempo
 */
function handleTimeFilterChange() {
    const timeFilter = getReportFilterEl('timeFilter');
    const customDateRange = getReportFilterEl('customDateRange');
    
    if (timeFilter && customDateRange) {
        customDateRange.style.display = timeFilter.value === 'custom' ? 'flex' : 'none';
    }
}

/**
 * Resetear todos los filtros del reporte actual
 */
function resetReportFilters() {
    console.log('🔄 Reseteando filtros...');

    clearPreviewAndFilters();
    
    const configPanel = document.getElementById('reportConfigPanel');
    if (configPanel) {
        const selects = configPanel.querySelectorAll('select');
        const inputs = configPanel.querySelectorAll('input[type="date"]');
        
        selects.forEach(select => {
            if (select.id === 'timeFilter') {
                select.value = 'all';    // ← CAMBIADO DE 'week' A 'all'
            } else if (select.options[0]) {
                select.selectedIndex = 0;
            }
        });
        
        inputs.forEach(input => {
            input.value = '';
        });
    }
    
    // Ocultar rango personalizado
    const customDateRange = document.getElementById('customDateRange');
    if (customDateRange) {
        customDateRange.style.display = 'none';
    }
    
    // Revalidar
    validateRequiredFilters();
    
    window.NotificationUtils.info('Filtros restablecidos');
}

/**
 * Resetear completamente el generador de reportes
 * Limpia: tipo seleccionado, configuración, vista previa, datos en memoria
 */
function resetReportGenerator() {
    console.log('🧹 Reseteando generador de reportes...');
    
    // 1. Limpiar tipo de reporte seleccionado
    currentReportType = null;
    document.querySelectorAll('.report-option').forEach(option => {
        option.classList.remove('active');
    });
    
    // 2. Ocultar panel de configuración
    const configPanel = document.getElementById('reportConfigPanel');
    if (configPanel) configPanel.style.display = 'none';
    
    // 3. Limpiar vista previa
    const previewPanel = document.getElementById('reportPreviewPanel');
    if (previewPanel) previewPanel.style.display = 'none';
    
    // 4. Limpiar datos en memoria
    currentReportData = null;
    currentReportConfig = null;
    editablePreviewData = {};
    window.editablePreviewData = editablePreviewData;
    
    // 5. Deshabilitar botón de generar
    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn) generateBtn.disabled = true;
    const exportPDFBtn = document.getElementById('exportPDFBtn');
    if (exportPDFBtn) exportPDFBtn.disabled = true;
    
    console.log('✅ Generador reseteado completamente');
}

/**
 * Regresar al selector de reportes
 */
function backToReportSelector() {
    resetReportGenerator();
    const selector = document.getElementById('reportSelectorContainer');
    if (selector) selector.style.display = 'block';
    
    // Smooth scroll back to selector container
    const section = document.getElementById('generar-reporte-section');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
    }
}

/**
 * Limpiar solo vista previa y filtros (mantiene tipo de reporte seleccionado)
 */
function clearPreviewAndFilters() {
    console.log('Limpiando vista previa y filtros (manteniendo tipo seleccionado)...');
    
    // 1. Ocultar panel de configuración (pero no limpiar el tipo)
    const configPanel = document.getElementById('reportConfigPanel');
    if (configPanel) {
        // Resetear los campos dentro del panel
        const selects = configPanel.querySelectorAll('select');
        const inputs = configPanel.querySelectorAll('input[type="date"]');
        
        selects.forEach(select => {
            if (select.id === 'timeFilter') {
                select.value = 'all';
            } else if (select.options[0]) {
                select.selectedIndex = 0;
            }
        });
        
        inputs.forEach(input => {
            input.value = '';
        });
    }
    
    // 2. Limpiar vista previa
    const previewPanel = document.getElementById('reportPreviewPanel');
    if (previewPanel) previewPanel.style.display = 'none';
    
    // 3. Limpiar datos en memoria
    currentReportData = null;
    currentReportConfig = null;
    editablePreviewData = {};
    window.editablePreviewData = editablePreviewData;
    window.differenceTableData = [];
    
    // 4. Deshabilitar botón de generar
    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn) generateBtn.disabled = true;
    const exportPDFBtn = document.getElementById('exportPDFBtn');
    if (exportPDFBtn) exportPDFBtn.disabled = true;
    
    // 5. Ocultar rango personalizado
    const customDateRange = document.getElementById('customDateRange');
    if (customDateRange) customDateRange.style.display = 'none';
    
    // 6. Revalidar
    validateRequiredFilters();
    
    console.log('Vista previa y filtros limpiados (tipo de reporte mantenido)');
}

// === FUNCIÓN ADICIONAL: Verificar datos antes de generar vista previa ===
function verifyDataBeforePreview() {
    console.log('Verificando datos antes de generar vista previa...');

    const dataChecks = {
        reports: Object.keys(currentData.reports || {}).length,
        users: Object.keys(currentData.users || {}).length,
        companies: Object.keys(currentData.companies || {}).length,
        assignments: Object.keys(currentData.assignments || {}).length,
        supports: Object.keys(currentData.supports || {}).length,
        modules: Object.keys(currentData.modules || {}).length
    };

    console.log('Estado de datos:', dataChecks);
    
    // Verificar si hay reportes aprobados
    const approvedReports = Object.values(currentData.reports || {})
        .filter(r => r.status === 'Aprobado');
    
    console.log('Reportes aprobados encontrados:', approvedReports.length);
    
    if (approvedReports.length === 0) {
        console.warn('No hay reportes aprobados disponibles');
        return false;
    }
    
    return true;
}

/**
 * Generar vista previa con datos reales y tabla editable
 */
async function generateReportPreview() {
    console.log('Generando vista previa para:', currentReportType);
    
    const report = ARVIC_REPORTS[currentReportType];
    const previewPanel = document.getElementById('reportPreviewPanel');
    
    if (!previewPanel || !report) {
        console.error('Panel de vista previa o configuración no encontrada');
        return;
    }
    
    try {

        // 🆕 VERIFICACIÓN: Asegurar que los datos están cargados
        if (!verifyDataBeforePreview()) {
            console.log('Recargando datos debido a verificación fallida...');
            
            // Forzar recarga de datos
            await loadCurrentData(true);
            
            // Verificar nuevamente
            if (!verifyDataBeforePreview()) {
                window.NotificationUtils.error('No hay reportes aprobados disponibles para generar la vista previa');
                return;
            }
        }

        // 1. Obtener datos según filtros
        const rawData = getReportDataByType(currentReportType);
        
        const isEmptyRaw = !rawData || (
            Array.isArray(rawData)
                ? rawData.length === 0
                : ((rawData.soportes?.length || 0) + (rawData.proyectos?.length || 0) === 0)
        );
        if (isEmptyRaw) {
            showEmptyPreview(previewPanel, report);
            const generateBtn = document.getElementById('generateBtn');
            if (generateBtn) generateBtn.disabled = true;
            const exportPDFBtn = document.getElementById('exportPDFBtn');
            if (exportPDFBtn) exportPDFBtn.disabled = true;
            return;
        }
        
        // 2. Procesar datos según estructura del reporte
        currentReportData = processDataForReport(rawData, currentReportType);
        
        // 3. Inicializar datos editables
        initializeEditableData();
        
        // 4. Generar tabla editable
        generateEditableTable(previewPanel, report);
        
        // 5. Mostrar panel y habilitar generación
        previewPanel.style.display = 'block';
        previewPanel.scrollIntoView({ behavior: 'smooth' });
        
        const generateBtn = document.getElementById('generateBtn');
        if (generateBtn) {
            generateBtn.disabled = false;
        }
        const exportPDFBtn = document.getElementById('exportPDFBtn');
        if (exportPDFBtn) {
            exportPDFBtn.disabled = false;
        }
        
        const previewCount = Array.isArray(currentReportData)
            ? currentReportData.length
            : ((currentReportData?.soportes?.length || 0) + (currentReportData?.proyectos?.length || 0));
        window.NotificationUtils.success(`Vista previa generada: ${previewCount} registros`);
        
    } catch (error) {
        console.error('Error generando vista previa:', error);
        window.NotificationUtils.error('Error al generar vista previa: ' + error.message);
    }
}

function getReportWorkDateObj(report) {
    const raw = report?.date || report?.reportDate || report?.createdAt;
    if (!raw) return new Date(NaN);
    const iso = String(raw).split('T')[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
        const [y, m, d] = iso.split('-').map(Number);
        return new Date(y, m - 1, d, 12, 0, 0, 0);
    }
    return new Date(raw);
}

/**
 * Obtener datos según el tipo de reporte y filtros aplicados - CON DIAGNÓSTICO
 */
function getReportDataByType(reportType) {
    console.log('getReportDataByType - Tipo de reporte solicitado:', reportType);
    
    // Obtener reportes aprobados
    const allReports = Object.values(currentData.reports || {});
    console.log('Total de reportes en sistema:', allReports.length);

    let approvedReports = allReports.filter(r => r.status === 'Aprobado');
    console.log('Reportes aprobados antes de filtro tiempo:', approvedReports.length);

    // Mostrar algunos reportes de ejemplo
    if (approvedReports.length > 0) {
        console.log('Ejemplo de reporte aprobado:', {
            id: approvedReports[0].id,
            userId: approvedReports[0].userId,
            assignmentId: approvedReports[0].assignmentId,
            createdAt: approvedReports[0].createdAt,
            hours: approvedReports[0].hours,
            status: approvedReports[0].status
        });
    }
    
    // Verificar filtro de tiempo ANTES de aplicarlo
    const timeFilter = document.getElementById('timeFilter');
    console.log('Filtro de tiempo actual:', timeFilter ? timeFilter.value : 'NO ENCONTRADO');
    
    if (reportType === 'remanente') {
    const monthKey = document.getElementById('monthFilter')?.value;
    if (monthKey) {
        const [year, month] = monthKey.split('-').map(Number);
        const monthStart = new Date(year, month - 1, 1);
        const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
        
        approvedReports = approvedReports.filter(report => {
            const reportDate = getReportWorkDateObj(report);
            const reportYear = reportDate.getFullYear();
            const reportMonth = reportDate.getMonth();
            const targetYear = monthStart.getFullYear();
            const targetMonth = monthStart.getMonth();
            
            return reportYear === targetYear && reportMonth === targetMonth;
        });
        
        console.log(`Reportes filtrados por mes ${monthKey}:`, approvedReports.length);
    }
} else {
    // Aplicar filtro de tiempo normal para otros tipos de reporte
    approvedReports = applyTimeFilter(approvedReports);
}
console.log('Reportes aprobados DESPUÉS de filtro tiempo:', approvedReports.length);

    // Si no hay reportes después del filtro de tiempo, es probable que sea el problema
    if (approvedReports.length === 0) {
        console.error('NO HAY REPORTES DESPUÉS DEL FILTRO DE TIEMPO');
        console.log('Esto indica que todos los reportes son más antiguos que el periodo seleccionado');
        console.log('Cambie el filtro de tiempo a "Todas las fechas" o "Personalizado"');
        return [];
    }
    
    // Verificar datos de asignaciones
    console.log('Datos de asignaciones disponibles:');
    console.log('   - Asignaciones normales:', Object.keys(currentData.assignments || {}).length);
    console.log('   - Asignaciones de proyecto:', Object.keys(currentData.projectAssignments || {}).length);
    
    switch (reportType) {
        case 'pago-consultor-general':
            console.log('Procesando pago-consultor-general...');
            const resultSoporte = getSoporteData(approvedReports, 'all', 'all');
            console.log('Resultado getSoporteData:', resultSoporte.length);
            return resultSoporte;
            
        case 'pago-consultor-especifico':
            console.log('👤 Procesando pago-consultor-especifico...');
            const consultantId = document.getElementById('consultantFilter')?.value;
            const supportId = document.getElementById('supportFilter')?.value || 'all';
            console.log('🎯 Filtros aplicados:', { consultantId, supportId });
            const resultConsultor = getSoporteData(approvedReports, consultantId, supportId);
            console.log('📊 Resultado getSoporteData específico:', resultConsultor.length);
            return resultConsultor;
            
        case 'cliente-soporte':
            console.log('🏢 Procesando cliente-soporte...');
            const clientId = document.getElementById('clientFilter')?.value;
            const clientSupportId = document.getElementById('supportFilter')?.value || 'all';
            console.log('🎯 Filtros aplicados:', { clientId, clientSupportId });
            const resultCliente = getClientSoporteData(approvedReports, clientId, clientSupportId);
            console.log('📊 Resultado getClientSoporteData:', resultCliente.length);
            return resultCliente;
            
        case 'proyecto-general':
            console.log('📋 Procesando proyecto-general...');
            const projectId = document.getElementById('projectFilter')?.value || 'all';
            console.log('🎯 Filtros aplicados:', { projectId });
            const resultProyecto = getProyectoData(approvedReports, 'all', projectId);
            console.log('📊 Resultado getProyectoData:', resultProyecto.length);
            return resultProyecto;
            
        case 'proyecto-cliente':
            console.log('🏢 Procesando proyecto-cliente...');
            const proyectoClientId = document.getElementById('clientFilter')?.value;
            const proyectoProjectId = document.getElementById('projectFilter')?.value || 'all';
            console.log('🎯 Filtros aplicados:', { proyectoClientId, proyectoProjectId });
            const resultProyectoCliente = getClientProyectoData(approvedReports, proyectoClientId, proyectoProjectId);
            console.log('📊 Resultado getClientProyectoData:', resultProyectoCliente.length);
            return resultProyectoCliente;
            
        case 'proyecto-consultor':
            console.log('👤 Procesando proyecto-consultor...');
            const proyectoConsultorId = document.getElementById('consultantFilter')?.value;
            const proyectoConsultorProjectId = document.getElementById('projectFilter')?.value || 'all';
            console.log('🎯 Filtros aplicados:', { proyectoConsultorId, proyectoConsultorProjectId });
            const resultProyectoConsultor = getConsultantProyectoData(approvedReports, proyectoConsultorId, proyectoConsultorProjectId);
            console.log('📊 Resultado getConsultantProyectoData:', resultProyectoConsultor.length);
            return resultProyectoConsultor;
            
        case 'remanente':
            console.log('📊 Procesando remanente...');
            const remanenteClientId = document.getElementById('clientFilter')?.value;
            const specificSupportId = document.getElementById('supportTypeFilter')?.value;
            const monthKey = document.getElementById('monthFilter')?.value;
            const projectSelection = document.getElementById('projectFilter')?.value;
            
            if (!remanenteClientId || !specificSupportId || !monthKey) {
                console.error('❌ Faltan filtros requeridos para remanente');
                return [];
            }
            
            console.log('📊 Generando remanente con proyectos:', {
                cliente: remanenteClientId,
                soporte: specificSupportId,
                mes: monthKey,
                proyectos: projectSelection
            });
            const resultRemanente = getRemanenteDataWithProjects(approvedReports, remanenteClientId, specificSupportId, monthKey, projectSelection);
            console.log('📊 Resultado getRemanenteDataWithProjects:', resultRemanente);
            return resultRemanente;
            
        default:
            console.error('❌ Tipo de reporte no reconocido:', reportType);
            return [];
    }
}

/**
 * Aplicar filtro de tiempo a los reportes
 */
function resolveQuickPeriodBounds(periodKey, customStartStr = '', customEndStr = '') {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const toYMD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    switch (periodKey) {
        case 'q1': {
            const start = new Date(y, m, 1, 0, 0, 0, 0);
            const end = new Date(y, m, 15, 23, 59, 59, 999);
            return { start, end, startISO: toYMD(start), endISO: toYMD(end), label: `1ª Quincena (${toYMD(start)} al ${toYMD(end)})` };
        }
        case 'q2': {
            const start = new Date(y, m, 16, 0, 0, 0, 0);
            const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
            return { start, end, startISO: toYMD(start), endISO: toYMD(end), label: `2ª Quincena (${toYMD(start)} al ${toYMD(end)})` };
        }
        case 'current-month': {
            const start = new Date(y, m, 1, 0, 0, 0, 0);
            const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
            return { start, end, startISO: toYMD(start), endISO: toYMD(end), label: `Mes Actual (${toYMD(start)} al ${toYMD(end)})` };
        }
        case 'prev-month': {
            const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
            const end = new Date(y, m, 0, 23, 59, 59, 999);
            return { start, end, startISO: toYMD(start), endISO: toYMD(end), label: `Mes Anterior (${toYMD(start)} al ${toYMD(end)})` };
        }
        case 'week': {
            const start = new Date(y, m, now.getDate() - 7, 0, 0, 0, 0);
            const end = new Date(y, m, now.getDate(), 23, 59, 59, 999);
            return { start, end, startISO: toYMD(start), endISO: toYMD(end), label: 'Últimos 7 días' };
        }
        case 'month': {
            const start = new Date(y, m, now.getDate() - 30, 0, 0, 0, 0);
            const end = new Date(y, m, now.getDate(), 23, 59, 59, 999);
            return { start, end, startISO: toYMD(start), endISO: toYMD(end), label: 'Últimos 30 días' };
        }
        case 'custom': {
            if (customStartStr && customEndStr) {
                const [sy, sm, sd] = customStartStr.split('-').map(Number);
                const [ey, em, ed] = customEndStr.split('-').map(Number);
                const start = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
                const end = new Date(ey, em - 1, ed, 23, 59, 59, 999);
                return { start, end, startISO: customStartStr, endISO: customEndStr, label: `${customStartStr} al ${customEndStr}` };
            }
            return null;
        }
        default:
            return null;
    }
}

function applyTimeFilter(reports) {
    const timeFilter = getReportFilterEl('timeFilter');
    if (!timeFilter) return reports;
    
    if (!timeFilter.value) {
        timeFilter.value = 'all';
    }
    
    const timeValue = timeFilter.value;
    if (timeValue === 'all') return reports;

    const bounds = resolveQuickPeriodBounds(
        timeValue,
        getReportFilterEl('startDate')?.value || '',
        getReportFilterEl('endDate')?.value || ''
    );
    if (!bounds) return reports;

    return reports.filter(r => {
        const reportDate = getReportWorkDateObj(r);
        return reportDate >= bounds.start && reportDate <= bounds.end;
    });
}

/**
 * Obtener datos de reportes de soporte
 */
function getSoporteData(reports, consultantId, supportId) {
    const soporteData = [];
    
    reports.forEach(report => {
        // Filtrar por consultor si especificado
        if (consultantId !== 'all' && report.userId !== consultantId) return;
        
        const user = currentData.users[report.userId];
        if (!user) return;
        
        // 1️⃣ Buscar asignación (puede ser soporte normal o tarea)
        let assignment = null;
        let assignmentType = null;
        
        if (report.assignmentId) {
            // Primero buscar en asignaciones normales
            assignment = currentData.assignments[report.assignmentId];
            if (assignment) {
                assignmentType = 'support';
            } else {
                // Si no está, buscar en tareas (desde caché ya cargada; PortalDB.getTaskAssignments es async)
                const taskAssignments = currentData.taskAssignments || window.PortalDB?.cache?.taskAssignments || {};
                assignment = taskAssignments[report.assignmentId];
                if (assignment) {
                    assignmentType = 'task';
                }
            }
        } else {
            // Fallback: buscar asignación activa del usuario
            assignment = Object.values(currentData.assignments || {}).find(a => 
                a.userId === report.userId && a.isActive && a.supportId
            );
            if (assignment) {
                assignmentType = 'support';
            }
        }
        
        if (!assignment) return;
        
        // 2️⃣ Obtener el soporte correcto según el tipo
        let supportIdToCheck = null;
        if (assignmentType === 'support') {
            supportIdToCheck = assignment.supportId;
        } else if (assignmentType === 'task') {
            supportIdToCheck = assignment.linkedSupportId;
        }
        
        if (!supportIdToCheck) return;
        
        // Filtrar por soporte si especificado
        if (supportId !== 'all' && supportIdToCheck !== supportId) return;
        
        // 3️⃣ Agregar assignmentType al reporte
        const reportWithType = {
            ...report,
            assignmentType: assignmentType
        };
        
        // 4️⃣ Usar generarLineaReporteMejorada
        const linea = generarLineaReporteMejorada(reportWithType, 'pago-consultor');
        
        if (!linea) {
            console.warn('No se pudo generar línea para reporte:', report.id);
            return;
        }
        
        const company = currentData.companies[assignment.companyId];
        const support = currentData.supports[supportIdToCheck];
        
        soporteData.push({
            reportId: report.id,
            idEmpresa: assignment.companyId,
            empresa: company?.name || assignment.companyId,
            consultor: linea.consultorNombre,
            soporte: support?.name || 'Sin soporte',
            origen: linea.origen,                    // ✅ NUEVO
            detalle: linea.detalle,                  // ✅ NUEVO
            modulo: linea.moduloNombre,
            tiempo: linea.horas,
            tarifaModulo: linea.tarifa,
            total: linea.total,
            originalTime: linea.horas
        });
    });
    
    return soporteData;
}

/**
 * Obtener datos de soporte para cliente específico
 */
function getClientSoporteData(reports, clientId, supportId) {
    const clientData = [];
    
    reports.forEach(report => {
        // Buscar asignación (soporte o tarea)
        let assignment = null;
        let assignmentType = null;
        
        if (report.assignmentId) {
            // Buscar en asignaciones normales
            assignment = currentData.assignments[report.assignmentId];
            if (assignment) {
                assignmentType = 'support';
            } else {
                // Buscar en tareas (desde caché ya cargada)
                const taskAssignments = currentData.taskAssignments || window.PortalDB?.cache?.taskAssignments || {};
                assignment = taskAssignments[report.assignmentId];
                if (assignment) {
                    assignmentType = 'task';
                }
            }
        } else {
            assignment = Object.values(currentData.assignments || {}).find(a => 
                a.userId === report.userId && a.isActive && a.supportId
            );
            if (assignment) {
                assignmentType = 'support';
            }
        }
        
        if (!assignment || assignment.companyId !== clientId) return;
        
        // Obtener supportId según el tipo
        const supportIdToCheck = assignmentType === 'task' ? 
            assignment.linkedSupportId : assignment.supportId;
        
        if (!supportIdToCheck) return;
        
        // Filtrar por soporte si especificado
        if (supportId !== 'all' && supportIdToCheck !== supportId) return;
        
        // Agregar assignmentType y usar generarLineaReporteMejorada
        const reportWithType = {
            ...report,
            assignmentType: assignmentType
        };
        
        const linea = generarLineaReporteMejorada(reportWithType, 'cliente-soporte');
        
        if (!linea) return;
        
        const support = currentData.supports[supportIdToCheck];
        
        clientData.push({
            reportId: report.id,
            soporte: support?.name || 'Sin soporte',
            origen: linea.origen,                    // ✅ NUEVO
            detalle: linea.detalle,                  // ✅ NUEVO
            modulo: linea.moduloNombre,
            tiempo: linea.horas,
            tarifaModulo: linea.tarifa,
            total: linea.total,
            originalTime: linea.horas
        });
    });
    
    return clientData;
}

/**
 * Calcular distribución de semanas según días del mes (según documentación oficial)
 */
function calculateMonthWeekDistribution(year, month) {
    const daysInMonth = new Date(year, month, 0).getDate();
    
    console.log(`📅 Calculando distribución para ${year}-${month}: ${daysInMonth} días`);
    
    let weekStructure;
    
    switch (daysInMonth) {
        case 28:
            weekStructure = {
                totalWeeks: 4,
                distribution: [7, 7, 7, 7], // 4 semanas exactas
                description: '4 semanas exactas (7 días cada una)'
            };
            break;
        case 29:
            weekStructure = {
                totalWeeks: 5,
                distribution: [7, 7, 7, 7, 1], // 4 semanas completas + 1 día
                description: '4 semanas completas + 1 día en quinta semana'
            };
            break;
        case 30:
            weekStructure = {
                totalWeeks: 5,
                distribution: [7, 7, 7, 7, 2], // 4 semanas completas + 2 días
                description: '4 semanas completas + 2 días en quinta semana'
            };
            break;
        case 31:
            weekStructure = {
                totalWeeks: 5,
                distribution: [7, 7, 7, 7, 3], // 4 semanas completas + 3 días
                description: '4 semanas completas + 3 días en quinta semana'
            };
            break;
        default:
            // Fallback para casos excepcionales
            weekStructure = {
                totalWeeks: 4,
                distribution: [7, 7, 7, 7],
                description: 'Distribución por defecto (4 semanas)'
            };
    }
    
    console.log(`✅ ${weekStructure.description}`);
    return weekStructure;
}

/**
 * Determinar a qué semana pertenece un día específico del mes
 */
function getDayWeekNumber(day, weekDistribution) {
    let currentDay = 1;
    
    for (let week = 0; week < weekDistribution.length; week++) {
        const weekDays = weekDistribution[week];
        
        if (day >= currentDay && day < currentDay + weekDays) {
            return week + 1; // Retornar 1-based (semana 1, 2, 3, etc.)
        }
        
        currentDay += weekDays;
    }
    
    // Fallback: si algo sale mal, asignar a última semana
    return weekDistribution.length;
}


/**
 * Obtener datos para reporte remanente (estructura especial por semanas) - VERSIÓN CORREGIDA
 */
function getRemanenteData(reports, clientId, specificSupportId, monthKey) {
    console.log('📊 Generando reporte remanente con soporte específico');
    
    const [year, month] = monthKey.split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
    
    // ✅ Calcular distribución correcta de semanas
    const weekStructure = calculateMonthWeekDistribution(year, month);
    console.log(`📅 Estructura del mes: ${weekStructure.totalWeeks} semanas`);
    
    // Filtrar reportes del mes y cliente específicos
    const monthReports = reports.filter(report => {
        const reportDate = getReportWorkDateObj(report);
        
        // Verificar rango de fechas primero
        if (!(reportDate >= monthStart && reportDate <= monthEnd)) {
            return false;
        }
        
        // ✅ CORREGIDO: Buscar en AMBOS tipos de asignaciones
        let assignment = null;
        let assignmentType = null;
        
        if (report.assignmentId) {
            // Verificar si es una tarea
            if (report.assignmentId.startsWith('task_') || report.assignmentType === 'task') {
                const taskAssignments = currentData.taskAssignments || window.PortalDB?.cache?.taskAssignments || {};
                assignment = taskAssignments[report.assignmentId];
                assignmentType = 'task';
            } 
            // Si no, buscar en asignaciones normales
            else {
                assignment = currentData.assignments[report.assignmentId];
                assignmentType = 'support';
            }
        } 
        // Si no tiene assignmentId, buscar asignación activa del usuario
        else {
            assignment = Object.values(currentData.assignments || {}).find(a => 
                a.userId === report.userId && a.isActive
            );
            assignmentType = 'support';
        }
        
        if (!assignment) {
            console.log('⚠️ Reporte sin asignación válida:', report.id);
            return false;
        }
        
        // Verificar cliente
        if (assignment.companyId !== clientId) {
            return false;
        }
        
        // ✅ CORREGIDO: Obtener supportId según el tipo de asignación
        const supportIdToCheck = assignmentType === 'task' 
            ? assignment.linkedSupportId 
            : assignment.supportId;
        
        // Verificar soporte específico
        if (supportIdToCheck !== specificSupportId) {
            return false;
        }
        
        return true;
    });
    
    console.log(`📋 ${monthReports.length} reportes encontrados para el soporte específico`);

    // Agrupar por módulo y distribuir por semanas dinámicamente
    const moduleData = {};
    
    monthReports.forEach(report => {
        // ✅ CORREGIDO: Obtener asignación correcta según tipo
        let assignment = null;
        
        if (report.assignmentId?.startsWith('task_') || report.assignmentType === 'task') {
            const taskAssignments = currentData.taskAssignments || window.PortalDB?.cache?.taskAssignments || {};
            assignment = taskAssignments[report.assignmentId];
        } else if (report.assignmentId) {
            assignment = currentData.assignments[report.assignmentId];
        } else {
            assignment = Object.values(currentData.assignments || {}).find(a => 
                a.userId === report.userId && a.isActive
            );
        }
        
        if (!assignment) {
            console.warn('⚠️ No se encontró asignación para reporte:', report.id);
            return;
        }
        
        const user = currentData.users[report.userId];
        let consultantDisplayName = '';
        if (user) {
            const parts = user.name.trim().split(/\s+/);
            consultantDisplayName = parts.length >= 2 ? `${parts[0]} ${parts[1]}` : parts[0];
        }
        const module = currentData.modules[assignment.moduleId];
        const moduleAcronym = module ? window.convertModuleToAcronym(module.name) : 'N/A';
        
        let displayLabel = '';
        if (module && module.name && module.name !== 'N/A') {
            displayLabel = consultantDisplayName ? `${moduleAcronym} (${consultantDisplayName})` : moduleAcronym;
        } else {
            displayLabel = user ? user.name : 'Consultor';
        }
        
        const groupKey = `${assignment.moduleId || 'nomodule'}_${report.userId}`;
        const defaultTariff = assignment ? (parseFloat(assignment.tarifaCliente) || 850) : 850;
        
        // ✅ Inicializar estructura dinámica de semanas
        if (!moduleData[groupKey]) {
            moduleData[groupKey] = {
                modulo: displayLabel,
                totalHoras: 0,
                monthStructure: weekStructure,
                type: 'soporte'  // Marcar como soporte
            };
            
            // Crear semanas dinámicamente
            for (let i = 1; i <= weekStructure.totalWeeks; i++) {
                moduleData[groupKey][`semana${i}`] = {
                    tiempo: 0,
                    tarifa: defaultTariff,
                    total: 0
                };
            }
        }
        
        // ✅ Calcular semana correcta según la fecha real de trabajo
        const reportDay = getReportWorkDateObj(report).getDate();
        const correctWeekNum = getDayWeekNumber(reportDay, weekStructure.distribution);
        const semanaKey = `semana${correctWeekNum}`;
        
        console.log(`📅 Reporte ${report.id} - Día ${reportDay} → ${semanaKey}`);
        
        const hours = parseFloat(report.hours || 0);
        
        if (moduleData[groupKey][semanaKey]) {
            moduleData[groupKey][semanaKey].tiempo += hours;
            moduleData[groupKey][semanaKey].total = 
                moduleData[groupKey][semanaKey].tiempo * moduleData[groupKey][semanaKey].tarifa;
            moduleData[groupKey].totalHoras += hours;
        }
    });
    
    console.log(`✅ Datos procesados para ${Object.keys(moduleData).length} módulos`);
    return Object.values(moduleData);
}

/**
 * Obtener datos para reporte remanente CON PROYECTOS
 */
function getRemanenteDataWithProjects(reports, clientId, specificSupportId, monthKey, projectSelection) {
    console.log('📊 Generando reporte remanente con proyectos incluidos');
    
    // 1. Obtener datos de soportes (función existente)
    const soporteData = getRemanenteData(reports, clientId, specificSupportId, monthKey);
    
    // 2. Obtener datos de proyectos si se seleccionaron
    let projectData = [];
    if (projectSelection && projectSelection !== 'ninguno') {
        projectData = getRemanenteProjectData(reports, clientId, monthKey, projectSelection);
    }
    
    // 3. Combinar ambos datasets
    const combinedData = {
        soportes: soporteData,
        proyectos: projectData,
        hasProjects: projectData.length > 0,
        projectSelection: projectSelection
    };
    
    console.log('✅ Datos remanente combinados:', {
        soportes: soporteData.length,
        proyectos: projectData.length,
        selección: projectSelection
    });
    
    return combinedData;
}

/**
 * Obtener datos de proyectos para reporte remanente
 */
function getRemanenteProjectData(reports, clientId, monthKey, projectSelection) {
    console.log('📋 DIAGNÓSTICO - Obteniendo datos de proyectos para remanente');
    console.log('📊 Parámetros recibidos:', {
        reportsTotal: reports.length,
        clientId: clientId,
        monthKey: monthKey,
        projectSelection: projectSelection
    });
    
    // Verificar si existen project assignments
    console.log('📋 Total projectAssignments en sistema:', Object.keys(currentData.projectAssignments || {}).length);
    console.log('📋 Muestra projectAssignments:', Object.values(currentData.projectAssignments || {}).slice(0, 3));
    
    const [year, month] = monthKey.split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
    
    console.log('📅 Rango de fechas:', { monthStart, monthEnd });

    // DIAGNÓSTICO: Examinar todos los reportes
    console.log('🔍 DIAGNÓSTICO REPORTES:');
    console.log('📊 Total reportes para análisis:', reports.length);
    
    // Mostrar algunos reportes de ejemplo
    reports.slice(0, 3).forEach((report, index) => {
        console.log(`📋 Reporte ${index + 1}:`, {
            id: report.id,
            userId: report.userId,
            assignmentId: report.assignmentId,
            createdAt: report.createdAt,
            status: report.status,
            hours: report.hours
        });
    });
    
    // Verificar assignmentIds en reportes vs projectAssignments
    const reportAssignmentIds = new Set(reports.map(r => r.assignmentId).filter(id => id));
    const projectAssignmentIds = new Set(Object.keys(currentData.projectAssignments || {}));
    
    console.log('🔗 AssignmentIds en reportes:', Array.from(reportAssignmentIds).slice(0, 5));
    console.log('🔗 AssignmentIds en projectAssignments:', Array.from(projectAssignmentIds).slice(0, 5));
    console.log('🔗 Intersección:', Array.from(reportAssignmentIds).filter(id => projectAssignmentIds.has(id)));
    
// Filtrar reportes de proyectos del mes y cliente
    const projectReports = [];
    
    reports.forEach(report => {
        const reportDate = getReportWorkDateObj(report);
        
        console.log('🔍 Examinando reporte:', {
            id: report.id,
            assignmentId: report.assignmentId,
            date: reportDate,
            inDateRange: reportDate >= monthStart && reportDate <= monthEnd
        });
        
        // Verificar rango de fechas
        if (!(reportDate >= monthStart && reportDate <= monthEnd)) {
            console.log('❌ Reporte fuera del rango de fechas');
            return;
        }
        
        // Buscar asignación de proyecto
        const projectAssignment = currentData.projectAssignments?.[report.assignmentId];
        
        console.log('🔍 ProjectAssignment encontrado:', projectAssignment);
        
        if (!projectAssignment) {
            console.log('❌ No es reporte de proyecto');
            return;
        }
        
        if (projectAssignment.companyId !== clientId) {
            console.log('❌ Proyecto de otro cliente');
            return;
        }
        
        // Filtrar por proyecto específico si se seleccionó uno
        if (projectSelection !== 'todos' && projectAssignment.projectId !== projectSelection) {
            console.log('❌ Proyecto no seleccionado');
            return;
        }
        
        console.log('✅ Reporte de proyecto válido agregado');
        projectReports.push(report);
    });
    
    console.log(`📋 ${projectReports.length} reportes de proyecto encontrados después del filtrado`);
    
    // Agrupar por proyecto y módulo
    const projectData = {};
    
    projectReports.forEach(report => {
        const projectAssignment = currentData.projectAssignments?.[report.assignmentId];
        const project = currentData.projects?.[projectAssignment?.projectId];
        const module = currentData.modules?.[projectAssignment?.moduleId];
        
        if (!project || !module) return;
        
        const projectKey = project.projectId;
        const moduleKey = module.moduleId;
        
        // Inicializar proyecto si no existe
        if (!projectData[projectKey]) {
            projectData[projectKey] = {
                projectName: project.name,
                modules: {}
            };
        }
        
        // Inicializar módulo si no existe
        if (!projectData[projectKey].modules[moduleKey]) {
            projectData[projectKey].modules[moduleKey] = {
                moduleName: module.name,
                totalHours: 0,
                tarifa: projectAssignment.tarifaCliente || module.tariff || 650,
                total: 0
            };
        }
        
        // Acumular horas
        const hours = parseFloat(report.hours || 0);
        projectData[projectKey].modules[moduleKey].totalHours += hours;
        projectData[projectKey].modules[moduleKey].total = 
            projectData[projectKey].modules[moduleKey].totalHours * 
            projectData[projectKey].modules[moduleKey].tarifa;
    });
    
    console.log(`✅ ${Object.keys(projectData).length} proyectos procesados`);
    
    // ✅ APLANAR LA ESTRUCTURA: Convertir objeto anidado a array plano
    const flatData = [];
    
    Object.values(projectData).forEach(project => {
        Object.values(project.modules).forEach(module => {
            flatData.push({
                projectName: project.projectName,
                moduleName: module.moduleName,
                totalHours: module.totalHours,
                tarifa: module.tarifa,
                total: module.total,
                type: 'project'  // ✅ Marcar como proyecto
            });
        });
    });
    
    console.log(`✅ ${flatData.length} módulos de proyecto en array plano`);
    return flatData;  // ✅ RETORNAR ARRAY PLANO
}

/**
 * Obtener datos de proyecto
 */
function getProyectoData(reports, consultantId, projectId) {
    const proyectoData = [];
    
    reports.forEach(report => {
        // Filtrar por consultor si especificado
        if (consultantId !== 'all' && report.userId !== consultantId) return;
        
        const user = currentData.users[report.userId];
        if (!user) return;
        
        // Buscar asignación de proyecto
        let projectAssignment = null;
        if (report.assignmentId) {
            projectAssignment = (currentData.projectAssignments || {})[report.assignmentId];
        }
        
        if (!projectAssignment) return;
        
        // Filtrar por proyecto si especificado
        if (projectId !== 'all' && projectAssignment.projectId !== projectId) return;
        
        // ✅ NUEVO: Agregar assignmentType al reporte
        const reportWithType = {
            ...report,
            assignmentType: 'project'
        };
        
        // ✅ NUEVO: Usar generarLineaReporteMejorada
        const linea = generarLineaReporteMejorada(reportWithType, 'pago-consultor');
        
        if (!linea) {
            console.warn('⚠️ No se pudo generar línea para reporte:', report.id);
            return;
        }
        
        const company = currentData.companies[projectAssignment.companyId];
        
        proyectoData.push({
            reportId: report.id,
            idEmpresa: projectAssignment.companyId,
            empresa: company?.name || projectAssignment.companyId,
            consultor: linea.consultorNombre,
            origen: linea.origen,                    // ✅ NUEVO
            detalle: linea.detalle,                  // ✅ NUEVO
            modulo: linea.moduloNombre,
            tiempo: linea.horas,
            tarifaModulo: linea.tarifa,              // ✅ Ahora del tarifario
            total: linea.total,                      // ✅ Ahora calculado
            originalTime: linea.horas
        });
    });
    
    return proyectoData;
}

/**
 * Funciones adicionales para proyecto-cliente y proyecto-consultor
 */
function getClientProyectoData(reports, clientId, projectId) {
    const clientData = [];
    
    reports.forEach(report => {
        let projectAssignment = (currentData.projectAssignments || {})[report.assignmentId];
        
        if (!projectAssignment || projectAssignment.companyId !== clientId) return;
        if (projectId !== 'all' && projectAssignment.projectId !== projectId) return;
        
        // Agregar assignmentType
        const reportWithType = {
            ...report,
            assignmentType: 'project'
        };
        
        const linea = generarLineaReporteMejorada(reportWithType, 'cliente-proyecto');
        
        if (!linea) return;
        
        clientData.push({
            reportId: report.id,
            origen: linea.origen,                    // ✅ NUEVO
            detalle: linea.detalle,                  // ✅ NUEVO
            modulo: linea.moduloNombre,
            tiempo: linea.horas,
            tarifaModulo: linea.tarifa,
            total: linea.total,
            originalTime: linea.horas
        });
    });
    
    return clientData;
}

function getConsultantProyectoData(reports, consultantId, projectId) {
    const consultantData = [];
    
    reports.forEach(report => {
        if (report.userId !== consultantId) return;
        
        let projectAssignment = (currentData.projectAssignments || {})[report.assignmentId];
        if (!projectAssignment) return;
        if (projectId !== 'all' && projectAssignment.projectId !== projectId) return;
        
        // Agregar assignmentType
        const reportWithType = {
            ...report,
            assignmentType: 'project'
        };
        
        const linea = generarLineaReporteMejorada(reportWithType, 'proyecto-consultor');
        
        if (!linea) return;
        
        const company = currentData.companies[projectAssignment.companyId];
        
        consultantData.push({
            reportId: report.id,
            idEmpresa: projectAssignment.companyId,
            empresa: company?.name || projectAssignment.companyId,
            consultor: linea.consultorNombre,
            origen: linea.origen,                    // ✅ NUEVO
            detalle: linea.detalle,                  // ✅ NUEVO
            modulo: linea.moduloNombre,
            tiempo: linea.horas,
            tarifaModulo: linea.tarifa,
            total: linea.total,
            originalTime: linea.horas
        });
    });
    
    return consultantData;
}

/**
 * Procesar datos según estructura específica del reporte
 */
function processDataForReport(rawData, reportType) {
    console.log('🔧 Procesando datos para', reportType);
    
    // Manejar caso especial del reporte remanente con proyectos
    if (reportType === 'remanente') {
        if (!rawData || (!rawData.soportes && !rawData.proyectos)) {
            console.log('❌ No hay datos válidos para remanente');
            return [];
        }
        
        console.log(`📊 Datos remanente:`, {
            soportes: rawData.soportes?.length || 0,
            proyectos: rawData.proyectos?.length || 0  // ✅ Ahora es array
        });
        
        // Los datos ya vienen procesados correctamente de getRemanenteDataWithProjects
        return rawData;
    }
    
    // Para otros tipos de reporte, manejar como array
    if (Array.isArray(rawData)) {
        console.log('🔧 Procesando', rawData.length, 'registros para', reportType);
        return rawData;
    }
    
    console.log('⚠️ Tipo de datos no reconocido para', reportType);
    return rawData;
}

/**
 * Inicializar datos editables desde los datos procesados
 */
function initializeEditableData() {
    console.log('📝 Inicializando datos editables para:', currentReportType);
    
    editablePreviewData = {};
    window.editablePreviewData = editablePreviewData;
    
    // Manejar caso especial del reporte remanente con proyectos
    if (currentReportType === 'remanente') {
        if (!currentReportData || (!currentReportData.soportes && !currentReportData.proyectos)) {
            console.log('❌ No hay datos para inicializar en remanente');
            return;
        }
        
        let index = 0;
        
        // 1. Inicializar datos de soportes
        if (currentReportData.soportes && Array.isArray(currentReportData.soportes)) {
            currentReportData.soportes.forEach((soporte) => {
                editablePreviewData[index] = {
                    type: 'soporte',
                    ...soporte,
                    originalData: { ...soporte }
                };
                index++;
            });
        }
        
// 2. Inicializar datos de proyectos
if (currentReportData.proyectos) {
    console.log('🔧 Procesando proyectos para edición:', currentReportData.proyectos);
    
    if (Array.isArray(currentReportData.proyectos)) {
        // Si es array (versión nueva)
        currentReportData.proyectos.forEach((proyecto) => {
            editablePreviewData[index] = {
                type: 'project',
                projectName: proyecto.projectName,
                moduleName: proyecto.moduleName,
                totalHours: proyecto.totalHours,
                editedTime: proyecto.totalHours,
                editedTariff: proyecto.tarifaModulo || proyecto.tarifa,
                editedTotal: proyecto.total,
                originalData: { ...proyecto }
            };
            index++;
        });
    } else if (typeof currentReportData.proyectos === 'object') {
        // Si es objeto (versión actual)
        Object.entries(currentReportData.proyectos).forEach(([projectId, projectInfo]) => {
            Object.entries(projectInfo.modules).forEach(([moduleId, moduleData]) => {
                editablePreviewData[index] = {
                    type: 'project',
                    projectName: projectInfo.projectName,
                    moduleName: moduleData.moduleName,
                    totalHours: moduleData.totalHours,
                    editedTime: moduleData.totalHours,
                   editedTariff: moduleData.tarifaModulo || moduleData.tarifa,
                    editedTotal: moduleData.total,
                    originalData: { ...moduleData }
                };
                index++;
            });
        });
    }
}
        
        // 3. Inicializar la tabla de diferencia
        let totalSoporteHours = 0;
        if (currentReportData.soportes) {
            currentReportData.soportes.forEach(soporte => {
                totalSoporteHours += parseFloat(soporte.totalHoras || 0);
            });
        }
        
        const standardHours = 150;
        const diffHours = Math.max(0, totalSoporteHours - standardHours);
        
        // Inicializar si está vacío o si se fuerza un reset (por cambio de filtros)
        if (!window.differenceTableData || window.differenceTableData.length === 0 || window.differenceTableData._resetPending) {
            window.differenceTableData = [
                {
                    factura: '',
                    concepto: 'Funcional',
                    tiempo: 0,
                    tarifa: 850,
                    total: 0
                },
                {
                    factura: '',
                    concepto: 'BASIS',
                    tiempo: 0,
                    tarifa: 1000,
                    total: 0
                },
                {
                    factura: '',
                    concepto: 'ABAP',
                    tiempo: 0,
                    tarifa: 650,
                    total: 0
                },
                {
                    factura: '',
                    concepto: 'CPI',
                    tiempo: 0,
                    tarifa: 1000,
                    total: 0
                }
            ];
            delete window.differenceTableData._resetPending;
        }
        
        console.log(`✅ Datos editables inicializados: ${index} elementos (soportes + proyectos)`);
        return;
    }
    
    // Para otros tipos de reporte (código existente)
    if (Array.isArray(currentReportData)) {
        currentReportData.forEach((row, index) => {
            // ✅ CORRECCIÓN: Buscar tarifaModulo primero, luego tarifa
            const tarifaValue = row.tarifaModulo || row.tarifa || row.editedTariff || 0;
            const tiempoValue = row.tiempo || row.editedTime || 0;

            editablePreviewData[index] = {
                ...row,
                editedTime: tiempoValue,
                editedTariff: tarifaValue,
                editedTotal: tiempoValue * tarifaValue,
                originalData: { ...row }
            };
        });
        
        console.log(`✅ ${Object.keys(editablePreviewData).length} filas inicializadas para edición`);
    }
}

/**
 * Mostrar vista previa vacía
 */
function showEmptyPreview(previewPanel, report) {
    previewPanel.innerHTML = `
        <div class="preview-header">
            <div class="preview-title"><i class="fa-solid fa-eye"></i> Vista Previa - ${report.name}</div>
            <div class="preview-info">Sin datos</div>
        </div>
        <div class="empty-preview">
            <div class="empty-preview-icon"><i class="fa-solid fa-chart-pie"></i></div>
            <div><strong>No hay datos disponibles</strong></div>
            <div>Verifique los filtros aplicados o el período seleccionado</div>
        </div>
    `;
    
    previewPanel.style.display = 'block';
    window.NotificationUtils.warning('No se encontraron datos para los filtros aplicados');
}

/**
 * Generar tabla editable
 */
function buildRemanenteBolsaBannerHtml() {
    const supportId = document.getElementById('supportTypeFilter')?.value;
    if (!supportId) return '';
    const support = currentData?.supports?.[supportId];
    if (!support) return '';

    const maxHours = Number(support.maxHours) || 0;
    const allReports = Object.values(currentData?.reports || {});
    const childTaskIds = new Set(
        Object.values(currentData?.taskAssignments || {})
            .filter(t => t.linkedSupportId === supportId)
            .map(t => t.taskAssignmentId)
    );
    const supportApproved = allReports.filter(r =>
        r.status === 'Aprobado' && (r.supportId === supportId || (r.assignmentId && childTaskIds.has(r.assignmentId)))
    );
    const totalConsumed = supportApproved.reduce((s, r) => s + (Number(r.hours) || 0), 0);
    const otAutorizada = supportApproved.filter(r => r.isOvertime && r.overtimeStatus === 'Autorizada Cliente').reduce((s, r) => s + (Number(r.overtimeHours) || 0), 0);
    const otAbsorbida = supportApproved.filter(r => r.isOvertime && r.overtimeStatus === 'Absorbida Interna').reduce((s, r) => s + (Number(r.overtimeHours) || 0), 0);

    if (maxHours <= 0) {
        return `
            <div class="remanente-bolsa-banner status-ok">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <strong><i class="fa-solid fa-infinity" style="color:#0284c7;"></i> Bolsa de Soporte "${escapeAdminHtml(support.name)}": Libre (sin límite fijo)</strong>
                    <span style="font-size:0.84rem; font-weight:700; color:#0284c7;">Consumido histórico aprobado: ${totalConsumed.toFixed(1)} hrs</span>
                </div>
            </div>
        `;
    }

    const remaining = maxHours - totalConsumed;
    const pct = Math.min(100, Math.round((totalConsumed / maxHours) * 100));
    const statusClass = remaining < 0 ? 'status-danger' : (pct >= 80 ? 'status-warning' : 'status-ok');
    const barColor = remaining < 0 ? '#dc2626' : (pct >= 80 ? '#d97706' : '#16a34a');

    return `
        <div class="remanente-bolsa-banner ${statusClass}">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <div>
                    <strong style="font-size:0.92rem;"><i class="fa-solid fa-gauge-high" style="color:${barColor};"></i> Control de Bolsa: ${escapeAdminHtml(support.name)}</strong>
                    <div style="font-size:0.8rem; color:#64748b; margin-top:2px;">
                        Contratadas: <strong>${maxHours.toFixed(1)} h</strong> · Consumidas aprobadas: <strong>${totalConsumed.toFixed(1)} h</strong> (${pct}%) ·
                        <strong style="color:${barColor};">${remaining >= 0 ? `Saldo Remanente: ${remaining.toFixed(1)} h` : `Excedido por: ${Math.abs(remaining).toFixed(1)} h`}</strong>
                    </div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; font-size:0.76rem;">
                    ${otAutorizada > 0 ? `<span style="background:#dcfce7; color:#15803d; padding:3px 9px; border-radius:999px; font-weight:700;">Extras Autorizadas: +${otAutorizada.toFixed(1)} h</span>` : ''}
                    ${otAbsorbida > 0 ? `<span style="background:#fef3c7; color:#b45309; padding:3px 9px; border-radius:999px; font-weight:700;">Extras Absorbidas ARVIC: ${otAbsorbida.toFixed(1)} h</span>` : ''}
                </div>
            </div>
            <div style="height:8px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
                <div style="height:100%; width:${pct}%; background:${barColor}; border-radius:999px; transition:width 0.3s ease;"></div>
            </div>
        </div>
    `;
}

function generateEditableTable(previewPanel, report) {
    let totalHours, totalAmount, recordCount;
    const uniqueConsultants = new Set();

    if (currentReportType === 'remanente') {
        totalHours = Object.values(editablePreviewData).reduce((sum, row) => {
            if (row.type === 'soporte') return sum + (row.totalHoras || 0);
            if (row.type === 'project') return sum + (row.editedTime || row.totalHours || 0);
            return sum;
        }, 0);
        totalAmount = Object.values(editablePreviewData).reduce((sum, row) => {
            if (row.type === 'soporte') {
                const weeksCount = row.monthStructure?.totalWeeks || 5;
                let rowSum = 0;
                for (let w = 1; w <= weeksCount; w++) rowSum += Number(row[`semana${w}`]?.total || 0);
                return sum + rowSum;
            }
            return sum + (Number(row.editedTotal) || 0);
        }, 0);
        recordCount = Object.keys(editablePreviewData).length;
    } else {
        totalHours = Object.values(editablePreviewData).reduce((sum, row) => sum + (Number(row.editedTime) || 0), 0);
        totalAmount = Object.values(editablePreviewData).reduce((sum, row) => sum + (Number(row.editedTotal) || 0), 0);
        recordCount = Object.keys(editablePreviewData).length;
        Object.values(editablePreviewData).forEach(r => { if (r.consultor) uniqueConsultants.add(r.consultor); });
    }
    
    let tableHTML = '';
    if (currentReportType === 'remanente') {
        tableHTML = generateRemanenteTableWithProjects();
    } else {
        tableHTML = generateStandardTable(report);
    }

    const bolsaBannerHtml = currentReportType === 'remanente' ? buildRemanenteBolsaBannerHtml() : '';
    
    previewPanel.innerHTML = `
        <div class="preview-header">
            <div class="preview-title"><i class="fa-solid fa-eye"></i> Vista Previa — ${report.name}</div>
            <div class="preview-info">
                ${recordCount} registros | 
                ${totalHours.toFixed(1)} horas | 
                $${totalAmount.toLocaleString('es-MX', {minimumFractionDigits: 2})}
                ${currentReportType === 'remanente' && currentReportData.hasProjects ? ' | <i class="fa-solid fa-folder"></i> Incluye Proyectos' : ''}
            </div>
        </div>

        <div class="report-preview-kpis">
            <div class="report-kpi-card">
                <div class="report-kpi-label">Horas Totales</div>
                <div class="report-kpi-value accent-blue">${totalHours.toFixed(1)} <span style="font-size:0.82rem; font-weight:600;">hrs</span></div>
            </div>
            <div class="report-kpi-card">
                <div class="report-kpi-label">Monto Total</div>
                <div class="report-kpi-value accent-green">$${totalAmount.toLocaleString('es-MX', {minimumFractionDigits: 2})}</div>
            </div>
            <div class="report-kpi-card">
                <div class="report-kpi-label">Líneas en Reporte</div>
                <div class="report-kpi-value">${recordCount}</div>
            </div>
            <div class="report-kpi-card">
                <div class="report-kpi-label">${uniqueConsultants.size > 0 ? 'Consultores' : 'Formato Exportación'}</div>
                <div class="report-kpi-value" style="${uniqueConsultants.size > 0 ? '' : 'font-size:0.95rem; margin-top:8px;'}">${uniqueConsultants.size > 0 ? uniqueConsultants.size : 'Excel Corporativo + PDF'}</div>
            </div>
        </div>

        ${bolsaBannerHtml}

        <div class="warning-message">
            <strong><i class="fa-solid fa-pencil"></i> Vista Previa Editable:</strong> Haga clic en las celdas resaltadas para ajustar TIEMPO o TARIFA. 
            Los totales se recalculan al instante y el Excel final incluye formato corporativo ARVIC + hoja de detalle por actividad y ticket.
        </div>

        ${tableHTML}

        <div class="actions-row">
            <button class="btn btn-secondary" onclick="restoreOriginalValues()">
                <i class="fa-solid fa-rotate-left"></i> Restaurar Valores Originales
            </button>
            <button class="btn btn-primary" onclick="generateFinalReport()">
                <i class="fa-solid fa-file-excel"></i> Descargar Excel Corporativo
            </button>
            <button class="btn btn-info" onclick="exportCurrentReportToPDF()">
                <i class="fa-solid fa-file-pdf"></i> Exportar PDF
            </button>
        </div>
    `;
}

/**
 * Generar tabla estándar
 */
function generateStandardTable(report) {
    let tableHTML = '<table class="preview-table"><thead><tr>';
    
    // Generar headers según estructura del reporte
    report.structure.forEach(header => {
        tableHTML += `<th>${header}</th>`;
    });
    
    tableHTML += '</tr></thead><tbody>';
    
    // Generar filas
    Object.entries(editablePreviewData).forEach(([index, row]) => {
        tableHTML += '<tr>';
        
        report.structure.forEach(header => {
            let cellContent = '';
            let isEditable = report.editableFields.includes(header);
            
            switch (header) {
                case 'ID EMPRESA': {
                    const compName = row.empresa || currentData?.companies?.[row.idEmpresa]?.name || row.idEmpresa || 'N/A';
                    cellContent = `<div style="font-weight:600;">${escapeAdminHtml(compName)}</div>${row.idEmpresa && row.idEmpresa !== compName ? `<div style="font-size:0.72rem; color:#64748b;">${escapeAdminHtml(row.idEmpresa)}</div>` : ''}`;
                    break;
                }
                case 'CONSULTOR':
                    cellContent = escapeAdminHtml(row.consultor || 'N/A');
                    break;
                case 'SOPORTE':
                    cellContent = escapeAdminHtml(row.soporte || 'N/A');
                    break;
                case 'ORIGEN':
                    const origenBadge = generarBadgeOrigen(row.origen || 'N/A');
                    cellContent = origenBadge;
                    break;
                case 'MÓDULO':
                    cellContent = escapeAdminHtml(row.modulo || 'N/A');
                    break;
                case 'TIEMPO':
                    cellContent = `<input type="number" class="editable-input" value="${row.editedTime}"
                                         step="0.5" min="0"
                                         onchange="updateRowCalculation(${index}, 'time', this.value)">`;
                    break;
                case 'TARIFA':
                    cellContent = `<input type="number" class="editable-input" value="${row.editedTariff}"
                                         step="10" min="0"
                                         onchange="updateRowCalculation(${index}, 'tariff', this.value)">`;
                    break;
                case 'TOTAL':
                    cellContent = `<strong>$${row.editedTotal.toLocaleString('es-MX', {minimumFractionDigits: 2})}</strong>`;
                    break;
                default:
                    cellContent = 'N/A';
            }
            
            const cellClass = isEditable ? 'editable-cell' : '';
            tableHTML += `<td class="${cellClass}">${cellContent}</td>`;
        });
        
        tableHTML += '</tr>';
    });
    
    // Fila de totales
    const totalHours = Object.values(editablePreviewData).reduce((sum, row) => sum + row.editedTime, 0);
    const totalAmount = Object.values(editablePreviewData).reduce((sum, row) => sum + row.editedTotal, 0);
    
    tableHTML += '<tr style="background: var(--gray-100); font-weight: bold;">';
    report.structure.forEach((header, index) => {
        if (index === 0) {
            tableHTML += '<td>TOTALES</td>';
        } else if (header === 'TIEMPO') {
            tableHTML += `<td>${totalHours.toFixed(1)} hrs</td>`;
        } else if (header === 'TOTAL') {
            tableHTML += `<td>$${totalAmount.toLocaleString('es-MX', {minimumFractionDigits: 2})}</td>`;
        } else {
            tableHTML += '<td>-</td>';
        }
    });
    tableHTML += '</tr>';
    
    tableHTML += '</tbody></table>';
    return tableHTML;
}

/**
 * Generar tabla para reporte remanente (estructura dinámica por semanas) - VERSIÓN CORREGIDA
 */
function generateRemanenteTable() {
    console.log('📊 Generando tabla remanente con semanas dinámicas');
    
    // Obtener estructura de semanas del primer módulo (todos tienen la misma)
    const firstModule = Object.values(editablePreviewData)[0];
    if (!firstModule || !firstModule.monthStructure) {
        console.error('❌ No se encontró estructura de semanas');
        return '<p>Error: No se pudo determinar la estructura del mes</p>';
    }
    
    const weekStructure = firstModule.monthStructure;
    console.log(`📅 Generando tabla para ${weekStructure.totalWeeks} semanas`);
    
    let tableHTML = `
        <div style="margin-bottom: 1rem; padding: 1rem; background: var(--gray-100); border-radius: 8px; border-left: 4px solid var(--info-color);">
            <strong style="color: var(--info-color);"><i class="fa-solid fa-calendar"></i> Distribución del Mes:</strong> ${weekStructure.description}<br>
            <strong style="color: var(--info-color);"><i class="fa-solid fa-hashtag"></i> Total de Semanas:</strong> ${weekStructure.totalWeeks}
        </div>
        <table class="preview-table">
            <thead>
                <tr>
                    <th rowspan="2">Total de Horas</th>
    `;
    
    // Headers dinámicos para cada semana con rangos de fechas correspondientes
    const monthKey = document.getElementById('monthFilter')?.value;
    for (let i = 1; i <= weekStructure.totalWeeks; i++) {
        const daysInWeek = weekStructure.distribution[i - 1];
        let weekLabel = `SEMANA ${i} (${daysInWeek} días)`;
        if (monthKey) {
            try {
                const [year, month] = monthKey.split('-').map(Number);
                const MONTH_NAMES_ES = [
                    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
                    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
                ];
                const monthName = MONTH_NAMES_ES[month - 1];
                let startDay = 1;
                for (let k = 0; k < i - 1; k++) {
                    startDay += weekStructure.distribution[k];
                }
                const endDay = startDay + daysInWeek - 1;
                weekLabel = `SEMANA ${i}<br><span style="font-size:0.8em;font-weight:normal;opacity:0.9;">del ${startDay} al ${endDay} de ${monthName}</span>`;
            } catch (e) {
                console.error(e);
            }
        }
        tableHTML += `<th colspan="4">${weekLabel}</th>`;
    }
    
    tableHTML += `
                </tr>
                <tr>
    `;
    
    // Sub-headers para cada semana
    for (let i = 1; i <= weekStructure.totalWeeks; i++) {
        tableHTML += `
            <th>MODULO</th>
            <th>TIEMPO</th>
            <th>TARIFA</th>
            <th>TOTAL</th>
        `;
    }
    
    tableHTML += `
                </tr>
            </thead>
            <tbody>
    `;
    
    // Filas de datos
    Object.entries(editablePreviewData).forEach(([index, row]) => {
        tableHTML += `<tr>
            <td><strong>${row.totalHoras.toFixed(1)}</strong></td>
        `;
        
        // Generar columnas para cada semana dinámicamente
        for (let semana = 1; semana <= weekStructure.totalWeeks; semana++) {
            const semanaKey = `semana${semana}`;
            const semanaData = row[semanaKey];
            
            if (semanaData) {
                tableHTML += `
                    <td>${row.modulo}</td>
                    <td class="editable-cell">
                        <input type="number" class="editable-input" value="${semanaData.tiempo}" 
                               step="0.1" min="0" max="40" 
                               onchange="updateRemanenteCalculation(${index}, ${semana}, 'time', this.value)">
                    </td>
                    <td class="editable-cell">
                        <input type="number" class="editable-input" value="${semanaData.tarifa}" 
                               step="50" min="100" max="2000" 
                               onchange="updateRemanenteCalculation(${index}, ${semana}, 'tariff', this.value)">
                    </td>
                    <td><strong>$${semanaData.total.toLocaleString('es-MX', {minimumFractionDigits: 2})}</strong></td>
                `;
            } else {
                // Si no existe la semana (caso excepcional), mostrar vacío
                tableHTML += `
                    <td>-</td>
                    <td>-</td>
                    <td>-</td>
                    <td>-</td>
                `;
            }
        }
        
        tableHTML += '</tr>';
    });
    
    // Fila de totales
    tableHTML += '<tr style="background: var(--gray-100); font-weight: bold;"><td>TOTALES</td>';
    
    for (let semana = 1; semana <= weekStructure.totalWeeks; semana++) {
        const semanaTotalHours = Object.values(editablePreviewData)
            .reduce((sum, row) => {
                const semanaData = row[`semana${semana}`];
                return sum + (semanaData ? parseFloat(semanaData.tiempo || 0) : 0);
            }, 0);
            
        const semanaTotalAmount = Object.values(editablePreviewData)
            .reduce((sum, row) => {
                const semanaData = row[`semana${semana}`];
                return sum + (semanaData ? parseFloat(semanaData.total || 0) : 0);
            }, 0);
        
        tableHTML += `
            <td>TOTAL</td>
            <td>${semanaTotalHours.toFixed(1)}</td>
            <td>-</td>
            <td>$${semanaTotalAmount.toLocaleString('es-MX', {minimumFractionDigits: 2})}</td>
        `;
    }
    
    tableHTML += '</tr></tbody></table>';
    return tableHTML;
}

/**
 * Generar tabla remanente con sección de proyectos incluida
 */
function generateRemanenteTableWithProjects() {
    console.log('📊 Generando tabla remanente con proyectos y diferencias...');
    
    let tableHTML = '';
    let totalSoporteHours = 0;
    
    // 1. SECCIÓN DE SOPORTES (solo si hay soportes)
    if (currentReportData.soportes && currentReportData.soportes.length > 0) {
        console.log('📞 Generando sección de soportes');
        
        // Filtrar solo datos de soportes para la tabla existente
        const soporteEditableData = {};
        let soporteIndex = 0;
        
        Object.entries(editablePreviewData).forEach(([key, value]) => {
            if (value.type === 'soporte') {
                soporteEditableData[soporteIndex] = value;
                soporteIndex++;
            }
        });
        
        // Sumar horas de soporte
        Object.values(soporteEditableData).forEach(sop => {
            totalSoporteHours += parseFloat(sop.totalHoras || 0);
        });
        
        // Temporalmente usar datos de soporte para función existente
        const originalEditableData = editablePreviewData;
        editablePreviewData = soporteEditableData;
        
        tableHTML += generateRemanenteTable();
        
        // Restaurar datos originales
        editablePreviewData = originalEditableData;
    } else {
        console.log('📞 No hay soportes, omitiendo sección');
        tableHTML += `
            <div style="margin-bottom: 1rem; padding: 1rem; background: var(--gray-100); border-radius: 8px; text-align: center; color: var(--gray-500);">
                <i class="fa-solid fa-headset"></i> No hay datos de soporte para este cliente y período
            </div>
        `;
    }
    
    // 2. SECCIÓN DE PROYECTOS (si hay proyectos)
    const hasProjectData = Object.keys(editablePreviewData).some(key => editablePreviewData[key].type === 'project');
    console.log('🔍 Verificando proyectos:', { hasProjects: currentReportData.hasProjects, hasProjectData: hasProjectData });

    if (hasProjectData) {
        console.log('📋 Generando sección de proyectos');
        tableHTML += generateProjectsSection();
    } else {
        console.log('📋 No hay proyectos para mostrar - hasProjectData:', hasProjectData);
        if (currentReportData.projectSelection === 'ninguno') {
            tableHTML += `
                <div style="margin-top: 1rem; padding: 1rem; background: var(--gray-50); border-radius: 8px; text-align: center; color: var(--gray-500);">
                    <i class="fa-solid fa-folder"></i> Proyectos excluidos por selección de filtros
                </div>
            `;
        }
    }
    
    // 3. SECCIÓN DE DIFERENCIA DE HORAS (solo si sobrepasa 150 horas)
    console.log('⏱️ Horas totales para validar diferencia:', totalSoporteHours);
    if (totalSoporteHours > 150) {
        const standardHours = 150;
        const diffHours = Math.max(0, totalSoporteHours - standardHours);
        const grandTotalAmount = (window.differenceTableData || []).reduce((sum, r) => sum + (r.total || 0), 0);
        
        console.log('📊 Generando sección de diferencia de horas:', { diffHours, grandTotalAmount });
        tableHTML += generateDifferenceSectionHTML(diffHours, grandTotalAmount);
    } else {
        console.log('📊 Omitiendo diferencia de horas ya que no supera las 150 horas');
    }
    
    // Si no hay nada que mostrar
    if (!tableHTML.includes('<table') && !tableHTML.includes('📋') && !tableHTML.includes('📞')) {
        tableHTML = `
            <div style="padding: 2rem; text-align: center; color: #64748b;">
                <h3><i class="fa-solid fa-inbox"></i> Sin Datos</h3>
                <p>No se encontraron reportes para los filtros seleccionados.</p>
            </div>
        `;
    }
    
    return tableHTML;
}

/**
 * Generar HTML de la sección de diferencia de horas
 */
function generateDifferenceSectionHTML(diffHours, grandTotalAmount) {
    if (!window.differenceTableData) {
        window.differenceTableData = [];
    }
    
    let html = `
        <div style="margin-top: 2rem; padding: 1rem; background: var(--gray-50); border-radius: 8px; border-left: 4px solid var(--warning-color, #f59e0b);">
            <h4 style="margin: 0 0 0.5rem 0; color: #b45309; font-size: 1.125rem;">
                <i class="fa-solid fa-calculator"></i> DIFERENCIA DE HORAS
            </h4>
            <p style="margin: 0; font-size: 0.875rem; color: #6b7280;">
                El total de horas reportadas excede el estándar de 150 horas. Especifique el desglose a continuación:
            </p>
        </div>
        
        <table class="preview-table diff-table" style="margin-top: 1rem;">
            <thead>
                <tr style="background: var(--gray-100);">
                    <th style="width: 20%;">Factura/Referencia</th>
                    <th style="width: 35%;">Concepto</th>
                    <th style="width: 15%;">Horas/Tiempo</th>
                    <th style="width: 15%;">Tarifa</th>
                    <th style="width: 15%;">Total</th>
                    <th style="width: 10%;">Acciones</th>
                </tr>
            </thead>
            <tbody>
                <!-- Fila de Diferencia calculada (Informativa/Lectura) -->
                <tr style="background: #fffbeb; font-weight: bold;">
                    <td>-</td>
                    <td style="color: #b45309;">Diferencia para OC</td>
                    <td style="color: #b45309;">${diffHours.toFixed(1)} hrs</td>
                    <td>-</td>
                    <td>-</td>
                    <td>-</td>
                </tr>
                
                <!-- Filas editables por el administrador -->
                ${window.differenceTableData.map((row, index) => `
                    <tr>
                        <td class="editable-cell">
                            <input type="text" class="editable-input" value="${row.factura || ''}" 
                                   onchange="updateDifferenceTableCalculation(${index}, 'factura', this.value)" 
                                   placeholder="Ej. FACTURA 2" style="width: 100%; border: none; background: transparent; text-align: center;">
                        </td>
                        <td class="editable-cell">
                            <input type="text" class="editable-input" value="${row.concepto || ''}" 
                                   onchange="updateDifferenceTableCalculation(${index}, 'concepto', this.value)" 
                                   placeholder="Concepto" style="width: 100%; border: none; background: transparent;">
                        </td>
                        <td class="editable-cell">
                            <input type="number" class="editable-input" value="${row.tiempo}" step="0.1" min="0"
                                   onchange="updateDifferenceTableCalculation(${index}, 'tiempo', this.value)" 
                                   style="width: 100%; border: none; background: transparent; text-align: center;">
                        </td>
                        <td class="editable-cell">
                            <input type="number" class="editable-input" value="${row.tarifa}" step="50" min="0"
                                   onchange="updateDifferenceTableCalculation(${index}, 'tarifa', this.value)" 
                                   style="width: 100%; border: none; background: transparent; text-align: center;">
                        </td>
                        <td id="diff-row-total-${index}">
                            <strong>$${(row.total || 0).toLocaleString('es-MX', {minimumFractionDigits: 2})}</strong>
                        </td>
                        <td>
                            <button class="btn btn-sm btn-danger" onclick="deleteDifferenceRow(${index})" title="Eliminar fila" style="padding: 2px 6px;">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        
        <!-- Fila de Totales de Diferencia -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; padding: 0.5rem 0;">
            <button class="btn btn-secondary" onclick="addDifferenceRow()" style="padding: 6px 12px; font-size: 0.85rem;">
                <i class="fa-solid fa-plus"></i> Agregar Fila de Diferencia
            </button>
            <div style="display: flex; align-items: center; gap: 15px; background: #e2f0d9; padding: 10px 20px; border-radius: 8px; border: 1.5px solid #a9d08e; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                <span style="font-weight: bold; color: #375623; font-size: 0.95rem;">Orden de Compra Pendiente:</span>
                <span id="diff-table-grand-total" style="font-weight: 800; color: #375623; font-size: 1.2rem;">
                    $${grandTotalAmount.toLocaleString('es-MX', {minimumFractionDigits: 2})}
                </span>
            </div>
        </div>
    `;
    
    return html;
}

/**
 * Extraer datos modificados por el usuario desde los inputs de la tabla (Soportes y Diferencia)
 */
function extraerDatosRemanente() {
    console.log('🔧 Sincronizando datos de inputs antes de re-renderizar...');
    
    // 1. Extraer datos de la tabla de soportes
    const supportTable = document.querySelector('#reportPreviewPanel table:not(.projects-table):not(.diff-table)');
    if (supportTable && window.editablePreviewData) {
        const rows = Array.from(supportTable.querySelectorAll('tbody tr'));
        
        // Mapeamos los índices de editablePreviewData que corresponden a 'soporte'
        const soporteKeys = Object.keys(window.editablePreviewData).filter(key => window.editablePreviewData[key].type === 'soporte');
        
        rows.forEach((rowEl, rowIndex) => {
            const key = soporteKeys[rowIndex];
            if (!key || !window.editablePreviewData[key]) return;
            
            const rowData = window.editablePreviewData[key];
            const inputs = Array.from(rowEl.querySelectorAll('input.editable-input'));
            
            let inputIdx = 0;
            const weekStructure = rowData.monthStructure;
            
            for (let sem = 1; sem <= weekStructure.totalWeeks; sem++) {
                const tiempoInput = inputs[inputIdx++];
                const tarifaInput = inputs[inputIdx++];
                
                if (tiempoInput && tarifaInput) {
                    const tiempo = parseFloat(tiempoInput.value) || 0;
                    const tarifa = parseFloat(tarifaInput.value) || 0;
                    
                    if (rowData[`semana${sem}`]) {
                        rowData[`semana${sem}`].tiempo = tiempo;
                        rowData[`semana${sem}`].tarifa = tarifa;
                        rowData[`semana${sem}`].total = tiempo * tarifa;
                    }
                }
            }
            
            // Recalcular totalHoras del soporte
            let totalHoras = 0;
            for (let sem = 1; sem <= weekStructure.totalWeeks; sem++) {
                if (rowData[`semana${sem}`]) {
                    totalHoras += rowData[`semana${sem}`].tiempo;
                }
            }
            rowData.totalHoras = totalHoras;
        });
    }
    
    // 2. Extraer datos de la tabla de diferencia
    const diffTable = document.querySelector('.diff-table');
    if (diffTable && window.differenceTableData) {
        const rows = Array.from(diffTable.querySelectorAll('tbody tr'));
        // La primera fila es de lectura ("Diferencia para OC"), nos saltamos esa
        const dataRows = rows.slice(1);
        
        dataRows.forEach((rowEl, index) => {
            if (!window.differenceTableData[index]) return;
            
            const inputs = Array.from(rowEl.querySelectorAll('input.editable-input'));
            if (inputs[0]) window.differenceTableData[index].factura = inputs[0].value;
            if (inputs[1]) window.differenceTableData[index].concepto = inputs[1].value;
            if (inputs[2]) window.differenceTableData[index].tiempo = parseFloat(inputs[2].value) || 0;
            if (inputs[3]) window.differenceTableData[index].tarifa = parseFloat(inputs[3].value) || 0;
            
            window.differenceTableData[index].total = 
                window.differenceTableData[index].tiempo * window.differenceTableData[index].tarifa;
        });
    }
}

/**
 * Actualizar cálculos en vivo de la fila de diferencia modificada por el usuario
 */
function updateDifferenceTableCalculation(index, field, value) {
    if (!window.differenceTableData || !window.differenceTableData[index]) return;
    
    const row = window.differenceTableData[index];
    
    if (field === 'factura') {
        row.factura = value;
    } else if (field === 'concepto') {
        row.concepto = value;
    } else if (field === 'tiempo') {
        row.tiempo = parseFloat(value) || 0;
    } else if (field === 'tarifa') {
        row.tarifa = parseFloat(value) || 0;
    }
    
    row.total = row.tiempo * row.tarifa;
    
    // Actualizar celda total específica
    const totalCell = document.getElementById(`diff-row-total-${index}`);
    if (totalCell) {
        totalCell.innerHTML = `<strong>$${row.total.toLocaleString('es-MX', {minimumFractionDigits: 2})}</strong>`;
    }
    
    // Actualizar gran total
    const grandTotalAmount = window.differenceTableData.reduce((sum, r) => sum + (r.total || 0), 0);
    const grandTotalCell = document.getElementById('diff-table-grand-total');
    if (grandTotalCell) {
        grandTotalCell.textContent = `$${grandTotalAmount.toLocaleString('es-MX', {minimumFractionDigits: 2})}`;
    }
}

/**
 * Agregar una nueva fila a la tabla de diferencias
 */
function addDifferenceRow() {
    extraerDatosRemanente();
    
    if (!window.differenceTableData) {
        window.differenceTableData = [];
    }
    
    window.differenceTableData.push({
        factura: '',
        concepto: 'Nuevo Concepto',
        tiempo: 0,
        tarifa: 850,
        total: 0
    });
    
    // Re-renderizar la vista previa
    const previewPanel = document.getElementById('reportPreviewPanel');
    const report = ARVIC_REPORTS[currentReportType];
    generateEditableTable(previewPanel, report);
}

/**
 * Eliminar una fila específica de la tabla de diferencias
 */
function deleteDifferenceRow(index) {
    extraerDatosRemanente();
    
    if (window.differenceTableData && window.differenceTableData[index]) {
        window.differenceTableData.splice(index, 1);
    }
    
    // Re-renderizar la vista previa
    const previewPanel = document.getElementById('reportPreviewPanel');
    const report = ARVIC_REPORTS[currentReportType];
    generateEditableTable(previewPanel, report);
}


/**
 * Generar sección de proyectos para la tabla remanente
 */
function generateProjectsSection() {
    console.log('📋 Generando sección de proyectos');
    
    let projectsHTML = `
        <div style="margin-top: 2rem; padding: 1rem; background: var(--gray-50); border-radius: 8px; border-left: 4px solid var(--primary-light);">
            <h4 style="margin: 0 0 1rem 0; color: var(--primary-dark); font-size: 1.125rem;">
                <i class="fa-solid fa-folder"></i> PROYECTOS DEL CLIENTE
            </h4>
        </div>
        <table class="preview-table projects-table">
            <thead>
                <tr style="background: var(--gray-100);">
                    <th>Proyecto</th>
                    <th>Módulo</th>
                    <th>Total Horas</th>
                    <th>Tarifa</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    // Agrupar proyectos por nombre
    const projectGroups = {};
    Object.entries(editablePreviewData).forEach(([index, row]) => {
        if (row.type === 'project') {
            if (!projectGroups[row.projectName]) {
                projectGroups[row.projectName] = [];
            }
            projectGroups[row.projectName].push({ index: parseInt(index), data: row });
        }
    });
    
    // Generar filas por proyecto
    Object.entries(projectGroups).forEach(([projectName, modules]) => {
        // Fila de encabezado del proyecto
        projectsHTML += `
            <tr style="background: var(--gray-50); font-weight: bold;">
                <td colspan="5" style="color: #1d4ed8; font-size: 1rem;">
                    <i class="fa-solid fa-bullseye"></i> ${projectName}
                </td>
            </tr>
        `;
        
        // Filas de módulos del proyecto
        modules.forEach(({ index, data }) => {
            projectsHTML += `
                <tr data-project-row="${index}">
                    <td style="padding-left: 2rem; color: #64748b;">└─ ${data.projectName}</td>
                    <td><strong>${data.moduleName}</strong></td>
                    <td class="editable-cell" 
                        onclick="editProjectCell(${index}, 'time')"
                        title="Clic para editar horas">
                        ${data.editedTime || data.totalHours || 0}
                    </td>
                    <td class="editable-cell" 
                        onclick="editProjectCell(${index}, 'tariff')"
                        title="Clic para editar tarifa">
                        $${data.editedTariff || data.tarifa || 0}
                    </td>
                    <td><strong>$${(data.editedTotal || data.total || 0).toLocaleString('es-MX', {minimumFractionDigits: 2})}</strong></td>
                </tr>
            `;
        });
    });
    
    projectsHTML += `
            </tbody>
        </table>
    `;
    
    return projectsHTML;
}

/**
 * Editar celda de proyecto en la vista previa
 */
async function editProjectCell(rowIndex, field) {
    console.log(`✏️ Editando proyecto fila ${rowIndex}, campo ${field}`);
    
    const row = editablePreviewData[rowIndex];
    if (!row || row.type !== 'project') {
        console.error('❌ Fila de proyecto no encontrada:', rowIndex);
        return;
    }
    
    // Obtener valor actual
    let currentValue;
    if (field === 'time') {
        currentValue = row.editedTime || row.totalHours || 0;
    } else if (field === 'tariff') {
        currentValue = row.editedTariff || row.tarifa || 0;
    } else {
        console.error('❌ Campo no válido:', field);
        return;
    }
    
    // Solicitar nuevo valor
    const fieldName = field === 'time' ? 'Horas' : 'Tarifa';
    const newValue = await window.ArvicDialog.prompt({
        title: `Editar ${fieldName}`,
        message: `Ingresa el nuevo valor de ${fieldName.toLowerCase()} para "${row.moduleName}".`,
        defaultValue: String(currentValue),
        inputType: 'number',
        confirmText: 'Aplicar cambio',
        variant: 'primary',
        icon: field === 'time' ? 'fa-clock' : 'fa-dollar-sign',
        required: true
    });
    
    if (newValue === null) return; // Usuario canceló
    
    const numValue = parseFloat(newValue);
    if (isNaN(numValue) || numValue < 0) {
        if (window.NotificationUtils) window.NotificationUtils.warning('Por favor ingrese un número válido mayor o igual a 0');
        else await window.ArvicDialog.alert({ title: 'Valor inválido', message: 'Por favor ingrese un número válido mayor o igual a 0.', variant: 'warning' });
        return;
    }
    
    // Actualizar datos
    if (field === 'time') {
        row.editedTime = numValue;
        row.totalHours = numValue; // Mantener sincronizado
    } else if (field === 'tariff') {
        row.editedTariff = numValue;
    }
    
    // Recalcular total
    row.editedTotal = (row.editedTime || row.totalHours || 0) * (row.editedTariff || row.tarifa || 0);
    
    // Actualizar display
    updateProjectRowDisplay(rowIndex);
    updateGeneralTotals();
    
    console.log(`📊 Proyecto actualizado: ${row.moduleName} = ${row.editedTime || row.totalHours} hrs x $${row.editedTariff || row.tarifa} = $${row.editedTotal.toFixed(2)}`);
}

/**
 * Actualizar display de fila de proyecto después de edición
 */
function updateProjectRowDisplay(rowIndex) {
    const row = editablePreviewData[rowIndex];
    if (!row || row.type !== 'project') return;
    
    // Buscar la fila en la tabla
    const projectRow = document.querySelector(`[data-project-row="${rowIndex}"]`);
    if (!projectRow) {
        console.error('❌ No se encontró la fila del proyecto:', rowIndex);
        return;
    }
    
    const cells = projectRow.querySelectorAll('td');
    
    // Actualizar celda de horas (índice 2)
    if (cells[2]) {
        cells[2].textContent = row.editedTime || row.totalHours || 0;
    }
    
    // Actualizar celda de tarifa (índice 3)
    if (cells[3]) {
        cells[3].textContent = `$${row.editedTariff || row.tarifa || 0}`;
    }
    
    // Actualizar celda de total (índice 4)
    if (cells[4]) {
        cells[4].innerHTML = `<strong>$${row.editedTotal.toLocaleString('es-MX', {minimumFractionDigits: 2})}</strong>`;
    }
}

/**
 * Actualizar cálculos cuando se edita una celda (tabla estándar)
 */
function updateRowCalculation(rowIndex, field, value) {
    const numValue = parseFloat(value) || 0;
    
    if (!editablePreviewData[rowIndex]) return;
    
    // Actualizar valor editado
    if (field === 'time') {
        editablePreviewData[rowIndex].editedTime = numValue;
    } else if (field === 'tariff') {
        editablePreviewData[rowIndex].editedTariff = numValue;
    }
    
    // Recalcular total
    editablePreviewData[rowIndex].editedTotal = 
        editablePreviewData[rowIndex].editedTime * editablePreviewData[rowIndex].editedTariff;
    
    // Actualizar display del total en la fila
    updateRowTotalDisplay(rowIndex);
    
    // Actualizar totales generales
    updateGeneralTotals();
    
    console.log('💰 Fila', rowIndex, 'actualizada:', 
               editablePreviewData[rowIndex].editedTime, 'hrs x $', 
               editablePreviewData[rowIndex].editedTariff, '= $', 
               editablePreviewData[rowIndex].editedTotal.toFixed(2));
}

/**
 * Actualizar cálculos para reporte remanente (versión corregida para 4 o 5 semanas)
 */
function updateRemanenteCalculation(rowIndex, semana, field, value) {
    const numValue = parseFloat(value) || 0;
    const semanaKey = `semana${semana}`;
    
    if (!editablePreviewData[rowIndex] || !editablePreviewData[rowIndex][semanaKey]) {
        console.error(`❌ No se encontró datos para fila ${rowIndex}, ${semanaKey}`);
        return;
    }
    
    // Actualizar valor editado
    if (field === 'time') {
        editablePreviewData[rowIndex][semanaKey].tiempo = numValue;
    } else if (field === 'tariff') {
        editablePreviewData[rowIndex][semanaKey].tarifa = numValue;
    }
    
    // Recalcular total de la semana
    editablePreviewData[rowIndex][semanaKey].total = 
        editablePreviewData[rowIndex][semanaKey].tiempo * editablePreviewData[rowIndex][semanaKey].tarifa;
    
    // ✅ NUEVO: Recalcular total considerando todas las semanas dinámicamente
    const weekStructure = editablePreviewData[rowIndex].monthStructure;
    let totalHoras = 0;
    
    for (let i = 1; i <= weekStructure.totalWeeks; i++) {
        const weekData = editablePreviewData[rowIndex][`semana${i}`];
        if (weekData) {
            totalHoras += parseFloat(weekData.tiempo || 0);
        }
    }
    
    editablePreviewData[rowIndex].totalHoras = totalHoras;
    
    // Actualizar displays
    updateRemanenteRowDisplay(rowIndex, semana);
    updateGeneralTotals();
    
    console.log(`📊 Remanente fila ${rowIndex} semana ${semana} actualizada:`, 
               editablePreviewData[rowIndex][semanaKey].tiempo, 'hrs x $', 
               editablePreviewData[rowIndex][semanaKey].tarifa, '= $', 
               editablePreviewData[rowIndex][semanaKey].total.toFixed(2));
}

/**
 * Actualizar display del total en una fila específica
 */
function updateRowTotalDisplay(rowIndex) {
    const table = document.querySelector('.preview-table');
    if (!table) return;
    
    const rows = table.querySelectorAll('tbody tr');
    if (!rows[rowIndex]) return;
    
    const cells = rows[rowIndex].querySelectorAll('td');
    const totalCell = cells[cells.length - 1]; // Última columna es TOTAL
    
    if (totalCell) {
        const total = editablePreviewData[rowIndex].editedTotal;
        totalCell.innerHTML = `<strong>$${total.toLocaleString('es-MX', {minimumFractionDigits: 2})}</strong>`;
    }
}


/**
 * Actualizar display para fila de remanente
 */
function updateRemanenteRowDisplay(rowIndex, semana) {
    const table = document.querySelector('.preview-table');
    if (!table) return;
    
    const rows = table.querySelectorAll('tbody tr');
    if (!rows[rowIndex]) return;
    
    const cells = rows[rowIndex].querySelectorAll('td');
    
    // Actualizar total de horas (primera celda)
    if (cells[0]) {
        cells[0].innerHTML = `<strong>${editablePreviewData[rowIndex].totalHoras.toFixed(1)}</strong>`;
    }
    
    // Actualizar total de la semana específica
    const semanaStartCol = 1 + ((semana - 1) * 4); // Cada semana tiene 4 columnas
    const totalCol = semanaStartCol + 3; // La 4ta columna de cada semana es el total
    
    if (cells[totalCol]) {
        const total = editablePreviewData[rowIndex][`semana${semana}`].total;
        cells[totalCol].innerHTML = `<strong>$${total.toLocaleString('es-MX', {minimumFractionDigits: 2})}</strong>`;
    }
}

/**
 * Actualizar totales generales en el header
 */
function updateGeneralTotals() {
    const previewInfo = document.querySelector('.preview-info');
    if (!previewInfo) return;
    
    let totalHours, totalAmount;
    
        if (currentReportType === 'remanente') {
            // Calcular totales combinados de soportes y proyectos
            totalHours = Object.values(editablePreviewData).reduce((sum, row) => {
                if (row.type === 'soporte') {
                    return sum + (row.totalHoras || 0);
                } else if (row.type === 'project') {
                    return sum + (row.editedTime || row.totalHours || 0);
                }
                return sum;
            }, 0);
            
            totalAmount = Object.values(editablePreviewData).reduce((sum, row) => {
                if (row.type === 'soporte') {
                    const weeksCount = row.monthStructure?.totalWeeks || 5;
                    let rowSum = 0;
                    for (let w = 1; w <= weeksCount; w++) {
                        rowSum += Number(row[`semana${w}`]?.total || 0);
                    }
                    return sum + rowSum;
                }
                return sum + (Number(row.editedTotal) || 0);
            }, 0);
        } else { 
        // Para reportes estándar
        totalHours = Object.values(editablePreviewData).reduce((sum, row) => sum + row.editedTime, 0);
        totalAmount = Object.values(editablePreviewData).reduce((sum, row) => sum + row.editedTotal, 0);
    }
    
    previewInfo.innerHTML = `
        ${Object.keys(editablePreviewData).length} registros | 
        ${totalHours.toFixed(1)} horas | 
        $${totalAmount.toLocaleString('es-MX', {minimumFractionDigits: 2})}
    `;
    
    // Actualizar fila de totales en tabla estándar
    if (currentReportType !== 'remanente') {
        const table = document.querySelector('.preview-table');
        const totalRow = table?.querySelector('tbody tr:last-child');
        
        if (totalRow) {
            const cells = totalRow.querySelectorAll('td');
            const report = ARVIC_REPORTS[currentReportType];
            
            report.structure.forEach((header, index) => {
                if (header === 'TIEMPO') {
                    cells[index].innerHTML = `${totalHours.toFixed(1)} hrs`;
                } else if (header === 'TOTAL') {
                    cells[index].innerHTML = `$${totalAmount.toLocaleString('es-MX', {minimumFractionDigits: 2})}`;
                }
            });
        }
    }
}

/**
 * Restaurar valores originales
 */
async function restoreOriginalValues() {
    const confirmed = await window.ArvicDialog.confirm({
        title: 'Restaurar Valores Originales',
        message: '¿Estás seguro de restaurar todos los valores originales?\n\nSe perderán los ajustes manuales realizados en esta vista previa.',
        confirmText: 'Sí, restaurar',
        cancelText: 'Cancelar',
        variant: 'warning',
        icon: 'fa-rotate-left'
    });
    if (!confirmed) {
        return;
    }
    
    console.log('↩️ Restaurando valores originales...');
    
    // Reinicializar datos editables con valores originales
    initializeEditableData();
    
    // Regenerar tabla
    const previewPanel = document.getElementById('reportPreviewPanel');
    const report = ARVIC_REPORTS[currentReportType];
    generateEditableTable(previewPanel, report);
    
    window.NotificationUtils.success('Valores originales restaurados');
}

function collectDetailRowsForCurrentPreview() {
    const reportIds = new Set(
        Object.values(editablePreviewData || {})
            .map(r => r.reportId)
            .filter(Boolean)
    );
    const allReports = Object.values(currentData?.reports || {});
    let matching = reportIds.size > 0
        ? allReports.filter(r => reportIds.has(r.reportId || r.id))
        : applyTimeFilter(allReports.filter(r => r.status === 'Aprobado'));

    if (matching.length === 0) return [];

    return matching
        .sort((a, b) => getReportWorkDateObj(b) - getReportWorkDateObj(a))
        .map(r => {
            const rawDesc = String(r.description || '');
            const tkMatch = rawDesc.match(/^\[TICKET:(.*?)\]/i);
            const ticket = String(r.ticket || '').trim() || (tkMatch ? tkMatch[1].trim() : '—');
            const actividad = rawDesc.replace(/^\[TICKET:.*?\]\s*/i, '').trim() || r.title || 'Horas registradas';
            const user = currentData?.users?.[r.userId];
            const comp = currentData?.companies?.[r.companyId];
            const sup = r.supportId ? currentData?.supports?.[r.supportId] : null;
            const prj = r.projectId ? currentData?.projects?.[r.projectId] : null;
            const mod = r.moduleId ? currentData?.modules?.[r.moduleId] : null;
            const dateStr = String(r.reportDate || r.date || r.createdAt || '').split('T')[0];

            return {
                fecha: dateStr,
                ticket,
                consultor: user?.name || r.userId || '',
                empresa: comp?.name || r.companyId || '',
                servicio: sup?.name || prj?.name || (r.assignmentType === 'task' ? 'Tarea' : 'General'),
                modulo: mod?.name || r.moduleId || '',
                actividad,
                horas: Number(r.hours) || 0,
                estado: r.status || 'Aprobado',
                evidencias: Array.isArray(r.evidence) ? r.evidence.length : 0
            };
        });
}

async function exportStandardReportCorporateExcel(reportType) {
    const report = ARVIC_REPORTS[reportType];
    if (!report || !window.PortalDB?.exportCorporateReportExcel) return false;

    const rowsObj = Object.values(editablePreviewData || {});
    if (rowsObj.length === 0) return false;

    const colDefsByHeader = {
        'ID EMPRESA': { key: 'empresaDisplay', header: 'EMPRESA', width: 24 },
        'CONSULTOR': { key: 'consultor', header: 'CONSULTOR', width: 24 },
        'SOPORTE': { key: 'soporte', header: 'SOPORTE / PROYECTO', width: 24 },
        'ORIGEN': { key: 'origen', header: 'ORIGEN', width: 13, align: 'center' },
        'MÓDULO': { key: 'modulo', header: 'MÓDULO', width: 18 },
        'TIEMPO': { key: 'editedTime', header: 'HORAS', width: 12, type: 'number', numFmt: '0.00' },
        'TARIFA': { key: 'editedTariff', header: 'TARIFA / HR', width: 15, type: 'currency' },
        'TOTAL': { key: 'editedTotal', header: 'TOTAL', width: 17, type: 'currency' }
    };

    const columns = report.structure.map(h => colDefsByHeader[h] || { key: h, header: h, width: 18 });
    let totalHours = 0;
    let totalAmount = 0;

    const formattedRows = rowsObj.map(row => {
        const hrs = parseFloat(row.editedTime || 0) || 0;
        const tariff = parseFloat(row.editedTariff || 0) || 0;
        const tot = parseFloat(row.editedTotal || (hrs * tariff)) || 0;
        totalHours += hrs;
        totalAmount += tot;
        const compName = row.empresa || currentData?.companies?.[row.idEmpresa]?.name || row.idEmpresa || 'N/A';
        return {
            empresaDisplay: compName,
            consultor: row.consultor || 'N/A',
            soporte: row.soporte || row.proyecto || 'N/A',
            origen: row.origen || 'SOPORTE',
            modulo: row.modulo || 'N/A',
            editedTime: hrs,
            editedTariff: tariff,
            editedTotal: tot
        };
    });

    const totalsRow = {};
    if (columns[0]) totalsRow[columns[0].key] = 'TOTALES';
    totalsRow.editedTime = Number(totalHours.toFixed(2));
    totalsRow.editedTotal = Number(totalAmount.toFixed(2));

    const periodSelect = getReportFilterEl('timeFilter');
    const periodText = periodSelect?.selectedOptions?.[0]?.text || 'Todas las Fechas';
    const timestamp = new Date().toISOString().split('T')[0];
    const slug = reportType.replace(/[^a-z0-9_-]/gi, '_');
    const fileName = `ARVIC_${slug}_${timestamp}.xlsx`;

    window.NotificationUtils.info('Generando Excel corporativo ARVIC (2 hojas)...', 2000);
    const res = await window.PortalDB.exportCorporateReportExcel({
        reportType,
        title: report.excelTitle || report.name,
        subtitle: `${report.name} — Período: ${periodText}`,
        sheetName: 'Resumen',
        fileName,
        metadata: [
            { label: 'Reporte', value: report.name },
            { label: 'Período', value: periodText },
            { label: 'Registros', value: String(formattedRows.length) },
            { label: 'Horas Totales', value: `${totalHours.toFixed(2)} hrs` }
        ],
        columns,
        rows: formattedRows,
        totalsRow,
        detailRows: collectDetailRowsForCurrentPreview()
    });

    if (res && res.success) {
        window.NotificationUtils.success(`Excel corporativo generado: ${fileName}`);
        saveToReportHistory(fileName, reportType, Number(totalHours.toFixed(2)), Number(totalAmount.toFixed(2)), formattedRows.length, periodText);
        return true;
    }
    return false;
}

/**
 * Generar reporte Excel final con formato específico según el tipo
 */
async function generateFinalReport() {
    if (currentReportType === 'consolidado-tickets') {
        await exportTicketsConsolidadoExcel();
        return;
    }

    if (!currentReportType || !editablePreviewData || Object.keys(editablePreviewData).length === 0) {
        window.NotificationUtils.error('No hay datos para generar el reporte Excel');
        return;
    }
    
    console.log('📊 Generando Excel para:', currentReportType);
    
    try {
        if (currentReportType === 'remanente') {
            generateRemanenteExcel();
            return;
        }

        // Intentar primero el Excel Corporativo ARVIC (ExcelJS con formato y 2 hojas: Resumen + Detalle por Actividad/Ticket)
        const corporateOk = await exportStandardReportCorporateExcel(currentReportType);
        if (corporateOk) return;

        // Respaldo local SheetJS si el servidor no responde
        switch (currentReportType) {
            case 'pago-consultor-general':
                generatePagoGeneralExcel();
                break;
            case 'pago-consultor-especifico':
                generatePagoConsultorExcel();
                break;
            case 'cliente-soporte':
                generateClienteSoporteExcel();
                break;
            case 'proyecto-general':
                generateProyectoGeneralExcel();
                break;
            case 'proyecto-cliente':
                generateProyectoClienteExcel();
                break;
            case 'proyecto-consultor':
                generateProyectoConsultorExcel();
                break;
            default:
                throw new Error(`Tipo de reporte no implementado: ${currentReportType}`);
        }
        
    } catch (error) {
        console.error('❌ Error generando Excel:', error);
        window.NotificationUtils.error('Error al generar Excel: ' + error.message);
    }
}

/**
 * Generar Excel para Pago Consultor General con todos los consultores y sus soportes
 */

function generatePagoGeneralExcel() {
    console.log('Generando Excel - Pago Consultor General');
    
    const wb = XLSX.utils.book_new();
    const wsData = [];
    
    // Fila 1: Título fusionado
    wsData.push(['', '', '', '', 'RESUMEN DE PAGO A CONSULTOR', '', '', '']);
    
    // Fila 2: Espacio
    wsData.push(['', '', '', '', '', '', '', '']);
    
    // Fila 3: Headers
    wsData.push(['ID EMPRESA', 'CONSULTOR', 'SOPORTE', 'ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL']);
    
    // Filas de datos
    let totalHours = 0;
    let totalAmount = 0;
    
    Object.values(editablePreviewData).forEach(row => {
        wsData.push([
            row.idEmpresa || 'N/A',
            row.consultor || 'N/A',
            row.soporte || 'N/A',
            row.origen || 'N/A',                    // ✅ NUEVO
            row.modulo || 'N/A',                   // ✅ NUEVO
            parseFloat(row.editedTime || 0),
            parseFloat(row.editedTariff || 0),
            parseFloat(row.editedTotal || 0)
        ]);
        
        totalHours += parseFloat(row.editedTime || 0);
        totalAmount += parseFloat(row.editedTotal || 0);
    });
    
    // Fila de totales
    wsData.push(['', '', '', '', 'TOTALES', totalHours, '', totalAmount]);
    
    // Crear worksheet
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    
    // Aplicar estilos
    applyExcelStyling(ws, wsData, 'general');
    
    // Configurar merge para título (ajustado por nuevas columnas)
    ws['!merges'] = [{ s: { r: 0, c: 4 }, e: { r: 0, c: 7 } }];
    
    // Añadir worksheet
    XLSX.utils.book_append_sheet(wb, ws, 'Pago General');
    
    // Generar archivo
    const timestamp = new Date().toISOString().split('T')[0];
    const fileName = `Pago_Consultor_General_${timestamp}.xlsx`;
    
    XLSX.writeFile(wb, fileName);
    console.log('Excel generado:', fileName);
    saveToReportHistory(fileName, 'pago-consultor-general', totalHours, totalAmount);
}
/**
 * Generar Excel para Pago Consultor Específico por Soporte con su/sus soporte/s
 */
function generatePagoConsultorExcel() {
    console.log('Generando Excel - Pago Consultor Específico');
    
    const consultantName = document.getElementById('consultantFilter')?.selectedOptions[0]?.text || 'Consultor';
    
    const wb = XLSX.utils.book_new();
    const wsData = [];
    
    // Fila 1: Título
    wsData.push(['', '', '', '', 'PAGO A CONSULTOR', '', '', '']);
    
    // Fila 2: Información del consultor
    wsData.push(['', `CONSULTOR: ${consultantName}`, '', '', '', '', '', '']);
    
    // Fila 3: Espacio
    wsData.push(['', '', '', '', '', '', '', '']);
    
    // Fila 4: Headers 
    wsData.push(['ID EMPRESA', 'CONSULTOR', 'SOPORTE', 'ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL']);

    // Datos y totales
    let totalHours = 0;
    let totalAmount = 0;
    
    Object.values(editablePreviewData).forEach(row => {
        wsData.push([
            row.idEmpresa || 'N/A',
            row.consultor || 'N/A',
            row.soporte || 'N/A',
            row.origen || 'N/A',                    // ✅ NUEVO
            row.modulo || 'N/A',                    // ✅ CORREGIDO: módulo en columna MÓDULO
            parseFloat(row.editedTime || 0),
            parseFloat(row.editedTariff || 0),
            parseFloat(row.editedTotal || 0)
        ]);
        
        totalHours += parseFloat(row.editedTime || 0);
        totalAmount += parseFloat(row.editedTotal || 0);
    });
    
    wsData.push(['', '', '', '', 'TOTALES', totalHours, '', totalAmount]);
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    applyExcelStyling(ws, wsData, 'consultor');
    
    ws['!merges'] = [
        { s: { r: 0, c: 4 }, e: { r: 0, c: 7 } }, // Título (ajustado)
        { s: { r: 1, c: 1 }, e: { r: 1, c: 4 } }  // Nombre consultor
    ];
    
    XLSX.utils.book_append_sheet(wb, ws, "PAGO CONSULTOR");
    
    const fileName = generateFileName('PagoConsultor');
    XLSX.writeFile(wb, fileName);
    saveToReportHistory(fileName, 'pago-consultor-especifico', totalHours, totalAmount);
    
    window.NotificationUtils.success(`Excel generado: ${fileName}`);

    resetReportGenerator();
}

/**
 * Generar Excel para Cliente Soporte (vista simplificada)
 */
function generateClienteSoporteExcel() {
    console.log('Generando Excel - Cliente Soporte');
    
    const clientName = document.getElementById('clientFilter')?.selectedOptions[0]?.text || 'Cliente';
    
    const wb = XLSX.utils.book_new();
    const wsData = [];
    
    // Fila 1: Información del cliente
    wsData.push(['', `Cliente: ${clientName}`, '', '', '']);
    
    // Fila 2: Espacio
    wsData.push(['', '', '', '', '']);
    
    // Fila 3: Headers (estructura simplificada - sin ID Empresa ni Consultor)
    wsData.push(['SOPORTE', 'MÓDULO', 'TIEMPO', 'TARIFA MÓDULO', 'TOTAL']);

    // Datos
    let totalHours = 0;
    let totalAmount = 0;
    
    Object.values(editablePreviewData).forEach(row => {
        wsData.push([
            row.soporte || 'N/A',
            window.convertModuleToAcronym(row.modulo || 'N/A'),
            parseFloat(row.editedTime || 0),
            parseFloat(row.editedTariff || 0),
            parseFloat(row.editedTotal || 0)
        ]);
        
        totalHours += parseFloat(row.editedTime || 0);
        totalAmount += parseFloat(row.editedTotal || 0);
    });
    
    wsData.push(['', 'TOTALES', totalHours, '', totalAmount]);
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    applyExcelStyling(ws, wsData, 'cliente');
    
    ws['!merges'] = [{ s: { r: 0, c: 1 }, e: { r: 0, c: 3 } }]; // Cliente info
    
    XLSX.utils.book_append_sheet(wb, ws, "CLIENTE SOPORTE");
    
    const fileName = generateFileName('ClienteSoporte');
    XLSX.writeFile(wb, fileName);
    saveToReportHistory(fileName, 'cliente-soporte', totalHours, totalAmount);
    
    window.NotificationUtils.success(`Excel generado: ${fileName}`);

    resetReportGenerator();
}

/**
 * Generar Excel para Reporte Remanente (estructura dinámica por semanas) - VERSIÓN CORREGIDA CON PROYECTOS
 */
function generateRemanenteExcel() {
    console.log('📊 Generando Excel - Reporte Remanente con soporte específico');
    
    // Sincronizar inputs del usuario
    extraerDatosRemanente();
    
    const clientName = document.getElementById('clientFilter')?.selectedOptions[0]?.text || 'Cliente';
    const supportId = document.getElementById('supportTypeFilter')?.value;
    const supportName = document.getElementById('supportTypeFilter')?.selectedOptions[0]?.text || 'N/A';
    const monthName = document.getElementById('monthFilter')?.selectedOptions[0]?.text || 'Mes';
    
    // Verificar que hay datos editables
    if (!editablePreviewData || Object.keys(editablePreviewData).length === 0) {
        window.NotificationUtils.error('No hay datos para exportar');
        return;
    }
    
    const wb = XLSX.utils.book_new();
    const wsData = [];
    
    // Separar datos de soportes y proyectos
    const soporteData = Object.values(editablePreviewData).filter(row => row.type === 'soporte');
    const projectData = Object.values(editablePreviewData).filter(row => row.type === 'project');
    
    console.log(`📊 Exportando: ${soporteData.length} soportes, ${projectData.length} proyectos`);
    
    // === SECCIÓN DE SOPORTES (si hay) ===
    if (soporteData.length > 0) {
        // Obtener estructura de semanas del primer soporte
        const firstSupport = soporteData[0];
        const weekStructure = firstSupport.monthStructure;
        
        if (!weekStructure) {
            window.NotificationUtils.error('Error: estructura de semanas no encontrada');
            return;
        }
        
        console.log(`📅 Excel para ${weekStructure.totalWeeks} semanas: ${weekStructure.description}`);
        
        // Título de soportes
        const titleRowLength = 1 + (weekStructure.totalWeeks * 4);
        const titleRow = Array(titleRowLength).fill('');
        titleRow[Math.floor(titleRowLength / 2)] = 'REPORTE REMANENTE - SOPORTES';
        wsData.push(titleRow);
        
        // Información
        const infoRow = Array(titleRowLength).fill('');
        infoRow[1] = `Cliente: ${clientName}`;
        infoRow[4] = `Soporte: ${supportName}`;
        infoRow[7] = `Mes: ${monthName}`;
        infoRow[10] = `Semanas: ${weekStructure.totalWeeks}`;
        wsData.push(infoRow);
        
        // Espacio
        wsData.push(Array(titleRowLength).fill(''));
        
        // Headers dinámicos
        const headerRow1 = ['Total de Horas'];
        const headerRow2 = [''];
        
        for (let i = 1; i <= weekStructure.totalWeeks; i++) {
            const daysInWeek = weekStructure.distribution[i - 1] || 7;
            headerRow1.push(`SEMANA ${i} (${daysInWeek}d)`, '', '', '');
            headerRow2.push('MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL');
        }
        
        wsData.push(headerRow1);
        wsData.push(headerRow2);
        
        // Datos de soportes por módulo y semana
        let grandTotalHours = 0;
        let grandTotalAmount = 0;
        
        soporteData.forEach(row => {
            const totalHoras = row.totalHoras || 0;
            const dataRow = [totalHoras.toFixed ? totalHoras.toFixed(1) : totalHoras];
            
            for (let semana = 1; semana <= weekStructure.totalWeeks; semana++) {
                const semanaData = row[`semana${semana}`];
                
                if (semanaData && typeof semanaData === 'object') {
                    dataRow.push(
                        window.convertModuleToAcronym(row.modulo) || '-',
                        parseFloat(semanaData.tiempo || 0),
                        parseFloat(semanaData.tarifa || 0),
                        parseFloat(semanaData.total || 0)
                    );
                    grandTotalAmount += parseFloat(semanaData.total || 0);
                } else {
                    dataRow.push('-', 0, 0, 0);
                }
            }
            
            wsData.push(dataRow);
            grandTotalHours += totalHoras;
        });
        
        // Totales de soportes
        const totalsRow = [grandTotalHours.toFixed ? grandTotalHours.toFixed(1) : grandTotalHours];
        
        for (let semana = 1; semana <= weekStructure.totalWeeks; semana++) {
            const semanaTotalHours = soporteData.reduce((sum, row) => {
                const semanaData = row[`semana${semana}`];
                return sum + (semanaData ? parseFloat(semanaData.tiempo || 0) : 0);
            }, 0);
            
            const semanaTotalAmount = soporteData.reduce((sum, row) => {
                const semanaData = row[`semana${semana}`];
                return sum + (semanaData ? parseFloat(semanaData.total || 0) : 0);
            }, 0);
            
            totalsRow.push('TOTALES', semanaTotalHours, '', semanaTotalAmount);
        }
        
        wsData.push(totalsRow);
    }
    
    // === SECCIÓN DE PROYECTOS (si hay) ===
    if (projectData.length > 0) {
        // Espacio entre secciones
        wsData.push([]);
        wsData.push([]);
        
        // Título de proyectos
        wsData.push(['PROYECTOS DEL CLIENTE']);
        wsData.push([]);
        
        // Headers de proyectos
        wsData.push(['PROYECTO', 'MÓDULO', 'TOTAL HORAS', 'TARIFA', 'TOTAL']);
        
        // Datos de proyectos
        let projectTotalHours = 0;
        let projectTotalAmount = 0;
        
        // Agrupar por proyecto
        const projectGroups = {};
        projectData.forEach(row => {
            const projectName = row.projectName || 'Proyecto Sin Nombre';
            if (!projectGroups[projectName]) {
                projectGroups[projectName] = [];
            }
            projectGroups[projectName].push(row);
        });
        
        // Generar filas por proyecto
        Object.entries(projectGroups).forEach(([projectName, modules]) => {
            // Header del proyecto
            wsData.push([projectName, '', '', '', '']);
            
            // Módulos del proyecto
            modules.forEach(row => {
                const hours = parseFloat(row.editedTime || row.totalHours || 0);
                const tariff = parseFloat(row.editedTariff || row.tarifa || 0);
                const total = parseFloat(row.editedTotal || row.total || 0);
                
                wsData.push([
                    '',
                    window.convertModuleToAcronym(row.moduleName) || 'MSN',
                    hours,
                    tariff,
                    total
                ]);
                
                projectTotalHours += hours;
                projectTotalAmount += total;
            });
        });
        
        // Totales de proyectos
        wsData.push([]);
        wsData.push(['TOTAL PROYECTOS', '', projectTotalHours, '', projectTotalAmount]);
    }
    
    // === SECCIÓN DE DIFERENCIA DE HORAS (si hay y supera 150) ===
    let totalSoporteHours = soporteData.reduce((sum, row) => sum + (row.totalHoras || 0), 0);
    if (totalSoporteHours > 150 && window.differenceTableData && window.differenceTableData.length > 0) {
        // Espacio entre secciones
        wsData.push([]);
        wsData.push([]);
        
        // Título de diferencia
        wsData.push(['DIFERENCIA DE HORAS', '', '', '', '']);
        wsData.push([]);
        
        // Headers de diferencia
        wsData.push(['FACTURA', 'CONCEPTO', 'HORAS/TIEMPO', 'TARIFA', 'TOTAL']);
        
        // Fila Diferencia para OC
        const diffHours = totalSoporteHours - 150;
        wsData.push(['-', 'Diferencia para OC', diffHours, '', '']);
        
        // Filas del administrador
        let grandTotalDiffAmount = 0;
        window.differenceTableData.forEach(row => {
            const horas = parseFloat(row.tiempo || 0);
            const tarifa = parseFloat(row.tarifa || 0);
            const total = parseFloat(row.total || 0);
            
            wsData.push([
                row.factura || '',
                row.concepto || '',
                horas,
                tarifa,
                total
            ]);
            grandTotalDiffAmount += total;
        });
        
        // Fila de total de diferencia
        wsData.push([]);
        wsData.push(['', 'Orden de Compra Pendiente', '', '', grandTotalDiffAmount]);
    }
    
    // Crear worksheet
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    applyExcelStyling(ws, wsData, 'remanente');
    
    XLSX.utils.book_append_sheet(wb, ws, "REPORTE REMANENTE");
    
    const fileName = generateFileName('ReporteRemanente');
    XLSX.writeFile(wb, fileName);
    
    const totalHours = (soporteData.reduce((sum, row) => sum + (row.totalHoras || 0), 0)) + 
                      (projectData.reduce((sum, row) => sum + parseFloat(row.editedTime || row.totalHours || 0), 0));
    
    const totalAmount = (soporteData.reduce((sum, row) => {
        if (!row.monthStructure) return sum;
        let rowTotal = 0;
        for (let i = 1; i <= row.monthStructure.totalWeeks; i++) {
            const semanaData = row[`semana${i}`];
            if (semanaData) rowTotal += parseFloat(semanaData.total || 0);
        }
        return sum + rowTotal;
    }, 0)) + (projectData.reduce((sum, row) => sum + parseFloat(row.editedTotal || row.total || 0), 0));
    
    saveToReportHistory(fileName, 'remanente', totalHours, totalAmount);
    
    window.NotificationUtils.success(`Excel Remanente generado: ${fileName} (${soporteData.length + projectData.length} elementos)`);

    resetReportGenerator();
}

/**
 * Generar Excel para Proyecto General
 */
function generateProyectoGeneralExcel() {
    console.log('📋 Generando Excel - Proyecto General');
    
    const wb = XLSX.utils.book_new();
    const wsData = [];
    
    wsData.push(['', '', 'Proyecto: General', '', '', '']);
    wsData.push(['', '', '', '', '', '']);
    wsData.push(['ID EMPRESA', 'CONSULTOR', 'MÓDULO', 'TIEMPO', 'TARIFA MÓDULO', 'TOTAL']);
    
    let totalHours = 0;
    let totalAmount = 0;
    
    Object.values(editablePreviewData).forEach(row => {
        wsData.push([
            row.idEmpresa || 'N/A',
            row.consultor || 'N/A',
            window.convertModuleToAcronym(row.modulo || 'N/A'),
            parseFloat(row.editedTime || 0),
            parseFloat(row.editedTariff || 0),
            parseFloat(row.editedTotal || 0)
        ]);
        
        totalHours += parseFloat(row.editedTime || 0);
        totalAmount += parseFloat(row.editedTotal || 0);
    });
    
    wsData.push(['', '', 'TOTALES', totalHours, '', totalAmount]);
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    applyExcelStyling(ws, wsData, 'proyecto');
    
    ws['!merges'] = [{ s: { r: 0, c: 2 }, e: { r: 0, c: 4 } }];
    
    XLSX.utils.book_append_sheet(wb, ws, "PROYECTO GENERAL");
    
    const fileName = generateFileName('ProyectoGeneral');
    XLSX.writeFile(wb, fileName);
    saveToReportHistory(fileName, 'proyecto-general', totalHours, totalAmount);
    
    window.NotificationUtils.success(`Excel generado: ${fileName}`);

    resetReportGenerator();
}

/**
 * Generar Excel para Proyecto Cliente (vista simplificada)
 */
function generateProyectoClienteExcel() {
    console.log('🏢 Generando Excel - Proyecto Cliente');
    
    const clientName = document.getElementById('clientFilter')?.selectedOptions[0]?.text || 'Cliente';
    
    const wb = XLSX.utils.book_new();
    const wsData = [];
    
    wsData.push(['', `Proyecto: ${clientName}`, '', '']);
    wsData.push(['', '', '', '']);
    wsData.push(['MÓDULO', 'TIEMPO', 'TARIFA MÓDULO', 'TOTAL']);

    let totalHours = 0;
    let totalAmount = 0;
    
    Object.values(editablePreviewData).forEach(row => {
        wsData.push([
            window.convertModuleToAcronym(row.modulo || 'N/A'),
            parseFloat(row.editedTime || 0),
            parseFloat(row.editedTariff || 0),
            parseFloat(row.editedTotal || 0)
        ]);
        
        totalHours += parseFloat(row.editedTime || 0);
        totalAmount += parseFloat(row.editedTotal || 0);
    });
    
    wsData.push(['TOTALES', totalHours, '', totalAmount]);
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    applyExcelStyling(ws, wsData, 'proyecto-cliente');
    
    ws['!merges'] = [{ s: { r: 0, c: 1 }, e: { r: 0, c: 2 } }];
    
    XLSX.utils.book_append_sheet(wb, ws, "PROYECTO CLIENTE");
    
    const fileName = generateFileName('ProyectoCliente');
    XLSX.writeFile(wb, fileName);
    saveToReportHistory(fileName, 'proyecto-cliente', totalHours, totalAmount);
    
    window.NotificationUtils.success(`Excel generado: ${fileName}`);

    resetReportGenerator();
}

/**
 * Generar Excel para Proyecto Consultor
 */
function generateProyectoConsultorExcel() {
    console.log('Generando Excel - Proyecto Consultor');

    const consultantName = document.getElementById('consultantFilter')?.selectedOptions[0]?.text || 'Consultor';
    
    const wb = XLSX.utils.book_new();
    const wsData = [];
    
    wsData.push(['', '', '', `Proyecto: ${consultantName}`, '', '', '']);
    wsData.push(['', '', '', '', '', '', '']);
    wsData.push(['ID EMPRESA', 'CONSULTOR', 'ORIGEN', 'MÓDULO', 'TIEMPO', 'TARIFA', 'TOTAL']);

    let totalHours = 0;
    let totalAmount = 0;
    
    Object.values(editablePreviewData).forEach(row => {
        wsData.push([
            row.idEmpresa || 'N/A',
            row.consultor || 'N/A',
            row.origen || 'N/A',                    // ✅ NUEVO
            row.modulo || 'N/A',                   // ✅ NUEVO
            parseFloat(row.editedTime || 0),
            parseFloat(row.editedTariff || 0),
            parseFloat(row.editedTotal || 0)
        ]);
        
        totalHours += parseFloat(row.editedTime || 0);
        totalAmount += parseFloat(row.editedTotal || 0);
    });
    
    wsData.push(['', '', '', 'TOTALES', totalHours, '', totalAmount]);
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    applyExcelStyling(ws, wsData, 'proyecto-consultor');
    
    ws['!merges'] = [{ s: { r: 0, c: 3 }, e: { r: 0, c: 5 } }];
    
    XLSX.utils.book_append_sheet(wb, ws, "PROYECTO CONSULTOR");
    
    const fileName = generateFileName('ProyectoConsultor');
    XLSX.writeFile(wb, fileName);
    saveToReportHistory(fileName, 'proyecto-consultor', totalHours, totalAmount);
    
    window.NotificationUtils.success(`Excel generado: ${fileName}`);

    resetReportGenerator();
}

/**
 * Aplicar estilos básicos a worksheet de Excel
 */
function applyExcelStyling(ws, wsData, reportType) {
    // Configurar anchos de columna
    const colWidths = [];
    
    switch (reportType) {
        case 'remanente':
            // Columnas más anchas para estructura semanal
            colWidths.push(
                { wch: 15 }, // Total Horas
                { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, // Semana 1
                { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, // Semana 2
                { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, // Semana 3
                { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 12 }  // Semana 4
            );
            break;
        case 'cliente':
        case 'proyecto-cliente':
            // Estructura simplificada
            colWidths.push(
                { wch: 25 }, // Soporte/Modulo
                { wch: 15 }, // Modulo/Tiempo
                { wch: 10 }, // Tiempo/Tarifa
                { wch: 15 }, // Tarifa/Total
                { wch: 15 }  // Total
            );
            break;
        default:
            // Estructura estándar
            colWidths.push(
                { wch: 12 }, // ID Empresa
                { wch: 20 }, // Consultor
                { wch: 25 }, // Soporte/Modulo
                { wch: 20 }, // Modulo
                { wch: 10 }, // Tiempo
                { wch: 15 }, // Tarifa
                { wch: 15 }  // Total
            );
    }
    
    ws['!cols'] = colWidths;
    
    // Aplicar estilos básicos a celdas
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
    
    for (let row = range.s.r; row <= range.e.r; row++) {
        for (let col = range.s.c; col <= range.e.c; col++) {
            const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
            const cell = ws[cellAddress];
            
            if (!cell) continue;
            
            // Inicializar estilo si no existe
            if (!cell.s) cell.s = {};
            
            // Verificar si es la fila de Orden de Compra Pendiente (total de diferencia)
            let isOrderCompraRow = false;
            for (let c = range.s.c; c <= range.e.c; c++) {
                const cAddress = XLSX.utils.encode_cell({ r: row, c: c });
                const cCell = ws[cAddress];
                if (cCell && (cCell.v === 'Orden de Compra Pendiente' || cCell.v === 'TOTAL PROYECTOS')) {
                    isOrderCompraRow = true;
                    break;
                }
            }

            // Estilos para headers (fila 2 o 3 según reporte, o 3/4 para remanente)
            const headerRow = reportType === 'remanente' ? 4 : (reportType === 'cliente' ? 2 : 2);
            const isHeader = (reportType === 'remanente' && (row === 3 || row === 4)) || (reportType !== 'remanente' && row === headerRow);
            
            if (isHeader) {
                cell.s = {
                    fill: { pattern: "solid", fgColor: { rgb: "1B3A5C" } },
                    font: { bold: true, color: { rgb: "FFFFFF" } },
                    alignment: { horizontal: "center", vertical: "center" },
                    border: {
                        top: { style: "thin", color: { rgb: "000000" } },
                        bottom: { style: "thin", color: { rgb: "000000" } },
                        left: { style: "thin", color: { rgb: "000000" } },
                        right: { style: "thin", color: { rgb: "000000" } }
                    }
                };
            }
            // Estilos para la fila de Orden de Compra Pendiente (Fondo verde)
            else if (isOrderCompraRow) {
                cell.s = {
                    fill: { pattern: "solid", fgColor: { rgb: "E2F0D9" } },
                    font: { bold: true, color: { rgb: "375623" } },
                    alignment: { horizontal: "center", vertical: "center" },
                    border: {
                        top: { style: "thin", color: { rgb: "A9D08E" } },
                        bottom: { style: "thin", color: { rgb: "A9D08E" } },
                        left: { style: "thin", color: { rgb: "A9D08E" } },
                        right: { style: "thin", color: { rgb: "A9D08E" } }
                    }
                };
            }
            // Estilos para títulos (primera fila)
            else if (row === 0) {
                cell.s = {
                    font: { bold: true, size: 14, color: { rgb: "1E40AF" } },
                    alignment: { horizontal: "center", vertical: "center" }
                };
            }
            // Estilos para fila de totales (última fila, si no es Orden de Compra)
            else if (row === range.e.r) {
                cell.s = {
                    fill: { pattern: "solid", fgColor: { rgb: "F1F5F9" } },
                    font: { bold: true },
                    alignment: { horizontal: "center", vertical: "center" },
                    border: {
                        top: { style: "medium", color: { rgb: "000000" } },
                        bottom: { style: "medium", color: { rgb: "000000" } },
                        left: { style: "thin", color: { rgb: "000000" } },
                        right: { style: "thin", color: { rgb: "000000" } }
                    }
                };
            }
            // Estilos para datos normales
            else if (row > headerRow) {
                cell.s = {
                    alignment: { horizontal: "center", vertical: "center" },
                    border: {
                        top: { style: "thin", color: { rgb: "E5E7EB" } },
                        bottom: { style: "thin", color: { rgb: "E5E7EB" } },
                        left: { style: "thin", color: { rgb: "E5E7EB" } },
                        right: { style: "thin", color: { rgb: "E5E7EB" } }
                    }
                };
                
                // Alternar colores de fila
                if ((row - headerRow) % 2 === 0) {
                    cell.s.fill = { pattern: "solid", fgColor: { rgb: "F9FAFB" } };
                }
            }
            
            // Formato de moneda para columnas de dinero
            if (typeof cell.v === 'number' && (col === range.e.c || cellAddress.includes('TOTAL') || isOrderCompraRow)) {
                cell.s.numFmt = '"$"#,##0.00';
            }
        }
    }
}

/**
 * Generar nombre de archivo único
 */
function getCurrentAdminName() {
    try {
        const u = window.AuthSys?.getCurrentUser?.();
        if (u && u.name) return u.name;
        const session = JSON.parse(localStorage.getItem('arvic_current_session') || 'null');
        if (session?.user?.name) return session.user.name;
    } catch (e) {}
    return 'Administrador';
}

function getCurrentAdminFileTag() {
    const rawName = getCurrentAdminName().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const parts = rawName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1]}`.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10) || 'ADMIN';
    }
    return rawName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10) || 'ADMIN';
}

function generateFileName(reportPrefix) {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
    const timeStr = now.toTimeString().slice(0, 5).replace(':', ''); // HHMM
    
    // Obtener información adicional según filtros
    let suffix = '';
    
    if (currentReportType.includes('consultor-especifico') || currentReportType.includes('proyecto-consultor')) {
        const consultantName = document.getElementById('consultantFilter')?.selectedOptions[0]?.text?.split(' ')[0] || 'Consultor';
        suffix = `_${consultantName}`;
    } else if (currentReportType.includes('cliente')) {
        const clientName = document.getElementById('clientFilter')?.selectedOptions[0]?.text?.split(' ')[0] || 'Cliente';
        suffix = `_${clientName}`;
    } else if (currentReportType === 'remanente') {
        const monthValue = document.getElementById('monthFilter')?.value || '';
        suffix = `_${monthValue.replace('-', '')}`;
    }
    
    const adminTag = getCurrentAdminFileTag();
    return `${reportPrefix}${suffix}_${adminTag}_${dateStr}_${timeStr}.xlsx`;
}

/**
 * Guardar reporte en historial
 */
async function saveToReportHistory(fileName, reportType, totalHours, totalAmount, recordCount = null, dateRange = null) {
    try {
        let finalRecordCount = recordCount;
        if (finalRecordCount === null) {
            finalRecordCount = Object.keys(editablePreviewData || {}).length;
        }

        let finalDateRange = dateRange;
        if (finalDateRange === null) {
            finalDateRange = getDateRangeText();
        }

        const reportData = {
            fileName: fileName,
            reportType: reportType, 
            generatedBy: getCurrentAdminName(),
            dateRange: finalDateRange,
            recordCount: finalRecordCount,
            totalHours: totalHours,
            totalAmount: totalAmount
        };
        
        const saveResult = await window.PortalDB.saveGeneratedReport(reportData);
        
        if (saveResult.success) {
            console.log('✅ Reporte guardado en historial:', fileName);
            // Actualizar contadores del sidebar
            if (typeof updateSidebarCounts === 'function') {
                await updateSidebarCounts();
            }
            // Actualizar tabla en tiempo real
            if (typeof updateGeneratedReportsList === 'function') {
                await updateGeneratedReportsList();
            }
        } else {
            console.error('❌ Error guardando en historial:', saveResult.message);
        }
        
    } catch (error) {
        console.error('❌ Error guardando reporte en historial:', error);
    }
}

/**
 * Obtener texto descriptivo del rango de fechas actual
 */
function getDateRangeText() {
    const timeFilter = document.getElementById('timeFilter');
    if (!timeFilter) return 'Período no especificado';
    
    switch (timeFilter.value) {
        case 'week':
            return 'Esta Semana';
        case 'month':
            return 'Este Mes';
        case 'custom':
            const startDate = document.getElementById('startDate')?.value;
            const endDate = document.getElementById('endDate')?.value;
            if (startDate && endDate) {
                return `${startDate} al ${endDate}`;
            }
            return 'Rango personalizado';
        case 'all':
            return 'Todas las fechas';
        default:
            return 'Período no especificado';
    }
}



// Inicializar cuando se carga la sección
document.addEventListener('DOMContentLoaded', function() {
    // Esperamos un poco para asegurar que todo esté cargado
    setTimeout(() => {
        if (currentSection === 'generar-reporte') {
            initializeReportSelector();
        }
    }, 500);
});

// Asegurar inicialización cuando se cambia a la sección de reportes
function ensureReportSelectorInitialized() {
    const reportGrid = document.getElementById('reportGrid');
    if (reportGrid && reportGrid.children.length === 0) {
        initializeReportSelector();
    }
}

console.log('✅ Funciones de generación de reportes cargadas correctamente');

// ===================================================================
// FUNCIONES DE CÁLCULO DE MARGEN PARA TARIFAS
// ===================================================================

/**
 * Calcular margen entre tarifas
 */
function calculateMargen(tarifaConsultor, tarifaCliente) {
    const consultor = parseFloat(tarifaConsultor) || 0;
    const cliente = parseFloat(tarifaCliente) || 0;
    return cliente - consultor;
}

/**
 * Calcular porcentaje de margen
 */
function calculateMargenPorcentaje(tarifaConsultor, tarifaCliente) {
    const consultor = parseFloat(tarifaConsultor) || 0;
    const cliente = parseFloat(tarifaCliente) || 0;
    
    if (consultor === 0) return 0;
    
    const margen = cliente - consultor;
    return (margen / consultor) * 100;
}

/**
 * Formatear moneda
 */
function formatCurrency(value) {
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(value);
}

/**
 * Actualizar display de margen para asignaciones de soporte
 */
function updateAssignMargen() {
    const tarifaConsultor = document.getElementById('assignTarifaConsultor').value;
    const tarifaCliente = document.getElementById('assignTarifaCliente').value;
    
    const margen = calculateMargen(tarifaConsultor, tarifaCliente);
    const porcentaje = calculateMargenPorcentaje(tarifaConsultor, tarifaCliente);
    
    const margenElement = document.getElementById('assignMargen');
    const porcentajeElement = document.getElementById('assignMargenPorcentaje');
    const warningElement = document.getElementById('assignMargenWarning');
    
    // Actualizar valor
    margenElement.textContent = formatCurrency(margen);
    porcentajeElement.textContent = `(${porcentaje.toFixed(1)}%)`;
    
    // Aplicar clase según si es positivo o negativo
    if (margen < 0) {
        margenElement.classList.add('negative');
        warningElement.style.display = 'block';
    } else {
        margenElement.classList.remove('negative');
        warningElement.style.display = 'none';
    }
}

/**
 * Actualizar display de margen para asignaciones de proyecto
 */
function updateProjectAssignMargen() {
    const tarifaConsultor = document.getElementById('projectAssignTarifaConsultor').value;
    const tarifaCliente = document.getElementById('projectAssignTarifaCliente').value;
    
    const margen = calculateMargen(tarifaConsultor, tarifaCliente);
    const porcentaje = calculateMargenPorcentaje(tarifaConsultor, tarifaCliente);
    
    const margenElement = document.getElementById('projectAssignMargen');
    const porcentajeElement = document.getElementById('projectAssignMargenPorcentaje');
    const warningElement = document.getElementById('projectAssignMargenWarning');
    
    // Actualizar valor
    margenElement.textContent = formatCurrency(margen);
    porcentajeElement.textContent = `(${porcentaje.toFixed(1)}%)`;
    
    // Aplicar clase según si es positivo o negativo
    if (margen < 0) {
        margenElement.classList.add('negative');
        warningElement.style.display = 'block';
    } else {
        margenElement.classList.remove('negative');
        warningElement.style.display = 'none';
    }
}

/**
 * Inicializar listeners para campos de tarifa (soporte)
 */
function initializeTarifaListeners() {
    const tarifaConsultorInput = document.getElementById('assignTarifaConsultor');
    const tarifaClienteInput = document.getElementById('assignTarifaCliente');
    
    if (tarifaConsultorInput) {
        tarifaConsultorInput.addEventListener('input', updateAssignMargen);
    }
    
    if (tarifaClienteInput) {
        tarifaClienteInput.addEventListener('input', updateAssignMargen);
    }
}

/**
 * Inicializar listeners para campos de tarifa (proyecto)
 */
function initializeProjectTarifaListeners() {
    const tarifaConsultorInput = document.getElementById('projectAssignTarifaConsultor');
    const tarifaClienteInput = document.getElementById('projectAssignTarifaCliente');
    
    if (tarifaConsultorInput) {
        tarifaConsultorInput.addEventListener('input', updateProjectAssignMargen);
    }
    
    if (tarifaClienteInput) {
        tarifaClienteInput.addEventListener('input', updateProjectAssignMargen);
    }
}

// ===================================================================
// GESTIÓN DEL TARIFARIO
// ===================================================================

let currentTarifarioFilter = 'all';

/**
 * Cargar datos del tarifario
 */
async function loadTarifario() {
    console.log('Cargando tarifario...');

    await loadCurrentData();
    
    if (!currentData || !currentData.users) {
        console.warn('currentData no disponible');
        return;
    }
    
    const tarifario = await window.PortalDB.getTarifario();
    const tarifarioArray = Array.isArray(tarifario) ? tarifario : Object.values(tarifario);
    
    console.log('Tarifario cargado:', tarifarioArray.length, 'entradas');
    
    // Con el await esperamos a que termine las peticiones a la base de datos antes de actualizar las tablas
    await updateTarifarioTable(currentTarifarioFilter);
    await updateConsultoresTable();
    await updateTarifarioStats();
    
    // Una vez que todo cargó, actualizamos el contador en el sidebar
    const sidebarBadge = document.getElementById('sidebarTarifarioCount');
    if (sidebarBadge) {
        sidebarBadge.textContent = tarifarioArray.length;
        console.log('Contador de tarifario actualizado:', tarifarioArray.length);
    }
}

/**
 * Actualizar tabla de unión (principal)
 */
async function updateTarifarioTable() {
    const tbody = document.getElementById('tarifarioTableBody');
    if (!tbody) return;
    
    const tarifario = await window.PortalDB.getTarifario();
    const allTarifas = Array.isArray(tarifario) ? tarifario : Object.values(tarifario);
    
    // Renderizar panel rápido de Asignaciones Pendientes de Tarifa (creadas por Project Managers)
    renderPendingRatesQuickPanel(allTarifas);

    // ✅ CORRECCIÓN: Aplicar filtro usando assignmentType (no 'tipo')
    let tarifas = allTarifas;
    if (currentTarifarioFilter !== 'all') {
        tarifas = allTarifas.filter(t => t.assignmentType === currentTarifarioFilter);
    }
    
    // Actualizar contador
    const countElement = document.getElementById('tarifarioCount');
    if (countElement) {
        countElement.textContent = `${tarifas.length} asignaciones`;
    }
    
    // Limpiar tabla
    tbody.innerHTML = '';
    
    // Si no hay datos
    if (tarifas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="empty-state-cell">
                    <div class="empty-state">
                        <div class="empty-state-icon"><i class="fa-solid fa-money-bill-wave"></i></div>
                        <div class="empty-state-title">No hay tarifas con este filtro</div>
                        <div class="empty-state-desc">Prueba con otro filtro o crea nuevas asignaciones</div>
                    </div>
                </td>
            </tr>
        `;
        applyTablePagination('tarifarioTableBody');
        return;
    }
    
    // Renderizar filas
    tarifas.forEach(tarifa => {
        const row = createTarifaRow(tarifa);
        tbody.appendChild(row);
    });

    const searchInput = document.getElementById('searchTarifario');
    if (searchInput && searchInput.value.trim()) {
        filterCrudTable('tarifario');
    } else {
        applyTablePagination('tarifarioTableBody');
    }
}

/**
 * Crear fila de tarifa
 */
function createTarifaRow(tarifa) {
    const row = document.createElement('tr');
    
    let tipoIcon = '<i class="fa-solid fa-question"></i>';
    let tipoLabel = 'Desconocido';
    
    if (tarifa.assignmentType === 'support') {
        tipoIcon = '<i class="fa-solid fa-headset"></i>';
        tipoLabel = 'Soporte';
    } else if (tarifa.assignmentType === 'project') {
        tipoIcon = '<i class="fa-solid fa-folder-open"></i>';
        tipoLabel = 'Proyecto';
    } else if (tarifa.assignmentType === 'task') {
        tipoIcon = '<i class="fa-solid fa-tasks"></i>';
        tipoLabel = 'Tarea';
    }
    
    const margen = parseFloat(tarifa.margen || 0);
    const margenPorcentaje = parseFloat(tarifa.margenPorcentaje || 0);
    row.dataset.searchable = [
        tarifa.assignmentType,
        tarifa.assignmentId,
        tarifa.moduloNombre,
        tarifa.consultorNombre,
        tarifa.empresaNombre,
        tarifa.clienteNombre,
        tarifa.trabajoNombre
    ].filter(Boolean).join(' ').toLowerCase();
    
    row.innerHTML = `
        <td>${tipoIcon} ${tipoLabel}</td>
        <td><strong>${tarifa.assignmentId || 'N/A'}</strong></td>
        <td>${tarifa.moduloNombre || 'Sin módulo'}</td>
        <td>${tarifa.consultorNombre || 'Sin consultor'}</td>
        <td>${tarifa.empresaNombre || tarifa.clienteNombre || 'Sin cliente'}</td>
        <td>${tarifa.trabajoNombre || 'Sin trabajo'}</td>
        <td class="editable-cell" 
            data-tarifa-id="${tarifa.assignmentId}" 
            data-field="costoConsultor"
            onclick="editTarifaInline('${tarifa.assignmentId}', 'costoConsultor')"
            style="cursor: pointer;">
            <span class="tarifa-value">$${parseFloat(tarifa.costoConsultor || 0).toFixed(2)}</span>
            <i class="fa-solid fa-edit" style="opacity: 0.5; margin-left: 5px; font-size: 12px;"></i>
        </td>
        <td class="editable-cell" 
            data-tarifa-id="${tarifa.assignmentId}" 
            data-field="costoCliente"
            onclick="editTarifaInline('${tarifa.assignmentId}', 'costoCliente')"
            style="cursor: pointer;">
            <span class="tarifa-value">$${parseFloat(tarifa.costoCliente || 0).toFixed(2)}</span>
            <i class="fa-solid fa-edit" style="opacity: 0.5; margin-left: 5px; font-size: 12px;"></i>
        </td>
        <td>
            <strong>$${margen.toFixed(2)}</strong>
            <span class="badge ${margenPorcentaje >= 30 ? 'badge-success' : margenPorcentaje >= 15 ? 'badge-warning' : 'badge-danger'}">
                ${margenPorcentaje.toFixed(1)}%
            </span>
        </td>
        <td>
            <div class="action-buttons">
                <button class="action-btn btn-view" onclick="viewTarifaDetails('${tarifa.assignmentId}')" title="Ver detalles">
                    <i class="fa-solid fa-eye"></i>
                </button>
            </div>
        </td>
    `;
    
    return row;
}

/**
 * Actualizar tabla de consultores
 */
 async function updateConsultoresTable() {  // ✅ Agregar async si no lo tiene
    console.log('👥 Actualizando tabla de consultores...');
    
    const tbody = document.getElementById('tarifarioConsultoresTableBody');
    if (!tbody) {
        console.error('❌ tarifarioConsultoresTableBody no encontrado');
        return;
    }
    
    const tarifario = await window.PortalDB.getTarifario();  // ✅ Agregar await
    const tarifas = Array.isArray(tarifario) ? tarifario : Object.values(tarifario);
    
    // Agrupar por consultor
    const consultoresMap = {};
    
    tarifas.forEach(tarifa => {
        const consultorId = tarifa.consultorId;
        
        if (!consultorId || consultorId === 'undefined') {
            console.warn('⚠️ Tarifa sin consultorId válido:', tarifa);
            return;
        }
        
        if (!consultoresMap[consultorId]) {
            consultoresMap[consultorId] = {
                id: consultorId,
                nombre: tarifa.consultorNombre || 'Nombre no disponible',  // ✅ Valor por defecto
                totalAsignaciones: 0,
                modulos: new Set(),
                clientes: new Set(),
                sumaTarifas: 0
            };
        }
        
        consultoresMap[consultorId].totalAsignaciones++;
        
        // Agregar módulo si existe
        if (tarifa.moduloNombre && tarifa.moduloNombre !== 'undefined') {
            consultoresMap[consultorId].modulos.add(tarifa.moduloNombre);
        }
        
        // Agregar cliente si existe
        if (tarifa.clienteNombre && tarifa.clienteNombre !== 'undefined') {
            consultoresMap[consultorId].clientes.add(tarifa.clienteNombre);
        }
        
        // Sumar tarifa
        consultoresMap[consultorId].sumaTarifas += (tarifa.costoConsultor || 0);
    });
    
    const consultores = Object.values(consultoresMap);
    
    console.log('📊 Consultores procesados:', consultores.length);
    
    // Actualizar contador
    const countElement = document.getElementById('consultoresCount');
    if (countElement) {
        countElement.textContent = `${consultores.length} consultores`;
    }
    
    // Limpiar tabla
    tbody.innerHTML = '';
    
    // Si no hay consultores
    if (consultores.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state-cell">
                    <div class="empty-state">
                        <div class="empty-state-icon"><i class="fa-solid fa-user"></i></div>
                        <div class="empty-state-title">No hay consultores con asignaciones</div>
                        <div class="empty-state-desc">Asigne proyectos o soportes a consultores para ver el resumen</div>
                    </div>
                </td>
            </tr>
        `;
        applyTablePagination('tarifarioConsultoresTableBody');
        return;
    }
    
    // Renderizar filas
    consultores.forEach(consultor => {
        const promedioTarifa = consultor.totalAsignaciones > 0 
            ? (consultor.sumaTarifas / consultor.totalAsignaciones) 
            : 0;
        
        const row = document.createElement('tr');
        row.dataset.searchable = [
            consultor.id,
            consultor.nombre,
            ...Array.from(consultor.modulos),
            ...Array.from(consultor.clientes)
        ].filter(Boolean).join(' ').toLowerCase();
        row.innerHTML = `
            <td><strong>${consultor.id}</strong></td>
            <td>${consultor.nombre}</td>
            <td>${consultor.totalAsignaciones}</td>
            <td>${consultor.modulos.size > 0 ? Array.from(consultor.modulos).join(', ') : 'N/A'}</td>
            <td>${consultor.clientes.size > 0 ? Array.from(consultor.clientes).join(', ') : 'N/A'}</td>
            <td><strong>$${promedioTarifa.toFixed(2)}</strong></td>
        `;
        tbody.appendChild(row);
    });

    applyTablePagination('tarifarioConsultoresTableBody');
    
    console.log('✅ Tabla de consultores actualizada');
}

/**
 * Actualizar estadísticas del tarifario
 */
async function updateTarifarioStats() {  
    const tarifario = await window.PortalDB.getTarifario(); 
    const tarifas = Array.isArray(tarifario) ? tarifario : Object.values(tarifario);
    
    console.log('📊 Tarifario recibido:', tarifas.length, 'entradas');
    
    // Calcular estadísticas
    const totalAsignaciones = tarifas.length;
    const totalConsultores = tarifas.length > 0 ? new Set(tarifas.map(t => t.consultorId || t.userId)).size : 0;
    
    // Sumar el margen (ya viene calculado desde la BD)
    let totalMargen = 0;
    tarifas.forEach(t => {
        // Usar el campo 'margen' si existe, sino calcularlo
        if (t.margen !== undefined && t.margen !== null) {
            totalMargen += parseFloat(t.margen) || 0;
        } else {
            const consultor = parseFloat(t.costoConsultor || t.tarifaConsultor) || 0;
            const cliente = parseFloat(t.costoCliente || t.tarifaCliente) || 0;
            totalMargen += (cliente - consultor);
        }
    });
    
    const margenPromedio = totalAsignaciones > 0 ? totalMargen / totalAsignaciones : 0;
    
    // Actualizar elementos individuales en el DOM
    const totalAsignacionesEl = document.getElementById('totalAsignaciones');
    const margenPromedioEl = document.getElementById('margenPromedio');
    const totalConsultoresEl = document.getElementById('totalConsultores');
    
    if (totalAsignacionesEl) {
        totalAsignacionesEl.textContent = totalAsignaciones;
    }
    
    if (margenPromedioEl) {
        margenPromedioEl.textContent = `$${margenPromedio.toLocaleString('es-MX', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    }
    
    if (totalConsultoresEl) {
        totalConsultoresEl.textContent = totalConsultores;
    }
    
    console.log('📊 Estadísticas de tarifario actualizadas:', {
        totalAsignaciones,
        totalConsultores,
        totalMargen,
        margenPromedio
    });
}

/**
 * Filtrar tarifario por tipo
 */
function filterTarifarioByType(type) {
    console.log(`🔍 Filtrando tarifario por: ${type}`);
    currentTarifarioFilter = type;
    
    // Actualizar botones activos
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === type) {
            btn.classList.add('active');
        }
    });
    
    updateTarifarioTable();
}

/**
 * Ver detalles de una tarifa
 */
async function viewTarifaDetails(assignmentId) {
    const tarifario = await window.PortalDB.getTarifario();
    const tarifa = Object.values(tarifario).find(t => t.assignmentId === assignmentId);
    
    if (!tarifa) {
        window.NotificationUtils.error('Tarifa no encontrada');
        console.error('No se encontró tarifa para assignmentId:', assignmentId);
        return;
    }
    
    console.log('Mostrando detalles de tarifa:', tarifa);
    
    const detalles = `
═══════════════════════════════════════
Detalles de Tarifa
═══════════════════════════════════════

Id: ${tarifa.tarifarioId}
Tipo: ${tarifa.tipo.toUpperCase()}
Id de Asignación: ${tarifa.assignmentId}

Consultor
   Nombre: ${tarifa.consultorNombre}
   Id: ${tarifa.consultorId}

Cliente
   Empresa: ${tarifa.clienteNombre || tarifa.empresaNombre}
   Id: ${tarifa.clienteId}

Módulo
   Código: ${tarifa.moduleId}
   Nombre: ${tarifa.moduloNombre}

Trabajo
   ${tarifa.trabajoNombre}

Tarifas
   Consultor: ${formatCurrency(tarifa.costoConsultor)}/hora
   Cliente:   ${formatCurrency(tarifa.costoCliente)}/hora
   Margen:    ${formatCurrency(tarifa.margen)} (${tarifa.margenPorcentaje}%)

Fecha: ${window.DateUtils ? window.DateUtils.formatDate(tarifa.fechaCreacion) : tarifa.fechaCreacion}
    `;
    
    openInfoModal('Detalles de Tarifa', detalles.trim());
}

/**
 * Editar tarifa inline
 */
async function editTarifaInline(assignmentId, campo) {
    const element = document.querySelector(`[data-tarifa-id="${assignmentId}"][data-field="${campo}"]`);
    if (!element) return;
    
    const tarifario = await window.PortalDB.getTarifario();
    const tarifa = Object.values(tarifario).find(t => t.assignmentId === assignmentId);
    
    if (!tarifa) {
        console.error('❌ Tarifa no encontrada:', assignmentId);
        return;
    }
    
    const valorActual = tarifa[campo];
    
    const input = document.createElement('input');
    input.type = 'number';
    input.step = '0.01';
    input.min = '0';
    input.value = valorActual;
    input.className = 'inline-edit-input';
    input.style.width = '100px';
    
    const originalContent = element.innerHTML;
    
    element.innerHTML = '';
    element.appendChild(input);
    element.classList.add('editing');
    input.focus();
    input.select();
    
    // ✅ Bandera para evitar llamadas múltiples
    let guardando = false;
    
    const guardar = async () => {  // ✅ Hacer async
        // ✅ Prevenir ejecución múltiple
        if (guardando) return;
        guardando = true;
        
        const nuevoValor = parseFloat(input.value);
        
        if (isNaN(nuevoValor) || nuevoValor < 0) {
            window.NotificationUtils.error('Valor inválido');
            element.innerHTML = originalContent;
            element.classList.remove('editing');
            guardando = false;
            return;
        }
        
        // ✅ Remover listeners ANTES del confirm
        input.removeEventListener('blur', guardar);
        input.removeEventListener('keydown', keyHandler);
        
        const nombreCampo = campo === 'costoConsultor' ? 'Costo Consultor' : 'Costo Cliente';
        const msg = `¿Confirmar cambio de ${nombreCampo}?\n\nValor actual: ${formatCurrency(valorActual)}\nNuevo valor: ${formatCurrency(nuevoValor)}`;
        
        openConfirmModal('Confirmar Cambio de Tarifa', msg, async () => {
            await saveTarifaEdit(tarifa.tarifarioId, campo, nuevoValor);
            await loadTarifario();
            guardando = false;
        }, () => {
            if (element.classList.contains('editing')) {
                element.innerHTML = originalContent;
                element.classList.remove('editing');
            }
            guardando = false;
        });
        
    };
    
    const cancelar = () => {
        if (guardando) return;  // ✅ Prevenir cancelación mientras guarda
        
        input.removeEventListener('blur', guardar);
        input.removeEventListener('keydown', keyHandler);
        element.innerHTML = originalContent;
        element.classList.remove('editing');
    };
    
    // ✅ Definir handler para poder removerlo después
    const keyHandler = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            guardar();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelar();
        }
    };
    
    input.addEventListener('blur', guardar);
    input.addEventListener('keydown', keyHandler);
}

// ===================================================================
// RETROCOMPATIBILIDAD - ASIGNACIONES SIN TARIFAS
// ===================================================================

/**
 * Detectar asignaciones sin tarifas configuradas
 */
function detectarAsignacionesSinTarifas() {
    console.log('🔍 Buscando asignaciones sin tarifas...');
    
    const assignments = window.PortalDB.getAssignments();
    const projectAssignments = window.PortalDB.getProjectAssignments();
    
    const sinTarifas = [];
    
    // Revisar asignaciones de soporte
    Object.values(assignments).forEach(assign => {
        if (!assign.tarifaConsultor || !assign.tarifaCliente) {
            sinTarifas.push({
                ...assign,
                tipo: 'soporte'
            });
        }
    });
    
    // Revisar asignaciones de proyecto
    Object.values(projectAssignments).forEach(assign => {
        if (!assign.tarifaConsultor || !assign.tarifaCliente) {
            sinTarifas.push({
                ...assign,
                tipo: 'proyecto'
            });
        }
    });
    
    console.log(`Encontradas ${sinTarifas.length} asignaciones sin tarifas`);
    
    return sinTarifas;
}

/**
 * Mostrar modal para configurar tarifas de asignaciones existentes
 */
function mostrarModalConfigurarTarifas() {
    const sinTarifas = detectarAsignacionesSinTarifas();
    
    if (sinTarifas.length === 0) {
        window.NotificationUtils.success('Todas las asignaciones tienen tarifas configuradas');
        return;
    }
    
    // Crear HTML del modal
    let listaHTML = '';
    sinTarifas.forEach(assign => {
        const user = window.PortalDB.getUser(assign.userId);
        const company = window.PortalDB.getCompany(assign.companyId);
        const module = window.PortalDB.getModule(assign.moduleId);
        
        let trabajo = '';
        if (assign.tipo === 'soporte') {
            const support = window.PortalDB.getSupport(assign.supportId);
            trabajo = support ? support.name : 'N/A';
        } else {
            const project = window.PortalDB.getProject(assign.projectId);
            trabajo = project ? project.name : 'N/A';
        }
        
        listaHTML += `
            <div class="asignacion-sin-tarifa" data-id="${assign.id}">
                <div class="asignacion-info">
                    <strong>${assign.tipo === 'soporte' ? '<i class="fa-solid fa-headset"></i>' : '<i class="fa-solid fa-folder"></i>'} ${assign.id}</strong>
                    <div class="asignacion-details">
                        <span><i class="fa-solid fa-user"></i> ${user ? user.name : 'N/A'}</span>
                        <span><i class="fa-solid fa-building"></i> ${company ? company.name : 'N/A'}</span>
                        <span><i class="fa-solid fa-puzzle-piece"></i> ${module ? module.name : 'N/A'}</span>
                        <span>${trabajo}</span>
                    </div>
                </div>
                <button class="btn btn-sm btn-primary" onclick="abrirFormularioTarifa('${assign.id}', '${assign.tipo}')">
                    Configurar Tarifas
                </button>
            </div>
        `;
    });
    
    const modalHTML = `
        <div class="modal-overlay" id="configurarTarifasModal">
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2><i class="fa-solid fa-exclamation-triangle"></i> Asignaciones Sin Tarifas Configuradas</h2>
                    <button class="modal-close" onclick="cerrarModalTarifas()">&times;</button>
                </div>
                <div class="modal-body">
                    <p class="modal-info">
                        Se encontraron <strong>${sinTarifas.length}</strong> asignaciones sin tarifas configuradas.
                        Es necesario configurar las tarifas para poder generar reportes correctamente.
                    </p>
                    <div class="asignaciones-sin-tarifa-list">
                        ${listaHTML}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="cerrarModalTarifas()">Cerrar</button>
                </div>
            </div>
        </div>
    `;
    
    // Agregar al DOM
    const existingModal = document.getElementById('configurarTarifasModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

/**
 * Abrir formulario para configurar tarifa de una asignación
 */
function abrirFormularioTarifa(assignmentId, tipo) {
    const formHTML = `
        <div class="modal-overlay" id="formularioTarifaModal">
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h2><i class="fa-solid fa-money-bill-wave"></i> Configurar Tarifas</h2>
                    <button class="modal-close" onclick="cerrarFormularioTarifa()">&times;</button>
                </div>
                <div class="modal-body">
                    <p><strong>ID Asignación:</strong> ${assignmentId}</p>
                    <p><strong>Tipo:</strong> ${tipo}</p>
                    
                    <div class="form-group">
                        <label for="modalTarifaConsultor">Tarifa Consultor ($/hora)</label>
                        <input 
                            type="number" 
                            id="modalTarifaConsultor" 
                            step="0.01" 
                            min="0" 
                            placeholder="300.00"
                            required
                        >
                    </div>
                    
                    <div class="form-group">
                        <label for="modalTarifaCliente">Tarifa Cliente ($/hora)</label>
                        <input 
                            type="number" 
                            id="modalTarifaCliente" 
                            step="0.01" 
                            min="0" 
                            placeholder="500.00"
                            required
                        >
                    </div>
                    
                    <div class="margen-display">
                        <div class="margen-info">
                            <span class="margen-label">Margen:</span>
                            <span id="modalMargen" class="margen-value">$0.00</span>
                            <span id="modalMargenPorcentaje" class="margen-percent">(0%)</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="cerrarFormularioTarifa()">Cancelar</button>
                    <button class="btn btn-primary" onclick="guardarTarifaAsignacion('${assignmentId}')">
                        Guardar Tarifas
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', formHTML);
    
    // Agregar listeners para calcular margen
    const consultorInput = document.getElementById('modalTarifaConsultor');
    const clienteInput = document.getElementById('modalTarifaCliente');
    
    const calcularMargenModal = () => {
        const consultor = parseFloat(consultorInput.value) || 0;
        const cliente = parseFloat(clienteInput.value) || 0;
        const margen = cliente - consultor;
        const porcentaje = consultor > 0 ? (margen / consultor) * 100 : 0;
        
        document.getElementById('modalMargen').textContent = formatCurrency(margen);
        document.getElementById('modalMargenPorcentaje').textContent = `(${porcentaje.toFixed(1)}%)`;
        
        if (margen < 0) {
            document.getElementById('modalMargen').classList.add('negative');
        } else {
            document.getElementById('modalMargen').classList.remove('negative');
        }
    };
    
    consultorInput.addEventListener('input', calcularMargenModal);
    clienteInput.addEventListener('input', calcularMargenModal);
}

/**
 * Guardar tarifas de una asignación
 */
function guardarTarifaAsignacion(assignmentId) {
    const tarifaConsultor = parseFloat(document.getElementById('modalTarifaConsultor').value);
    const tarifaCliente = parseFloat(document.getElementById('modalTarifaCliente').value);
    
    if (!tarifaConsultor || !tarifaCliente) {
        window.NotificationUtils.error('Ambas tarifas son requeridas');
        return;
    }
    
    if (tarifaConsultor <= 0 || tarifaCliente <= 0) {
        window.NotificationUtils.error('Las tarifas deben ser mayores a 0');
        return;
    }
    
    const result = window.PortalDB.configurarTarifasAsignacion(assignmentId, {
        tarifaConsultor: tarifaConsultor,
        tarifaCliente: tarifaCliente
    });
    
    if (result.success) {
        window.NotificationUtils.success('Tarifas configuradas correctamente');
        cerrarFormularioTarifa();
        cerrarModalTarifas();
        
        // Recargar tarifario si está activo
        if (currentSection === 'tarifario') {
            loadTarifario();
        }
        
        // Verificar si quedan más asignaciones sin tarifas
        setTimeout(() => {
            const pendientes = detectarAsignacionesSinTarifas();
            if (pendientes.length > 0) {
                mostrarModalConfigurarTarifas();
            }
        }, 500);
    } else {
        window.NotificationUtils.error('Error al configurar tarifas: ' + result.message);
    }
}

/**
 * Cerrar modales
 */
function cerrarModalTarifas() {
    const modal = document.getElementById('configurarTarifasModal');
    if (modal) modal.remove();
}

function cerrarFormularioTarifa() {
    const modal = document.getElementById('formularioTarifaModal');
    if (modal) modal.remove();
}

/**
 * Verificar asignaciones sin tarifas al cargar el panel
 */
function verificarTarifasAlCargar() {
    setTimeout(() => {
        const sinTarifas = detectarAsignacionesSinTarifas();
        
        if (sinTarifas.length > 0) {
            console.warn(`⚠️ Hay ${sinTarifas.length} asignaciones sin tarifas configuradas`);
            
            if (window.NotificationUtils) {
                window.NotificationUtils.warning(
                    `Hay ${sinTarifas.length} asignaciones sin tarifas. Click aquí para configurar.`,
                    () => mostrarModalConfigurarTarifas()
                );
                
                // ✅ AGREGADO - Auto-ocultar después de 10 segundos
                setTimeout(() => {
                    const notification = document.querySelector('.notification.notification-warning');
                    if (notification) {
                        notification.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
                        notification.style.opacity = '0';
                        notification.style.transform = 'translateX(400px)';
                        setTimeout(() => notification.remove(), 500);
                    }
                }, 2000);
            }
        }
    }, 2000);
}

/**
 * Guardar edición de tarifa
 */
async function saveTarifaEdit(tarifarioId, campo, nuevoValor) {
    try {
        const updates = {
            [campo]: nuevoValor
        };
        
        // Recalcular margen si cambió alguna tarifa
        const tarifario = await window.PortalDB.getTarifario();
        const tarifa = Object.values(tarifario).find(t => t.tarifarioId === tarifarioId);
        
        if (campo === 'costoConsultor' || campo === 'costoCliente') {
            const consultor = campo === 'costoConsultor' ? nuevoValor : tarifa.costoConsultor;
            const cliente = campo === 'costoCliente' ? nuevoValor : tarifa.costoCliente;
            
            updates.margen = cliente - consultor;
            updates.margenPorcentaje = cliente > 0 ? ((updates.margen / cliente) * 100).toFixed(2) : 0;
        }
        
        const result = await window.PortalDB.updateTarifaEntry(tarifarioId, updates);
        
        if (result.success) {
            window.NotificationUtils.success('✅ Tarifa actualizada correctamente');
        } else {
            window.NotificationUtils.error('❌ Error: ' + result.message);
        }
    } catch (error) {
        console.error('❌ Error guardando tarifa:', error);
        window.NotificationUtils.error('❌ Error al guardar');
    }
}

/**
 * Exportar tarifario a Excel
 */
async function exportTarifarioToExcel() {
    try {
        console.log('📤 Exportando tarifario a Excel...');
        
        // Verificar SheetJS
        if (typeof XLSX === 'undefined') {
            window.NotificationUtils.error('Librería XLSX no disponible');
            return;
        }
        
        const tarifario = await window.PortalDB.getTarifario();
        const tarifas = Array.isArray(tarifario) ? tarifario : Object.values(tarifario);
        
        if (tarifas.length === 0) {
            window.NotificationUtils.error('No hay datos para exportar');
            return;
        }
        
        // Preparar datos para Hoja 1: Tabla de Unión
        const datosUnion = tarifas.map(t => ({
            'Tipo': t.tipo.toUpperCase(),
            'ID Asignación': t.idAsignacion,
            'Módulo': t.moduleId,
            'Nombre Módulo': t.moduloNombre,
            'Consultor ID': t.consultorId,
            'Consultor': t.consultorNombre,
            'Cliente ID': t.clienteId,
            'Cliente': t.clienteNombre,
            'Trabajo': t.trabajoNombre,
            'Costo Consultor': t.costoConsultor,
            'Costo Cliente': t.costoCliente,
            'Margen': t.margen,
            'Margen %': t.costoConsultor > 0 ? ((t.margen / t.costoConsultor) * 100).toFixed(2) : 0,
            'Fecha Creación': t.fechaCreacion
        }));
        
        // Preparar datos para Hoja 2: Resumen Consultores
        const consultoresResumen = window.PortalDB.getConsultoresResumen();
        const datosConsultores = Object.values(consultoresResumen).map(c => ({
            'ID': c.id,
            'Nombre': c.nombre,
            'Total Asignaciones': c.totalAsignaciones,
            'Módulos': c.modulos,
            'Clientes': c.clientes,
            'Promedio Tarifa Consultor': c.promedioTarifa.toFixed(2)
        }));
        
        // Crear libro de trabajo
        const wb = XLSX.utils.book_new();
        
        // Hoja 1: Tabla de Unión
        const ws1 = XLSX.utils.json_to_sheet(datosUnion);
        XLSX.utils.book_append_sheet(wb, ws1, 'Tabla de Unión');
        
        // Hoja 2: Resumen Consultores
        const ws2 = XLSX.utils.json_to_sheet(datosConsultores);
        XLSX.utils.book_append_sheet(wb, ws2, 'Resumen Consultores');
        
        // Generar nombre de archivo
        const fecha = new Date().toISOString().split('T')[0];
        const filename = `Tarifario_Completo_${fecha}.xlsx`;
        
        // Descargar
        XLSX.writeFile(wb, filename);
        
        window.NotificationUtils.success(`Tarifario exportado: ${filename}`);
        
        console.log('✅ Tarifario exportado exitosamente');
        
    } catch (error) {
        console.error('❌ Error al exportar tarifario:', error);
        window.NotificationUtils.error('Error al exportar: ' + error.message);
    }
}

// ═══════════════════════════════════════════════════════════════
// GESTIÓN DE ASIGNACIONES DE TAREAS
// ═══════════════════════════════════════════════════════════════

/**
 * Cargar sección de tareas
 */
async function loadTaskAssignments() {
    console.log('📋 Cargando asignaciones de tareas...');
    await loadCurrentData();
    
    if (!window.PortalDB) {
        console.error('❌ PortalDB no disponible');
        return;
    }
    
    // Cargar filtros (ahora asíncrono)
    await loadTaskFilters();
    
    // Cargar tabla (ahora asíncrono)
    await filterTasks();
    
    console.log('✅ Tareas cargadas');
}

/**
 * Cargar filtros de tareas
 */
async function loadTaskFilters() {
    const currentData = {
        companies: await window.PortalDB.getCompanies(),
        supports: await window.PortalDB.getSupports(),
        users: await window.PortalDB.getUsers()
    };
    
    // Filtro de clientes
    const companyFilter = document.getElementById('taskFilterCompany');
    if (companyFilter) {
        companyFilter.innerHTML = '<option value="">Todos los clientes</option>';
        const seenCompanies = new Set();
        Object.values(currentData.companies).forEach(company => {
            if (seenCompanies.has(company.companyId)) return;
            seenCompanies.add(company.companyId);
            const option = document.createElement('option');
            option.value = company.companyId;
            option.textContent = company.name;
            companyFilter.appendChild(option);
        });
    }
    
    // Filtro de soportes
    const supportFilter = document.getElementById('taskFilterSupport');
    if (supportFilter) {
        supportFilter.innerHTML = '<option value="">Todos los soportes</option>';
        const seenSupports = new Set();
        Object.values(currentData.supports).forEach(support => {
            if (seenSupports.has(support.supportId)) return;
            seenSupports.add(support.supportId);
            const option = document.createElement('option');
            option.value = support.supportId;
            option.textContent = support.name;
            supportFilter.appendChild(option);
        });
    }
    
    // Filtro de consultores
    const consultorFilter = document.getElementById('taskFilterConsultor');
    if (consultorFilter) {
        consultorFilter.innerHTML = '<option value="">Todos los consultores</option>';
        const seenUsers = new Set();
        Object.values(currentData.users)
            .filter(u => u.role === 'Consultor' || u.role === 'consultor')
            .forEach(user => {
                if (seenUsers.has(user.userId)) return;
                seenUsers.add(user.userId);
                const option = document.createElement('option');
                option.value = user.userId;
                option.textContent = user.name;
                consultorFilter.appendChild(option);
            });
    }
}

/**
 * Filtrar tareas según criterios
 */
async function filterTasks() {
    const companyId = document.getElementById('taskFilterCompany')?.value || '';
    const supportId = document.getElementById('taskFilterSupport')?.value || '';
    const consultorId = document.getElementById('taskFilterConsultor')?.value || '';
    const status = document.getElementById('taskFilterStatus')?.value || 'active';
    const searchQuery = document.getElementById('searchTasks')?.value.toLowerCase().trim() || '';
    
    const taskAssignments = await window.PortalDB.getTaskAssignments();
    let tasks = Object.values(taskAssignments);
    
    // Aplicar filtros (respetando empresa activa del Project Manager)
    tasks = tasks.filter(t => matchesPMSelectedCompany(t.companyId));
    if (companyId) {
        tasks = tasks.filter(t => t.companyId === companyId);
    }
    
    if (supportId) {
        tasks = tasks.filter(t => t.linkedSupportId === supportId);
    }
    
    if (consultorId) {
        tasks = tasks.filter(t => t.consultorId === consultorId);
    }
    
    if (status === 'active') {
        tasks = tasks.filter(t => t.isActive);
    } else if (status === 'inactive') {
        tasks = tasks.filter(t => !t.isActive);
    }
    
    // Aplicar búsqueda por texto
    if (searchQuery) {
        const currentData = {
            users: await window.PortalDB.getUsers() || {},
            companies: await window.PortalDB.getCompanies() || {},
            supports: await window.PortalDB.getSupports() || {},
            modules: await window.PortalDB.getModules() || {}
        };
        
        tasks = tasks.filter(t => {
            const consultor = currentData.users[t.consultorId]?.name.toLowerCase() || '';
            const company = currentData.companies[t.companyId]?.name.toLowerCase() || '';
            const support = currentData.supports[t.linkedSupportId]?.name.toLowerCase() || '';
            const module = currentData.modules[t.moduleId]?.name.toLowerCase() || '';
            const desc = t.descripcion?.toLowerCase() || '';
            const id = (t.taskAssignmentId || '').toLowerCase();
            
            return consultor.includes(searchQuery) || 
                   company.includes(searchQuery) || 
                   support.includes(searchQuery) || 
                   module.includes(searchQuery) || 
                   desc.includes(searchQuery) || 
                   id.includes(searchQuery);
        });
    }
    
    // Renderizar tabla (ahora asíncrono)
    await renderTasksTable(tasks);
}

/**
 * Renderizar tabla de tareas
 */
async function renderTasksTable(tasks) {
    const tbody = document.getElementById('taskAssignmentsTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (tasks.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="empty-cell" style="text-align: center; padding: 40px 20px; color: #94a3b8;">
                    <i class="fa-solid fa-tasks fa-3x" style="margin-bottom: 10px; display: block; opacity: 0.5;"></i>
                    <p>No se encontraron tareas con estos filtros</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const currentData = {
        users: await window.PortalDB.getUsers(),
        companies: await window.PortalDB.getCompanies(),
        supports: await window.PortalDB.getSupports(),
        modules: await window.PortalDB.getModules()
    };
    
    tasks.forEach(task => {
        const consultor = currentData.users[task.consultorId];
        const company = currentData.companies[task.companyId];
        const support = currentData.supports[task.linkedSupportId];
        const module = currentData.modules[task.moduleId];
        
        const row = document.createElement('tr');
        row.className = task.isActive ? '' : 'inactive-row';
        
        row.innerHTML = `
            <td><code class="task-id-code">${task.taskAssignmentId || 'N/A'}</code></td>
            <td>${consultor ? consultor.name : 'N/A'}</td>
            <td>${company ? company.name : 'N/A'}</td>
            <td>${support ? support.name : 'N/A'}</td>
            <td>${module ? module.name : 'N/A'}</td>
            <td class="task-description" title="${task.descripcion || ''}">${task.descripcion || 'Sin descripción'}</td>
            <td class="task-tarifa task-tarifa-consultor">${formatCurrency(task.tarifaConsultor)}</td>
            <td class="task-tarifa task-tarifa-cliente">${formatCurrency(task.tarifaCliente)}</td>
            <td>
                <span class="status-badge ${task.isActive ? 'active' : 'inactive'}">
                    ${task.isActive ? 'Activa' : 'Inactiva'}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon" onclick="editTask('${task.taskAssignmentId || 'N/A'}')" title="Editar">
                        <i class="fa-solid fa-edit"></i>
                    </button>
                    ${task.isActive ? `
                        <button class="btn-icon btn-danger" onclick="deactivateTask('${task.taskAssignmentId || 'N/A'}')" title="Desactivar">
                            <i class="fa-solid fa-ban"></i>
                        </button>
                    ` : `
                        <button class="btn-icon btn-success" onclick="reactivateTask('${task.taskAssignmentId || 'N/A'}')" title="Reactivar">
                            <i class="fa-solid fa-check"></i>
                        </button>
                    `}
                    <button class="btn-icon" onclick="viewTaskDetails('${task.taskAssignmentId || 'N/A'}')" title="Ver detalles">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

/**
 * Abrir modal para crear tarea
 */
async function openCreateTaskModal() {
    document.getElementById('taskModalTitle').innerHTML = 
        '<i class="fa-solid fa-tasks"></i> Nueva Tarea';
    document.getElementById('taskForm').reset();
    document.getElementById('taskId').value = '';
    
    // Cargar opciones (ahora es asíncrono)
    await loadTaskModalOptions();

    if (isOperationalAdminUser() && selectedPMCompanyId && selectedPMCompanyId !== 'all') {
        const compSel = document.getElementById('taskCompany');
        if (compSel && Array.from(compSel.options).some(o => o.value === selectedPMCompanyId)) {
            compSel.value = selectedPMCompanyId;
            if (typeof loadSupportsByCompany === 'function') {
                await loadSupportsByCompany(selectedPMCompanyId);
            }
        }
    }
    
    // Mostrar modal
    document.getElementById('taskModal').style.display = 'flex';
    
    // Limpiar margen
    document.getElementById('taskMargen').textContent = '$0.00';
    document.getElementById('taskMargenPorcentaje').textContent = '(0%)';
}

/**
 * Cargar opciones del modal
 */
async function loadTaskModalOptions() {
    const currentData = {
        companies: await window.PortalDB.getCompanies(),
        users: await window.PortalDB.getUsers(),
        modules: await window.PortalDB.getModules()
    };
    
    // Cargar clientes
    const companySelect = document.getElementById('taskCompany');
    companySelect.innerHTML = '<option value="">Seleccionar cliente...</option>';
    Object.values(currentData.companies).forEach(company => {
        const option = document.createElement('option');
        option.value = company.companyId;
        option.textContent = company.name;
        companySelect.appendChild(option);
    });
    
    const consultorSelect = document.getElementById('taskConsultor');
    consultorSelect.innerHTML = '<option value="">Seleccionar consultor...</option>';
    Object.values(currentData.users)
        .filter(u => (u.role === 'Consultor' || u.role === 'consultor') && u.isActive !== false)
        .forEach(user => {
            const option = document.createElement('option');
            option.value = user.userId;
            option.textContent = user.name;
            consultorSelect.appendChild(option);
        });
    
    const moduleSelect = document.getElementById('taskModule');
    moduleSelect.innerHTML = '<option value="">Seleccionar módulo...</option>';
    Object.values(currentData.modules).forEach(module => {
        const option = document.createElement('option');
        option.value = module.moduleId;
        option.textContent = module.name;
        moduleSelect.appendChild(option);
    });
}


/**
 * Cargar soportes por cliente
 */
async function loadSupportsByCompany(companyId) {
    const supportSelect = document.getElementById('taskSupport');
    supportSelect.innerHTML = '<option value="">Seleccionar soporte...</option>';
    
    if (!companyId) {
        supportSelect.disabled = true;
        return;
    }
    
    // ✅ CORREGIDO: Obtener soportes a través de las asignaciones (ahora asíncrono)
    const assignments = await window.PortalDB.getAssignments();
    const supports = await window.PortalDB.getSupports();
    
    // Buscar asignaciones de este cliente
    const companyAssignments = Object.values(assignments).filter(a => 
        a.companyId === companyId && a.isActive
    );
    
    // Obtener IDs únicos de soportes
    const supportIds = new Set();
    companyAssignments.forEach(assignment => {
        if (assignment.supportId) {
            supportIds.add(assignment.supportId);
        }
    });
    
    // Convertir a array de objetos de soporte
    const companySupports = Array.from(supportIds)
        .map(id => supports[id])
        .filter(s => s && s.isActive);
    
    if (companySupports.length === 0) {
        supportSelect.innerHTML = '<option value="">No hay soportes disponibles para este cliente</option>';
        supportSelect.disabled = true;
        return;
    }
    
   
         // Agregar soportes al select
        companySupports.forEach(support => {
        const option = document.createElement('option');
        option.value = support.supportId;
        option.textContent = support.name;
        supportSelect.appendChild(option);
    });

    supportSelect.disabled = false;
    
    console.log(`✅ ${companySupports.length} soportes cargados para el cliente`);
}

/**
 * Calcular margen de la tarea
 */
function calculateTaskMargen() {
    const tarifaConsultor = parseFloat(document.getElementById('taskTarifaConsultor').value) || 0;
    const tarifaCliente = parseFloat(document.getElementById('taskTarifaCliente').value) || 0;
    
    const margen = tarifaCliente - tarifaConsultor;
    const porcentaje = tarifaConsultor > 0 ? (margen / tarifaConsultor) * 100 : 0;
    
    document.getElementById('taskMargen').textContent = formatCurrency(margen);
    document.getElementById('taskMargenPorcentaje').textContent = `(${porcentaje.toFixed(1)}%)`;
    
    // Cambiar color según margen
    const margenElement = document.getElementById('taskMargen');
    if (margen < 0) {
        margenElement.style.color = 'var(--danger-color)';
    } else if (margen > 0) {
        margenElement.style.color = 'var(--success-color)';
    } else {
        margenElement.style.color = 'var(--gray-600)';
    }
}

/**
 * Guardar tarea (crear o actualizar)
 */
async function saveTask(event) {
    event.preventDefault();
    
    const isPM = isOperationalAdminUser();
    const taskId = document.getElementById('taskId').value;
    const taskData = {
        consultorId: document.getElementById('taskConsultor').value,
        companyId: document.getElementById('taskCompany').value,
        linkedSupportId: document.getElementById('taskSupport').value,
        moduleId: document.getElementById('taskModule').value,
        descripcion: document.getElementById('taskDescription').value
    };
    if (!isPM) {
        taskData.tarifaConsultor = parseFloat(document.getElementById('taskTarifaConsultor').value) || 0;
        taskData.tarifaCliente = parseFloat(document.getElementById('taskTarifaCliente').value) || 0;
    }
    
    let result;
    if (taskId) {
        // Actualizar
        result = await window.PortalDB.updateTaskAssignment(taskId, taskData);
    } else {
        // Crear - Generar ID para nueva tarea
        const timestamp = Date.now().toString().slice(-6);
        taskData.taskAssignmentId = `TASK${timestamp}`;
        
        result = await window.PortalDB.createTaskAssignment(taskData);
    }
    
    if (result.success) {
        window.NotificationUtils.success(
            taskId ? 'Tarea actualizada correctamente' : 'Tarea creada correctamente'
        );
        closeTaskModal();
        
        // Recargar datos antes de filtrar
        await loadAllData();
        await filterTasks();
    } else {
        window.NotificationUtils.error('Error: ' + result.message);
    }
}

/**
 * Cerrar modal de tareas
 */
function closeTaskModal() {
    document.getElementById('taskModal').style.display = 'none';
}

// === MÓDULO DE EDICIÓN DE ASIGNACIONES (SOPORTE Y PROYECTO) ===

async function loadEditSupportModalOptions() {
    const currentData = {
        companies: await window.PortalDB.getCompanies(),
        users: await window.PortalDB.getUsers(),
        supports: await window.PortalDB.getSupports(),
        modules: await window.PortalDB.getModules()
    };
    
    const consultorSelect = document.getElementById('editSupportUser');
    consultorSelect.innerHTML = '<option value="">Seleccionar consultor...</option>';
    Object.values(currentData.users)
        .filter(u => u.role === 'Consultor' || u.role === 'consultor')
        .forEach(user => {
            const option = document.createElement('option');
            option.value = user.userId;
            option.textContent = user.name;
            consultorSelect.appendChild(option);
        });

    const companySelect = document.getElementById('editSupportCompany');
    companySelect.innerHTML = '<option value="">Seleccionar cliente...</option>';
    Object.values(currentData.companies).forEach(company => {
        const option = document.createElement('option');
        option.value = company.companyId;
        option.textContent = company.name;
        companySelect.appendChild(option);
    });

    const supportSelect = document.getElementById('editSupportSupport');
    supportSelect.innerHTML = '<option value="">Seleccionar Soporte...</option>';
    Object.values(currentData.supports).forEach(support => {
        const option = document.createElement('option');
        option.value = support.supportId;
        option.textContent = support.name;
        supportSelect.appendChild(option);
    });

    const moduleSelect = document.getElementById('editSupportModule');
    moduleSelect.innerHTML = '<option value="">Seleccionar módulo...</option>';
    Object.values(currentData.modules).forEach(module => {
        const option = document.createElement('option');
        option.value = module.moduleId;
        option.textContent = module.name;
        moduleSelect.appendChild(option);
    });
}

async function loadEditProjectModalOptions() {
    const currentData = {
        companies: await window.PortalDB.getCompanies(),
        users: await window.PortalDB.getUsers(),
        projects: await window.PortalDB.getProjects(),
        modules: await window.PortalDB.getModules()
    };
    
    const consultorSelect = document.getElementById('editProjectConsultor');
    consultorSelect.innerHTML = '<option value="">Seleccionar consultor...</option>';
    Object.values(currentData.users)
        .filter(u => u.role === 'Consultor' || u.role === 'consultor')
        .forEach(user => {
            const option = document.createElement('option');
            option.value = user.userId;
            option.textContent = user.name;
            consultorSelect.appendChild(option);
        });

    const projectSelect = document.getElementById('editProjectProject');
    projectSelect.innerHTML = '<option value="">Seleccionar proyecto...</option>';
    Object.values(currentData.projects).forEach(project => {
        const option = document.createElement('option');
        option.value = project.projectId;
        option.textContent = project.name;
        projectSelect.appendChild(option);
    });

    const companySelect = document.getElementById('editProjectCompany');
    companySelect.innerHTML = '<option value="">Seleccionar cliente...</option>';
    Object.values(currentData.companies).forEach(company => {
        const option = document.createElement('option');
        option.value = company.companyId;
        option.textContent = company.name;
        companySelect.appendChild(option);
    });

    const moduleSelect = document.getElementById('editProjectModule');
    moduleSelect.innerHTML = '<option value="">Seleccionar módulo...</option>';
    Object.values(currentData.modules).forEach(module => {
        const option = document.createElement('option');
        option.value = module.moduleId;
        option.textContent = module.name;
        moduleSelect.appendChild(option);
    });
}

async function editSupportAssignment(assignmentId) {
    console.log('✏️ Editando asignación de soporte:', assignmentId);
    
    await loadCurrentData();
    const assignment = currentData.assignments[assignmentId];
    if (!assignment) {
        window.NotificationUtils.error('Asignación de soporte no encontrada');
        return;
    }

    await loadEditSupportModalOptions();

    document.getElementById('editSupportAssignmentId').value = assignmentId;
    document.getElementById('editSupportUser').value = assignment.userId;
    document.getElementById('editSupportCompany').value = assignment.companyId;
    document.getElementById('editSupportSupport').value = assignment.supportId;
    document.getElementById('editSupportModule').value = assignment.moduleId;
    document.getElementById('editSupportTarifaConsultor').value = assignment.tarifaConsultor || assignment.costoConsultor || 0;
    document.getElementById('editSupportTarifaCliente').value = assignment.tarifaCliente || assignment.costoCliente || 0;

    calculateEditSupportMargen();
    document.getElementById('editSupportAssignmentModal').style.display = 'flex';
}

function closeEditSupportAssignmentModal() {
    document.getElementById('editSupportAssignmentModal').style.display = 'none';
}

function calculateEditSupportMargen() {
    const tConsultor = parseFloat(document.getElementById('editSupportTarifaConsultor').value) || 0;
    const tCliente = parseFloat(document.getElementById('editSupportTarifaCliente').value) || 0;
    const margin = tCliente - tConsultor;
    const marginPercent = tCliente > 0 ? Math.round((margin / tCliente) * 100) : 0;
    
    const marginEl = document.getElementById('editSupportMargen');
    const percentEl = document.getElementById('editSupportMargenPorcentaje');
    if (marginEl) {
        marginEl.textContent = `$${margin.toFixed(2)}`;
        marginEl.className = margin >= 0 ? 'positive' : 'negative';
    }
    if (percentEl) {
        percentEl.textContent = `(${marginPercent}%)`;
    }
}

async function saveEditSupportAssignment(event) {
    event.preventDefault();
    const assignmentId = document.getElementById('editSupportAssignmentId').value;
    const updates = {
        userId: document.getElementById('editSupportUser').value,
        companyId: document.getElementById('editSupportCompany').value,
        supportId: document.getElementById('editSupportSupport').value,
        moduleId: document.getElementById('editSupportModule').value,
        tarifaConsultor: parseFloat(document.getElementById('editSupportTarifaConsultor').value) || 0,
        tarifaCliente: parseFloat(document.getElementById('editSupportTarifaCliente').value) || 0
    };

    if (isOperationalAdminUser()) {
        delete updates.tarifaConsultor;
        delete updates.tarifaCliente;
    } else if (updates.tarifaConsultor <= 0 || updates.tarifaCliente <= 0) {
        window.NotificationUtils.error('Las tarifas deben ser mayores a 0');
        return;
    }

    const result = await window.PortalDB.updateAssignment(assignmentId, updates);
    if (result.success) {
        window.NotificationUtils.success('Asignación de soporte actualizada correctamente');
        closeEditSupportAssignmentModal();
        await loadAllData();
        if (currentSection === 'lista-asignaciones') {
            await updateAssignmentsList();
        } else if (currentSection === 'lista-soportes-asignados') {
            await updateSupportAssignmentsList();
        }
    } else {
        window.NotificationUtils.error('Error al actualizar: ' + result.message);
    }
}

async function editProjectAssignment(assignmentId) {
    console.log('✏️ Editando asignación de proyecto:', assignmentId);
    
    await loadCurrentData();
    const assignment = currentData.projectAssignments[assignmentId];
    if (!assignment) {
        window.NotificationUtils.error('Asignación de proyecto no encontrada');
        return;
    }

    await loadEditProjectModalOptions();

    document.getElementById('editProjectAssignmentId').value = assignmentId;
    document.getElementById('editProjectConsultor').value = assignment.consultorId;
    document.getElementById('editProjectProject').value = assignment.projectId;
    document.getElementById('editProjectCompany').value = assignment.companyId;
    document.getElementById('editProjectModule').value = assignment.moduleId;
    document.getElementById('editProjectTarifaConsultor').value = assignment.tarifaConsultor || assignment.costoConsultor || 0;
    document.getElementById('editProjectTarifaCliente').value = assignment.tarifaCliente || assignment.costoCliente || 0;

    calculateEditProjectMargen();
    document.getElementById('editProjectAssignmentModal').style.display = 'flex';
}

function closeEditProjectAssignmentModal() {
    document.getElementById('editProjectAssignmentModal').style.display = 'none';
}

function calculateEditProjectMargen() {
    const tConsultor = parseFloat(document.getElementById('editProjectTarifaConsultor').value) || 0;
    const tCliente = parseFloat(document.getElementById('editProjectTarifaCliente').value) || 0;
    const margin = tCliente - tConsultor;
    const marginPercent = tCliente > 0 ? Math.round((margin / tCliente) * 100) : 0;
    
    const marginEl = document.getElementById('editProjectMargen');
    const percentEl = document.getElementById('editProjectMargenPorcentaje');
    if (marginEl) {
        marginEl.textContent = `$${margin.toFixed(2)}`;
        marginEl.className = margin >= 0 ? 'positive' : 'negative';
    }
    if (percentEl) {
        percentEl.textContent = `(${marginPercent}%)`;
    }
}

async function saveEditProjectAssignment(event) {
    event.preventDefault();
    const assignmentId = document.getElementById('editProjectAssignmentId').value;
    const updates = {
        consultorId: document.getElementById('editProjectConsultor').value,
        projectId: document.getElementById('editProjectProject').value,
        companyId: document.getElementById('editProjectCompany').value,
        moduleId: document.getElementById('editProjectModule').value,
        tarifaConsultor: parseFloat(document.getElementById('editProjectTarifaConsultor').value) || 0,
        tarifaCliente: parseFloat(document.getElementById('editProjectTarifaCliente').value) || 0
    };

    if (isOperationalAdminUser()) {
        delete updates.tarifaConsultor;
        delete updates.tarifaCliente;
    } else if (updates.tarifaConsultor <= 0 || updates.tarifaCliente <= 0) {
        window.NotificationUtils.error('Las tarifas deben ser mayores a 0');
        return;
    }

    const result = await window.PortalDB.updateProjectAssignment(assignmentId, updates);
    if (result.success) {
        window.NotificationUtils.success('Asignación de proyecto actualizada correctamente');
        closeEditProjectAssignmentModal();
        await loadAllData();
        if (currentSection === 'lista-asignaciones') {
            await updateAssignmentsList();
        } else if (currentSection === 'lista-proyectos-asignados') {
            await updateProjectAssignmentsList();
        }
    } else {
        window.NotificationUtils.error('Error al actualizar: ' + result.message);
    }
}

/**
 * Editar tarea
 */
async function editTask(taskAssignmentId) {
    const task = await window.PortalDB.getTaskAssignment(taskAssignmentId);

    if (!task) {
        window.NotificationUtils.error('Tarea no encontrada');
        return;
    }
    
    // Cargar opciones primero
    await loadTaskModalOptions();
    
    // Llenar formulario
    document.getElementById('taskModalTitle').innerHTML = 
        '<i class="fa-solid fa-edit"></i> Editar Tarea';
    document.getElementById('taskId').value = task.taskAssignmentId;
    document.getElementById('taskCompany').value = task.companyId;
    
    // Cargar soportes y seleccionar
    await loadSupportsByCompany(task.companyId);
    setTimeout(() => {
        document.getElementById('taskSupport').value = task.linkedSupportId;
    }, 100);
    
    document.getElementById('taskConsultor').value = task.consultorId;
    document.getElementById('taskModule').value = task.moduleId;
    document.getElementById('taskDescription').value = task.descripcion;
    document.getElementById('taskTarifaConsultor').value = task.tarifaConsultor;
    document.getElementById('taskTarifaCliente').value = task.tarifaCliente;
    
    // Calcular margen
    calculateTaskMargen();
    
    // Mostrar modal
    document.getElementById('taskModal').style.display = 'flex';
}

/**
 * Desactivar tarea
 */
async function deactivateTask(taskId) {
    const confirmed = await window.ArvicDialog.confirm({
        title: 'Desactivar Tarea',
        message: '¿Estás seguro de desactivar esta tarea?\n\nLa tarea seguirá en el historial, pero dejará de estar visible para nuevas capturas.',
        confirmText: 'Sí, desactivar',
        cancelText: 'Cancelar',
        variant: 'danger',
        icon: 'fa-ban'
    });
    if (!confirmed) {
        return;
    }
    
    try {

        const result = await window.PortalDB.updateTaskAssignment(taskId, { isActive: false });
        if (detailTaskCompany) detailTaskCompany.textContent = company ? company.name : 'N/A';
        if (detailTaskDescription) detailTaskDescription.textContent = task.descripcion || 'Sin descripción';
        
        if (detailTaskTarifaConsultor) detailTaskTarifaConsultor.textContent = formatCurrency(task.tarifaConsultor);
        if (detailTaskTarifaCliente) detailTaskTarifaCliente.textContent = formatCurrency(task.tarifaCliente);
        
        if (detailTaskMargen) {
            detailTaskMargen.textContent = `${formatCurrency(margen)} (${porcentaje.toFixed(1)}%)`;
            if (margen >= 0) {
                detailTaskMargen.style.color = '#16a34a';
            } else {
                detailTaskMargen.style.color = '#dc2626';
            }
        }
        
        const modal = document.getElementById('taskDetailsModal');
        if (modal) {
            modal.style.display = 'flex';
        } else {
            alert(`Tarea: ${task.taskAssignmentId || taskId}\nEstado: ${task.isActive ? 'Activa' : 'Inactiva'}\nDescripción: ${task.descripcion}`);
        }
    } catch (error) {
        window.NotificationUtils.error('Error al obtener detalles de la tarea: ' + error.message);
    }
}

// Contador de caracteres para descripción
document.addEventListener('DOMContentLoaded', function() {
    const textarea = document.getElementById('taskDescription');
    const counter = document.getElementById('taskDescriptionCount');
    
    if (textarea && counter) {
        textarea.addEventListener('input', function() {
            counter.textContent = this.value.length;
        });
    }
});

// ═══════════════════════════════════════════════════════════════
// FUNCIONES PARA POBLAR CONSULTORES
// ═══════════════════════════════════════════════════════════════

function populateTaskConsultors() {
    console.log('🔄 Poblando consultores en modal de tarea...');
    
    const consultorSelect = document.getElementById('taskConsultor');
    if (!consultorSelect) {
        console.error('❌ No se encontró #taskConsultor');
        return;
    }
    
    // Limpiar opciones actuales (mantener solo el placeholder)
    consultorSelect.innerHTML = '<option value="">Seleccionar consultor...</option>';
    
    // Obtener consultores de la BD
    const users = window.PortalDB.getUsers();
    const consultores = Object.values(users).filter(u => 
        u.role === 'Consultor' || u.role === 'consultor'
    );
    
    console.log(`   ✓ Consultores encontrados: ${consultores.length}`);
    
    // Agregar cada consultor como opción
    consultores.forEach(consultor => {
        const option = document.createElement('option');
        option.value = consultor.id;
        option.textContent = consultor.name;
        consultorSelect.appendChild(option);
    });
    
    console.log(`✅ ${consultores.length} consultores agregados al dropdown`);
}

function populateTaskConsultorFilter() {
    console.log('🔄 Poblando filtro de consultores...');
    
    const filterSelect = document.getElementById('taskConsultantFilter');
    if (!filterSelect) {
        console.warn('⚠️ Filtro #taskConsultantFilter no existe, saltando...');
        return;
    }
    
    // Limpiar y agregar opción "Todos"
    filterSelect.innerHTML = '<option value="all">Todos los consultores</option>';
    
    // Obtener consultores
    const users = window.PortalDB.getUsers();
    const consultores = Object.values(users).filter(u => 
        u.role === 'Consultor' || u.role === 'consultor'
    );
    
    // Agregar consultores al filtro
    consultores.forEach(consultor => {
        const option = document.createElement('option');
        option.value = consultor.id;
        option.textContent = consultor.name;
        filterSelect.appendChild(option);
    });
    
    console.log(`✅ ${consultores.length} consultores en filtro`);
}

// ═══════════════════════════════════════════════════════════════
// FUNCIONES AUXILIARES PARA REPORTES MEJORADOS
// ═══════════════════════════════════════════════════════════════

/**
 * Generar detalle contextual para reportes
 */
function generarDetalleContextual(assignmentType, tarifa) {
    if (assignmentType === 'support') {
        // Para soporte directo: mostrar módulo
        return `Módulo: ${tarifa.moduloNombre}`;
        
    } else if (assignmentType === 'task') {
        // Para tarea: mostrar descripción + módulo
        return `${tarifa.descripcionTarea} (${tarifa.moduloNombre})`;
        
    } else if (assignmentType === 'project') {
        // Para proyecto: mostrar módulo del proyecto
        return `Proyecto: ${tarifa.moduloNombre}`;
    }
    
    return 'N/A';
}

/**
 * Generar badge de origen para columna
 */
function generarBadgeOrigen(origen) {
    const badges = {
        'SUPPORT': '<span class="origen-badge soporte"><i class="fa-solid fa-headset"></i> SOPORTE</span>',
        'TASK': '<span class="origen-badge tarea"><i class="fa-solid fa-tasks"></i> TAREA</span>',
        'PROJECT': '<span class="origen-badge proyecto"><i class="fa-solid fa-folder"></i> PROYECTO</span>'
    };
    
    return badges[origen] || origen;
}

/**
 * Generar línea de reporte con nueva estructura
 */
function generarLineaReporteMejorada(report, tipoReporte) {
    // 1. Obtener tarifa del tarifario (fuente única de verdad)
    const tarifario = currentData.tarifario;
    const tarifa = tarifario[report.assignmentId];

    if (!tarifa) {
        console.warn('No se encontró tarifa para:', report.assignmentId);
        return null;
    }
    
    // 2. Determinar qué tarifa usar según el tipo de reporte
    const tarifaAUsar = tipoReporte.includes('consultor') 
        ? tarifa.costoConsultor 
        : tarifa.costoCliente;
    
    // 3. Generar detalle contextual
    const detalle = generarDetalleContextual(report.assignmentType, tarifa);
    
    // 4. Construir línea completa
    return {
        consultorId: tarifa.consultorId,
        consultorNombre: tarifa.consultorNombre,
        trabajoNombre: tarifa.trabajoNombre,
        origen: report.assignmentType.toUpperCase(),  // ✅ NUEVO //Aquí es donde obtengo el origen del reporte (soporte, tarea o proyecto) en mayúsculas
        detalle: detalle,                              // ✅ NUEVO 
        moduloNombre: tarifa.moduloNombre,
        descripcionTarea: tarifa.descripcionTarea || null,
        horas: report.hours,
        tarifa: tarifaAUsar,
        total: report.hours * tarifaAUsar
    };
}

// Busca esta función en admin.js (aprox línea 8300-8400)
async function exportData() {
    try {
        const data = await window.PortalDB.exportData();
        
        if (!data) {
            window.NotificationUtils.error('Error al exportar datos');
            return;
        }
        
        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `arvic_backup_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);
        
        window.NotificationUtils.success('Datos exportados exitosamente');
    } catch (error) {
        console.error('Error exportando:', error);
        window.NotificationUtils.error('Error al exportar datos');
    }
}

async function loadCurrentData(forceReload = false) {
    const now = Date.now();

    if (!forceReload && currentData && dataCacheTimestamp) {
        if (now - dataCacheTimestamp < CACHE_DURATION) {
            console.log('Usando datos en caché');
            return currentData;
        }
    }

    console.log('Cargando datos actuales para reportes...');

    try {
        if (forceReload && typeof window.PortalDB?.invalidateCache === 'function') {
            window.PortalDB.invalidateCache('reports');
            window.PortalDB.invalidateCache('tarifario');
        }
        // USAR AWAIT para esperar que las promesas se resuelvan
        currentData = {
            users: await window.PortalDB.getUsers() || {},
            companies: await window.PortalDB.getCompanies() || {},
            supports: await window.PortalDB.getSupports() || {},
            modules: await window.PortalDB.getModules() || {},
            projects: await window.PortalDB.getProjects() || {},
            assignments: await window.PortalDB.getAssignments() || {},
            projectAssignments: await window.PortalDB.getProjectAssignments() || {},
            taskAssignments: await window.PortalDB.getTaskAssignments() || {},
            reports: await window.PortalDB.getReports() || {},
            tarifario: await window.PortalDB.getTarifario() || {},
            timesheets: typeof window.PortalDB.getTimesheets === 'function' ? (window.PortalDB.getTimesheets() || {}) : {}
        };
        
        dataCacheTimestamp = now;

        console.log('Datos cargados correctamente:', {
            users: Object.keys(currentData.users).length,
            companies: Object.keys(currentData.companies).length,
            supports: Object.keys(currentData.supports).length,
            modules: Object.keys(currentData.modules).length,
            projects: Object.keys(currentData.projects).length,
            assignments: Object.keys(currentData.assignments).length,
            projectAssignments: Object.keys(currentData.projectAssignments).length,
            taskAssignments: Object.keys(currentData.taskAssignments).length,
            reports: Object.keys(currentData.reports).length
        });
        
        return currentData;
        
    } catch (error) {
        console.error('Error cargando datos:', error);
        // Inicializar con objetos vacíos para evitar errores
        currentData = {
            users: {},
            companies: {},
            supports: {},
            modules: {},
            projects: {},
            assignments: {},
            projectAssignments: {},
            taskAssignments: {},
            reports: {},
            tarifario: {}
        };
        return currentData;
    }
}

// AGREGAR ESTA FUNCIÓN ANTES DE window.importData = importData;
async function importData() {
    try {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    console.log('Datos a importar:', data);
                    window.NotificationUtils.warning('Función de importación en desarrollo');
                } catch (error) {
                    console.error('Error parseando archivo:', error);
                    window.NotificationUtils.error('Error: Archivo JSON inválido');
                }
            };
            reader.readAsText(file);
        };
        
        input.click();
    } catch (error) {
        console.error('Error en importación:', error);
        window.NotificationUtils.error('Error al importar datos');
    }
}


// === FUNCIONES EXPORTADAS GLOBALMENTE ===
window.showSection = showSection;
window.openUserModal = openUserModal;
window.openCompanyModal = openCompanyModal;
window.openSupportModal = openSupportModal;
window.deleteSupport = deleteSupport;
window.openProjectModal = openProjectModal;
window.openModuleModal = openModuleModal;
window.closeModal = closeModal;
window.deleteUser = deleteUser;
window.deleteCompany = deleteCompany;
window.deleteProject = deleteProject;
window.deleteModule = deleteModule;
window.createAssignment = createAssignment;
window.deleteAssignment = deleteAssignment;
window.createProjectAssignment = createProjectAssignment;
window.deleteProjectAssignment = deleteProjectAssignment;
window.editSupportAssignment = editSupportAssignment;
window.closeEditSupportAssignmentModal = closeEditSupportAssignmentModal;
window.calculateEditSupportMargen = calculateEditSupportMargen;
window.saveEditSupportAssignment = saveEditSupportAssignment;
window.editProjectAssignment = editProjectAssignment;
window.closeEditProjectAssignmentModal = closeEditProjectAssignmentModal;
window.calculateEditProjectMargen = calculateEditProjectMargen;
window.saveEditProjectAssignment = saveEditProjectAssignment;
window.updateSupportAssignmentsList = updateSupportAssignmentsList;
window.filterAssignmentsInContainer = filterAssignmentsInContainer;
window.updateProjectAssignmentDropdowns = updateProjectAssignmentDropdowns;
window.approveReport = approveReport;
window.rejectReport = rejectReport;
window.logout = logout;
window.exportData = exportData;
window.importData = importData;
window.editUser = editUser;
window.handleEditUser = handleEditUser;
window.closeEditUserModal = closeEditUserModal;
window.generateRandomPasswordForEdit = generateRandomPasswordForEdit;
window.validateConsultorPassword = validateConsultorPassword;
//window.generateAdminReport = generateAdminReport;
window.viewReport = viewReport;
window.updateApprovedReportsList = updateApprovedReportsList;
window.updateProjectsList = updateProjectsList;
window.updateModulesList = updateModulesList;
window.updateAssignmentsList = updateAssignmentsList;
window.setAssignmentsFilter = setAssignmentsFilter;
window.setAssignmentsPageSize = setAssignmentsPageSize;
window.changeAssignmentsPage = changeAssignmentsPage;
window.filterAssignmentsList = filterAssignmentsList;
window.updateUsersList = updateUsersList;
window.viewUserAssignments = viewUserAssignments;
window.updateGeneratedReportsList = updateGeneratedReportsList;
window.refreshGeneratedReportsList = refreshGeneratedReportsList;
window.deleteGeneratedReportFromHistory = deleteGeneratedReportFromHistory;
window.saveToReportHistory = saveToReportHistory;
window.filterReportsByCategory = filterReportsByCategory;
window.initializeReportsFilters = initializeReportsFilters;
window.getReportCategory = getReportCategory;
window.updateReportsListWithFilter = updateReportsListWithFilter;
window.calculateMargen = calculateMargen;
window.calculateMargenPorcentaje = calculateMargenPorcentaje;
window.updateAssignMargen = updateAssignMargen;
window.updateProjectAssignMargen = updateProjectAssignMargen;
window.initializeTarifaListeners = initializeTarifaListeners;
window.initializeProjectTarifaListeners = initializeProjectTarifaListeners;
window.loadTarifario = loadTarifario;
window.updateTarifarioTable = updateTarifarioTable;
window.updateConsultoresTable = updateConsultoresTable;
window.updateTarifarioStats = updateTarifarioStats;
window.filterTarifarioByType = filterTarifarioByType;
window.applyTablePagination = applyTablePagination;
window.refreshTablePagination = refreshTablePagination;
window.editTarifaInline = editTarifaInline;
window.saveTarifaEdit = saveTarifaEdit;
window.viewTarifaDetails = viewTarifaDetails;
window.exportTarifarioToExcel = exportTarifarioToExcel;
window.detectarAsignacionesSinTarifas = detectarAsignacionesSinTarifas;
window.mostrarModalConfigurarTarifas = mostrarModalConfigurarTarifas;
window.abrirFormularioTarifa = abrirFormularioTarifa;
window.guardarTarifaAsignacion = guardarTarifaAsignacion;
window.cerrarModalTarifas = cerrarModalTarifas;
window.cerrarFormularioTarifa = cerrarFormularioTarifa;
window.silentAdminRefresh = silentAdminRefresh;
window.isAdminInteracting = isAdminInteracting;
window.loadAllData = loadAllData;

// === GESTIÓN MAESTRA (SISTEMA HÍBRIDO) ===

/**
 * Cambia entre las pestañas maestras de gestión
 */
window.switchMasterTab = async function(tabId) {
    console.log(`📑 Cambiando a pestaña maestra: ${tabId}`);
    
    // Actualizar botones de pestañas
    document.querySelectorAll('.master-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick').includes(`'${tabId}'`)) {
            btn.classList.add('active');
        }
    });

    // Mostrar el panel correspondiente
    document.querySelectorAll('.master-tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    const targetPane = document.getElementById(`tab-${tabId}`);
    if (targetPane) targetPane.classList.add('active');

    // Cargar datos según la pestaña
    await loadCurrentData(true); // Forzar recarga de datos

    switch(tabId) {
        case 'empresas':
            renderHierarchicalDirectory();
            break;
        case 'usuarios':
            renderMasterUsersList();
            break;
        case 'tarifario':
            renderMasterTarifarioList();
            break;
        case 'config':
            renderMasterConfig();
            break;
    }
};

/**
 * Renderiza el directorio jerárquico de Clientes -> Proyectos -> Asignaciones
 */
window.renderHierarchicalDirectory = function() {
    console.log('🏗️ Renderizando Directorio Jerárquico...');
    const container = document.getElementById('hierarchicalDirectory');
    if (!container) {
        console.error('❌ Contenedor hierarchicalDirectory no encontrado');
        return;
    }

    // Limpiar el estado de carga inicial OBLIGATORIAMENTE
    container.innerHTML = '';

    const companies = Object.values(currentData.companies || {});
    console.log(`📊 Directorio Jerárquico: Renderizando ${companies.length} empresas`);
    
    if (companies.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-building-circle-exclamation" style="font-size: 3rem; color: var(--gray-300); margin-bottom: 1rem;"></i>
                <div class="empty-state-title">No hay empresas registradas</div>
                <div class="empty-state-desc">Comience agregando una nueva empresa cliente.</div>
                <button class="btn btn-primary" onclick="openCompanyModal()" style="margin-top: 1rem;">+ Regístrar Empresa</button>
            </div>
        `;
        return;
    }
    
    // Ordenar empresas por nombre
    companies.sort((a, b) => a.name.localeCompare(b.name)).forEach(company => {
        const companyId = company.companyId;
        
        // Obtener proyectos de esta empresa
        const projects = Object.values(currentData.projects || {}).filter(p => p.companyId === companyId);
        
        const companyItem = document.createElement('div');
        companyItem.className = 'hierarchy-item';
        companyItem.innerHTML = `
            <div class="hierarchy-node" onclick="this.parentElement.classList.toggle('expanded')">
                <i class="fa-solid fa-chevron-right toggle-icon"></i>
                <i class="fa-solid fa-building" style="color: var(--primary-color)"></i>
                <span class="node-title">${company.name}</span>
                <span class="node-badge">${projects.length} Proyectos</span>
                <div class="node-actions">
                    <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); editCompany('${companyId}')"><i class="fa-solid fa-edit"></i></button>
                </div>
            </div>
            <div class="hierarchy-children" id="children-${companyId}">
                <!-- Proyectos se cargan aquí -->
            </div>
        `;
        
        const childrenContainer = companyItem.querySelector('.hierarchy-children');
        
        if (projects.length === 0) {
            childrenContainer.innerHTML = '<div style="padding: 10px 52px; color: #94a3b8; font-size: 0.85rem;">Sin proyectos registrados</div>';
        } else {
            projects.forEach(project => {
                const projectId = project.projectId;
                
                // Obtener asignaciones de este proyecto (Soporte o Proyecto Directo)
                const projectAsg = Object.values(currentData.projectAssignments || {}).filter(a => a.projectId === projectId);
                
                const projectDiv = document.createElement('div');
                projectDiv.className = 'child-project-wrapper';
                projectDiv.innerHTML = `
                    <div class="child-project">
                        <div class="project-info">
                            <span class="project-name"><i class="fa-solid fa-folder-open"></i> ${project.name}</span>
                            <span class="project-details">${projectAsg.length} Consultores asignados</span>
                        </div>
                        <div class="project-actions">
                            <button class="btn btn-xs btn-primary" onclick="event.stopPropagation(); editProject('${projectId}')">Editar</button>
                        </div>
                    </div>
                    <div class="child-assignments">
                        ${projectAsg.map(asg => {
                            const consultor = currentData.users[asg.consultorId];
                            return `
                                <div class="assignment-mini-pill">
                                    <span class="consultant-name"><i class="fa-solid fa-user"></i> ${consultor?.name || 'Desconocido'}</span>
                                    <span class="rate-info">$${asg.tarifaCliente || 0}/hr</span>
                                    <button class="btn btn-xs text-danger" onclick="deleteProjectAssignment('${asg.projectAssignmentId}')"><i class="fa-solid fa-times"></i></button>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;
                childrenContainer.appendChild(projectDiv);
            });
        }
        
        container.appendChild(companyItem);
    });
};

/**
 * Renderiza la lista de usuarios en la pestaña maestra
 */
window.renderMasterUsersList = function() {
    // La función updateUsersList ahora detecta automáticamente usersMasterList
    updateUsersList();
};

/**
 * Renderiza el tarifario en la pestaña maestra
 */
window.renderMasterTarifarioList = function() {
    const container = document.getElementById('tarifarioMasterList');
    if (!container) return;
    
    loadTarifario().then(() => {
        const source = document.getElementById('tarifarioTableBody');
        if (source) {
            // Aquí podríamos crear una vista más compacta o reutilizar la tabla
            container.innerHTML = `
                <table class="reports-table">
                    <thead>
                        <tr>
                            <th>Entidad</th>
                            <th>Consultor</th>
                            <th>Tarifa</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${source.innerHTML}
                    </tbody>
                </table>
            `;
        }
    });
};

window.renderMasterConfig = function() {
    // Estas funciones ahora manejan el renderizado de catálogos
    updateMasterCatalogs();
};

/**
 * Renderiza de forma completa los catálogos del sistema (Soportes y Módulos)
 */
async function updateMasterCatalogs() {
    const supportsContainer = document.getElementById('supportsMasterList');
    const modulesContainer = document.getElementById('modulesMasterList');
    
    if (!supportsContainer || !modulesContainer) return;
    
    await loadCurrentData();
    
    // Render Soportes
    const supports = Object.values(currentData.supports || {});
    if (supports.length === 0) {
        supportsContainer.innerHTML = '<div class="empty-mini">No hay soportes</div>';
    } else {
        supportsContainer.innerHTML = supports.map(s => `
            <div class="catalog-item">
                <span class="catalog-name">${s.name}</span>
                <div class="catalog-actions">
                    <button class="btn-icon" onclick="deleteSupport('${s.id}')" title="Eliminar"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </div>
        `).join('');
    }
    
    // Render Módulos
    const modules = Object.values(currentData.modules || {});
    if (modules.length === 0) {
        modulesContainer.innerHTML = '<div class="empty-mini">No hay módulos</div>';
    } else {
        modulesContainer.innerHTML = modules.map(m => `
            <div class="catalog-item">
                <span class="catalog-name">${m.name}</span>
                <div class="catalog-actions">
                    <button class="btn-icon" onclick="deleteModule('${m.id}')" title="Eliminar"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </div>
        `).join('');
    }
}

console.log('✅ Funciones de asignación de proyectos cargadas');
console.log('✅ Funciones del administrador exportadas globalmente');

// CÓDIGO TEMPORAL DE DIAGNÓSTICO
window.addEventListener('load', function() {
    setTimeout(() => {
        console.log('🔍 DIAGNÓSTICO COMPLETO:');
        
        // Verificar elementos
        const elements = ['assignUser', 'assignCompany', 'assignSupport', 'assignModule'];
        elements.forEach(id => {
            const el = document.getElementById(id);
            console.log(`${id}:`, el ? '✅ Existe' : '❌ NO EXISTE');
        });
        
        // Verificar si la sección existe
        const section = document.getElementById('crear-asignacion-section');
        console.log('crear-asignacion-section:', section ? '✅ Existe' : '❌ NO EXISTE');
        
        // Mostrar todas las secciones disponibles
        const allSections = document.querySelectorAll('[id$="-section"]');
        console.log('📝 Secciones disponibles:');
        allSections.forEach(s => console.log(`  - ${s.id}`));
        
    }, 1000);
});

// Función para actualizar el avatar del header con la foto del usuario
function updateHeaderAvatar(photoUrl) {
    const avatar = document.querySelector('.user-avatar');
    if (avatar && photoUrl) {
        avatar.innerHTML = `<img src="${photoUrl}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
    }
}

// Escuchar cargas iniciales para poner la foto
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        const session = JSON.parse(localStorage.getItem('arvic_current_session'));
        if (session && session.user && session.user.profilePhoto) {
            updateHeaderAvatar(session.user.profilePhoto);
        }
    }, 1500);
});

// === QUICK ACTIONS Y SELECCIÓN MASIVA ===

window.handleQuickAction = async function(selectElement, reportId) {
    const action = selectElement.value;
    selectElement.value = ''; // Reset select
    
    if (!action) return;
    
    switch (action) {
        case 'view':
            await viewReport(reportId);
            break;
        case 'approve':
            await approveReport(reportId);
            break;
        case 'reject':
            await rejectReport(reportId);
            break;
    }
};

window.toggleAllReportsSelection = function(checkbox) {
    const checkboxes = document.querySelectorAll('.report-checkbox');
    checkboxes.forEach(cb => {
        cb.checked = checkbox.checked;
    });
    updateMassApprovalTools();
};

window.toggleReportSelection = function() {
    updateMassApprovalTools();
};

window.updateMassApprovalTools = function() {
    const checkboxes = document.querySelectorAll('.report-checkbox:checked');
    const toolsContainer = document.getElementById('massApprovalTools');
    const countDisplay = document.getElementById('selectedReportsCount');
    
    if (checkboxes.length > 0) {
        toolsContainer.style.display = 'flex';
        countDisplay.textContent = `${checkboxes.length} reporte${checkboxes.length > 1 ? 's' : ''} seleccionado${checkboxes.length > 1 ? 's' : ''}`;
    } else {
        toolsContainer.style.display = 'none';
        
        // Uncheck 'Select All' if no items are selected
        const selectAll = document.getElementById('selectAllReports');
        if (selectAll) selectAll.checked = false;
    }
};

window.approveSelectedReports = async function() {
    const checkboxes = document.querySelectorAll('.report-checkbox:checked');
    if (checkboxes.length === 0) return;
    
    const reportIds = Array.from(checkboxes).map(cb => cb.value);
    const isOpAdmin = isOperationalAdminUser();
    const targetStatus = isOpAdmin ? 'Validado' : 'Aprobado';
    
    const confirmMsg = isOpAdmin
        ? `¿Validar los ${reportIds.length} reporte(s) seleccionados y enviarlos al Super Administrador para aprobación final?`
        : `¿Está seguro de dar Aprobación Final a los ${reportIds.length} reportes seleccionados de manera masiva?`;
    const confirmed = await window.ArvicDialog.confirm({
        title: isOpAdmin ? 'Validación Masiva de Reportes' : 'Aprobación Final Masiva',
        message: confirmMsg,
        confirmText: isOpAdmin ? `Validar (${reportIds.length})` : `Aprobar (${reportIds.length})`,
        cancelText: 'Cancelar',
        variant: 'success',
        icon: 'fa-check-double'
    });
    if (!confirmed) {
        return;
    }
    
    const btnApprove = document.getElementById('btnApproveSelected');
    if (window.SpinnerUtils) window.SpinnerUtils.showButtonSpinner(btnApprove, 'Procesando...');
    
    try {
        const data = typeof window.PortalDB?.massUpdateReports === 'function'
            ? await window.PortalDB.massUpdateReports(reportIds, targetStatus)
            : await (async () => {
                const apiUrl = window.PortalDB?.API_URL || `${window.location.origin}/api`;
                const headers = typeof window.PortalDB?.getHeaders === 'function'
                    ? window.PortalDB.getHeaders()
                    : { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('arvic_token') || ''}` };
                const response = await fetch(`${apiUrl}/reports/mass-update`, {
                    method: 'PUT',
                    headers,
                    body: JSON.stringify({ reportIds, status: targetStatus })
                });
                return await response.json();
            })();
        
        if (data && data.success) {
            window.NotificationUtils?.success(
                isOpAdmin
                    ? `${data.modifiedCount} reportes validados y enviados al Super Administrador.`
                    : `${data.modifiedCount} reportes aprobados exitosamente.`
            );
            
            // Sincronizar vistas de reportes, timesheets y notificaciones
            await loadAllData();
            if (typeof renderAdminTimesheets === 'function') {
                await renderAdminTimesheets();
            }
            if (typeof updateSidebarCounts === 'function') updateSidebarCounts();
            if (typeof loadNotifications === 'function') loadNotifications();
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
            
            // Uncheck "Select All" and hide tools
            const selectAll = document.getElementById('selectAllReports');
            if (selectAll) selectAll.checked = false;
            updateMassApprovalTools();
        } else {
            throw new Error(data?.message || 'Error al aprobar reportes masivamente');
        }
    } catch (error) {
        console.error('❌ Error en aprobación masiva:', error);
        window.NotificationUtils?.error('Error en aprobación masiva: ' + error.message);
    } finally {
        if (window.SpinnerUtils) window.SpinnerUtils.hideButtonSpinner(btnApprove);
    }
};

// === ACTUALIZACIÓN KPIs DASHBOARD ===
// KPIs removed from UI - function kept as no-op for compatibility
window.updateDashboardKPIs = function() {
    // KPI cards were removed from the dashboard
};

// === OMNI-CREATE WIZARD ===
window.openOmniCreateDrawer = function() {
    const html = `
        <div class="omni-options-grid">
            <div class="omni-option-card" onclick="SideDrawerUtils.close(); setTimeout(() => openCompanyModal(), 300)">
                <i class="fa-solid fa-building"></i>
                <h4 style="margin:10px 0; font-size:1.1rem; color:#1e293b;">Empresa Cliente</h4>
                <small style="color:#64748b; font-size:0.85em;">Registrar un nuevo cliente</small>
            </div>
            
            <div class="omni-option-card" onclick="SideDrawerUtils.close(); setTimeout(() => openProjectModal(), 300)">
                <i class="fa-solid fa-folder-plus"></i>
                <h4 style="margin:10px 0; font-size:1.1rem; color:#1e293b;">Proyecto</h4>
                <small style="color:#64748b; font-size:0.85em;">Crear un nuevo proyecto</small>
            </div>
            
            <div class="omni-option-card" onclick="SideDrawerUtils.close(); setTimeout(() => openSupportModal(), 300)">
                <i class="fa-solid fa-headset"></i>
                <h4 style="margin:10px 0; font-size:1.1rem; color:#1e293b;">Soporte</h4>
                <small style="color:#64748b; font-size:0.85em;">Añadir tipo de soporte base</small>
            </div>
            
            <div class="omni-option-card" onclick="SideDrawerUtils.close(); setTimeout(() => openModuleModal(), 300)">
                <i class="fa-solid fa-puzzle-piece"></i>
                <h4 style="margin:10px 0; font-size:1.1rem; color:#1e293b;">Módulo</h4>
                <small style="color:#64748b; font-size:0.85em;">Registrar módulo del sistema</small>
            </div>

            <div class="omni-option-card" onclick="SideDrawerUtils.close(); setTimeout(() => openUserModal(), 300)">
                <i class="fa-solid fa-user-plus"></i>
                <h4 style="margin:10px 0; font-size:1.1rem; color:#1e293b;">Nuevo Usuario</h4>
                <small style="color:#64748b; font-size:0.85em;">Consultor, Admin o Cliente</small>
            </div>
            
            <div class="omni-option-card" style="background:var(--color-arvic-primary); color:white; border-color:var(--color-arvic-secondary);" onclick="SideDrawerUtils.close(); setTimeout(() => showSection('crear-asignacion-section'), 300)">
                <i class="fa-solid fa-link" style="color:white;"></i>
                <h4 style="margin:10px 0; font-size:1.1rem; color:white;">Asignación Completa</h4>
                <small style="color:#e2e8f0; font-size:0.85em;">Asignar consultor a cliente/proyecto</small>
            </div>
        </div>
        <div style="margin-top:25px; text-align:center; color:#64748b; padding-top:20px; border-top:1px dashed #cbd5e1;">
            <p style="font-size:0.9em;">💡 Selecciona qué deseas crear. Usaremos paneles laterales para que no pierdas tu contexto actual de trabajo.</p>
        </div>
    `;
    
    if (window.SideDrawerUtils) {
        SideDrawerUtils.open('¿Qué deseas registrar?', html);
    }
};

// ==============================================
// PANEL GENERAL + CRUD SECTIONS — RENDER FUNCTIONS
// ==============================================



function openAdminWideModal(title, bodyHtml) {
    let overlay = document.getElementById('adminWideDetailModal');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'adminWideDetailModal';
        overlay.className = 'admin-wide-modal-overlay';
        overlay.innerHTML = `
            <div class="admin-wide-modal-dialog" role="dialog" aria-modal="true">
                <div class="admin-wide-modal-header">
                    <h3 class="admin-wide-modal-title" id="adminWideDetailTitle"></h3>
                    <button type="button" class="admin-wide-modal-close" onclick="closeAdminWideModal()" title="Cerrar">&times;</button>
                </div>
                <div class="admin-wide-modal-body" id="adminWideDetailBody"></div>
            </div>
        `;
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeAdminWideModal();
        });
        document.body.appendChild(overlay);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const ov = document.getElementById('adminWideDetailModal');
                const evPreview = document.getElementById('evidencePreviewModal');
                if (evPreview && evPreview.style.display === 'flex') {
                    evPreview.style.display = 'none';
                    return;
                }
                if (ov && ov.classList.contains('active')) closeAdminWideModal();
            }
        });
    }
    const titleEl = document.getElementById('adminWideDetailTitle');
    const bodyEl = document.getElementById('adminWideDetailBody');
    if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-table-list"></i> ${escapeAdminHtml(title)}`;
    if (bodyEl) {
        bodyEl.innerHTML = bodyHtml;
        bodyEl.scrollTop = 0;
    }
    overlay.classList.add('active');
}

function closeAdminWideModal() {
    const overlay = document.getElementById('adminWideDetailModal');
    if (overlay) overlay.classList.remove('active');
}
window.openAdminWideModal = openAdminWideModal;
window.closeAdminWideModal = closeAdminWideModal;

function escapeAdminHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getCurrentAdminUserId() {
    try {
        const u = window.AuthSys?.getCurrentUser?.();
        if (u && u.userId) return u.userId;
        const session = JSON.parse(localStorage.getItem('arvic_current_session') || 'null');
        if (session?.user?.userId) return session.user.userId;
    } catch (e) {}
    return 'admin';
}

let _adminTsFilterUserSelected = false;

function selectAdminTimesheetFilter(status) {
    _adminTsFilterUserSelected = true;
    const filterEl = document.getElementById('tsFilterStatus');
    if (filterEl) filterEl.value = status;
    renderAdminTimesheets();
}
window.selectAdminTimesheetFilter = selectAdminTimesheetFilter;

/**
 * Renderiza la tabla de Timesheets Semanales para el admin
 */
async function renderAdminTimesheets() {
    console.log('📊 Renderizando timesheets para admin...');
    
    // Sincronizar reportes desde MongoDB Atlas para reconstruir timesheets
    if (window.PortalDB && window.PortalDB.getReports) {
        try {
            await window.PortalDB.getReports();
        } catch (e) {
            console.error('Error al sincronizar reportes en renderAdminTimesheets:', e);
        }
    }
    
    const tbody = document.getElementById('adminTimesheetsBody');
    if (!tbody) {
        console.warn('adminTimesheetsBody not found');
        return;
    }
    
    const isOpAdmin = isOperationalAdminUser();

    // Get timesheets from PortalDB
    let timesheets = {};
    if (window.PortalDB.getTimesheets) {
        timesheets = window.PortalDB.getTimesheets() || {};
    }
    
    // Base scoped array (excluir borradores sin enviar de la cola de revisión)
    let scopedTs = Object.values(timesheets).filter(ts => ts && ts.status !== 'Borrador');
    if (isOpAdmin && selectedPMCompanyId && selectedPMCompanyId !== 'all') {
        scopedTs = scopedTs.filter(ts => timesheetMatchesPMCompany(ts));
    }

    // Contadores en vivo por estado
    const counts = {
        Validado: scopedTs.filter(ts => ts.status === 'Validado').length,
        Pendiente: scopedTs.filter(ts => ts.status === 'Pendiente').length,
        Aprobado: scopedTs.filter(ts => ts.status === 'Aprobado').length,
        Rechazado: scopedTs.filter(ts => ts.status === 'Rechazado').length,
        all: scopedTs.length
    };

    // Get filter value (con selección inicial inteligente por rol)
    const filterEl = document.getElementById('tsFilterStatus');
    let filterStatus = filterEl ? filterEl.value : 'Pendiente';
    if (!_adminTsFilterUserSelected) {
        filterStatus = isOpAdmin ? 'Pendiente' : (counts.Validado > 0 ? 'Validado' : 'Pendiente');
        if (filterEl) filterEl.value = filterStatus;
    }

    // Renderizar barra de píldoras de estado con contadores claros según rol
    const pillsBar = document.getElementById('tsStatusPillsBar');
    if (pillsBar) {
        const pillDefs = isOpAdmin
            ? [
                { value: 'Pendiente', label: 'Pendientes por Validar', icon: 'fa-clock', accent: '#0284c7' },
                { value: 'Validado', label: 'Validados (En Super Admin)', icon: 'fa-clipboard-check', accent: '#4f46e5' },
                { value: 'Aprobado', label: 'Aprobados', icon: 'fa-circle-check', accent: '#15803d' },
                { value: 'Rechazado', label: 'Rechazados', icon: 'fa-circle-xmark', accent: '#dc2626' },
                { value: 'all', label: 'Todos', icon: 'fa-layer-group', accent: '#334155' }
            ]
            : [
                { value: 'Pendiente', label: 'Pendientes (En revisión de PM)', icon: 'fa-clock', accent: '#0284c7' },
                { value: 'Validado', label: 'Validados por PM (Listos para Aprobar)', icon: 'fa-clipboard-check', accent: '#4f46e5' },
                { value: 'Aprobado', label: 'Aprobados', icon: 'fa-circle-check', accent: '#15803d' },
                { value: 'Rechazado', label: 'Rechazados', icon: 'fa-circle-xmark', accent: '#dc2626' },
                { value: 'all', label: 'Todos', icon: 'fa-layer-group', accent: '#334155' }
            ];

        pillsBar.innerHTML = pillDefs.map(p => {
            const active = filterStatus === p.value;
            const c = counts[p.value] || 0;
            const bg = active ? p.accent : '#ffffff';
            const color = active ? '#ffffff' : '#334155';
            const border = active ? p.accent : '#cbd5e1';
            const badgeBg = active ? 'rgba(255,255,255,0.22)' : (c > 0 && (p.value === 'Validado' || p.value === 'Pendiente') ? '#eff6ff' : '#f1f5f9');
            const badgeColor = active ? '#ffffff' : (c > 0 && p.value === 'Validado' ? '#4f46e5' : (c > 0 && p.value === 'Pendiente' ? '#0284c7' : '#475569'));
            return `
                <button type="button" onclick="selectAdminTimesheetFilter('${p.value}')" style="display:inline-flex; align-items:center; gap:7px; padding:7px 13px; border-radius:999px; border:1px solid ${border}; background:${bg}; color:${color}; font-size:0.82rem; font-weight:600; cursor:pointer; transition:all 0.15s ease;">
                    <i class="fa-solid ${p.icon}"></i>
                    <span>${p.label}</span>
                    <span style="background:${badgeBg}; color:${badgeColor}; padding:1px 7px; border-radius:999px; font-size:0.75rem; font-weight:700;">${c}</span>
                </button>
            `;
        }).join('');
    }

    // Banner guía de 1 línea según rol y pestaña activa
    const hintBanner = document.getElementById('tsFlowHintBanner');
    if (hintBanner) {
        let hintHtml = '';
        let hintStyle = '';
        if (!isOpAdmin && filterStatus === 'Validado') {
            hintHtml = '<i class="fa-solid fa-clipboard-check" style="margin-right:6px;"></i><strong>Listos para Aprobación Final:</strong> Estos timesheets ya fueron validados por el Project Manager. Revisa <em>Detalle y Evidencias</em> y pulsa <strong>✓✓</strong> para aprobarlos y pasarlos a <strong>Reportes Aprobados</strong>.';
            hintStyle = 'background:#eef2ff; border:1px solid #c7d2fe; color:#312e81;';
        } else if (!isOpAdmin && filterStatus === 'Pendiente') {
            hintHtml = '<i class="fa-solid fa-clock" style="margin-right:6px;"></i><strong>En revisión de Project Manager:</strong> Estos timesheets aún no han sido validados por el PM. Puedes esperar su validación o aprobarlos directamente si se requiere.';
            hintStyle = 'background:#f0f9ff; border:1px solid #bae6fd; color:#0c4a6e;';
        } else if (isOpAdmin && filterStatus === 'Pendiente') {
            hintHtml = '<i class="fa-solid fa-clipboard-check" style="margin-right:6px;"></i><strong>Validación Operativa:</strong> Abre <em>Detalle y Evidencias</em> para revisar cada día y valida la semana para enviarla al <strong>Super Administrador</strong> (quien da la Aprobación Final).';
            hintStyle = 'background:#f0f9ff; border:1px solid #bae6fd; color:#0c4a6e;';
        } else if (isOpAdmin && filterStatus === 'Validado') {
            hintHtml = '<i class="fa-solid fa-hourglass-half" style="margin-right:6px;"></i><strong>En espera de Super Administrador:</strong> Estos timesheets ya fueron validados por Project Manager y pasarán a <strong>Reportes Aprobados</strong> cuando el Super Administrador los apruebe.';
            hintStyle = 'background:#eef2ff; border:1px solid #c7d2fe; color:#312e81;';
        }
        if (hintHtml) {
            hintBanner.style.cssText = `display:block; margin-bottom:12px; padding:9px 13px; border-radius:8px; font-size:0.83rem; line-height:1.4; ${hintStyle}`;
            hintBanner.innerHTML = hintHtml;
        } else {
            hintBanner.style.display = 'none';
        }
    }
    
    let tsArray = scopedTs;
    
    // Apply filter
    if (filterStatus !== 'all') {
        tsArray = tsArray.filter(ts => ts.status === filterStatus);
    }
    
    // Sort by weekStart descending
    tsArray.sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart));
    
    if (tsArray.length === 0) {
        tbody.innerHTML = `<tr><td colspan="13" class="empty-cell"><i class="fa-solid fa-inbox"></i> No hay timesheets ${filterStatus !== 'all' ? 'con estado "' + escapeAdminHtml(filterStatus) + '"' : ''}</td></tr>`;
        return;
    }
    
    const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    
    let html = '';
    for (const ts of tsArray) {
        // Get user name
        const userName = ts.userName || ts.userId || 'Desconocido';
        
        // Calculate day totals from entries
        const dayTotals = [0, 0, 0, 0, 0, 0, 0];
        if (ts.entries && Array.isArray(ts.entries)) {
            ts.entries.forEach(entry => {
                DAY_KEYS.forEach((dk, i) => {
                    dayTotals[i] += (entry.days?.[dk]?.hours || 0);
                });
            });
        }
        
        const totalHours = ts.totalWeekHours || dayTotals.reduce((a, b) => a + b, 0);
        const allLocked = Boolean(ts.allPeriodLocked || (ts.isPeriodLocked && (!ts.approvedUnlockableReportIds || ts.approvedUnlockableReportIds.length === 0)));
        
        // Status badge + indicadores de Horas Extras / Adicionales / Extemporáneo / Facturado
        const statusClass = ts.status === 'Aprobado' ? 'active' : 
                           ts.status === 'Rechazado' ? 'inactive' : '';
        const extraTags = [];
        if (ts.totalOvertimeHours > 0) {
            const otStatuses = Array.isArray(ts.overtimeStatuses) ? ts.overtimeStatuses : [];
            let otBg = '#fef3c7';
            let otColor = '#b45309';
            let otTitle = 'Horas extras pendientes de resolución con cliente';
            if (!ts.hasPendingOvertime) {
                if (otStatuses.includes('Autorizada Cliente')) {
                    otBg = '#dcfce7'; otColor = '#15803d'; otTitle = 'Horas extras autorizadas por cliente';
                } else if (otStatuses.includes('Rechazada')) {
                    otBg = '#fee2e2'; otColor = '#b91c1c'; otTitle = 'Horas extras rechazadas';
                } else {
                    otBg = '#dbeafe'; otColor = '#1d4ed8'; otTitle = 'Horas extras absorbidas internamente';
                }
            }
            extraTags.push(`<span style="display:inline-block; margin-top:4px; background:${otBg}; color:${otColor}; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px;" title="${otTitle}"><i class="fa-solid fa-triangle-exclamation"></i> +${ts.totalOvertimeHours}h Extras</span>`);
        }
        if (ts.hasAdditionalSubmission) {
            extraTags.push(`<span style="display:inline-block; margin-top:4px; background:#e0f2fe; color:#0369a1; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px;" title="Incluye envío de horas adicionales"><i class="fa-solid fa-plus-circle"></i> Adicionales</span>`);
        }
        if (ts.isLateSubmission) {
            extraTags.push(`<span style="display:inline-block; margin-top:4px; background:#fee2e2; color:#b91c1c; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px;"><i class="fa-solid fa-clock-rotate-left"></i> Extemporáneo</span>`);
        }
        if (ts.isPeriodLocked) {
            extraTags.push(`<span style="display:inline-block; margin-top:4px; background:#e2e8f0; color:#475569; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px;"><i class="fa-solid fa-lock"></i> Facturado</span>`);
        }
        
        // Actions (en una sola fila horizontal compacta, según rol Super Admin vs Admin Operativo)
        const isOpAdmin = isOperationalAdminUser();
        const validatorsList = Array.isArray(ts.preApprovedByNames) ? ts.preApprovedByNames : [];
        let actionsHtml = '';
        if (ts.status === 'Pendiente') {
            if (isOpAdmin) {
                actionsHtml = `
                    <div style="display:inline-flex; gap:5px; align-items:center; flex-wrap:nowrap;">
                        <button class="btn btn-sm btn-validate-op" data-ts-action-id="${ts.timesheetId}" data-ts-action="approve" style="padding:5px 10px; border-radius:4px; cursor:pointer;" onclick="approveTimesheet('${ts.timesheetId}', this)" title="Validar y enviar a Super Administrador">
                            <i class="fa-solid fa-clipboard-check"></i>
                        </button>
                        <button class="btn btn-sm" data-ts-action-id="${ts.timesheetId}" data-ts-action="reject" style="background:#ef4444; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;" onclick="rejectTimesheet('${ts.timesheetId}', this)" title="Rechazar">
                            <i class="fa-solid fa-times"></i>
                        </button>
                    </div>
                `;
            } else {
                actionsHtml = `
                    <div style="display:inline-flex; gap:5px; align-items:center; flex-wrap:nowrap;">
                        <button class="btn btn-sm" data-ts-action-id="${ts.timesheetId}" data-ts-action="approve" style="background:#10b981; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;" onclick="approveTimesheet('${ts.timesheetId}', this)" title="Aprobar">
                            <i class="fa-solid fa-check"></i>
                        </button>
                        <button class="btn btn-sm" data-ts-action-id="${ts.timesheetId}" data-ts-action="reject" style="background:#ef4444; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;" onclick="rejectTimesheet('${ts.timesheetId}', this)" title="Rechazar">
                            <i class="fa-solid fa-times"></i>
                        </button>
                    </div>
                `;
            }
        } else if (ts.status === 'Validado') {
            if (isOpAdmin) {
                actionsHtml = `<span class="status-badge-validated" title="Esperando aprobación final del Super Administrador"><i class="fa-solid fa-hourglass-half"></i> En Super Admin</span>`;
            } else {
                const validatorTip = validatorsList.length > 0 ? `Validado por ${validatorsList.join(', ')} — Clic para Aprobación Final` : 'Dar Aprobación Final';
                actionsHtml = `
                    <div style="display:inline-flex; gap:5px; align-items:center; flex-wrap:nowrap;">
                        <button class="btn btn-sm" data-ts-action-id="${ts.timesheetId}" data-ts-action="approve" style="background:#10b981; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;" onclick="approveTimesheet('${ts.timesheetId}', this)" title="${escapeAdminHtml(validatorTip)}">
                            <i class="fa-solid fa-check-double"></i>
                        </button>
                        <button class="btn btn-sm" data-ts-action-id="${ts.timesheetId}" data-ts-action="reject" style="background:#ef4444; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;" onclick="rejectTimesheet('${ts.timesheetId}', this)" title="Devolver / Rechazar">
                            <i class="fa-solid fa-times"></i>
                        </button>
                    </div>
                `;
            }
        } else if (ts.status === 'Aprobado') {
            if (isOpAdmin) {
                actionsHtml = `<span style="color:#15803d; font-size:0.78em; font-weight:600; white-space:nowrap;"><i class="fa-solid fa-circle-check"></i> Aprobado Final</span>`;
            } else if (allLocked) {
                actionsHtml = `<span style="color:#64748b; font-size:0.78em; font-weight:600; white-space:nowrap;" title="Este periodo de facturación ya fue cerrado y congelado"><i class="fa-solid fa-lock"></i> Periodo cerrado</span>`;
            } else {
                actionsHtml = `
                    <button class="btn btn-sm" data-ts-action-id="${ts.timesheetId}" data-ts-action="reopen" style="background:#f59e0b; color:white; padding:4px 10px; border:none; border-radius:4px; cursor:pointer; font-size:0.78em; white-space:nowrap;" onclick="reopenApprovedTimesheet('${ts.timesheetId}')" title="Habilitar permiso al consultor para corregir este timesheet aprobado">
                        <i class="fa-solid fa-unlock"></i> Permitir corrección
                    </button>
                `;
            }
        } else {
            actionsHtml = `<span style="color:#9ca3af; font-size:0.85em;">${escapeAdminHtml(ts.status)}</span>`;
        }

        const statusBadgeHtml = ts.status === 'Validado'
            ? `<span class="status-badge-validated"><i class="fa-solid fa-clipboard-check"></i> Validado</span>${validatorsList.length > 0 ? `<small style="display:block;color:#4f46e5;font-size:0.7rem;margin-top:2px;">Por ${escapeAdminHtml(validatorsList.join(', '))}</small>` : ''}`
            : `<span class="crud-status-badge ${statusClass}">${escapeAdminHtml(ts.status)}</span>`;
        
        html += `
            <tr>
                <td><strong>${escapeAdminHtml(userName)}</strong></td>
                <td><small>${ts.weekStart || '—'} — ${ts.weekEnd || '—'}</small></td>
                ${dayTotals.map(h => `<td style="text-align:center;">${h > 0 ? h.toFixed(1) : '—'}</td>`).join('')}
                <td style="text-align:center; font-weight:600;">${totalHours > 0 ? totalHours.toFixed(1) : '0'}</td>
                <td>${statusBadgeHtml}${extraTags.length ? '<div>' + extraTags.join(' ') + '</div>' : ''}</td>
                <td style="white-space:nowrap;">${actionsHtml}</td>
                <td style="white-space:nowrap;">
                    <button class="btn" style="padding:4px 10px; font-size:0.82em; background:#0284c7; color:white; border:none; border-radius:4px; cursor:pointer; margin-right:4px;" onclick="viewAdminTimesheetDetail('${ts.timesheetId}')" title="Ver desglose de tareas, justificaciones y capturas de pantalla">
                        <i class="fa-solid fa-eye"></i> Detalle y Evidencias
                    </button>
                    <button class="btn" style="padding:4px 10px; font-size:0.82em; background:#1B3A5C; color:white; border:none; border-radius:4px; cursor:pointer;" onclick="openActivityReport('${ts.timesheetId}')" title="Generar Reporte de Actividades">
                        <i class="fa-solid fa-file-lines"></i> Reporte
                    </button>
                </td>
            </tr>
        `;
    }
    
    tbody.innerHTML = html;
    console.log(`✅ ${tsArray.length} timesheets renderizados`);
    refreshAdminPermRequestsBadge();
}

async function refreshAdminPermRequestsBadge() {
    try {
        if (!window.PortalDB || typeof window.PortalDB.getTimesheetPermissions !== 'function') return;
        const companyId = isOperationalAdminUser() ? (selectedPMCompanyId || 'all') : 'all';
        const permRes = await window.PortalDB.getTimesheetPermissions({ onlyPendingRequests: true, companyId });
        const count = (permRes && permRes.success && Array.isArray(permRes.data)) ? permRes.data.length : 0;

        const badge = document.getElementById('adminPermRequestsBadge');
        if (badge) {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'inline-block' : 'none';
        }

        document.querySelectorAll('.hub-tab-btn[data-tab-id="permisos-timesheet"]').forEach(btn => {
            btn.innerHTML = count > 0
                ? `<span>Seguimiento y Prórrogas</span> <span style="margin-left:6px; background:#d97706; color:#ffffff; border-radius:999px; padding:1px 7px; font-size:0.72rem; font-weight:700;">${count}</span>`
                : `<span>Seguimiento y Prórrogas</span>`;
        });
    } catch (e) {}
}

// Make renderAdminTimesheets globally accessible
window.renderAdminTimesheets = renderAdminTimesheets;

function isAdminEvidenceImage(ev) {
    if (!ev) return false;
    const mime = String(ev.mimeType || '').toLowerCase();
    const url = String(ev.url || '');
    const name = String(ev.name || '');
    if (mime.startsWith('image/') || url.startsWith('data:image/')) return true;
    return /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(name);
}

function getAdminEvidenceFileMeta(ev) {
    const name = String(ev?.name || 'Archivo');
    const mime = String(ev?.mimeType || '').toLowerCase();
    const url = String(ev?.url || '');
    const ext = (name.includes('.') ? name.split('.').pop() : '').toLowerCase();

    if (ext === 'pdf' || mime === 'application/pdf' || url.startsWith('data:application/pdf')) {
        return { icon: 'fa-file-pdf', color: '#dc2626', bg: '#fef2f2', label: 'PDF', isPdf: true };
    }
    if (['xls', 'xlsx', 'csv', 'ods'].includes(ext) || mime.includes('spreadsheet') || mime.includes('excel') || mime.includes('csv')) {
        return { icon: 'fa-file-excel', color: '#16a34a', bg: '#f0fdf4', label: ext ? ext.toUpperCase() : 'EXCEL', isPdf: false };
    }
    if (['doc', 'docx', 'odt', 'rtf'].includes(ext) || mime.includes('word') || mime.includes('document')) {
        return { icon: 'fa-file-word', color: '#2563eb', bg: '#eff6ff', label: ext ? ext.toUpperCase() : 'WORD', isPdf: false };
    }
    if (['ppt', 'pptx'].includes(ext) || mime.includes('presentation') || mime.includes('powerpoint')) {
        return { icon: 'fa-file-powerpoint', color: '#ea580c', bg: '#fff7ed', label: ext ? ext.toUpperCase() : 'PPT', isPdf: false };
    }
    if (['zip', 'rar', '7z', 'gz'].includes(ext) || mime.includes('zip') || mime.includes('rar')) {
        return { icon: 'fa-file-zipper', color: '#7c3aed', bg: '#f5f3ff', label: ext ? ext.toUpperCase() : 'ZIP', isPdf: false };
    }
    if (['txt', 'log', 'json', 'xml', 'md'].includes(ext) || mime.startsWith('text/')) {
        return { icon: 'fa-file-lines', color: '#475569', bg: '#f1f5f9', label: ext ? ext.toUpperCase() : 'TXT', isPdf: false };
    }
    return { icon: 'fa-file', color: '#0284c7', bg: '#f0f9ff', label: ext ? ext.toUpperCase().slice(0, 5) : 'DOC', isPdf: false };
}

function downloadAdminEvidenceFile(fileUrl, fileName = 'evidencia') {
    try {
        if (String(fileUrl || '').startsWith('data:')) {
            const parts = fileUrl.split(',');
            const mimeMatch = parts[0].match(/data:([^;]+);/);
            const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
            const byteStr = atob(parts[1] || '');
            const ab = new ArrayBuffer(byteStr.length);
            const ia = new Uint8Array(ab);
            for (let i = 0; i < byteStr.length; i++) ia[i] = byteStr.charCodeAt(i);
            const blob = new Blob([ab], { type: mime });
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = fileName || 'evidencia';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
        } else {
            const a = document.createElement('a');
            a.href = fileUrl;
            a.download = fileName || 'evidencia';
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    } catch (err) {
        console.error('Error descargando evidencia:', err);
        window.open(fileUrl, '_blank');
    }
}

function renderAdminEvidenceCard(ev, options = {}) {
    const { size = 92, labelSuffix = '' } = options;
    const fullTitle = labelSuffix ? `${ev.name || 'Evidencia'} - ${labelSuffix}` : (ev.name || 'Evidencia');
    if (isAdminEvidenceImage(ev)) {
        return `
            <div style="width:${size}px; height:${size}px; border-radius:8px; overflow:hidden; border:1px solid #cbd5e1; cursor:pointer; background:#0f172a; box-shadow:0 2px 6px rgba(0,0,0,0.12);" onclick="const img = this.querySelector('img'); if(img) window.previewEvidenceFull(img.src, img.alt, 'image/*')">
                <img src="${ev.url}" alt="${escapeAdminHtml(fullTitle)}" style="width:100%; height:100%; object-fit:cover;" title="Clic para ampliar">
            </div>
        `;
    }
    const meta = getAdminEvidenceFileMeta(ev);
    const shortName = (ev.name || 'Documento').length > 15 ? (ev.name || 'Documento').slice(0, 13) + '…' : (ev.name || 'Documento');
    const key = `adm_ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    window._adminEvidenceCache = window._adminEvidenceCache || {};
    window._adminEvidenceCache[key] = { url: ev.url, name: ev.name || 'Documento', mimeType: ev.mimeType || '' };
    return `
        <div style="width:${size + 18}px; height:${size}px; border-radius:8px; border:1px solid #cbd5e1; cursor:pointer; background:${meta.bg}; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:6px; gap:4px; text-align:center; box-sizing:border-box; box-shadow:0 2px 6px rgba(0,0,0,0.08);" title="${escapeAdminHtml(fullTitle)} (Clic para ver o descargar)" onclick="window.openAdminCachedEvidence('${key}')">
            <i class="fa-solid ${meta.icon}" style="font-size:1.7rem; color:${meta.color};"></i>
            <span style="font-size:0.68rem; font-weight:700; color:${meta.color}; line-height:1;">${meta.label}</span>
            <span style="font-size:0.68rem; color:#334155; width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeAdminHtml(shortName)}</span>
        </div>
    `;
}

window.openAdminCachedEvidence = function(key) {
    const item = window._adminEvidenceCache && window._adminEvidenceCache[key];
    if (!item) return;
    window.previewEvidenceFull(item.url, item.name, item.mimeType);
};

window.previewEvidenceFull = function(fileUrl, title, mimeType = '') {
    const fakeEv = { url: fileUrl, name: title || 'Evidencia de Trabajo', mimeType };
    const isImg = isAdminEvidenceImage(fakeEv);
    const meta = getAdminEvidenceFileMeta(fakeEv);

    if (!isImg && !meta.isPdf) {
        downloadAdminEvidenceFile(fileUrl, title || 'evidencia');
        return;
    }

    let modal = document.getElementById('evidencePreviewModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'evidencePreviewModal';
        modal.className = 'modal';
        modal.style.cssText = 'display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); z-index:99999; justify-content:center; align-items:center; padding:20px; box-sizing:border-box;';
        modal.innerHTML = `
            <div style="position:relative; width:min(940px, 94%); max-height:92%; display:flex; flex-direction:column; align-items:center;">
                <div style="display:flex; justify-content:space-between; align-items:center; width:100%; color:white; margin-bottom:10px; gap:12px;">
                    <span id="evidencePreviewTitle" style="font-weight:600; font-size:1.05rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <button type="button" id="evidencePreviewDownloadBtn" style="background:#0284c7; border:none; color:white; font-size:0.84rem; font-weight:600; padding:6px 12px; border-radius:8px; cursor:pointer;">
                            <i class="fa-solid fa-download"></i> Descargar
                        </button>
                        <button type="button" onclick="document.getElementById('evidencePreviewModal').style.display='none'" style="background:none; border:none; color:white; font-size:1.8rem; cursor:pointer; line-height:1;">&times;</button>
                    </div>
                </div>
                <img id="evidencePreviewImg" src="" style="display:none; max-width:100%; max-height:80vh; object-fit:contain; border-radius:8px; box-shadow:0 10px 30px rgba(0,0,0,0.5);">
                <iframe id="evidencePreviewPdf" src="" style="display:none; width:100%; height:78vh; border:none; border-radius:8px; background:white;"></iframe>
            </div>
        `;
        modal.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
        };
        document.body.appendChild(modal);
    }
    document.getElementById('evidencePreviewTitle').textContent = title || 'Evidencia de Trabajo';
    const imgEl = document.getElementById('evidencePreviewImg');
    const pdfEl = document.getElementById('evidencePreviewPdf');
    const dlBtn = document.getElementById('evidencePreviewDownloadBtn');
    if (dlBtn) dlBtn.onclick = () => downloadAdminEvidenceFile(fileUrl, title || 'evidencia');

    if (isImg) {
        if (pdfEl) { pdfEl.style.display = 'none'; pdfEl.src = ''; }
        if (imgEl) { imgEl.src = fileUrl; imgEl.style.display = 'block'; }
    } else {
        if (imgEl) { imgEl.style.display = 'none'; imgEl.src = ''; }
        if (pdfEl) { pdfEl.src = fileUrl; pdfEl.style.display = 'block'; }
    }
    modal.style.display = 'flex';
};

async function viewAdminTimesheetDetail(timesheetId) {
    let timesheets = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
    let ts = timesheets[timesheetId] || Object.values(timesheets).find(t => t.timesheetId === timesheetId);
    if (!ts && window.PortalDB?.getReports) {
        try {
            await window.PortalDB.getReports();
            timesheets = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
            ts = timesheets[timesheetId] || Object.values(timesheets).find(t => t.timesheetId === timesheetId);
        } catch (e) {
            console.warn('No se pudo sincronizar timesheets para detalle:', e);
        }
    }
    if (!ts) {
        if (window.NotificationUtils?.warning) {
            window.NotificationUtils.warning('Timesheet no encontrado');
        } else {
            alert('Timesheet no encontrado');
        }
        return;
    }

    const userName = ts.userName || ts.userId || 'Consultor';
    const safeUserName = escapeAdminHtml(userName);
    const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

    // Hidratar evidencias diferidas (base64/url) de todos los reportes de esta semana en una sola petición ligera
    if (Array.isArray(ts.entries) && window.PortalDB?.getReportEvidencesBatch) {
        const missingReportIds = new Set();
        ts.entries.forEach(entry => {
            DAY_KEYS.forEach(dk => {
                const dayData = entry.days?.[dk];
                if (!dayData || !Array.isArray(dayData.evidence) || dayData.evidence.length === 0) return;
                if (dayData.evidence.some(ev => ev && !ev.url)) {
                    const rIds = Array.isArray(dayData.reportIds) && dayData.reportIds.length > 0
                        ? dayData.reportIds
                        : (dayData.reportId ? [dayData.reportId] : []);
                    rIds.forEach(id => missingReportIds.add(id));
                    dayData.evidence.forEach(ev => { if (ev?._reportId) missingReportIds.add(ev._reportId); });
                }
            });
        });

        if (missingReportIds.size > 0) {
            const evMap = await window.PortalDB.getReportEvidencesBatch(Array.from(missingReportIds));
            ts.entries.forEach(entry => {
                DAY_KEYS.forEach(dk => {
                    const dayData = entry.days?.[dk];
                    if (!dayData || !Array.isArray(dayData.evidence) || !dayData.evidence.some(ev => ev && !ev.url)) return;
                    const rIds = Array.isArray(dayData.reportIds) && dayData.reportIds.length > 0
                        ? dayData.reportIds
                        : (dayData.reportId ? [dayData.reportId] : []);
                    const hydrated = [];
                    rIds.forEach(id => {
                        if (Array.isArray(evMap[id])) {
                            evMap[id].forEach(ev => hydrated.push({ ...ev, _reportId: id }));
                        }
                    });
                    if (hydrated.length > 0) {
                        dayData.evidence = hydrated;
                    }
                });
            });
        }
    }

    // Calcular acumulado de horas por ticket dentro del timesheet (si hay múltiples filas con el mismo ticket)
    const ticketSummaryMap = {};
    if (ts.entries && Array.isArray(ts.entries)) {
        ts.entries.forEach((entry) => {
            const tCode = String(entry.ticket || '').trim();
            if (!tCode) return;
            const tKey = tCode.toUpperCase();
            if (!ticketSummaryMap[tKey]) ticketSummaryMap[tKey] = { ticket: tCode, hours: 0, rows: 0 };
            let entryHrs = 0;
            DAY_KEYS.forEach(dk => { entryHrs += Number(entry.days?.[dk]?.hours || 0); });
            ticketSummaryMap[tKey].hours = Number((ticketSummaryMap[tKey].hours + entryHrs).toFixed(2));
            ticketSummaryMap[tKey].rows += 1;
        });
    }
    const repeatedTickets = Object.values(ticketSummaryMap).filter(t => t.rows > 1);
    let entriesHtml = '';
    if (repeatedTickets.length > 0) {
        entriesHtml += `
            <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:10px; padding:12px 14px; margin-bottom:14px;">
                <div style="font-size:0.78rem; font-weight:700; color:#1e40af; margin-bottom:6px;">
                    <i class="fa-solid fa-layer-group"></i> Horas acumuladas por Ticket (múltiples actividades en esta semana):
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:8px;">
                    ${repeatedTickets.map(t => `<span style="background:#ffffff; border:1px solid #93c5fd; color:#0369a1; padding:4px 10px; border-radius:999px; font-size:0.8rem; font-weight:700;">${escapeAdminHtml(t.ticket)}: ${t.hours.toFixed(1)} hrs (${t.rows} filas)</span>`).join('')}
                </div>
            </div>
        `;
    }
    if (ts.entries && Array.isArray(ts.entries) && ts.entries.length > 0) {
        ts.entries.forEach((entry) => {
            const tKey = String(entry.ticket || '').trim().toUpperCase();
            const tInfo = tKey ? ticketSummaryMap[tKey] : null;
            const ticketDisplay = entry.ticket 
                ? `<span style="background:#e0f2fe; color:#0369a1; padding:3px 8px; border-radius:4px; font-weight:700; font-family:monospace;">${escapeAdminHtml(entry.ticket)}</span>${tInfo && tInfo.rows > 1 ? ` <span style="font-size:0.75rem; color:#0284c7; font-weight:700;">(Acum. semana: ${tInfo.hours.toFixed(1)}h)</span>` : ''}` 
                : '<span style="color:#94a3b8; font-style:italic;">Sin ticket</span>';
            
            let daysHtml = '';
            DAY_KEYS.forEach((dk, dayIdx) => {
                const dayData = entry.days?.[dk];
                if (dayData && dayData.hours > 0) {
                    const evidences = Array.isArray(dayData.evidence) ? dayData.evidence : [];
                    let evidenceGalleryHtml = '';
                    if (evidences.length > 0) {
                        evidenceGalleryHtml = `
                            <div style="margin-top:8px;">
                                <div style="font-size:0.78rem; font-weight:600; color:#475569; margin-bottom:4px;">
                                    <i class="fa-solid fa-paperclip"></i> Evidencias y Archivos adjuntos (${evidences.length}):
                                </div>
                                <div style="display:flex; flex-wrap:wrap; gap:10px;">
                                    ${evidences.map((ev) => renderAdminEvidenceCard(ev, { size: 92, labelSuffix: DAY_NAMES[dayIdx] })).join('')}
                                </div>
                            </div>
                        `;
                    }

                    const dayBadges = [];
                    if (dayData.status) {
                        const dsColor = dayData.status === 'Aprobado'
                            ? 'background:#dcfce7;color:#15803d;'
                            : (dayData.status === 'Validado'
                                ? 'background:#eef2ff;color:#4f46e5;'
                                : (dayData.status === 'Rechazado'
                                    ? 'background:#fee2e2;color:#b91c1c;'
                                    : 'background:#fef3c7;color:#b45309;'));
                        dayBadges.push(`<span style="${dsColor} font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px;">${escapeAdminHtml(dayData.status)}</span>`);
                    }
                    if (dayData.isAdditionalSubmission) {
                        dayBadges.push(`<span style="background:#e0f2fe; color:#0369a1; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px;"><i class="fa-solid fa-plus-circle"></i> Adicional</span>`);
                    }
                    if (dayData.isOvertime && Number(dayData.overtimeHours) > 0) {
                        dayBadges.push(`<span style="background:#fef3c7; color:#92400e; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px;"><i class="fa-solid fa-triangle-exclamation"></i> +${Number(dayData.overtimeHours).toFixed(1)}h extra (${escapeAdminHtml(dayData.overtimeStatus || 'Pendiente Autorización')})</span>`);
                    }
                    if (dayData.periodLocked || dayData.hasLockedPart) {
                        dayBadges.push(`<span style="background:#e2e8f0; color:#475569; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px;"><i class="fa-solid fa-lock"></i> Facturado</span>`);
                    }

                    const dayRepIds = Array.isArray(dayData.reportIds) && dayData.reportIds.length > 0
                        ? dayData.reportIds
                        : (dayData.reportId ? [dayData.reportId] : []);
                    const canRejectSingleDay = dayRepIds.length > 0
                        && !(dayData.periodLocked || dayData.hasLockedPart)
                        && (dayData.status === 'Pendiente' || dayData.status === 'Resubmitted' || dayData.status === 'Validado');
                    const rejectDayBtnHtml = canRejectSingleDay
                        ? `<button type="button" onclick="rejectSingleTimesheetDay('${escapeAdminHtml(ts.timesheetId)}', '${escapeAdminHtml(dayRepIds.join(','))}', '${DAY_NAMES[dayIdx]}', '${Number(dayData.hours).toFixed(1)}', this)" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; padding:2px 8px; border-radius:6px; font-size:0.75rem; font-weight:600; cursor:pointer;" title="Rechazar únicamente este día (sin afectar los demás días de la semana)"><i class="fa-solid fa-xmark"></i> Rechazar día</button>`
                        : '';

                    daysHtml += `
                        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-bottom:10px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                                <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
                                    <strong style="color:#1e293b; font-size:0.9rem;">
                                        <i class="fa-solid fa-calendar-day" style="color:#0284c7;"></i> ${DAY_NAMES[dayIdx]}
                                    </strong>
                                    ${dayBadges.join(' ')}
                                </div>
                                <div style="display:inline-flex; align-items:center; gap:6px;">
                                    ${rejectDayBtnHtml}
                                    <span style="background:#f1f5f9; color:#0f172a; font-weight:700; padding:2px 8px; border-radius:6px; font-size:0.85rem;">
                                        ${Number(dayData.hours).toFixed(1)} hrs
                                    </span>
                                </div>
                            </div>
                            <div style="font-size:0.88rem; color:#334155; line-height:1.4; background:#f8fafc; padding:8px 10px; border-radius:6px;">
                                ${dayData.detail ? escapeAdminHtml(dayData.detail).replace(/\n/g, '<br>') : '<span style="color:#94a3b8; font-style:italic;">Sin descripción</span>'}
                            </div>
                            ${evidenceGalleryHtml}
                        </div>
                    `;
                }
            });

            if (!daysHtml) {
                daysHtml = '<p style="color:#94a3b8; font-style:italic; margin:8px 0;">No se registraron horas en esta asignación.</p>';
            }

            entriesHtml += `
                <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:16px; margin-bottom:18px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:10px; margin-bottom:12px; gap:10px;">
                        <div>
                            <span style="font-size:0.75rem; text-transform:uppercase; color:#64748b; font-weight:700; letter-spacing:0.5px;">Asignación / Tarea</span>
                            <h4 style="margin:2px 0 0; color:#0f172a; font-size:1.05rem;">${escapeAdminHtml(entry.assignmentLabel || entry.assignmentId)}</h4>
                        </div>
                        <div style="text-align:right;">
                            <span style="font-size:0.75rem; text-transform:uppercase; color:#64748b; font-weight:700; display:block;">Serie / Ticket</span>
                            ${ticketDisplay}
                        </div>
                    </div>
                    <div class="wide-detail-days-grid">
                        ${daysHtml}
                    </div>
                </div>
            `;
        });
    } else {
        entriesHtml = '<p style="color:#94a3b8; text-align:center; padding:20px;">No hay registros detallados en este timesheet.</p>';
    }

    // Detectar horas extras dentro del timesheet para gestión del Administrador
    const overtimeReportIds = Array.isArray(ts.overtimeReportIds) && ts.overtimeReportIds.length > 0
        ? [...ts.overtimeReportIds]
        : [];
    let overtimeTotalHrs = Number(ts.totalOvertimeHours) || 0;
    const overtimeStatuses = new Set(Array.isArray(ts.overtimeStatuses) ? ts.overtimeStatuses : []);
    const overtimeNotes = Array.isArray(ts.overtimeNotes) ? ts.overtimeNotes : [];

    if (overtimeReportIds.length === 0 && ts.entries && Array.isArray(ts.entries)) {
        ts.entries.forEach(entry => {
            DAY_KEYS.forEach(dk => {
                const d = entry.days?.[dk];
                if (d && d.isOvertime && d.reportId) {
                    const ids = Array.isArray(d.reportIds) ? d.reportIds : [d.reportId];
                    ids.forEach(id => { if (!overtimeReportIds.includes(id)) overtimeReportIds.push(id); });
                    overtimeTotalHrs += (Number(d.overtimeHours) || 0);
                    overtimeStatuses.add(d.overtimeStatus || 'Pendiente Autorización');
                }
            });
        });
    }

    const currentOtStatusText = Array.from(overtimeStatuses).join(', ') || 'Pendiente Autorización';
    const isAlreadyClientAuthorized = overtimeStatuses.size === 1 && overtimeStatuses.has('Autorizada Cliente');
    const isAlreadyInternalAbsorbed = overtimeStatuses.size === 1 && overtimeStatuses.has('Absorbida Interna');
    const isAlreadyOvertimeRejected = overtimeStatuses.size === 1 && overtimeStatuses.has('Rechazada');
    const allLocked = Boolean(ts.allPeriodLocked || (ts.isPeriodLocked && (!ts.approvedUnlockableReportIds || ts.approvedUnlockableReportIds.length === 0)));

    const isOpAdmin = isOperationalAdminUser();
    const preApprovedByNames = Array.isArray(ts.preApprovedByNames) ? ts.preApprovedByNames : [];
    const preApprovalNotes = Array.isArray(ts.preApprovalNotes) ? ts.preApprovalNotes : [];

    const validatedBannerHtml = (ts.status === 'Validado' || preApprovedByNames.length > 0) ? `
        <div style="background:#eef2ff; border:1px solid #c7d2fe; border-left:4px solid #4f46e5; border-radius:10px; padding:12px 14px; margin-bottom:16px; font-size:0.84rem; color:#312e81;">
            <div style="font-weight:700; display:flex; align-items:center; gap:6px;">
                <i class="fa-solid fa-clipboard-check" style="color:#4f46e5;"></i>
                Validación Operativa ${preApprovedByNames.length > 0 ? 'por ' + escapeAdminHtml(preApprovedByNames.join(', ')) : 'completada'}
            </div>
            ${ts.status === 'Validado' ? `<div style="margin-top:4px; color:#4338ca;">${isOpAdmin ? 'Este timesheet ya fue validado y está en espera de Aprobación Final por el Super Administrador.' : 'Las horas y evidencias ya fueron validadas por el Administrador Operativo. Listo para tu Aprobación Final.'}</div>` : ''}
            ${preApprovalNotes.length > 0 ? `<div style="margin-top:6px; padding:6px 8px; background:rgba(255,255,255,0.8); border-radius:6px; color:#1e1b4b;"><strong>Observación operativa:</strong> ${escapeAdminHtml(preApprovalNotes.join(' | '))}</div>` : ''}
        </div>
    ` : '';

    const overtimeBannerHtml = overtimeReportIds.length > 0 ? `
        <div style="background:#fffbeb; border:1px solid #fcd34d; border-left:4px solid #d97706; border-radius:10px; padding:14px; margin-bottom:16px;">
            <div style="font-weight:700; color:#92400e; font-size:0.92rem; margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                <i class="fa-solid fa-triangle-exclamation"></i>
                Horas Extras Detectadas (+${overtimeTotalHrs.toFixed(1)} hrs fuera de bolsa)
            </div>
            <div style="font-size:0.82rem; color:#78350f; margin-bottom:10px; line-height:1.45;">
                Estado actual: <strong>${escapeAdminHtml(currentOtStatusText)}</strong>. ${isOpAdmin
                    ? 'La resolución económica con el cliente corresponde exclusivamente al Super Administrador. Puedes dejar una nota operativa de contexto:'
                    : 'El soporte/proyecto no se cerró automáticamente; define cómo gestionar este excedente con el cliente:'}
                ${overtimeNotes.length > 0 ? `<div style="margin-top:6px; padding:6px 8px; background:rgba(255,255,255,0.75); border-radius:6px; color:#451a03;"><strong>Nota registrada:</strong> ${escapeAdminHtml(overtimeNotes.join(' | '))}</div>` : ''}
            </div>
            ${!allLocked ? (isOpAdmin ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <input type="text" id="opOvertimeNoteInput" placeholder="Ej. El cliente solicitó el ajuste urgente vía correo..." style="flex:1; min-width:220px; padding:7px 10px; border:1px solid #f59e0b; border-radius:6px; font-size:0.84rem; background:white; color:#0f172a;">
                    <button type="button" class="btn btn-sm btn-validate-op" onclick="saveOperationalOvertimeNote('${ts.timesheetId}', this)">
                        <i class="fa-solid fa-paper-plane"></i> Guardar Nota para Super Admin
                    </button>
                </div>
            ` : `
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm btn-success" data-ot-action-id="${ts.timesheetId}" ${isAlreadyClientAuthorized ? 'disabled style="opacity:0.65; cursor:default;" title="Ya autorizado con el cliente"' : ''} onclick="resolveAdminTimesheetOvertime('${ts.timesheetId}', 'Autorizada Cliente', this)">
                        <i class="fa-solid fa-handshake"></i> ${isAlreadyClientAuthorized ? 'Autorizada Cliente ✓' : 'Autorizar y facturar al cliente'}
                    </button>
                    <button type="button" class="btn btn-sm btn-secondary" data-ot-action-id="${ts.timesheetId}" ${isAlreadyInternalAbsorbed ? 'disabled style="opacity:0.65; cursor:default;" title="Ya marcado como absorbido interno"' : ''} onclick="resolveAdminTimesheetOvertime('${ts.timesheetId}', 'Absorbida Interna', this)">
                        <i class="fa-solid fa-building"></i> ${isAlreadyInternalAbsorbed ? 'Absorbida Interna ✓' : 'Absorber interno (solo pagar consultor)'}
                    </button>
                    <button type="button" class="btn btn-sm btn-danger" data-ot-action-id="${ts.timesheetId}" ${isAlreadyOvertimeRejected ? 'disabled style="opacity:0.65; cursor:default;" title="Ya rechazado"' : ''} onclick="resolveAdminTimesheetOvertime('${ts.timesheetId}', 'Rechazada', this)">
                        <i class="fa-solid fa-ban"></i> ${isAlreadyOvertimeRejected ? 'Extras Rechazadas ✓' : 'Rechazar extras'}
                    </button>
                </div>
            `) : `<span style="font-size:0.8rem; color:#64748b;"><i class="fa-solid fa-lock"></i> Periodo de facturación cerrado</span>`}
        </div>
    ` : '';

    const rejectionBannerHtml = (ts.status === 'Rechazado' && ts.rejectionReason) ? `
        <div style="background:#fef2f2; border:1px solid #fecaca; border-left:4px solid #ef4444; border-radius:10px; padding:12px 14px; margin-bottom:16px; font-size:0.84rem; color:#991b1b;">
            <strong><i class="fa-solid fa-circle-exclamation"></i> Motivo de devolución / rechazo:</strong> ${escapeAdminHtml(ts.rejectionReason)}
        </div>
    ` : '';

    const pendingCount = Array.isArray(ts.pendingReportIds) ? ts.pendingReportIds.length : 0;
    const validatedCount = Array.isArray(ts.validatedReportIds) ? ts.validatedReportIds.length : 0;
    const actionableCount = isOpAdmin ? pendingCount : (pendingCount + validatedCount);
    const partialApprovalHint = ((ts.status === 'Pendiente' || ts.status === 'Validado') && actionableCount > 0 && Array.isArray(ts.generatedReportIds) && actionableCount < ts.generatedReportIds.length)
        ? `<div style="font-size:0.78rem; color:#0369a1; background:#f0f9ff; border:1px solid #bae6fd; border-radius:8px; padding:8px 12px; margin-bottom:12px;"><i class="fa-solid fa-circle-info"></i> Esta semana ya tiene días aprobados; las acciones se aplicarán únicamente a los <strong>${actionableCount} registro(s) pendientes</strong>.</div>`
        : '';

    const modalStatusBadgeHtml = ts.status === 'Validado'
        ? `<span class="status-badge-validated"><i class="fa-solid fa-clipboard-check"></i> Validado</span>`
        : `<span class="crud-status-badge ${ts.status === 'Aprobado' ? 'active' : (ts.status === 'Rechazado' ? 'inactive' : '')}">${escapeAdminHtml(ts.status)}</span>`;

    let modalActionsHtml = '';
    if (ts.status === 'Pendiente') {
        if (isOpAdmin) {
            modalActionsHtml = `
                <div style="display:flex; gap:8px;">
                    <button class="btn btn-sm btn-validate-op" data-ts-action-id="${ts.timesheetId}" data-ts-action="approve" onclick="approveTimesheet('${ts.timesheetId}', this).then(ok => { if(ok) closeAdminWideModal(); });">
                        <i class="fa-solid fa-clipboard-check"></i> Validar y Enviar a Super Admin
                    </button>
                    <button class="btn btn-sm btn-danger" data-ts-action-id="${ts.timesheetId}" data-ts-action="reject" onclick="rejectTimesheet('${ts.timesheetId}', this).then(ok => { if(ok) closeAdminWideModal(); });">
                        <i class="fa-solid fa-times"></i> Rechazar
                    </button>
                </div>
            `;
        } else {
            modalActionsHtml = `
                <div style="display:flex; gap:8px;">
                    <button class="btn btn-sm btn-success" data-ts-action-id="${ts.timesheetId}" data-ts-action="approve" onclick="approveTimesheet('${ts.timesheetId}', this).then(ok => { if(ok) closeAdminWideModal(); });">
                        <i class="fa-solid fa-check"></i> Aprobar${actionableCount > 0 && actionableCount < (ts.generatedReportIds?.length || 0) ? ' pendientes' : ''}
                    </button>
                    <button class="btn btn-sm btn-danger" data-ts-action-id="${ts.timesheetId}" data-ts-action="reject" onclick="rejectTimesheet('${ts.timesheetId}', this).then(ok => { if(ok) closeAdminWideModal(); });">
                        <i class="fa-solid fa-times"></i> Rechazar${actionableCount > 0 && actionableCount < (ts.generatedReportIds?.length || 0) ? ' pendientes' : ''}
                    </button>
                </div>
            `;
        }
    } else if (ts.status === 'Validado') {
        modalActionsHtml = isOpAdmin
            ? `<span class="status-badge-validated"><i class="fa-solid fa-hourglass-half"></i> Esperando Aprobación Final del Super Administrador</span>`
            : `
                <div style="display:flex; gap:8px;">
                    <button class="btn btn-sm btn-success" data-ts-action-id="${ts.timesheetId}" data-ts-action="approve" onclick="approveTimesheet('${ts.timesheetId}', this).then(ok => { if(ok) closeAdminWideModal(); });">
                        <i class="fa-solid fa-check-double"></i> Dar Aprobación Final
                    </button>
                    <button class="btn btn-sm btn-danger" data-ts-action-id="${ts.timesheetId}" data-ts-action="reject" onclick="rejectTimesheet('${ts.timesheetId}', this).then(ok => { if(ok) closeAdminWideModal(); });">
                        <i class="fa-solid fa-times"></i> Rechazar
                    </button>
                </div>
            `;
    } else if (ts.status === 'Aprobado') {
        modalActionsHtml = isOpAdmin
            ? `<span style="font-size:0.82rem; color:#15803d; font-weight:600;"><i class="fa-solid fa-circle-check"></i> Aprobación Final completada</span>`
            : (allLocked
                ? `<span style="font-size:0.82rem; color:#64748b; font-weight:600;"><i class="fa-solid fa-lock"></i> Periodo facturado y cerrado</span>`
                : `<button class="btn btn-sm" style="background:#f59e0b; color:white; border:none;" data-ts-action-id="${ts.timesheetId}" data-ts-action="reopen" onclick="reopenApprovedTimesheet('${ts.timesheetId}').then(ok => { if(ok) closeAdminWideModal(); });"><i class="fa-solid fa-unlock"></i> Permitir corrección al consultor</button>`);
    }

    const drawerContent = `
        <div style="padding: 10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; background:#0f172a; color:white; padding:16px; border-radius:10px; margin-bottom:20px;">
                <div>
                    <h3 style="margin:0; font-size:1.15rem; color:white;"><i class="fa-solid fa-user-check"></i> ${safeUserName}</h3>
                    <p style="margin:4px 0 0; color:#94a3b8; font-size:0.85rem;">Semana: ${ts.weekStart} al ${ts.weekEnd}${ts.isLateSubmission ? ' &bull; <span style="color:#fca5a5;">Extemporáneo</span>' : ''}${ts.hasAdditionalSubmission ? ' &bull; <span style="color:#7dd3fc;">Con Horas Adicionales</span>' : ''}</p>
                </div>
                <div style="text-align:right;">
                    <span style="font-size:1.4rem; font-weight:800; color:#38bdf8;">${ts.totalWeekHours || 0} hrs</span>
                    <span style="display:block; font-size:0.8rem; color:#cbd5e1;">Total de la semana</span>
                </div>
            </div>

            ${validatedBannerHtml}
            ${overtimeBannerHtml}
            ${rejectionBannerHtml}
            ${partialApprovalHint}

            <div style="margin-bottom:15px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-weight:700; color:#334155;">Estado: ${modalStatusBadgeHtml}</span>
                ${modalActionsHtml}
            </div>

            <h4 style="color:#0f172a; margin:16px 0 12px; font-size:1rem; display:flex; align-items:center; gap:8px;">
                <i class="fa-solid fa-list-check" style="color:#0284c7;"></i> Actividades, Justificaciones y Evidencias
            </h4>

            ${entriesHtml}
        </div>
    `;

    openAdminWideModal(`Detalle Timesheet — ${userName}`, drawerContent);
}
window.viewAdminTimesheetDetail = viewAdminTimesheetDetail;

const _processingTimesheets = new Set();

function setTimesheetActionButtonsLoading(timesheetId, isLoading, activeAction = null) {
    const btns = document.querySelectorAll(`[data-ts-action-id="${timesheetId}"]`);
    btns.forEach(btn => {
        btn.disabled = isLoading;
        btn.style.opacity = isLoading ? '0.65' : '';
        btn.style.cursor = isLoading ? 'wait' : 'pointer';
        if (isLoading && btn.dataset.tsAction === activeAction) {
            btn.dataset.origHtml = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        } else if (!isLoading && btn.dataset.origHtml) {
            btn.innerHTML = btn.dataset.origHtml;
            delete btn.dataset.origHtml;
        }
    });
}

async function saveOperationalOvertimeNote(timesheetId, btnEl) {
    const input = document.getElementById('opOvertimeNoteInput');
    const note = input ? input.value.trim() : '';
    if (!note) {
        window.NotificationUtils?.warning?.('Escribe una observación operativa antes de guardar.');
        input?.focus();
        return;
    }

    const allTs = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
    const ts = allTs[timesheetId] || Object.values(allTs).find(t => t.timesheetId === timesheetId);
    const otIds = (ts && Array.isArray(ts.overtimeReportIds) && ts.overtimeReportIds.length > 0)
        ? ts.overtimeReportIds
        : ((ts && Array.isArray(ts.generatedReportIds)) ? ts.generatedReportIds : []);
    if (!otIds.length) return;

    if (btnEl) {
        btnEl.disabled = true;
        btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';
    }

    try {
        const res = await window.PortalDB.saveOvertimeOperationalNote(otIds, note, timesheetId);
        if (res && res.success) {
            window.NotificationUtils?.success?.('Nota operativa enviada al Super Administrador');
            await renderAdminTimesheets();
            await viewAdminTimesheetDetail(timesheetId);
        } else {
            window.NotificationUtils?.error?.(res?.message || 'No se pudo guardar la nota operativa');
        }
    } catch (e) {
        window.NotificationUtils?.error?.('Error de conexión al guardar nota operativa');
    } finally {
        if (btnEl) {
            btnEl.disabled = false;
            btnEl.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Guardar Nota para Super Admin';
        }
    }
}
window.saveOperationalOvertimeNote = saveOperationalOvertimeNote;

/**
 * Approve (Super Admin) or Validate (Admin Operativo) a weekly timesheet
 */
async function approveTimesheet(timesheetId) {
    if (_processingTimesheets.has(timesheetId)) return false;
    const isOpAdmin = isOperationalAdminUser();
    const targetStatus = isOpAdmin ? 'Validado' : 'Aprobado';

    const allTs = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
    const ts = allTs[timesheetId] || Object.values(allTs).find(t => t.timesheetId === timesheetId);
    const rawPending = (ts && Array.isArray(ts.pendingReportIds)) ? ts.pendingReportIds : [];
    const rawValidated = (ts && Array.isArray(ts.validatedReportIds)) ? ts.validatedReportIds : [];
    const targetIds = isOpAdmin
        ? (rawPending.length > 0 ? rawPending : ((ts && Array.isArray(ts.generatedReportIds)) ? ts.generatedReportIds : []))
        : ((rawPending.length + rawValidated.length > 0) ? [...new Set([...rawPending, ...rawValidated])] : ((ts && Array.isArray(ts.generatedReportIds)) ? ts.generatedReportIds : []));
    const isPartial = ts && Array.isArray(ts.generatedReportIds) && targetIds.length > 0 && targetIds.length < ts.generatedReportIds.length;

    const confirmMsg = isOpAdmin
        ? (isPartial
            ? `¿Validar los ${targetIds.length} registro(s) pendientes y enviarlos al Super Administrador para aprobación final?`
            : '¿Validar este timesheet semanal y enviarlo al Super Administrador para aprobación final?')
        : (isPartial
            ? `¿Dar Aprobación Final a los ${targetIds.length} registro(s) pendientes de este timesheet? (Los días ya aprobados permanecerán intactos.)`
            : (ts?.status === 'Validado' ? '¿Confirmar la Aprobación Final de este timesheet validado?' : '¿Aprobar este timesheet semanal?'));
    const confirmed = await window.ArvicDialog.confirm({
        title: isOpAdmin ? 'Validar Timesheet' : 'Aprobar Timesheet',
        message: confirmMsg,
        confirmText: isOpAdmin ? 'Sí, validar' : 'Sí, aprobar',
        cancelText: 'Cancelar',
        variant: 'success',
        icon: 'fa-circle-check'
    });
    if (!confirmed) return false;

    _processingTimesheets.add(timesheetId);
    setTimesheetActionButtonsLoading(timesheetId, true, 'approve');
    
    try {
        const reportIds = targetIds;
        const adminId = getCurrentAdminUserId();

        if (reportIds.length > 0) {
            let dbRes;
            if (typeof window.PortalDB.massUpdateReports === 'function') {
                dbRes = await window.PortalDB.massUpdateReports(reportIds, targetStatus, undefined, timesheetId);
            } else {
                await Promise.all(reportIds.map(id => window.PortalDB.updateReport(id, { status: targetStatus })));
                dbRes = { success: true };
            }

            if (!dbRes.success) {
                window.NotificationUtils.error('Error: ' + (dbRes.message || 'No se pudieron actualizar los reportes'));
                return false;
            }

            // Sincronizar caché local de reportes
            if (currentData && currentData.reports) {
                reportIds.forEach(id => {
                    if (currentData.reports[id]) currentData.reports[id].status = targetStatus;
                });
            }
        }

        if (window.PortalDB.updateTimesheet) {
            window.PortalDB.updateTimesheet(timesheetId, {
                status: targetStatus,
                reviewedAt: new Date().toISOString(),
                reviewedBy: adminId
            });
        }

        // Eliminar también notificaciones legacy de este timesheet sin relatedId
        if (ts && Array.isArray(_cachedNotifications)) {
            const uName = (ts.userName || '').toLowerCase();
            const matchingLegacy = _cachedNotifications.filter(n =>
                !n.relatedId && n.type === 'report_created' && uName && (n.message || '').toLowerCase().includes(uName)
            );
            await Promise.all(matchingLegacy.map(n => deleteNotificationSilently(n.notificationId)));
        }

        window.NotificationUtils.success(
            isOpAdmin
                ? 'Timesheet validado y enviado al Super Administrador para aprobación final'
                : (isPartial ? 'Horas pendientes aprobadas correctamente' : 'Timesheet aprobado correctamente')
        );
        await renderAdminTimesheets();
        if (typeof updateReportsList === 'function') await updateReportsList();
        updateSidebarCounts();
        loadNotifications();
        updateNotificationBadge();
        return true;
    } catch (error) {
        console.error('Error procesando timesheet:', error);
        window.NotificationUtils.error('Error al procesar timesheet');
        return false;
    } finally {
        _processingTimesheets.delete(timesheetId);
        setTimesheetActionButtonsLoading(timesheetId, false);
    }
}

async function rejectSingleTimesheetDay(timesheetId, reportIdsCsv, dayLabel, hoursLabel, triggerBtn = null) {
    const reportIds = String(reportIdsCsv || '').split(',').map(s => s.trim()).filter(Boolean);
    if (reportIds.length === 0) return false;

    const runRejectDay = async () => {
        const reason = await window.ArvicDialog.prompt({
            title: `Rechazar día — ${dayLabel}`,
            message: `Indica el motivo del rechazo únicamente para ${dayLabel} (${hoursLabel} hrs). Los demás días de la semana permanecerán intactos:`,
            placeholder: 'Ej. Falta captura legible o el detalle no corresponde al ticket...',
            confirmText: 'Rechazar día',
            cancelText: 'Cancelar',
            variant: 'danger',
            icon: 'fa-circle-xmark',
            multiline: true,
            required: true
        });
        if (!reason || !reason.trim()) return false;

        try {
            let dbRes;
            if (typeof window.PortalDB.massUpdateReports === 'function') {
                dbRes = await window.PortalDB.massUpdateReports(reportIds, 'Rechazado', reason.trim(), timesheetId);
            } else {
                await Promise.all(reportIds.map(id => window.PortalDB.updateReport(id, { status: 'Rechazado', feedback: reason.trim() })));
                dbRes = { success: true };
            }

            if (!dbRes || !dbRes.success) {
                window.NotificationUtils?.error?.('Error: ' + (dbRes?.message || 'No se pudo rechazar el día'));
                return false;
            }

            if (currentData && currentData.reports) {
                reportIds.forEach(id => {
                    if (currentData.reports[id]) {
                        currentData.reports[id].status = 'Rechazado';
                        currentData.reports[id].feedback = reason.trim();
                    }
                });
            }

            window.NotificationUtils?.warning?.(`${dayLabel} (${hoursLabel} hrs) rechazado. El consultor solo deberá corregir ese día.`);
            await renderAdminTimesheets();
            if (typeof updateReportsList === 'function') await updateReportsList();
            if (typeof updateSidebarCounts === 'function') updateSidebarCounts();
            if (typeof loadNotifications === 'function') loadNotifications();
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
            await viewAdminTimesheetDetail(timesheetId);
            return true;
        } catch (error) {
            console.error('Error rechazando día individual:', error);
            window.NotificationUtils?.error?.('Error al rechazar el día');
            return false;
        }
    };

    if (typeof window.withActionLock === 'function') {
        return await window.withActionLock(`reject_day_${timesheetId}_${dayLabel}`, triggerBtn, 'Rechazando...', runRejectDay);
    }
    return await runRejectDay();
}
window.rejectSingleTimesheetDay = rejectSingleTimesheetDay;

/**
 * Reject a weekly timesheet (actualización masiva en 1 sola petición + candado anti-doble clic)
 */
async function rejectTimesheet(timesheetId) {
    if (_processingTimesheets.has(timesheetId)) return false;
    const isOpAdmin = isOperationalAdminUser();
    const allTs = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
    const ts = allTs[timesheetId] || Object.values(allTs).find(t => t.timesheetId === timesheetId);
    const rawPending = (ts && Array.isArray(ts.pendingReportIds)) ? ts.pendingReportIds : [];
    const rawValidated = (ts && Array.isArray(ts.validatedReportIds)) ? ts.validatedReportIds : [];
    const pendingIds = isOpAdmin
        ? (rawPending.length > 0 ? rawPending : ((ts && Array.isArray(ts.generatedReportIds)) ? ts.generatedReportIds : []))
        : ((rawPending.length + rawValidated.length > 0) ? [...new Set([...rawPending, ...rawValidated])] : ((ts && Array.isArray(ts.generatedReportIds)) ? ts.generatedReportIds : []));
    const isPartial = ts && Array.isArray(ts.generatedReportIds) && pendingIds.length > 0 && pendingIds.length < ts.generatedReportIds.length;

    const reason = await window.ArvicDialog.prompt({
        title: 'Rechazar Timesheet',
        message: isPartial
            ? `Indica el motivo del rechazo para los ${pendingIds.length} registro(s) pendientes (opcional).`
            : 'Indica el motivo del rechazo para notificar al consultor (opcional).',
        placeholder: 'Ej. Falta adjuntar evidencia o detallar actividades...',
        confirmText: 'Rechazar timesheet',
        cancelText: 'Cancelar',
        variant: 'danger',
        icon: 'fa-circle-xmark',
        multiline: true
    });
    if (reason === null) return false; // User cancelled

    _processingTimesheets.add(timesheetId);
    setTimesheetActionButtonsLoading(timesheetId, true, 'reject');
    
    try {
        const reportIds = pendingIds;
        const adminId = getCurrentAdminUserId();

        if (reportIds.length > 0) {
            let dbRes;
            if (typeof window.PortalDB.massUpdateReports === 'function') {
                dbRes = await window.PortalDB.massUpdateReports(reportIds, 'Rechazado', reason || '', timesheetId);
            } else {
                await Promise.all(reportIds.map(id => window.PortalDB.updateReport(id, { status: 'Rechazado', feedback: reason || '' })));
                dbRes = { success: true };
            }

            if (!dbRes.success) {
                window.NotificationUtils.error('Error: ' + (dbRes.message || 'No se pudieron rechazar los reportes'));
                return false;
            }

            if (currentData && currentData.reports) {
                reportIds.forEach(id => {
                    if (currentData.reports[id]) {
                        currentData.reports[id].status = 'Rechazado';
                        currentData.reports[id].feedback = reason || '';
                    }
                });
            }
        }

        if (window.PortalDB.updateTimesheet) {
            window.PortalDB.updateTimesheet(timesheetId, {
                status: 'Rechazado',
                rejectionReason: reason || '',
                reviewedAt: new Date().toISOString(),
                reviewedBy: adminId
            });
        }

        if (ts && Array.isArray(_cachedNotifications)) {
            const uName = (ts.userName || '').toLowerCase();
            const matchingLegacy = _cachedNotifications.filter(n =>
                !n.relatedId && n.type === 'report_created' && uName && (n.message || '').toLowerCase().includes(uName)
            );
            await Promise.all(matchingLegacy.map(n => deleteNotificationSilently(n.notificationId)));
        }

        window.NotificationUtils.success(isPartial ? 'Registros pendientes rechazados' : 'Timesheet rechazado');
        await renderAdminTimesheets();
        if (typeof updateReportsList === 'function') await updateReportsList();
        updateSidebarCounts();
        loadNotifications();
        updateNotificationBadge();
        return true;
    } catch (error) {
        console.error('Error rechazando timesheet:', error);
        window.NotificationUtils.error('Error al rechazar timesheet');
        return false;
    } finally {
        _processingTimesheets.delete(timesheetId);
        setTimesheetActionButtonsLoading(timesheetId, false);
    }
}

/**
 * Permitir corrección de un timesheet previamente aprobado (reabre a Rechazado/Editable si el periodo no está cerrado)
 */
async function reopenApprovedTimesheet(timesheetId) {
    if (_processingTimesheets.has(timesheetId)) return false;
    const allTs = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
    const ts = allTs[timesheetId] || Object.values(allTs).find(t => t.timesheetId === timesheetId);
    const unlockableIds = (ts && Array.isArray(ts.approvedUnlockableReportIds))
        ? ts.approvedUnlockableReportIds
        : ((ts && Array.isArray(ts.generatedReportIds) && !ts.isPeriodLocked) ? ts.generatedReportIds : []);

    if (unlockableIds.length === 0) {
        window.NotificationUtils.warning('No hay reportes desbloqueados en este timesheet (periodo de facturación cerrado).');
        return false;
    }

    const reason = await window.ArvicDialog.prompt({
        title: 'Habilitar Corrección de Timesheet',
        message: 'Escribe el motivo o indicación para que el consultor pueda editar y reenviar esta semana.',
        defaultValue: 'Autorizado por Administración para corrección',
        placeholder: 'Motivo de reapertura...',
        confirmText: 'Habilitar corrección',
        cancelText: 'Cancelar',
        variant: 'warning',
        icon: 'fa-unlock-keyhole',
        multiline: true
    });
    if (reason === null) return false;

    _processingTimesheets.add(timesheetId);
    setTimesheetActionButtonsLoading(timesheetId, true, 'reopen');

    try {
        const reportIds = unlockableIds;
        const adminId = getCurrentAdminUserId();
        const finalReason = reason.trim() || 'Autorizado por Administración para corrección';

        if (reportIds.length > 0) {
            const dbRes = await window.PortalDB.massUpdateReports(reportIds, 'Rechazado', finalReason, timesheetId);
            if (!dbRes.success) {
                window.NotificationUtils.error('No se pudo habilitar corrección: ' + (dbRes.message || 'Periodo bloqueado o error en servidor'));
                return false;
            }
            if (currentData && currentData.reports) {
                reportIds.forEach(id => {
                    if (currentData.reports[id]) {
                        currentData.reports[id].status = 'Rechazado';
                        currentData.reports[id].feedback = finalReason;
                    }
                });
            }
        }

        if (window.PortalDB.updateTimesheet) {
            window.PortalDB.updateTimesheet(timesheetId, {
                status: 'Rechazado',
                rejectionReason: finalReason,
                reviewedAt: new Date().toISOString(),
                reviewedBy: adminId
            });
        }

        window.NotificationUtils.success('Corrección habilitada: el consultor ya puede editar y reenviar esta semana.');
        await renderAdminTimesheets();
        updateSidebarCounts();
        loadNotifications();
        updateNotificationBadge();
        return true;
    } catch (error) {
        console.error('Error habilitando corrección de timesheet:', error);
        window.NotificationUtils.error('Error al habilitar corrección');
        return false;
    } finally {
        _processingTimesheets.delete(timesheetId);
        setTimesheetActionButtonsLoading(timesheetId, false);
    }
}
window.reopenApprovedTimesheet = reopenApprovedTimesheet;

/**
 * Resolver decisión administrativa sobre Horas Extras de un timesheet
 */
async function resolveAdminTimesheetOvertime(timesheetId, decision, triggerBtn = null) {
    if (_processingTimesheets.has(`ot_${timesheetId}`)) return;

    const timesheets = window.PortalDB.getTimesheets ? window.PortalDB.getTimesheets() : {};
    const ts = timesheets[timesheetId] || Object.values(timesheets).find(t => t.timesheetId === timesheetId);
    if (!ts) return;

    const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const overtimeReportIds = Array.isArray(ts.overtimeReportIds) && ts.overtimeReportIds.length > 0
        ? [...ts.overtimeReportIds]
        : [];
    if (overtimeReportIds.length === 0) {
        (ts.entries || []).forEach(e => {
            DAY_KEYS.forEach(dk => {
                const d = e.days?.[dk];
                if (d && d.isOvertime && d.reportId) {
                    const ids = Array.isArray(d.reportIds) ? d.reportIds : [d.reportId];
                    ids.forEach(id => { if (!overtimeReportIds.includes(id)) overtimeReportIds.push(id); });
                }
            });
        });
    }

    if (overtimeReportIds.length === 0) {
        window.NotificationUtils.info('No hay horas extras registradas en este timesheet.');
        return;
    }

    let expandMaxHours = false;
    if (decision === 'Autorizada Cliente') {
        expandMaxHours = await window.ArvicDialog.confirm({
            title: 'Ampliar Bolsa de Horas',
            message: '¿Deseas ampliar automáticamente la bolsa de horas (maxHours) del proyecto o soporte con estas horas extras autorizadas por el cliente?',
            confirmText: 'Sí, ampliar bolsa',
            cancelText: 'No, solo autorizar',
            variant: 'primary',
            icon: 'fa-clock-rotate-left'
        });
    }

    const notePrompt = await window.ArvicDialog.prompt({
        title: `Resolver Horas Extras: ${decision}`,
        message: `Agrega una nota o acuerdo con el cliente para "${decision}" (opcional).`,
        defaultValue: '',
        placeholder: 'Ej. Autorizado por correo el lunes...',
        confirmText: 'Guardar resolución',
        cancelText: 'Cancelar',
        variant: decision === 'Rechazada' ? 'danger' : 'primary',
        icon: 'fa-note-sticky',
        multiline: true
    });
    if (notePrompt === null) return; // Usuario canceló
    const note = notePrompt.trim();

    _processingTimesheets.add(`ot_${timesheetId}`);
    const otButtons = document.querySelectorAll(`[data-ot-action-id="${timesheetId}"]`);
    otButtons.forEach(b => { b.disabled = true; b.style.opacity = '0.65'; });
    if (triggerBtn) {
        triggerBtn.dataset.origHtml = triggerBtn.innerHTML;
        triggerBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';
    }

    try {
        const res = await window.PortalDB.resolveOvertimeDecision(overtimeReportIds, decision, note, expandMaxHours, timesheetId);

        if (res && res.success) {
            const expandedMsg = (expandMaxHours && res.expandedHours > 0) ? ` (bolsa ampliada +${res.expandedHours}h)` : '';
            window.NotificationUtils.success(`Horas extras resueltas: ${decision}${expandedMsg}`);
            await loadCurrentData(true);
            await renderAdminTimesheets();
            updateSidebarCounts();
            loadNotifications();
            updateNotificationBadge();
            if (window.SideDrawerUtils) SideDrawerUtils.close();
            await viewAdminTimesheetDetail(timesheetId);
        } else {
            window.NotificationUtils.error(res?.message || 'Error al resolver horas extras');
        }
    } catch (error) {
        console.error('Error resolviendo horas extras:', error);
        window.NotificationUtils.error('Error al resolver horas extras');
    } finally {
        _processingTimesheets.delete(`ot_${timesheetId}`);
        otButtons.forEach(b => { b.disabled = false; b.style.opacity = ''; });
        if (triggerBtn && triggerBtn.dataset.origHtml) {
            triggerBtn.innerHTML = triggerBtn.dataset.origHtml;
            delete triggerBtn.dataset.origHtml;
        }
    }
}
window.resolveAdminTimesheetOvertime = resolveAdminTimesheetOvertime;

function getAdminCurrentWeekMondayISO() {
    // Calcular lunes actual en zona horaria oficial America/Mexico_City
    try {
        const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Mexico_City',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
        const parts = {};
        for (const p of formatter.formatToParts(new Date())) {
            if (p.type !== 'literal') parts[p.type] = p.value;
        }
        const y = Number(parts.year);
        const m = Number(parts.month);
        const d = Number(parts.day);
        if (y && m && d) {
            const utc = new Date(Date.UTC(y, m - 1, d));
            const dow = utc.getUTCDay();
            const diff = dow === 0 ? -6 : 1 - dow;
            utc.setUTCDate(utc.getUTCDate() + diff);
            return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`;
        }
    } catch (e) {}
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const mon = new Date(now.getFullYear(), now.getMonth(), diff);
    return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(mon.getDate()).padStart(2, '0')}`;
}

function normalizeDateToMondayISO(dateStr) {
    const clean = String(dateStr || '').split('T')[0];
    const [y, m, d] = clean.split('-').map(Number);
    if (!y || !m || !d) return getAdminCurrentWeekMondayISO();
    const utc = new Date(Date.UTC(y, m - 1, d));
    const dow = utc.getUTCDay();
    utc.setUTCDate(utc.getUTCDate() + (dow === 0 ? -6 : 1 - dow));
    return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`;
}
window.normalizeDateToMondayISO = normalizeDateToMondayISO;

/**
 * Panel Admin: Permisos semanales de Fin de Semana y Prórroga Extemporánea
 */
async function openAdminTimesheetPermissionsModal() {
    const defaultWeek = getAdminCurrentWeekMondayISO();
    const consultors = Object.values(currentData.users || {}).filter(u => u && u.role === 'consultor' && u.isActive !== false);
    const permRes = await window.PortalDB.getTimesheetPermissions({});
    const allPerms = (permRes && permRes.success && Array.isArray(permRes.data)) ? permRes.data : [];

    const userNameById = {};
    consultors.forEach(c => { userNameById[c.userId] = c.name || c.userId; });

    const nowMs = Date.now();
    const pendingRequests = allPerms.filter(p => p.weekendRequested || p.lateRequested);
    const activeGrants = allPerms.filter(p => {
        const hasWeekend = Boolean(p.allowWeekend);
        const hasActiveLate = Boolean(p.allowLateSubmission && (!p.lateExpiresAt || new Date(p.lateExpiresAt).getTime() > nowMs));
        return hasWeekend || hasActiveLate;
    });

    const badge = document.getElementById('adminPermRequestsBadge');
    if (badge) {
        badge.textContent = pendingRequests.length;
        badge.style.display = pendingRequests.length > 0 ? 'inline-block' : 'none';
    }

    const pendingHtml = pendingRequests.length > 0
        ? pendingRequests.map(p => `
            <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:12px; margin-bottom:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
                    <strong style="color:#0f172a;">${escapeAdminHtml(userNameById[p.userId] || p.userId)}</strong>
                    <span style="font-size:0.78rem; color:#64748b;">Semana ${escapeAdminHtml(p.weekStart)}</span>
                </div>
                ${p.weekendRequested ? `<div style="font-size:0.82rem; color:#92400e; margin-bottom:6px;"><strong>Fin de semana:</strong> ${escapeAdminHtml(p.weekendRequestReason || 'Sin motivo')}</div>` : ''}
                ${p.lateRequested ? `<div style="font-size:0.82rem; color:#991b1b; margin-bottom:6px;"><strong>Envío extemporáneo:</strong> ${escapeAdminHtml(p.lateRequestReason || 'Sin motivo')}</div>` : ''}
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
                    ${p.weekendRequested ? `
                        <button type="button" class="btn btn-sm btn-success" onclick="quickGrantTimesheetPermission('${p.userId}', '${p.weekStart}', { allowWeekend: true })"><i class="fa-solid fa-check"></i> Autorizar Fin de Semana</button>
                        <button type="button" class="btn btn-sm btn-danger" onclick="rejectTimesheetPermissionRequest('${p.userId}', '${p.weekStart}', 'weekend')"><i class="fa-solid fa-times"></i> Rechazar Fin de Semana</button>
                    ` : ''}
                    ${p.lateRequested ? `
                        <button type="button" class="btn btn-sm btn-primary" onclick="quickGrantTimesheetPermission('${p.userId}', '${p.weekStart}', { allowLateSubmission: true, lateHoursDuration: 24 })"><i class="fa-solid fa-clock"></i> Autorizar Prórroga 24h</button>
                        <button type="button" class="btn btn-sm btn-danger" onclick="rejectTimesheetPermissionRequest('${p.userId}', '${p.weekStart}', 'late')"><i class="fa-solid fa-times"></i> Rechazar Prórroga</button>
                    ` : ''}
                </div>
            </div>
        `).join('')
        : '<p style="font-size:0.84rem; color:#94a3b8; font-style:italic; margin:6px 0;">No hay solicitudes pendientes.</p>';

    const activeHtml = activeGrants.length > 0
        ? activeGrants.slice(0, 15).map(p => {
            const hasActiveLate = Boolean(p.allowLateSubmission && (!p.lateExpiresAt || new Date(p.lateExpiresAt).getTime() > nowMs));
            const expStr = (hasActiveLate && p.lateExpiresAt)
                ? new Date(p.lateExpiresAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                : '';
            return `
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:10px 12px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div>
                    <strong style="font-size:0.86rem; color:#0f172a;">${escapeAdminHtml(userNameById[p.userId] || p.userId)}</strong>
                    <span style="font-size:0.78rem; color:#64748b; margin-left:6px;">(${escapeAdminHtml(p.weekStart)})</span>
                    <div style="margin-top:4px; display:flex; gap:6px; flex-wrap:wrap;">
                        ${p.allowWeekend ? '<span style="background:#dcfce7; color:#15803d; font-size:0.72rem; font-weight:700; padding:2px 7px; border-radius:999px;">Fin de semana activo</span>' : ''}
                        ${hasActiveLate ? `<span style="background:#dbeafe; color:#1d4ed8; font-size:0.72rem; font-weight:700; padding:2px 7px; border-radius:999px;">Prórroga ${expStr ? 'hasta ' + expStr + ' (MX)' : 'activa'}</span>` : ''}
                    </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${p.allowWeekend ? `<button type="button" class="btn btn-sm btn-secondary" style="font-size:0.75rem;" onclick="quickGrantTimesheetPermission('${p.userId}', '${p.weekStart}', { allowWeekend: false })">Cerrar Fin de Semana</button>` : ''}
                    ${hasActiveLate ? `<button type="button" class="btn btn-sm btn-secondary" style="font-size:0.75rem;" onclick="quickGrantTimesheetPermission('${p.userId}', '${p.weekStart}', { allowLateSubmission: false })">Revocar Prórroga</button>` : ''}
                </div>
            </div>
        `;
        }).join('')
        : '<p style="font-size:0.84rem; color:#94a3b8; font-style:italic; margin:6px 0;">Sin permisos especiales vigentes.</p>';

    const html = `
        <div style="padding:8px; display:flex; flex-direction:column; gap:16px;">
            <div style="background:#0f172a; color:white; padding:16px; border-radius:10px;">
                <h3 style="margin:0 0 4px; font-size:1.05rem; color:white;"><i class="fa-solid fa-key" style="color:#38bdf8;"></i> Permisos de Captura Semanal</h3>
                <p style="margin:0; font-size:0.82rem; color:#cbd5e1;">Habilita Sábado/Domingo (extiende cierre a Lunes 23:59 hora México) o prórroga extemporánea por consultor y semana.</p>
            </div>

            <div>
                <h4 style="margin:0 0 8px; font-size:0.9rem; color:#0f172a;"><i class="fa-solid fa-inbox" style="color:#d97706;"></i> Solicitudes Pendientes (${pendingRequests.length})</h4>
                ${pendingHtml}
            </div>

            <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:14px;">
                <h4 style="margin:0 0 10px; font-size:0.9rem; color:#0f172a;"><i class="fa-solid fa-sliders" style="color:#0284c7;"></i> Otorgar Permiso Manual</h4>
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <div>
                        <label style="display:block; font-size:0.78rem; font-weight:600; color:#475569; margin-bottom:4px;">Consultor</label>
                        <select id="permConsultorSelect" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; background:white;">
                            ${consultors.map(c => `<option value="${c.userId}">${escapeAdminHtml(c.name)} (${escapeAdminHtml(c.userId)})</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label style="display:block; font-size:0.78rem; font-weight:600; color:#475569; margin-bottom:4px;">Semana (cualquier día se ajusta al Lunes)</label>
                        <input type="date" id="permWeekStartInput" value="${defaultWeek}" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px;">
                    </div>
                    <label style="display:flex; align-items:center; gap:8px; font-size:0.85rem; color:#1e293b; cursor:pointer;">
                        <input type="checkbox" id="permAllowWeekendChk"> Habilitar Fin de Semana (Sáb/Dom — cierre Lunes 23:59)
                    </label>
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                        <label style="display:flex; align-items:center; gap:8px; font-size:0.85rem; color:#1e293b; cursor:pointer;">
                            <input type="checkbox" id="permAllowLateChk" onchange="const sel=document.getElementById('permLateHoursSelect'); if(sel) sel.disabled=!this.checked;"> Habilitar Prórroga Extemporánea
                        </label>
                        <select id="permLateHoursSelect" disabled style="padding:5px 8px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.8rem; background:white;">
                            <option value="12">12 horas</option>
                            <option value="24" selected>24 horas</option>
                            <option value="48">48 horas</option>
                            <option value="72">72 horas</option>
                        </select>
                    </div>
                    <button type="button" class="btn btn-primary" onclick="submitManualTimesheetPermission()">
                        <i class="fa-solid fa-check"></i> Guardar Permiso
                    </button>
                </div>
            </div>

            <div>
                <h4 style="margin:0 0 8px; font-size:0.9rem; color:#0f172a;"><i class="fa-solid fa-shield-check" style="color:#16a34a;"></i> Permisos Vigentes (${activeGrants.length})</h4>
                ${activeHtml}
            </div>
        </div>
    `;

    if (window.SideDrawerUtils) {
        SideDrawerUtils.open('Permisos de Timesheet', html);
    }
}
window.openAdminTimesheetPermissionsModal = openAdminTimesheetPermissionsModal;

async function rejectTimesheetPermissionRequest(userId, weekStart, requestType, sourceContext = 'permissions') {
    const label = requestType === 'weekend' ? 'fin de semana (Sáb/Dom)' : 'envío extemporáneo';
    const reason = await window.ArvicDialog.prompt({
        title: 'Rechazar Solicitud de Permiso',
        message: `Indica el motivo para rechazar la solicitud de ${label} (opcional).`,
        defaultValue: '',
        placeholder: 'Motivo del rechazo...',
        confirmText: 'Rechazar solicitud',
        cancelText: 'Cancelar',
        variant: 'danger',
        icon: 'fa-ban',
        multiline: true
    });
    if (reason === null) return;
    const flags = requestType === 'weekend'
        ? { rejectWeekend: true, rejectReason: reason.trim() }
        : { rejectLate: true, rejectReason: reason.trim() };
    await quickGrantTimesheetPermission(userId, weekStart, flags, sourceContext);
}
window.rejectTimesheetPermissionRequest = rejectTimesheetPermissionRequest;

async function quickGrantTimesheetPermission(userId, weekStart, flags, sourceDrawer = 'permissions') {
    const res = await window.PortalDB.grantTimesheetPermission({ userId, weekStart, ...flags });
    if (res && res.success) {
        const isReject = Boolean(flags.rejectWeekend || flags.rejectLate);
        const isGrant = Boolean(flags.allowWeekend === true || flags.allowLateSubmission === true);
        const toastMsg = isReject
            ? 'Solicitud rechazada y notificada al consultor.'
            : isGrant
                ? 'Permiso autorizado y notificado al consultor.'
                : 'Permiso revocado correctamente.';
        window.NotificationUtils.success(toastMsg);
        loadNotifications();
        updateNotificationBadge();
        refreshAdminPermRequestsBadge();
        if (sourceDrawer === 'tab' || currentSection === 'permisos-timesheet') {
            await renderPermisosTimesheetSection();
        } else if (sourceDrawer === 'pending') {
            await openAdminPendingConsultorsModal(weekStart);
        } else {
            await openAdminTimesheetPermissionsModal();
        }
    } else {
        window.NotificationUtils.error(res?.message || 'Error actualizando permiso');
    }
}
window.quickGrantTimesheetPermission = quickGrantTimesheetPermission;

async function submitManualTimesheetPermission() {
    const userId = document.getElementById('permConsultorSelect')?.value;
    const rawDate = document.getElementById('permWeekStartInput')?.value;
    const allowWeekend = Boolean(document.getElementById('permAllowWeekendChk')?.checked);
    const allowLateSubmission = Boolean(document.getElementById('permAllowLateChk')?.checked);
    const lateHoursDuration = Number(document.getElementById('permLateHoursSelect')?.value) || 24;

    if (!userId || !rawDate) {
        window.NotificationUtils.warning('Selecciona un consultor y una fecha de semana.');
        return;
    }

    if (!allowWeekend && !allowLateSubmission) {
        window.NotificationUtils.warning('Marca al menos un permiso (Fin de Semana o Prórroga Extemporánea) antes de guardar.');
        return;
    }

    const weekStart = normalizeDateToMondayISO(rawDate);
    const payload = {};
    if (allowWeekend) payload.allowWeekend = true;
    if (allowLateSubmission) {
        payload.allowLateSubmission = true;
        payload.lateHoursDuration = lateHoursDuration;
    }

    await quickGrantTimesheetPermission(userId, weekStart, payload, 'permissions');
}
window.submitManualTimesheetPermission = submitManualTimesheetPermission;

/**
 * Panel Admin: Lista de consultores pendientes de enviar su timesheet esta semana
 */
async function openAdminPendingConsultorsModal(weekStart = '') {
    const targetWeek = weekStart ? normalizeDateToMondayISO(weekStart) : getAdminCurrentWeekMondayISO();
    const res = await window.PortalDB.getPendingConsultorsForWeek(targetWeek);

    if (!res || !res.success) {
        window.NotificationUtils.error(res?.message || 'No se pudo consultar consultores pendientes');
        return;
    }

    const nowMs = Date.now();
    const listHtml = res.pending && res.pending.length > 0
        ? res.pending.map(c => {
            const p = c.permission || null;
            const hasWeekend = Boolean(p && p.allowWeekend);
            const hasActiveLate = Boolean(p && p.allowLateSubmission && (!p.lateExpiresAt || new Date(p.lateExpiresAt).getTime() > nowMs));
            const permBadges = [];
            if (hasWeekend) {
                permBadges.push('<span style="background:#dcfce7; color:#15803d; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:999px;"><i class="fa-solid fa-check"></i> Fin de semana activo</span>');
            } else if (p && p.weekendRequested) {
                permBadges.push('<span style="background:#fef3c7; color:#b45309; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:999px;"><i class="fa-solid fa-bell"></i> Solicitó Fin de Semana</span>');
            }
            if (hasActiveLate) {
                const expTxt = p.lateExpiresAt ? new Date(p.lateExpiresAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
                permBadges.push(`<span style="background:#dbeafe; color:#1d4ed8; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:999px;"><i class="fa-solid fa-clock"></i> Prórroga ${expTxt ? 'hasta ' + expTxt : 'activa'}</span>`);
            } else if (p && p.lateRequested) {
                permBadges.push('<span style="background:#fee2e2; color:#b91c1c; font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:999px;"><i class="fa-solid fa-bell"></i> Solicitó Prórroga</span>');
            }

            return `
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div>
                    <strong style="color:#0f172a; font-size:0.9rem;">${escapeAdminHtml(c.name || c.userId)}</strong>
                    <div style="font-size:0.78rem; color:#64748b;">${escapeAdminHtml(c.email || c.userId)} &bull; <strong style="color:#b45309;">${escapeAdminHtml(c.state)}</strong></div>
                    ${permBadges.length ? `<div style="margin-top:5px; display:flex; gap:6px; flex-wrap:wrap;">${permBadges.join('')}</div>` : ''}
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${!hasWeekend ? `
                        <button type="button" class="btn btn-sm btn-secondary" style="font-size:0.75rem;" onclick="quickGrantTimesheetPermission('${c.userId}', '${res.weekStart}', { allowWeekend: true }, 'pending')" title="Abrir captura Sáb/Dom y extender cierre a Lunes 23:59">
                            <i class="fa-solid fa-calendar-plus"></i> +Fin de Semana
                        </button>
                    ` : ''}
                    <button type="button" class="btn btn-sm btn-primary" style="font-size:0.75rem;" onclick="quickGrantTimesheetPermission('${c.userId}', '${res.weekStart}', { allowLateSubmission: true, lateHoursDuration: 24 }, 'pending')" title="${hasActiveLate ? 'Extender prórroga 24h desde ahora' : 'Dar 24h de prórroga extemporánea'}">
                        <i class="fa-solid fa-clock"></i> ${hasActiveLate ? 'Renovar 24h' : '+Prórroga 24h'}
                    </button>
                </div>
            </div>
        `;
        }).join('')
        : '<div style="text-align:center; padding:24px; color:#16a34a; font-weight:600;"><i class="fa-solid fa-circle-check" style="font-size:1.6rem; display:block; margin-bottom:8px;"></i>¡Todos los consultores activos ya enviaron su timesheet de esta semana!</div>';

    const html = `
        <div style="padding:8px; display:flex; flex-direction:column; gap:14px;">
            <div style="background:#0f172a; color:white; padding:16px; border-radius:10px;">
                <h3 style="margin:0 0 4px; font-size:1.05rem; color:white;"><i class="fa-solid fa-user-clock" style="color:#fbbf24;"></i> Pendientes de Envío</h3>
                <p style="margin:0; font-size:0.82rem; color:#cbd5e1;">Semana ${res.weekStart} al ${res.weekEnd} &bull; Enviados: <strong>${res.submittedCount}/${res.totalConsultors}</strong></p>
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
                <input type="date" id="pendingConsultorsWeekPicker" value="${res.weekStart}" style="flex:1; padding:8px; border:1px solid #cbd5e1; border-radius:6px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="const v=document.getElementById('pendingConsultorsWeekPicker').value; if(v){ openAdminPendingConsultorsModal(normalizeDateToMondayISO(v)); }">Consultar</button>
            </div>
            <div>${listHtml}</div>
        </div>
    `;

    if (window.SideDrawerUtils) {
        SideDrawerUtils.open(`Consultores Pendientes (${res.pending.length})`, html);
    }
}
window.openAdminPendingConsultorsModal = openAdminPendingConsultorsModal;

// =========================================================================
// PESTAÑA DEDICADA: PERMISOS Y PRÓRROGAS (ENVÍO EXTEMPORÁNEO Y FIN DE SEMANA)
// Disponible para Project Manager (solo sus empresas) y Super Admin (todas)
// =========================================================================
const _permTabState = {
    weekStart: '',
    weekEnd: '',
    companyId: 'all',
    pending: [],
    submitted: [],
    allPerms: [],
    selectedIds: new Set(),
    isApplyingBulk: false
};

function shiftAdminIsoDateDays(isoDate, deltaDays) {
    const clean = String(isoDate || '').split('T')[0];
    const [y, m, d] = clean.split('-').map(Number);
    if (!y || !m || !d) return getAdminCurrentWeekMondayISO();
    const utc = new Date(Date.UTC(y, m - 1, d));
    utc.setUTCDate(utc.getUTCDate() + Number(deltaDays || 0));
    return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`;
}

function getPermTabEffectiveCompanyId() {
    if (isOperationalAdminUser()) {
        return (selectedPMCompanyId && selectedPMCompanyId !== 'all') ? selectedPMCompanyId : 'all';
    }
    return (_permTabState.companyId && _permTabState.companyId !== 'all') ? _permTabState.companyId : 'all';
}

function populatePermTabCompanySelector() {
    const wrap = document.getElementById('permTabCompanyFilterWrap');
    const select = document.getElementById('permTabCompanySelect');
    if (!wrap || !select) return;

    if (isOperationalAdminUser()) {
        wrap.style.display = 'none';
        return;
    }

    const companies = Object.values(currentData.companies || {})
        .filter(c => c && c.isActive !== false)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es'));

    const currentVal = _permTabState.companyId || 'all';
    select.innerHTML = `<option value="all">Todas las empresas</option>` + companies.map(c => {
        const cid = c.companyId || c.id || '';
        const selected = cid === currentVal ? ' selected' : '';
        return `<option value="${escapeAdminHtml(cid)}"${selected}>${escapeAdminHtml(c.name || cid)}</option>`;
    }).join('');
    wrap.style.display = 'flex';
}

function updatePermTabWeekButtonsHighlight() {
    const currentMon = getAdminCurrentWeekMondayISO();
    const lastMon = shiftAdminIsoDateDays(currentMon, -7);
    const btnLast = document.getElementById('btnPermWeekLast');
    const btnCurrent = document.getElementById('btnPermWeekCurrent');

    if (btnLast) {
        const isLast = _permTabState.weekStart === lastMon;
        btnLast.classList.toggle('btn-primary', isLast);
        btnLast.classList.toggle('btn-secondary', !isLast);
    }
    if (btnCurrent) {
        const isCurr = _permTabState.weekStart === currentMon;
        btnCurrent.classList.toggle('btn-primary', isCurr);
        btnCurrent.classList.toggle('btn-secondary', !isCurr);
    }
}

async function renderPermisosTimesheetSection(overrideWeekStart = '') {
    if (overrideWeekStart) {
        _permTabState.weekStart = normalizeDateToMondayISO(overrideWeekStart);
    } else if (!_permTabState.weekStart) {
        _permTabState.weekStart = getAdminCurrentWeekMondayISO();
    }

    populatePermTabCompanySelector();
    const companyId = getPermTabEffectiveCompanyId();

    const weekInput = document.getElementById('permTabWeekInput');
    if (weekInput) weekInput.value = _permTabState.weekStart;
    updatePermTabWeekButtonsHighlight();

    const pendingReqEl = document.getElementById('permTabPendingRequestsContainer');
    const tbody = document.getElementById('permTabConsultorsTableBody');
    const activeGrantsEl = document.getElementById('permTabActiveGrantsContainer');
    const summaryBadge = document.getElementById('permTabWeekSummaryBadge');

    if (tbody) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty-cell"><i class="fa-solid fa-spinner fa-spin"></i> Consultando consultores de la semana ${_permTabState.weekStart}...</td></tr>`;
    }

    try {
        const [permRes, weekRes] = await Promise.all([
            window.PortalDB.getTimesheetPermissions({ companyId }),
            window.PortalDB.getPendingConsultorsForWeek(_permTabState.weekStart, companyId)
        ]);

        const allPerms = (permRes && permRes.success && Array.isArray(permRes.data)) ? permRes.data : [];
        _permTabState.allPerms = allPerms;

        if (weekRes && weekRes.success) {
            _permTabState.weekStart = weekRes.weekStart || _permTabState.weekStart;
            _permTabState.weekEnd = weekRes.weekEnd || shiftAdminIsoDateDays(_permTabState.weekStart, 6);
            _permTabState.pending = Array.isArray(weekRes.pending) ? weekRes.pending : [];
            _permTabState.submitted = Array.isArray(weekRes.submitted) ? weekRes.submitted : [];

            if (weekInput) weekInput.value = _permTabState.weekStart;
            if (summaryBadge) {
                summaryBadge.innerHTML = `Semana <strong>${escapeAdminHtml(_permTabState.weekStart)}</strong> al <strong>${escapeAdminHtml(_permTabState.weekEnd)}</strong> &bull; Pendientes: <strong style="color:#b45309;">${_permTabState.pending.length}</strong> &bull; Enviados: <strong style="color:#15803d;">${_permTabState.submitted.length}</strong> / ${weekRes.totalConsultors || (_permTabState.pending.length + _permTabState.submitted.length)}`;
            }
        } else {
            _permTabState.pending = [];
            _permTabState.submitted = [];
            if (summaryBadge) {
                summaryBadge.textContent = weekRes?.message || 'No se pudo consultar la semana';
            }
        }

        // Limpiar seleccionados que ya no existan en la lista actual o estén bloqueados
        const validIdsSet = new Set([
            ..._permTabState.pending.filter(c => !c.isPeriodLocked).map(c => c.userId),
            ..._permTabState.submitted.filter(c => !c.isPeriodLocked).map(c => c.userId)
        ]);
        Array.from(_permTabState.selectedIds).forEach(id => {
            if (!validIdsSet.has(id)) _permTabState.selectedIds.delete(id);
        });

        // Mapa de nombres de usuario para mostrar en Bloques 1 y 3
        const userNameById = {};
        Object.values(currentData.users || {}).forEach(u => {
            if (u && u.userId) userNameById[u.userId] = u.name || u.userId;
        });
        [..._permTabState.pending, ..._permTabState.submitted].forEach(c => {
            if (c && c.userId && c.name) userNameById[c.userId] = c.name;
        });

        renderPermTabPendingRequests(allPerms, userNameById, pendingReqEl);
        renderPermTabConsultorsTable();
        renderPermTabActiveGrants(allPerms, userNameById, activeGrantsEl);
        refreshAdminPermRequestsBadge();
    } catch (error) {
        console.error('❌ Error renderizando sección de Permisos y Prórrogas:', error);
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="5" class="empty-cell" style="color:#b91c1c;"><i class="fa-solid fa-triangle-exclamation"></i> Error al cargar permisos. Intenta actualizar.</td></tr>`;
        }
    }
}
window.renderPermisosTimesheetSection = renderPermisosTimesheetSection;

function renderPermTabPendingRequests(allPerms, userNameById, container) {
    const badge = document.getElementById('permTabPendingCountBadge');
    const pendingRequests = allPerms.filter(p => p.weekendRequested || p.lateRequested);

    if (badge) {
        badge.textContent = pendingRequests.length;
        badge.style.display = pendingRequests.length > 0 ? 'inline-block' : 'none';
    }

    if (!container) return;

    if (pendingRequests.length === 0) {
        container.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px; padding:12px 14px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px; color:#64748b; font-size:0.84rem;">
                <i class="fa-solid fa-circle-check" style="color:#16a34a; font-size:1.1rem;"></i>
                <span>No hay solicitudes pendientes de consultores por atender.</span>
            </div>
        `;
        return;
    }

    container.innerHTML = pendingRequests.map((p, idx) => {
        const displayName = userNameById[p.userId] || p.userId;
        const weekEnd = shiftAdminIsoDateDays(p.weekStart, 6);
        const durSelectId = `permReqHours_${idx}`;
        return `
            <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:10px; padding:14px 16px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                <div style="flex:1; min-width:240px;">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
                        <strong style="color:#0f172a; font-size:0.92rem;">${escapeAdminHtml(displayName)}</strong>
                        <span style="font-size:0.74rem; font-family:monospace; color:#64748b;">${escapeAdminHtml(p.userId)}</span>
                        <span style="background:#ffffff; border:1px solid #fcd34d; color:#92400e; font-size:0.74rem; font-weight:600; padding:2px 8px; border-radius:999px;">
                            <i class="fa-solid fa-calendar-week"></i> Semana ${escapeAdminHtml(p.weekStart)} al ${escapeAdminHtml(weekEnd)}
                        </span>
                    </div>
                    ${p.lateRequested ? `
                        <div style="font-size:0.83rem; color:#991b1b; margin-bottom:4px;">
                            <i class="fa-solid fa-clock-rotate-left"></i> <strong>Envío extemporáneo:</strong> ${escapeAdminHtml(p.lateRequestReason || 'Sin motivo especificado')}
                        </div>
                    ` : ''}
                    ${p.weekendRequested ? `
                        <div style="font-size:0.83rem; color:#92400e;">
                            <i class="fa-solid fa-calendar-plus"></i> <strong>Fin de semana (Sáb/Dom):</strong> ${escapeAdminHtml(p.weekendRequestReason || 'Sin motivo especificado')}
                        </div>
                    ` : ''}
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
                    ${p.lateRequested ? `
                        <select id="${durSelectId}" style="padding:5px 8px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.78rem; background:#ffffff;" title="Duración de la prórroga">
                            <option value="12">12h</option>
                            <option value="24" selected>24h</option>
                            <option value="48">48h</option>
                            <option value="72">72h</option>
                            <option value="120">5 días</option>
                            <option value="168">7 días</option>
                        </select>
                        <button type="button" class="btn btn-sm btn-primary" onclick="approvePendingLateRequestFromTab('${escapeAdminHtml(p.userId)}', '${escapeAdminHtml(p.weekStart)}', '${durSelectId}')">
                            <i class="fa-solid fa-check"></i> Autorizar Prórroga
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" onclick="rejectTimesheetPermissionRequest('${escapeAdminHtml(p.userId)}', '${escapeAdminHtml(p.weekStart)}', 'late', 'tab')">
                            <i class="fa-solid fa-times"></i> Rechazar
                        </button>
                    ` : ''}
                    ${p.weekendRequested ? `
                        <button type="button" class="btn btn-sm btn-success" onclick="quickGrantTimesheetPermission('${escapeAdminHtml(p.userId)}', '${escapeAdminHtml(p.weekStart)}', { allowWeekend: true }, 'tab')">
                            <i class="fa-solid fa-check"></i> Autorizar Fin de Semana
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" onclick="rejectTimesheetPermissionRequest('${escapeAdminHtml(p.userId)}', '${escapeAdminHtml(p.weekStart)}', 'weekend', 'tab')">
                            <i class="fa-solid fa-times"></i> Rechazar Fin de Semana
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

async function approvePendingLateRequestFromTab(userId, weekStart, selectId) {
    const hours = Number(document.getElementById(selectId)?.value) || 24;
    await quickGrantTimesheetPermission(userId, weekStart, { allowLateSubmission: true, lateHoursDuration: hours }, 'tab');
}
window.approvePendingLateRequestFromTab = approvePendingLateRequestFromTab;

function getPermTabVisibleConsultors() {
    const filterVal = document.getElementById('permTabStateFilter')?.value || 'pending';
    const pendingList = _permTabState.pending.map(c => ({ ...c, _group: 'pending' }));
    const submittedList = _permTabState.submitted.map(c => ({ ...c, _group: 'submitted' }));

    if (filterVal === 'pending') return pendingList;
    if (filterVal === 'submitted') return submittedList;
    return [...pendingList, ...submittedList];
}

function renderPermTabConsultorsTable() {
    const tbody = document.getElementById('permTabConsultorsTableBody');
    if (!tbody) return;

    const list = getPermTabVisibleConsultors();
    const nowMs = Date.now();
    const defaultBulkHours = Number(document.getElementById('permBulkLateHours')?.value) || 24;

    if (list.length === 0) {
        const filterVal = document.getElementById('permTabStateFilter')?.value || 'pending';
        const emptyText = filterVal === 'pending'
            ? 'Todos los consultores de este alcance ya enviaron su timesheet en esta semana.'
            : 'No hay consultores para mostrar con los filtros actuales.';
        tbody.innerHTML = `<tr><td colspan="5" class="empty-cell"><i class="fa-solid fa-circle-check" style="color:#16a34a;"></i> ${emptyText}</td></tr>`;
        updatePermTabSelectionSummary();
        return;
    }

    tbody.innerHTML = list.map(c => {
        const p = c.permission || null;
        const hasWeekend = Boolean(p && p.allowWeekend);
        const hasActiveLate = Boolean(p && p.allowLateSubmission && (!p.lateExpiresAt || new Date(p.lateExpiresAt).getTime() > nowMs));
        const isLocked = Boolean(c.isPeriodLocked);
        const isChecked = !isLocked && _permTabState.selectedIds.has(c.userId);

        const stateStyle = isLocked
            ? 'background:#e2e8f0; color:#475569;'
            : (c._group === 'submitted'
                ? 'background:#dcfce7; color:#15803d;'
                : 'background:#fef3c7; color:#b45309;');

        const permBadges = [];
        if (hasActiveLate) {
            const expTxt = p.lateExpiresAt
                ? new Date(p.lateExpiresAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                : '';
            permBadges.push(`<span style="background:#dbeafe; color:#1d4ed8; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:999px;"><i class="fa-solid fa-clock-rotate-left"></i> Prórroga ${expTxt ? 'hasta ' + expTxt + ' MX' : 'activa'}</span>`);
        } else if (p && p.lateRequested) {
            permBadges.push('<span style="background:#fee2e2; color:#b91c1c; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:999px;"><i class="fa-solid fa-bell"></i> Solicitó Prórroga</span>');
        }
        if (hasWeekend) {
            permBadges.push('<span style="background:#dcfce7; color:#15803d; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:999px;"><i class="fa-solid fa-calendar-check"></i> Fin de semana activo</span>');
        } else if (p && p.weekendRequested) {
            permBadges.push('<span style="background:#fef3c7; color:#b45309; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:999px;"><i class="fa-solid fa-bell"></i> Solicitó Fin de Semana</span>');
        }
        if (isLocked) {
            permBadges.push('<span style="background:#e2e8f0; color:#475569; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:999px;"><i class="fa-solid fa-lock"></i> Periodo cerrado</span>');
        }
        if (permBadges.length === 0) {
            permBadges.push('<span style="color:#94a3b8; font-size:0.78rem;">Sin permisos activos</span>');
        }

        const quickActions = isLocked
            ? '<span style="color:#94a3b8; font-size:0.78rem;">Bloqueado por cierre</span>'
            : `
                <div style="display:inline-flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                    <button type="button" class="btn btn-sm btn-primary" style="font-size:0.74rem; padding:4px 9px;" onclick="quickGrantTimesheetPermission('${escapeAdminHtml(c.userId)}', '${escapeAdminHtml(_permTabState.weekStart)}', { allowLateSubmission: true, lateHoursDuration: Number(document.getElementById('permBulkLateHours')?.value) || ${defaultBulkHours} }, 'tab')" title="${hasActiveLate ? 'Renovar prórroga extemporánea' : 'Habilitar envío extemporáneo'}">
                        <i class="fa-solid fa-clock-rotate-left"></i> ${hasActiveLate ? 'Renovar' : '+Extemporáneo'}
                    </button>
                    ${!hasWeekend ? `
                        <button type="button" class="btn btn-sm btn-secondary" style="font-size:0.74rem; padding:4px 9px;" onclick="quickGrantTimesheetPermission('${escapeAdminHtml(c.userId)}', '${escapeAdminHtml(_permTabState.weekStart)}', { allowWeekend: true }, 'tab')" title="Habilitar captura de Sábado y Domingo">
                            <i class="fa-solid fa-calendar-plus"></i> +Fin de Sem.
                        </button>
                    ` : `
                        <button type="button" class="btn btn-sm btn-secondary" style="font-size:0.74rem; padding:4px 9px;" onclick="quickGrantTimesheetPermission('${escapeAdminHtml(c.userId)}', '${escapeAdminHtml(_permTabState.weekStart)}', { allowWeekend: false }, 'tab')" title="Cerrar captura de Fin de Semana">
                            Cerrar FDS
                        </button>
                    `}
                </div>
            `;

        return `
            <tr>
                <td style="text-align:center;">
                    <input type="checkbox" class="perm-tab-row-chk" value="${escapeAdminHtml(c.userId)}" ${isChecked ? 'checked' : ''} ${isLocked ? 'disabled title="Periodo facturado/cerrado"' : ''} onchange="togglePermTabRowSelection('${escapeAdminHtml(c.userId)}', this.checked)">
                </td>
                <td>
                    <strong style="color:#0f172a;">${escapeAdminHtml(c.name || c.userId)}</strong>
                    <div style="font-size:0.74rem; color:#64748b;">${escapeAdminHtml(c.email || '')} &bull; <span style="font-family:monospace;">${escapeAdminHtml(c.userId)}</span></div>
                </td>
                <td>
                    <span style="${stateStyle} font-size:0.75rem; font-weight:700; padding:3px 9px; border-radius:999px; display:inline-block;">${escapeAdminHtml(c.state || 'Sin captura')}</span>
                </td>
                <td>
                    <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">${permBadges.join('')}</div>
                </td>
                <td style="text-align:right; white-space:nowrap;">${quickActions}</td>
            </tr>
        `;
    }).join('');

    updatePermTabSelectionSummary();
}
window.renderPermTabConsultorsTable = renderPermTabConsultorsTable;

function renderPermTabActiveGrants(allPerms, userNameById, container) {
    const badge = document.getElementById('permTabActiveCountBadge');
    const nowMs = Date.now();
    const activeGrants = allPerms.filter(p => {
        const hasWeekend = Boolean(p.allowWeekend);
        const hasActiveLate = Boolean(p.allowLateSubmission && (!p.lateExpiresAt || new Date(p.lateExpiresAt).getTime() > nowMs));
        return hasWeekend || hasActiveLate;
    });

    if (badge) badge.textContent = activeGrants.length;
    if (!container) return;

    if (activeGrants.length === 0) {
        container.innerHTML = `<p style="font-size:0.84rem; color:#94a3b8; font-style:italic; margin:0;">No hay permisos especiales vigentes en este momento.</p>`;
        return;
    }

    container.innerHTML = activeGrants.map(p => {
        const displayName = userNameById[p.userId] || p.userId;
        const weekEnd = shiftAdminIsoDateDays(p.weekStart, 6);
        const hasActiveLate = Boolean(p.allowLateSubmission && (!p.lateExpiresAt || new Date(p.lateExpiresAt).getTime() > nowMs));
        const expStr = (hasActiveLate && p.lateExpiresAt)
            ? new Date(p.lateExpiresAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
            : '';
        return `
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:10px 14px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div>
                    <strong style="font-size:0.88rem; color:#0f172a;">${escapeAdminHtml(displayName)}</strong>
                    <span style="font-size:0.78rem; color:#64748b; margin-left:6px;">Semana ${escapeAdminHtml(p.weekStart)} al ${escapeAdminHtml(weekEnd)}</span>
                    <div style="margin-top:5px; display:flex; gap:6px; flex-wrap:wrap;">
                        ${hasActiveLate ? `<span style="background:#dbeafe; color:#1d4ed8; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:999px;"><i class="fa-solid fa-clock-rotate-left"></i> Prórroga ${expStr ? 'hasta ' + expStr + ' (MX)' : 'activa'}</span>` : ''}
                        ${p.allowWeekend ? '<span style="background:#dcfce7; color:#15803d; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:999px;"><i class="fa-solid fa-calendar-check"></i> Fin de semana activo</span>' : ''}
                    </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${hasActiveLate ? `
                        <button type="button" class="btn btn-sm btn-secondary" style="font-size:0.75rem;" onclick="quickGrantTimesheetPermission('${escapeAdminHtml(p.userId)}', '${escapeAdminHtml(p.weekStart)}', { allowLateSubmission: true, lateHoursDuration: 24 }, 'tab')">+24h</button>
                        <button type="button" class="btn btn-sm btn-secondary" style="font-size:0.75rem; color:#b91c1c;" onclick="quickGrantTimesheetPermission('${escapeAdminHtml(p.userId)}', '${escapeAdminHtml(p.weekStart)}', { allowLateSubmission: false }, 'tab')">Revocar Prórroga</button>
                    ` : ''}
                    ${p.allowWeekend ? `
                        <button type="button" class="btn btn-sm btn-secondary" style="font-size:0.75rem; color:#b91c1c;" onclick="quickGrantTimesheetPermission('${escapeAdminHtml(p.userId)}', '${escapeAdminHtml(p.weekStart)}', { allowWeekend: false }, 'tab')">Cerrar Fin de Semana</button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function setPermTabWeekOffset(daysOffset) {
    const baseMon = getAdminCurrentWeekMondayISO();
    const targetMon = shiftAdminIsoDateDays(baseMon, daysOffset);
    _permTabState.selectedIds.clear();
    renderPermisosTimesheetSection(targetMon);
}
window.setPermTabWeekOffset = setPermTabWeekOffset;

function onPermTabWeekInputChange(rawDate) {
    if (!rawDate) return;
    _permTabState.selectedIds.clear();
    renderPermisosTimesheetSection(normalizeDateToMondayISO(rawDate));
}
window.onPermTabWeekInputChange = onPermTabWeekInputChange;

function onPermTabCompanyChange(companyId) {
    _permTabState.companyId = companyId || 'all';
    _permTabState.selectedIds.clear();
    renderPermisosTimesheetSection(_permTabState.weekStart);
}
window.onPermTabCompanyChange = onPermTabCompanyChange;

function togglePermBulkLateHours(enabled) {
    const sel = document.getElementById('permBulkLateHours');
    if (sel) sel.disabled = !enabled;
}
window.togglePermBulkLateHours = togglePermBulkLateHours;

function togglePermTabRowSelection(userId, checked) {
    if (checked) {
        _permTabState.selectedIds.add(userId);
    } else {
        _permTabState.selectedIds.delete(userId);
    }
    updatePermTabSelectionSummary();
}
window.togglePermTabRowSelection = togglePermTabRowSelection;

function togglePermTabSelectAllVisible(checked) {
    const visible = getPermTabVisibleConsultors().filter(c => !c.isPeriodLocked);
    visible.forEach(c => {
        if (checked) _permTabState.selectedIds.add(c.userId);
        else _permTabState.selectedIds.delete(c.userId);
    });
    renderPermTabConsultorsTable();
}
window.togglePermTabSelectAllVisible = togglePermTabSelectAllVisible;

function selectPermTabConsultors(mode) {
    if (mode === 'none') {
        _permTabState.selectedIds.clear();
    } else if (mode === 'pending') {
        _permTabState.selectedIds.clear();
        _permTabState.pending.filter(c => !c.isPeriodLocked).forEach(c => _permTabState.selectedIds.add(c.userId));
    } else if (mode === 'all') {
        _permTabState.selectedIds.clear();
        [..._permTabState.pending, ..._permTabState.submitted]
            .filter(c => !c.isPeriodLocked)
            .forEach(c => _permTabState.selectedIds.add(c.userId));
    }
    renderPermTabConsultorsTable();
}
window.selectPermTabConsultors = selectPermTabConsultors;

function updatePermTabSelectionSummary() {
    const count = _permTabState.selectedIds.size;
    const label = document.getElementById('permTabSelectedCountLabel');
    const applyBtn = document.getElementById('btnApplyBulkTimesheetPerms');
    const headerChk = document.getElementById('permTabSelectAllChk');

    if (label) {
        label.textContent = `${count} seleccionado${count === 1 ? '' : 's'}`;
    }
    if (applyBtn) {
        applyBtn.innerHTML = count > 0
            ? `<i class="fa-solid fa-unlock-keyhole"></i> Aplicar Permisos (${count})`
            : `<i class="fa-solid fa-unlock-keyhole"></i> Aplicar Permisos`;
    }
    if (headerChk) {
        const visibleUnlocked = getPermTabVisibleConsultors().filter(c => !c.isPeriodLocked);
        headerChk.checked = visibleUnlocked.length > 0 && visibleUnlocked.every(c => _permTabState.selectedIds.has(c.userId));
    }
}

async function applyBulkTimesheetPermissions() {
    if (_permTabState.isApplyingBulk) return;

    const userIds = Array.from(_permTabState.selectedIds);
    const allowLateSubmission = Boolean(document.getElementById('permBulkLateChk')?.checked);
    const lateHoursDuration = Number(document.getElementById('permBulkLateHours')?.value) || 24;
    const allowWeekend = Boolean(document.getElementById('permBulkWeekendChk')?.checked);

    if (userIds.length === 0) {
        window.NotificationUtils.warning('Selecciona al menos un consultor en la tabla antes de aplicar permisos.');
        return;
    }
    if (!allowLateSubmission && !allowWeekend) {
        window.NotificationUtils.warning('Marca al menos una opción: Envío Extemporáneo y/o Fin de Semana (Sáb/Dom).');
        return;
    }

    const actionsSummary = [];
    if (allowLateSubmission) actionsSummary.push(`Prórroga de envío extemporáneo (${lateHoursDuration}h)`);
    if (allowWeekend) actionsSummary.push('Captura de Fin de Semana (Sáb/Dom)');

    const confirmed = await window.ArvicDialog.confirm({
        title: 'Confirmar Habilitación de Permisos',
        message: `Se habilitará ${actionsSummary.join(' + ')} para ${userIds.length} consultor${userIds.length === 1 ? '' : 'es'} en la semana ${_permTabState.weekStart} al ${_permTabState.weekEnd}. Cada consultor recibirá una notificación y su semana se desbloqueará de inmediato.`,
        confirmText: `Sí, habilitar (${userIds.length})`,
        cancelText: 'Cancelar',
        variant: 'primary',
        icon: 'fa-unlock-keyhole'
    });
    if (!confirmed) return;

    const payload = {
        userIds,
        weekStart: _permTabState.weekStart
    };
    if (allowLateSubmission) {
        payload.allowLateSubmission = true;
        payload.lateHoursDuration = lateHoursDuration;
    }
    if (allowWeekend) {
        payload.allowWeekend = true;
    }

    const applyBtn = document.getElementById('btnApplyBulkTimesheetPerms');
    _permTabState.isApplyingBulk = true;
    if (applyBtn) {
        applyBtn.disabled = true;
        applyBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Aplicando...';
    }

    try {
        const res = await window.PortalDB.grantTimesheetPermissionsBulk(payload);
        if (res && res.success) {
            window.NotificationUtils.success(res.message || 'Permisos aplicados correctamente.');
            _permTabState.selectedIds.clear();
            loadNotifications();
            updateNotificationBadge();
            await renderPermisosTimesheetSection(_permTabState.weekStart);
        } else {
            window.NotificationUtils.error(res?.message || 'No se pudieron aplicar los permisos.');
        }
    } catch (error) {
        console.error('❌ Error aplicando permisos en lote:', error);
        window.NotificationUtils.error('Error al aplicar permisos en lote.');
    } finally {
        _permTabState.isApplyingBulk = false;
        if (applyBtn) {
            applyBtn.disabled = false;
            updatePermTabSelectionSummary();
        }
    }
}
window.applyBulkTimesheetPermissions = applyBulkTimesheetPermissions;

window.approveTimesheet = approveTimesheet;
window.rejectTimesheet = rejectTimesheet;

/**
 * Renderiza el Panel General (dashboard)
 */
function renderPanelGeneral() {
    console.log('📊 Renderizando Panel General...');
    try {
        const users = currentData.users || {};
        const companies = currentData.companies || {};
        const projects = currentData.projects || {};
        const supports = currentData.supports || {};
        const modules = currentData.modules || {};
        const assignments = currentData.assignments || {};
        const reports = currentData.reports || {};
        const tarifario = currentData.tarifario || {};
        const taskAssignments = currentData.taskAssignments || {};

        const consultorCount = isOperationalAdminUser()
            ? Object.values(users).filter(u => u.role === 'consultor' && u.isActive !== false).length
            : Object.values(users).filter(u => (u.role === 'consultor' || u.role === 'admin' || u.role === 'admin_operativo') && u.userId !== 'admin' && u.isActive !== false).length;
        const empresaCount = Object.values(companies).filter(c => c.isActive !== false).length;
        const proyectoCount = Object.values(projects).filter(p => p.isActive !== false).length;
        const soporteCount = Object.values(supports).filter(s => s.isActive !== false).length;
        const moduloCount = Object.values(modules).filter(m => m.isActive !== false).length;
        const pendingReports = Object.values(reports).filter(r =>
            isSuperAdminUser()
                ? (r.status === 'Pendiente' || r.status === 'Resubmitted' || r.status === 'Validado')
                : (r.status === 'Pendiente' || r.status === 'Resubmitted')
        ).length;
        const approvedReports = Object.values(reports).filter(r => r.status === 'Aprobado').length;
        const assignCount = Object.keys(assignments).length;
        const tarifarioCount = Object.keys(tarifario).length;
        const taskCount = Object.values(taskAssignments).filter(t => t.isActive !== false).length;

        const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setEl('statConsultores', consultorCount);
        setEl('statEmpresas', empresaCount);
        setEl('statProyectos', proyectoCount);
        setEl('statReportesPendientes', pendingReports);
        setEl('statSoportes', soporteCount);
        setEl('statModulos', moduloCount);
        setEl('statAsignaciones', assignCount);
        setEl('statTarifario', tarifarioCount);
        setEl('statReportesAprobados', approvedReports);
        setEl('statTareas', taskCount);

        if (isOperationalAdminUser()) {
            populatePMCompanySwitcher();
            renderPMCompaniesCards();
            const compTextEl = document.getElementById('opAdminAssignedCompaniesText');
            if (compTextEl) {
                const compNames = Object.values(companies).map(c => c.name || c.companyId).filter(Boolean);
                compTextEl.innerHTML = compNames.length > 0
                    ? `Haz clic en una empresa para revisar sus timesheets, tickets y asignaciones (${compNames.length} asignadas).`
                    : 'No tienes empresas asignadas actualmente. Contacta al Super Administrador.';
            }
        }
        
        console.log('✅ Panel General renderizado');
    } catch (error) {
        console.error('❌ Error renderPanelGeneral:', error);
    }
}

/**
 * Renderiza lista de consultores
 */
/**
 * Refresca la lista de usuarios/consultores de forma INSTANTÁNEA tras crear, editar,
 * activar/desactivar o eliminar un usuario, sin recargar todo /api/all-data/admin (evita demoras por reportes).
 */
async function refreshUsersUI({ upsertUser = null, removeUserId = null, fetchFromServer = true } = {}) {
    currentData.users = currentData.users || {};
    if (window.PortalDB) {
        window.PortalDB.cache = window.PortalDB.cache || {};
        window.PortalDB.cache.users = window.PortalDB.cache.users || {};
    }

    let highlightUserId = null;

    if (upsertUser && (upsertUser.userId || upsertUser.id)) {
        const uid = upsertUser.userId || upsertUser.id;
        const normalized = { ...currentData.users[uid], ...upsertUser, userId: uid, id: uid };
        currentData.users[uid] = normalized;
        if (window.PortalDB?.cache?.users) {
            window.PortalDB.cache.users[uid] = normalized;
            if (window.PortalDB.cacheTimestamps) {
                window.PortalDB.cacheTimestamps.users = Date.now();
            }
        }
        highlightUserId = uid;
    }

    if (removeUserId) {
        delete currentData.users[removeUserId];
        if (window.PortalDB?.cache?.users) {
            delete window.PortalDB.cache.users[removeUserId];
        }
    }

    const applyUserRenders = () => {
        if (typeof renderConsultoresList === 'function') renderConsultoresList();
        if (typeof renderEmpresasList === 'function' && !isOperationalAdminUser()) renderEmpresasList();
        if (typeof renderPanelGeneral === 'function') renderPanelGeneral();
        if (typeof updateDropdowns === 'function') {
            try { updateDropdowns(); } catch (_) {}
        }
        const searchInput = document.getElementById('searchConsultores');
        if (searchInput && searchInput.value.trim() && typeof filterCrudTable === 'function') {
            filterCrudTable('consultores');
        }
        if (highlightUserId) {
            const row = document.querySelector(`#consultoresTableBody tr[data-user-id="${CSS.escape(highlightUserId)}"]`);
            if (row) {
                row.style.transition = 'background-color 0.6s ease';
                row.style.backgroundColor = '#dcfce7';
                setTimeout(() => { row.style.backgroundColor = ''; }, 2200);
            }
        }
    };

    // 1. Pintar de inmediato (0 ms) con el registro ya confirmado por el servidor
    applyUserRenders();

    // 2. Sincronizar en segundo plano únicamente GET /api/users (liviano, sin reportes)
    if (fetchFromServer && window.PortalDB && typeof window.PortalDB.getUsers === 'function') {
        try {
            if (typeof window.PortalDB.invalidateCache === 'function') {
                window.PortalDB.invalidateCache('users');
            }
            const freshUsers = await window.PortalDB.getUsers();
            if (freshUsers && Object.keys(freshUsers).length > 0) {
                currentData.users = freshUsers;
                highlightUserId = null;
                applyUserRenders();
            }
        } catch (err) {
            console.warn('⚠️ Sincronización ligera de usuarios omitida:', err?.message || err);
        }
    }
}
window.refreshUsersUI = refreshUsersUI;

function renderConsultoresList() {
    console.log('👥 Renderizando lista de consultores...');
    const tbody = document.getElementById('consultoresTableBody');
    if (!tbody) return;

    const isPM = isOperationalAdminUser();
    const users = currentData.users || {};
    // Project Manager solo ve y gestiona usuarios consultores; Super Admin ve consultores y administradores internos (clientes van en Empresas)
    const consultores = Object.values(users).filter(u =>
        isPM
            ? (u.role === 'consultor')
            : (u.userId !== 'admin' && u.role !== 'cliente')
    );

    if (consultores.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-cell"><i class="fa-solid fa-users"></i> No hay consultores registrados. Cree uno con "+ Nuevo Consultor".</td></tr>';
        return;
    }

    tbody.innerHTML = consultores.map(u => {
        const uid = u.id || u.userId || '';
        const safeNameAttr = escapeAdminHtml(u.name || '').replace(/'/g, "\\'");
        const isPendingActivation = u.isActivated === false;
        const isUserActive = u.isActive !== false;
        const activationBadge = isPendingActivation 
            ? `<span class="doc-status-badge status-por_vencer" style="margin-left:6px; font-size:0.7rem;" title="Pendiente de activación por correo"><i class="fa-solid fa-envelope"></i> Pendiente</span>`
            : `<span class="doc-status-badge status-vigente" style="margin-left:6px; font-size:0.7rem;"><i class="fa-solid fa-check"></i> Activo</span>`;

        let roleBadge = '';
        let opCompaniesInfo = '';
        if (u.role === 'admin') {
            roleBadge = `
                <span class="custom-badge" style="background-color: var(--color-arvic-primary, #0f1d3a); color: white; border-color: var(--color-arvic-primary, #0f1d3a); padding: 2px 6px; font-size: 0.7rem; border-radius: 4px; margin-left: 8px; font-weight: bold; display: inline-block;">
                    <i class="fa-solid fa-crown" style="font-size: 0.65rem; margin-right: 4px;"></i> SUPER ADMIN
                </span>
            `;
        } else if (u.role === 'admin_operativo') {
            const assignedIds = Array.isArray(u.assignedCompanies) ? u.assignedCompanies : [];
            const compNames = assignedIds.map(cid => currentData.companies?.[cid]?.name || cid);
            roleBadge = `
                <span class="custom-badge" style="background-color: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; padding: 2px 6px; font-size: 0.7rem; border-radius: 4px; margin-left: 8px; font-weight: bold; display: inline-block;">
                    <i class="fa-solid fa-user-shield" style="font-size: 0.65rem; margin-right: 4px;"></i> PROJECT MANAGER
                </span>
            `;
            opCompaniesInfo = compNames.length > 0
                ? `<div style="margin-top:4px; font-size:0.75rem; color:#4f46e5;"><i class="fa-solid fa-building"></i> ${escapeAdminHtml(compNames.join(', '))}</div>`
                : `<div style="margin-top:4px; font-size:0.75rem; color:#b45309;"><i class="fa-solid fa-triangle-exclamation"></i> Sin empresas asignadas</div>`;
        } else {
            roleBadge = `
                <span class="custom-badge badge-info" style="padding: 2px 6px; font-size: 0.7rem; border-radius: 4px; margin-left: 8px; font-weight: bold; background: transparent; color: var(--gray-600); border-color: var(--gray-300); box-shadow: none; display: inline-block;">
                    CONSULTOR
                </span>
            `;
        }

        const expAction = `window.ExpedientesMatrix.openConsultorFullExpediente('${uid}', '${safeNameAttr}')`;
        const twoFactorBadge = u.twoFactorEnabled
            ? `<span style="margin-left:6px; background:#dcfce7; color:#15803d; padding:2px 6px; border-radius:4px; font-size:0.68rem; font-weight:700;" title="App Autenticadora (QR) vinculada"><i class="fa-solid fa-shield-halved"></i> 2FA</span>`
            : '';

        const pmStatusToggleBtn = isPM ? `
            <button class="crud-action-btn" style="background:${isUserActive ? '#fee2e2' : '#dcfce7'}; color:${isUserActive ? '#b91c1c' : '#15803d'};" title="${isUserActive ? 'Desactivar consultor (conserva historial)' : 'Reactivar consultor'}" onclick="toggleConsultorActiveConfirm('${uid}', '${safeNameAttr}', ${isUserActive ? 'true' : 'false'})">
                <i class="fa-solid ${isUserActive ? 'fa-user-slash' : 'fa-user-check'}"></i>
            </button>
        ` : `
            <button class="crud-action-btn delete" title="Eliminar" onclick="deleteUserConfirm('${uid}')"><i class="fa-solid fa-trash"></i></button>
        `;

        return `
        <tr data-user-id="${escapeAdminHtml(uid)}" data-searchable="${(u.name || '').toLowerCase()} ${(u.email || '').toLowerCase()} ${(uid || '').toLowerCase()} ${(u.role || '')}">
            <td><strong>${uid || '—'}</strong></td>
            <td>
                ${escapeAdminHtml(u.name || 'Sin nombre')}
                ${roleBadge}
                ${activationBadge}
                ${twoFactorBadge}
                ${opCompaniesInfo}
            </td>
            <td>${escapeAdminHtml(u.email || '—')}</td>
            <td class="crud-password-cell">${isPendingActivation ? '<em>Por activar</em>' : '••••••••'}</td>
            <td><span class="crud-status-badge ${isUserActive ? 'active' : 'inactive'}">${isUserActive ? '● Activo' : '● Inactivo'}</span></td>
            <td>
                <div class="crud-actions">
                    ${isPendingActivation ? `
                        <button class="crud-action-btn" style="background:#e0f2fe; color:#0369a1;" title="Reenviar correo de activación" onclick="window.userModule.resendActivation('${uid}')">
                            <i class="fa-solid fa-paper-plane"></i>
                        </button>
                    ` : ''}
                    ${u.twoFactorEnabled ? `
                        <button class="crud-action-btn" style="background:#fef3c7; color:#b45309;" title="Restablecer 2FA (generar nuevo QR si cambió de celular)" onclick="resetUserTwoFactorConfirm('${uid}', '${safeNameAttr}')">
                            <i class="fa-solid fa-qrcode"></i>
                        </button>
                    ` : ''}
                    <button class="crud-action-btn" style="background:#f0fdf4; color:#166534;" title="Ver Expediente Digital" onclick="${expAction}">
                        <i class="fa-solid fa-folder-open"></i>
                    </button>
                    <button class="crud-action-btn edit" title="${isPM ? 'Editar consultor' : 'Editar'}" onclick="editUser('${uid}')"><i class="fa-solid fa-pen"></i></button>
                    ${pmStatusToggleBtn}
                </div>
            </td>
        </tr>
        `;
    }).join('');

}

/**
 * Renderiza lista de empresas con datos fiscales y expediente digital
 */
function renderEmpresasList() {
    console.log('🏢 Renderizando lista de empresas...');
    const tbody = document.getElementById('empresasTableBody');
    if (!tbody) return;

    const companies = Object.values(currentData.companies || {});
    const users = Object.values(currentData.users || {});

    if (companies.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-cell"><i class="fa-solid fa-building"></i> No hay empresas registradas.</td></tr>';
        return;
    }

    tbody.innerHTML = companies.map(c => {
        const cId = c.companyId || c.id || '—';
        const clientUser = users.find(u => (u.companyId === cId || u.companyId === c.id) && u.role === 'cliente');
        const searchStr = `${(c.name || '')} ${(c.razonSocial || '')} ${(c.rfc || '')} ${(c.contactName || '')} ${(c.contactEmail || '')} ${clientUser ? (clientUser.name + ' ' + clientUser.email + ' ' + clientUser.userId) : ''}`.toLowerCase();

        return `
        <tr data-searchable="${searchStr}">
            <td><strong>${cId}</strong></td>
            <td>
                <div style="font-weight: 600; color: #0f172a;">${c.name || 'Sin nombre'}</div>
                ${c.razonSocial ? `<small style="color: #64748b; font-size: 0.78rem;">${c.razonSocial}</small>` : ''}
            </td>
            <td>
                <div style="font-family: monospace; font-size: 0.85rem; font-weight: 600; color: #0369a1;">${c.rfc || '<span style="color:#94a3b8; font-weight:normal;">Sin RFC</span>'}</div>
                ${c.regimenFiscal ? `<small style="color: #64748b; font-size: 0.75rem; display: block; max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${c.regimenFiscal}">${c.regimenFiscal}</small>` : ''}
            </td>
            <td>
                ${clientUser ? `
                    <div style="font-weight: 600; color:#0f172a;">${clientUser.name || c.contactName || 'Contacto'}</div>
                    <small style="color: #0284c7; font-size: 0.78rem; display:block;"><a href="mailto:${clientUser.email}" style="color: inherit; text-decoration: none;"><i class="fa-solid fa-envelope"></i> ${clientUser.email}</a></small>
                    ${clientUser.isActivated ? `
                        <span class="doc-status-badge status-vigente" style="margin-top:3px; font-size:0.68rem; padding:1px 6px; display:inline-block;"><i class="fa-solid fa-user-check"></i> Acceso Activo (${clientUser.userId})</span>
                    ` : `
                        <span class="doc-status-badge status-por_vencer" style="margin-top:3px; font-size:0.68rem; padding:1px 6px; display:inline-block;" title="Invitación enviada por activar"><i class="fa-solid fa-clock-rotate-left"></i> Invitación Pendiente (${clientUser.userId})</span>
                    `}
                ` : `
                    <div style="font-weight: 500;">${c.contactName || '<span style="color:#94a3b8;">Sin contacto</span>'}</div>
                    ${c.contactEmail ? `<small style="color: #0284c7; font-size: 0.78rem;"><a href="mailto:${c.contactEmail}" style="color: inherit; text-decoration: none;"><i class="fa-solid fa-envelope"></i> ${c.contactEmail}</a></small>` : ''}
                    ${c.contactPhone ? `<small style="color: #64748b; font-size: 0.78rem; display: block;"><i class="fa-solid fa-phone"></i> ${c.contactPhone}</small>` : ''}
                    <small style="color:#94a3b8; font-size:0.72rem; display:block; margin-top:2px;">Sin credenciales de portal</small>
                `}
            </td>
            <td>
                <button class="crud-badge-btn" title="Ver Expediente Digital de la Empresa" onclick="openCompanyFullExpediente('${cId}', '${c.name || ''}')">
                    <i class="fa-solid fa-folder-open"></i> Expediente
                </button>
            </td>

            <td><span class="crud-status-badge ${c.isActive !== false ? 'active' : 'inactive'}">${c.isActive !== false ? '● Activa' : '● Inactiva'}</span></td>
            <td>
                <div class="crud-actions">
                    ${clientUser ? `
                        <button class="crud-action-btn" style="color: #0284c7;" title="Gestionar Usuario de Acceso (${clientUser.userId})" onclick="editUser('${clientUser.userId}')"><i class="fa-solid fa-user-gear"></i></button>
                    ` : `
                        <button class="crud-action-btn" style="color: #0284c7;" title="Crear Usuario de Acceso para esta Empresa" onclick="openCreateUserForCompany('${cId}', '${(c.name || '').replace(/'/g, "\\'")}', '${c.contactEmail || ''}', '${(c.contactName || '').replace(/'/g, "\\'")}')"><i class="fa-solid fa-user-plus"></i></button>
                    `}
                    <button class="crud-action-btn edit" title="Editar Empresa" onclick="editCompany('${cId}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="crud-action-btn delete" title="Eliminar Empresa" onclick="deleteCompany('${cId}')"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        </tr>
        `;
    }).join('');
}


window.openCreateUserForCompany = function(companyId, companyName, contactEmail, contactName) {
    if (window.userModule && typeof window.userModule.createUser === 'function') {
        window.userModule.createUser({
            role: 'cliente',
            companyId: companyId,
            companyName: companyName,
            email: contactEmail,
            name: contactName
        });
    }
};

window.openCompanyFullExpediente = async function(companyId, companyName) {
    if (window.AccountWorkspace && typeof window.AccountWorkspace.openCompanyForm === 'function') {
        await window.AccountWorkspace.openCompanyForm(companyId, 'expedientes');
    }
};




/**
 * Renderiza lista de proyectos
 */
function renderProyectosList() {
    console.log('📁 Renderizando lista de proyectos...');
    const tbody = document.getElementById('proyectosTableBody');
    if (!tbody) return;

    const projects = Object.values(currentData.projects || {});

    if (projects.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-cell"><i class="fa-solid fa-folder-open"></i> No hay proyectos registrados.</td></tr>';
        return;
    }

    tbody.innerHTML = projects.map(p => {
        const pId = p.id || p.projectId;
        const hoursInfo = getProjectHoursConsumed(pId);
        const maxH = p.maxHours || 0;
        const pct = maxH > 0 ? Math.round((hoursInfo.total / maxH) * 100) : 0;
        const barClass = pct >= 100 ? 'exceeded' : pct >= 90 ? 'danger' : pct >= 70 ? 'warning' : '';
        
        const hoursDisplay = maxH > 0 
            ? `${hoursInfo.total.toFixed(1)} / ${maxH} hrs`
            : `${hoursInfo.total.toFixed(1)} / sin límite`;
            
        const progressHTML = maxH > 0 
            ? `
            <div style="width: 100%; min-width: 100px;">
                <div class="project-hours-bar ${barClass}" style="height: 6px; background: #e5e7eb; border-radius: 3px; overflow: hidden; margin-bottom: 4px;">
                    <div style="height: 100%; width: ${Math.min(pct, 100)}%; border-radius: 3px; transition: width 0.3s;
                        background: ${pct >= 100 ? '#ef4444' : pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'};"></div>
                </div>
                <small style="color: #6b7280; font-size: 0.72rem; font-weight: 500;">${pct}% consumido</small>
            </div>
            `
            : `<small style="color: #94a3b8;">—</small>`;

        return `
        <tr data-searchable="${(p.name || '').toLowerCase()} ${(p.description || '').toLowerCase()}">
            <td><strong>${pId || '—'}</strong></td>
            <td>${p.name || 'Sin nombre'}</td>
            <td>${p.description || '—'}</td>
            <td>${hoursDisplay}</td>
            <td>${progressHTML}</td>
            <td>
                <button type="button" class="crud-badge-btn" onclick="openProjectExpediente('${pId}', '${(p.name || '').replace(/'/g, "\\'")}')">
                    <i class="fa-solid fa-folder-open"></i> Contratos
                </button>
            </td>
            <td><span class="crud-status-badge ${p.isActive !== false ? 'active' : 'inactive'}">${p.isActive !== false ? '● Activo' : '● Inactivo'}</span></td>
            <td>
                <div class="crud-actions">
                    <button class="crud-action-btn edit" title="Editar" onclick="editProject('${pId}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="crud-action-btn delete" title="Eliminar" onclick="deleteProjectConfirm('${pId}')"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        </tr>
        `;
    }).join('');
}

function getSupportHoursConsumed(supportId) {
    const reports = Object.values(currentData.reports || {});
    const taskAssignments = currentData.taskAssignments || {};
    let total = 0;
    reports.forEach(r => {
        if (!r) return;
        const st = r.status || r.estado || '';
        if (st === 'Borrador' || st === 'Rechazado') return;
        const isDirectSupport = r.supportId === supportId;
        const isChildTask = r.assignmentType === 'task' &&
            taskAssignments[r.assignmentId]?.linkedSupportId === supportId;
        if (!isDirectSupport && !isChildTask) return;
        total += parseFloat(r.hours) || 0;
    });
    return { total };
}

/**
 * Renderiza lista de soportes
 */
function renderSoportesList() {
    console.log('🛠️ Renderizando lista de soportes...');
    const tbody = document.getElementById('soportesTableBody');
    if (!tbody) return;

    const supports = Object.values(currentData.supports || {});

    if (supports.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-cell"><i class="fa-solid fa-headset"></i> No hay soportes registrados.</td></tr>';
        return;
    }

    tbody.innerHTML = supports.map(s => {
        const sId = s.supportId || s.id || '';
        const sNameSafe = (s.name || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        const hoursInfo = getSupportHoursConsumed(sId);
        const maxH = Number(s.maxHours) || 0;
        const pct = maxH > 0 ? Math.round((hoursInfo.total / maxH) * 100) : 0;
        const barClass = pct >= 100 ? 'exceeded' : pct >= 90 ? 'danger' : pct >= 70 ? 'warning' : '';

        const hoursDisplay = maxH > 0
            ? `${hoursInfo.total.toFixed(1)} / ${maxH} hrs`
            : `${hoursInfo.total.toFixed(1)} / Libre`;

        const progressHTML = maxH > 0
            ? `
            <div style="width: 100%; min-width: 100px;">
                <div class="project-hours-bar ${barClass}" style="height: 6px; background: #e5e7eb; border-radius: 3px; overflow: hidden; margin-bottom: 4px;">
                    <div style="height: 100%; width: ${Math.min(pct, 100)}%; border-radius: 3px; transition: width 0.3s;
                        background: ${pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'};"></div>
                </div>
                <small style="color: #6b7280; font-size: 0.72rem; font-weight: 500;">${pct}% consumido</small>
            </div>
            `
            : `<small style="color: #94a3b8;">Sin límite</small>`;

        return `
        <tr data-searchable="${(s.name || '').toLowerCase()} ${(s.description || '').toLowerCase()}">
            <td><strong>${sId || '—'}</strong></td>
            <td>${escapeAdminHtml(s.name || 'Sin nombre')}</td>
            <td>${escapeAdminHtml(s.description || '—')}</td>
            <td>${hoursDisplay}</td>
            <td>${progressHTML}</td>
            <td>
                <button type="button" class="crud-badge-btn" onclick="openSupportExpediente('${sId}', '${sNameSafe}')">
                    <i class="fa-solid fa-folder-open"></i> Contratos
                </button>
            </td>
            <td><span class="crud-status-badge ${s.isActive !== false ? 'active' : 'inactive'}">${s.isActive !== false ? '● Activo' : '● Inactivo'}</span></td>
            <td>
                <div class="crud-actions">
                    <button class="crud-action-btn edit" title="Editar" onclick="editSupport('${sId}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="crud-action-btn delete" title="Eliminar" onclick="deleteSupportConfirm('${sId}')"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        </tr>
        `;
    }).join('');
}

/**
 * Renderiza lista de módulos
 */
function renderModulosList() {
    console.log('🧩 Renderizando lista de módulos...');
    const tbody = document.getElementById('modulosTableBody');
    if (!tbody) return;

    const modules = Object.values(currentData.modules || {});

    if (modules.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-cell"><i class="fa-solid fa-puzzle-piece"></i> No hay módulos registrados.</td></tr>';
        return;
    }

    tbody.innerHTML = modules.map(m => {
        const mid = m.id || m.moduleId || '';
        return `
        <tr data-module-id="${escapeAdminHtml(mid)}" data-searchable="${(m.name || '').toLowerCase()} ${(m.description || '').toLowerCase()} ${mid.toLowerCase()}">
            <td><strong>${escapeAdminHtml(mid || '—')}</strong></td>
            <td>${escapeAdminHtml(m.name || 'Sin nombre')}</td>
            <td>${escapeAdminHtml(m.description || '—')}</td>
            <td><span class="crud-status-badge ${m.isActive !== false ? 'active' : 'inactive'}">${m.isActive !== false ? '● Activo' : '● Inactivo'}</span></td>
            <td>
                <div class="crud-actions">
                    <button class="crud-action-btn edit" title="Editar" onclick="editModule('${escapeAdminHtml(mid)}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="crud-action-btn delete" title="Eliminar" onclick="deleteModuleConfirm('${escapeAdminHtml(mid)}')"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        </tr>
        `;
    }).join('');
}

/**
 * Renderiza tarifario global
 */
function renderTarifarioGlobalList() {
    console.log('💰 Renderizando tarifario global...');
    const tbody = document.getElementById('tarifarioTableBody');
    if (!tbody) return;

    const tarifario = currentData.tarifario || {};
    const entries = Object.values(tarifario);

    renderPendingRatesQuickPanel(entries);

    if (entries.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-cell"><i class="fa-solid fa-dollar-sign"></i> No hay entradas en el tarifario. Se crean automáticamente al crear asignaciones con tarifas.</td></tr>';
        return;
    }

    tbody.innerHTML = entries.map(t => {
        const margen = (t.costoCliente || 0) - (t.costoConsultor || 0);
        const margenClass = margen >= 0 ? 'crud-margen-positive' : 'crud-margen-negative';
        const tipoLabel = t.tipo === 'project' ? `<i class="fa-solid fa-folder-open"></i> ${t.projectName || 'Proyecto'}` :
                          t.tipo === 'task' ? `<i class="fa-solid fa-tasks"></i> ${t.descripcionTarea || 'Tarea'}` :
                          `<i class="fa-solid fa-headset"></i> ${t.supportName || 'Soporte'}`;

        const workDescMain = (t.descripcion || t.descripcionTarea || '').trim();
        return `
            <tr data-searchable="${(t.consultorNombre || '').toLowerCase()} ${(t.companyName || '').toLowerCase()} ${(t.supportName || '').toLowerCase()} ${(t.projectName || '').toLowerCase()} ${(t.moduleName || '').toLowerCase()} ${workDescMain.toLowerCase()}">
                <td>${t.consultorNombre || '—'}</td>
                <td>${t.companyName || '—'}</td>
                <td>
                    <div>${tipoLabel}</div>
                    ${workDescMain && t.tipo !== 'task' ? `<small style="display:block;color:#64748b;font-size:0.75rem;margin-top:2px;">${escapeAdminHtml(workDescMain)}</small>` : ''}
                </td>
                <td>${t.moduleName || '—'}</td>
                <td>${(t.needsRateReview || ((t.costoCliente || 0) <= 0 && (t.costoConsultor || 0) <= 0)) ? '<span style="color:#b45309;font-weight:700;">Pendiente</span>' : '$' + (t.costoConsultor || 0).toFixed(2)}</td>
                <td>${(t.needsRateReview || ((t.costoCliente || 0) <= 0 && (t.costoConsultor || 0) <= 0)) ? '<span style="color:#b45309;font-weight:700;">Pendiente</span>' : '$' + (t.costoCliente || 0).toFixed(2)}</td>
                <td><span class="${margenClass}">$${margen.toFixed(2)}</span></td>
                <td><span class="crud-status-badge ${t.isActive !== false ? 'active' : 'inactive'}">${t.isActive !== false ? '● Activa' : '● Inactiva'}</span></td>
            </tr>
        `;
    }).join('');
}

function resolveTarifaDisplayMeta(t) {
    const rawType = String(t.assignmentType || t.tipo || 'support').toLowerCase();
    const normType = (rawType === 'project' || rawType === 'proyecto')
        ? 'project'
        : (rawType === 'task' || rawType === 'tarea')
            ? 'task'
            : 'support';

    // Buscar asignación original en caché si falta algún campo
    const asgObj = normType === 'project'
        ? (currentData?.projectAssignments?.[t.assignmentId] || window.PortalDB?.cache?.projectAssignments?.[t.assignmentId])
        : normType === 'task'
            ? (currentData?.taskAssignments?.[t.assignmentId] || window.PortalDB?.cache?.taskAssignments?.[t.assignmentId])
            : (currentData?.assignments?.[t.assignmentId] || window.PortalDB?.cache?.assignments?.[t.assignmentId]);

    const companyId = t.companyId || t.clienteId || asgObj?.companyId || null;
    const supportId = t.supportId || asgObj?.supportId || asgObj?.linkedSupportId || null;
    const projectId = t.projectId || asgObj?.projectId || null;
    const moduleId = t.moduleId || asgObj?.moduleId || null;
    const consultorId = t.consultorId || asgObj?.userId || asgObj?.consultorId || null;

    const companiesCache = currentData?.companies || window.PortalDB?.cache?.companies || {};
    const supportsCache = currentData?.supports || window.PortalDB?.cache?.supports || {};
    const projectsCache = currentData?.projects || window.PortalDB?.cache?.projects || {};
    const modulesCache = currentData?.modules || window.PortalDB?.cache?.modules || {};
    const usersCache = currentData?.users || window.PortalDB?.cache?.users || {};

    const cleanName = (val) => {
        const s = String(val || '').trim();
        if (!s || s === 'Desconocido' || s === 'Sin módulo' || s === 'Sin trabajo' || s === 'Sin cliente') return '';
        return s;
    };

    const companyName = cleanName(t.companyName) || cleanName(t.empresaNombre) || cleanName(t.clienteNombre) || cleanName(companiesCache[companyId]?.name) || companyId || '—';
    const supportName = cleanName(t.supportName) || cleanName(supportsCache[supportId]?.name) || (normType === 'support' ? cleanName(t.trabajoNombre) : '') || '';
    const projectName = cleanName(t.projectName) || cleanName(projectsCache[projectId]?.name) || (normType === 'project' ? cleanName(t.trabajoNombre) : '') || '';
    const moduleName = cleanName(t.moduleName) || cleanName(t.moduloNombre) || cleanName(modulesCache[moduleId]?.name) || moduleId || '—';
    const consultorNombre = cleanName(t.consultorNombre) || cleanName(usersCache[consultorId]?.name) || consultorId || '—';
    const workDesc = (t.descripcion || t.descripcionTarea || asgObj?.descripcion || '').trim();

    const workLabel = normType === 'project'
        ? (projectName || projectId || 'Proyecto')
        : normType === 'task'
            ? (supportName ? `Tarea (${supportName})` : (workDesc || 'Tarea'))
            : (supportName || supportId || 'Soporte');

    return {
        normType,
        companyId,
        companyName,
        supportId,
        supportName,
        projectId,
        projectName,
        moduleId,
        moduleName,
        consultorId,
        consultorNombre,
        workLabel,
        workDesc
    };
}

function findReferenceRateSuggestion(entry, allTarifas) {
    const entryMeta = resolveTarifaDisplayMeta(entry);
    const rated = (allTarifas || []).filter(t =>
        t.tarifarioId !== entry.tarifarioId &&
        ((Number(t.costoCliente) || 0) > 0 || (Number(t.costoConsultor) || 0) > 0)
    );
    const getCompId = (x) => x.companyId || x.clienteId || null;
    // 1. Misma empresa + consultor + módulo
    let match = rated.find(t => getCompId(t) === entryMeta.companyId && t.consultorId === entryMeta.consultorId && t.moduleId === entryMeta.moduleId);
    // 2. Misma empresa + consultor
    if (!match) match = rated.find(t => getCompId(t) === entryMeta.companyId && t.consultorId === entryMeta.consultorId);
    // 3. Misma empresa + módulo
    if (!match) match = rated.find(t => getCompId(t) === entryMeta.companyId && t.moduleId === entryMeta.moduleId);
    // 4. Mismo consultor
    if (!match) match = rated.find(t => t.consultorId === entryMeta.consultorId);
    return match ? { costoConsultor: Number(match.costoConsultor) || 0, costoCliente: Number(match.costoCliente) || 0 } : null;
}

function renderPendingRatesQuickPanel(allTarifas = []) {
    const panel = document.getElementById('pendingRatesQuickPanel');
    if (!panel) return;
    if (isOperationalAdminUser()) {
        panel.style.display = 'none';
        return;
    }

    const list = Array.isArray(allTarifas) ? allTarifas : Object.values(allTarifas || {});
    const pending = list.filter(t =>
        t && t.isActive !== false && (
            t.needsRateReview === true ||
            ((Number(t.costoCliente) || 0) <= 0 && (Number(t.costoConsultor) || 0) <= 0)
        )
    );

    if (pending.length === 0) {
        panel.style.display = 'none';
        panel.innerHTML = '';
        return;
    }

    const rowsHtml = pending.map(t => {
        const tid = t.tarifarioId || `tarifa_${t.assignmentId}`;
        const meta = resolveTarifaDisplayMeta(t);
        const tipo = meta.normType;
        const tipoBadge = tipo === 'project'
            ? '<span style="background:#dbeafe;color:#1d4ed8;padding:2px 7px;border-radius:4px;font-size:0.72rem;font-weight:700;"><i class="fa-solid fa-folder-open"></i> Proyecto</span>'
            : tipo === 'task'
                ? '<span style="background:#f3e8ff;color:#7e22ce;padding:2px 7px;border-radius:4px;font-size:0.72rem;font-weight:700;"><i class="fa-solid fa-list-check"></i> Tarea</span>'
                : '<span style="background:#e0f2fe;color:#0369a1;padding:2px 7px;border-radius:4px;font-size:0.72rem;font-weight:700;"><i class="fa-solid fa-headset"></i> Soporte</span>';
        const ref = findReferenceRateSuggestion(t, list);
        const refBtnHtml = ref
            ? `<button type="button" class="btn btn-sm btn-secondary" style="padding:4px 8px;font-size:0.74rem;" onclick="applyPendingRateSuggestion('${escapeAdminHtml(tid)}', ${ref.costoConsultor}, ${ref.costoCliente})" title="Usar última tarifa registrada como referencia editable ($${ref.costoConsultor} / $${ref.costoCliente})"><i class="fa-solid fa-wand-magic-sparkles"></i> Ref.</button>`
            : '';

        return `
            <tr data-pending-tid="${escapeAdminHtml(tid)}">
                <td>${tipoBadge}</td>
                <td><strong>${escapeAdminHtml(meta.consultorNombre)}</strong></td>
                <td><strong>${escapeAdminHtml(meta.companyName)}</strong></td>
                <td>
                    <div style="font-weight:600;">${escapeAdminHtml(meta.workLabel)}</div>
                    <small style="color:#64748b; display:block;">${escapeAdminHtml(meta.moduleName)}</small>
                    ${meta.workDesc ? `<div style="margin-top:4px; font-size:0.77rem; color:#334155; background:#fefce8; border:1px solid #fde68a; border-radius:6px; padding:4px 7px; max-width:280px;"><strong>Trabajo:</strong> ${escapeAdminHtml(meta.workDesc)}</div>` : ''}
                </td>
                <td>
                    <input type="number" class="pending-rate-input" id="pr_cons_${escapeAdminHtml(tid)}" min="0" step="0.01" placeholder="0.00" value="${Number(t.costoConsultor) > 0 ? Number(t.costoConsultor) : ''}" oninput="updatePendingRateMarginPreview('${escapeAdminHtml(tid)}')">
                </td>
                <td>
                    <input type="number" class="pending-rate-input" id="pr_cli_${escapeAdminHtml(tid)}" min="0" step="0.01" placeholder="0.00" value="${Number(t.costoCliente) > 0 ? Number(t.costoCliente) : ''}" oninput="updatePendingRateMarginPreview('${escapeAdminHtml(tid)}')">
                </td>
                <td>
                    <span id="pr_margin_${escapeAdminHtml(tid)}" style="font-weight:700;color:#64748b;white-space:nowrap;">$0.00</span>
                </td>
                <td style="white-space:nowrap;">
                    <div style="display:inline-flex;gap:5px;align-items:center;">
                        ${refBtnHtml}
                        <button type="button" class="btn btn-sm btn-success" style="padding:5px 10px;font-size:0.76rem;" onclick="saveSinglePendingRateInline('${escapeAdminHtml(tid)}', this)">
                            <i class="fa-solid fa-floppy-disk"></i> Guardar
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    panel.style.display = 'block';
    panel.innerHTML = `
        <div class="pending-rates-card">
            <div class="pending-rates-card-header">
                <div>
                    <h3 style="margin:0; font-size:0.98rem; color:#92400e; display:flex; align-items:center; gap:8px;">
                        <i class="fa-solid fa-tag"></i> Asignaciones Pendientes de Tarifa (${pending.length})
                    </h3>
                    <p style="margin:4px 0 0; font-size:0.82rem; color:#78350f;">
                        Asignaciones (Soporte, Proyecto o Tarea) creadas por Project Managers sin tarifas. Revisa la descripción de lo que trabajará el consultor y captura aquí los montos por hora en línea.
                    </p>
                </div>
                <button type="button" class="btn btn-sm btn-primary" style="padding:7px 14px; font-weight:700;" onclick="saveAllPendingRatesInline(this)">
                    <i class="fa-solid fa-check-double"></i> Guardar Todas las Capturadas
                </button>
            </div>
            <div style="overflow-x:auto;">
                <table class="pending-rates-table">
                    <thead>
                        <tr>
                            <th>Tipo</th>
                            <th>Consultor</th>
                            <th>Empresa</th>
                            <th>Trabajo / Módulo</th>
                            <th>Costo Consultor</th>
                            <th>Tarifa Cliente</th>
                            <th>Margen</th>
                            <th>Acción</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </div>
        </div>
    `;
}

function updatePendingRateMarginPreview(tarifarioId) {
    const cons = parseFloat(document.getElementById(`pr_cons_${tarifarioId}`)?.value) || 0;
    const cli = parseFloat(document.getElementById(`pr_cli_${tarifarioId}`)?.value) || 0;
    const marginEl = document.getElementById(`pr_margin_${tarifarioId}`);
    if (!marginEl) return;
    const diff = cli - cons;
    const pct = cli > 0 ? Math.round((diff / cli) * 100) : 0;
    marginEl.textContent = `$${diff.toFixed(2)} (${pct}%)`;
    marginEl.style.color = diff >= 0 ? '#15803d' : '#dc2626';
}
window.updatePendingRateMarginPreview = updatePendingRateMarginPreview;

function applyPendingRateSuggestion(tarifarioId, consRate, cliRate) {
    const consEl = document.getElementById(`pr_cons_${tarifarioId}`);
    const cliEl = document.getElementById(`pr_cli_${tarifarioId}`);
    if (consEl) consEl.value = consRate;
    if (cliEl) cliEl.value = cliRate;
    updatePendingRateMarginPreview(tarifarioId);
}
window.applyPendingRateSuggestion = applyPendingRateSuggestion;

async function saveSinglePendingRateInline(tarifarioId, btnEl) {
    const cons = parseFloat(document.getElementById(`pr_cons_${tarifarioId}`)?.value) || 0;
    const cli = parseFloat(document.getElementById(`pr_cli_${tarifarioId}`)?.value) || 0;
    if (cons <= 0 || cli <= 0) {
        window.NotificationUtils?.error?.('Captura tanto la Tarifa Consultor como la Tarifa Cliente mayores a 0.');
        return;
    }

    if (btnEl) {
        btnEl.disabled = true;
        btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    }
    try {
        const res = await window.PortalDB.updateTarifario(tarifarioId, {
            costoConsultor: cons,
            costoCliente: cli
        });
        if (res && res.success) {
            window.NotificationUtils?.success?.('Tarifas guardadas y sincronizadas con la asignación');
            await loadAllData();
            await updateTarifarioTable();
            renderTarifarioGlobalList();
            if (typeof loadNotifications === 'function') loadNotifications();
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
        } else {
            window.NotificationUtils?.error?.(res?.message || 'Error al guardar tarifas');
        }
    } catch (e) {
        window.NotificationUtils?.error?.('Error de conexión al guardar tarifas');
    } finally {
        if (btnEl) {
            btnEl.disabled = false;
            btnEl.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar';
        }
    }
}
window.saveSinglePendingRateInline = saveSinglePendingRateInline;

async function saveAllPendingRatesInline(btnEl) {
    const rows = Array.from(document.querySelectorAll('#pendingRatesQuickPanel tr[data-pending-tid]'));
    const toSave = [];
    rows.forEach(tr => {
        const tid = tr.getAttribute('data-pending-tid');
        const cons = parseFloat(document.getElementById(`pr_cons_${tid}`)?.value) || 0;
        const cli = parseFloat(document.getElementById(`pr_cli_${tid}`)?.value) || 0;
        if (tid && cons > 0 && cli > 0) {
            toSave.push({ tid, cons, cli });
        }
    });

    if (toSave.length === 0) {
        window.NotificationUtils?.warning?.('Captura al menos una fila con Tarifa Consultor y Tarifa Cliente mayores a 0.');
        return;
    }

    if (btnEl) {
        btnEl.disabled = true;
        btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';
    }
    try {
        let okCount = 0;
        for (const item of toSave) {
            const res = await window.PortalDB.updateTarifario(item.tid, {
                costoConsultor: item.cons,
                costoCliente: item.cli
            });
            if (res && res.success) okCount++;
        }
        window.NotificationUtils?.success?.(`${okCount} tarifa(s) guardada(s) y sincronizada(s) correctamente`);
        await loadAllData();
        await updateTarifarioTable();
        renderTarifarioGlobalList();
        if (typeof loadNotifications === 'function') loadNotifications();
        if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
    } catch (e) {
        window.NotificationUtils?.error?.('Error al guardar tarifas en lote');
    } finally {
        if (btnEl) {
            btnEl.disabled = false;
            btnEl.innerHTML = '<i class="fa-solid fa-check-double"></i> Guardar Todas las Capturadas';
        }
    }
}
window.saveAllPendingRatesInline = saveAllPendingRatesInline;

/**
 * Filtra las filas de una tabla CRUD por texto de búsqueda
 */
function filterCrudTable(sectionName) {
    const searchInputId = 'search' + sectionName.charAt(0).toUpperCase() + sectionName.slice(1);
    const input = document.getElementById(searchInputId);
    if (!input) return;

    const query = input.value.toLowerCase().trim();
    const tableBodyId = sectionName + 'TableBody';
    const tbody = document.getElementById(tableBodyId);
    if (!tbody) return;

    const rows = tbody.querySelectorAll('tr[data-searchable]');
    rows.forEach(row => {
        const text = row.getAttribute('data-searchable') || '';
        row.dataset.filteredOut = text.includes(query) ? 'false' : 'true';
    });

    tbody.dataset.page = '1';
    applyTablePagination(tableBodyId);
}

function setupTablePagination(tbody) {
    if (!tbody || !tbody.id) return null;

    const table = tbody.closest('table');
    if (!table) return null;

    const tableContainer = table.closest('.crud-table-container, .reports-table-container, .table-container') || table.parentElement;
    if (!tableContainer) return null;

    const controlsId = `${tbody.id}Pagination`;
    let controls = document.getElementById(controlsId);
    if (!controls) {
        controls = document.createElement('div');
        controls.id = controlsId;
        controls.className = 'table-pagination';
        controls.dataset.paginationFor = tbody.id;
        controls.innerHTML = `
            <div class="table-pagination-size">
                <span>Mostrar</span>
                <select aria-label="Registros por página">
                    <option value="10">10</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                </select>
                <span>registros</span>
            </div>
            <div class="table-pagination-status"></div>
            <div class="table-pagination-actions">
                <button type="button" data-page-action="prev" aria-label="Página anterior">
                    <i class="fa-solid fa-chevron-left"></i>
                </button>
                <button type="button" data-page-action="next" aria-label="Página siguiente">
                    <i class="fa-solid fa-chevron-right"></i>
                </button>
            </div>
        `;

        const target = tableContainer.classList.contains('table-responsive') && tableContainer.parentElement
            ? tableContainer.parentElement
            : tableContainer;
        target.insertAdjacentElement('afterend', controls);

        const select = controls.querySelector('select');
        select.addEventListener('change', () => {
            tbody.dataset.pageSize = select.value;
            tbody.dataset.page = '1';
            applyTablePagination(tbody.id);
        });

        controls.querySelector('[data-page-action="prev"]').addEventListener('click', () => {
            const page = Math.max(1, parseInt(tbody.dataset.page || '1', 10) - 1);
            tbody.dataset.page = String(page);
            applyTablePagination(tbody.id);
        });

        controls.querySelector('[data-page-action="next"]').addEventListener('click', () => {
            const page = parseInt(tbody.dataset.page || '1', 10) + 1;
            tbody.dataset.page = String(page);
            applyTablePagination(tbody.id);
        });
    }

    const select = controls.querySelector('select');
    if (!tbody.dataset.pageSize) tbody.dataset.pageSize = select.value || '10';
    if (!tbody.dataset.page) tbody.dataset.page = '1';

    return controls;
}

function applyTablePagination(tbodyId) {
    const tbody = typeof tbodyId === 'string' ? document.getElementById(tbodyId) : tbodyId;
    if (!tbody) return;

    const rows = Array.from(tbody.querySelectorAll('tr'));
    const dataRows = rows.filter(row => !row.querySelector('.empty-cell, .empty-state-cell, .empty-table-message'));
    const controls = setupTablePagination(tbody);
    if (!controls) return;

    if (dataRows.length === 0) {
        rows.forEach(row => { row.style.display = ''; });
        controls.style.display = 'none';
        return;
    }

    const availableRows = dataRows.filter(row => row.dataset.filteredOut !== 'true');
    const pageSize = parseInt(tbody.dataset.pageSize || '10', 10);
    const totalPages = Math.max(1, Math.ceil(availableRows.length / pageSize));
    const currentPage = Math.min(Math.max(1, parseInt(tbody.dataset.page || '1', 10)), totalPages);
    tbody.dataset.page = String(currentPage);

    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const visibleRows = new Set(availableRows.slice(start, end));

    dataRows.forEach(row => {
        row.style.display = visibleRows.has(row) ? '' : 'none';
    });

    const firstShown = availableRows.length === 0 ? 0 : start + 1;
    const lastShown = Math.min(end, availableRows.length);
    controls.style.display = dataRows.length > pageSize || availableRows.length !== dataRows.length ? 'flex' : 'none';
    controls.querySelector('.table-pagination-status').textContent =
        `${firstShown}-${lastShown} de ${availableRows.length}`;

    controls.querySelector('[data-page-action="prev"]').disabled = currentPage <= 1;
    controls.querySelector('[data-page-action="next"]').disabled = currentPage >= totalPages;
}

function refreshTablePagination(scope = document) {
    const bodies = scope.querySelectorAll(
        '.crud-table tbody[id], .admin-table tbody[id], .reports-table tbody[id], .tarifario-table tbody[id]'
    );
    bodies.forEach(tbody => applyTablePagination(tbody.id));
}

function initializeTablePaginationObserver() {
    const root = document.querySelector('.admin-main-content');
    if (!root || root.dataset.paginationObserved === 'true') return;

    root.dataset.paginationObserved = 'true';
    refreshTablePagination(root);

    let paginationTimer = null;
    const observer = new MutationObserver(() => {
        clearTimeout(paginationTimer);
        paginationTimer = setTimeout(() => refreshTablePagination(root), 80);
    });
    observer.observe(root, { childList: true, subtree: true });
}



/**
 * Helper para abrir el modal de confirmación
 */
function openConfirmModal(title, message, onConfirm, onCancel = null) {
    if (window.ArvicDialog) {
        const lower = `${title || ''} ${message || ''}`.toLowerCase();
        const isDanger = /(eliminar|desactivar|borrar|rechazar|revocar|quitar)/.test(lower);
        const isWarning = !isDanger && /(restablecer|reiniciar|reabrir|restaurar)/.test(lower);
        const variant = isDanger ? 'danger' : (isWarning ? 'warning' : 'primary');
        const icon = isDanger ? 'fa-trash-can' : (isWarning ? 'fa-triangle-exclamation' : 'fa-circle-question');
        const confirmText = lower.includes('desactivar')
            ? 'Sí, desactivar'
            : (lower.includes('eliminar') ? 'Sí, eliminar' : 'Confirmar');

        window.ArvicDialog.confirm({
            title: title || 'Confirmar Acción',
            message: message || '',
            confirmText,
            cancelText: 'Cancelar',
            variant,
            icon
        }).then(async (confirmed) => {
            if (!confirmed) {
                if (typeof onCancel === 'function') onCancel();
                return;
            }
            try {
                await onConfirm();
            } catch (e) {
                console.error('Error al ejecutar confirmación:', e);
            }
        });
        return;
    }

    const modal = document.getElementById('confirmEntityModal');
    if (!modal) {
        return;
    }
    document.getElementById('confirmEntityTitle').textContent = title;
    document.getElementById('confirmEntityMessage').textContent = message;
    
    const btn = document.getElementById('confirmEntityBtn');
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    
    newBtn.addEventListener('click', async () => {
        modal.style.display = 'none';
        try {
            await onConfirm();
        } catch (e) {
            console.error('Error al ejecutar confirmación:', e);
        }
    });
    
    modal.style.display = 'flex';
}

/**
 * Helper para abrir el modal de información 
 */
function openInfoModal(title, message) {
    if (window.ArvicDialog) {
        window.ArvicDialog.alert({
            title: title || 'Información',
            message: message || '',
            buttonText: 'Entendido',
            variant: 'info',
            icon: 'fa-circle-info'
        });
        return;
    }

    const modal = document.getElementById('infoEntityModal');
    if (!modal) {
        if (window.NotificationUtils) window.NotificationUtils.info(message);
        return;
    }
    document.getElementById('infoEntityTitle').textContent = title;
    document.getElementById('infoEntityMessage').textContent = message;
    modal.style.display = 'flex';
}

// Global listeners for closing confirm and info modals
document.addEventListener('DOMContentLoaded', () => {
    // Confirm Modal
    const closeConfirmBtn = document.getElementById('closeConfirmEntityModal');
    if (closeConfirmBtn) {
        closeConfirmBtn.addEventListener('click', () => {
            document.getElementById('confirmEntityModal').style.display = 'none';
        });
    }
    // Info Modal
    const closeInfoBtn = document.getElementById('closeInfoEntityModal');
    if (closeInfoBtn) {
        closeInfoBtn.addEventListener('click', () => {
            document.getElementById('infoEntityModal').style.display = 'none';
        });
    }
    
    window.addEventListener('click', (e) => {
        if (e.target.id === 'confirmEntityModal') {
            e.target.style.display = 'none';
        }
        if (e.target.id === 'infoEntityModal') {
            e.target.style.display = 'none';
        }
        if (e.target.id === 'taskDetailsModal') {
            e.target.style.display = 'none';
        }
    });
});

/**
 * Helper: Confirmar eliminación de empresa
 */
function deleteCompanyConfirm(companyId) {
    openConfirmModal('Eliminar Empresa', '¿Está seguro de eliminar esta empresa? Se eliminarán también las asignaciones relacionadas.', async () => {
        const result = await window.PortalDB.deleteCompany(companyId);
        if (result.success) {
            window.NotificationUtils.success('Empresa eliminada correctamente');
            loadAllData();
        } else {
            window.NotificationUtils.error(result.message || 'Error al eliminar');
        }
    });
}

function deleteProjectConfirm(projectId) {
    openConfirmModal('Eliminar Proyecto', '¿Está seguro de eliminar este proyecto?', async () => {
        const result = await window.PortalDB.deleteProject(projectId);
        if (result.success) {
            window.NotificationUtils.success('Proyecto eliminado correctamente');
            loadAllData();
        } else {
            window.NotificationUtils.error(result.message || 'Error al eliminar');
        }
    });
}

function deleteSupportConfirm(supportId) {
    openConfirmModal('Eliminar Soporte', '¿Está seguro de eliminar este soporte?', async () => {
        const result = await window.PortalDB.deleteSupport(supportId);
        if (result.success) {
            window.NotificationUtils.success('Soporte eliminado correctamente');
            loadAllData();
        } else {
            window.NotificationUtils.error(result.message || 'Error al eliminar');
        }
    });
}

function deleteModuleConfirm(moduleId) {
    openConfirmModal('Eliminar Módulo', '¿Está seguro de eliminar este módulo?', async () => {
        const result = await window.PortalDB.deleteModule(moduleId);
        if (result.success) {
            window.NotificationUtils.success('Módulo eliminado correctamente');
            await refreshModulesUI({ removeModuleId: moduleId });
        } else {
            window.NotificationUtils.error(result.message || 'Error al eliminar');
        }
    });
}

function deleteUserConfirm(userId) {
    if (userId === 'admin') {
        window.NotificationUtils.error('No se puede eliminar el administrador');
        return;
    }
    openConfirmModal('Desactivar Consultor', '¿Está seguro de desactivar este consultor?', async () => {
        const result = await window.PortalDB.deleteUser(userId);
        if (result.success) {
            window.NotificationUtils.success('Consultor desactivado correctamente');
            await refreshUsersUI({ removeUserId: userId });
        } else {
            window.NotificationUtils.error(result.message || 'Error al eliminar');
        }
    });
}

async function toggleConsultorActiveConfirm(userId, userName = '', isCurrentlyActive = true) {
    const label = userName ? `${userName} (${userId})` : userId;
    const nextActive = !isCurrentlyActive;
    const confirmed = await window.ArvicDialog.confirm({
        title: nextActive ? 'Reactivar Consultor' : 'Desactivar Consultor',
        message: nextActive
            ? `¿Reactivar la cuenta de ${label}?\n\nPodrá volver a iniciar sesión y recibir nuevas asignaciones.`
            : `¿Desactivar la cuenta de ${label}?\n\nEl consultor no podrá iniciar sesión ni recibir nuevas asignaciones, pero se conservarán intactos todos sus reportes e historial.`,
        confirmText: nextActive ? 'Sí, reactivar' : 'Sí, desactivar',
        cancelText: 'Cancelar',
        variant: nextActive ? 'info' : 'warning',
        icon: nextActive ? 'fa-user-check' : 'fa-user-slash'
    });
    if (!confirmed) return;

    try {
        const result = await window.PortalDB.updateUser(userId, { isActive: nextActive });
        if (result && result.success) {
            window.NotificationUtils?.success?.(
                nextActive ? `Consultor ${label} reactivado correctamente` : `Consultor ${label} desactivado correctamente`
            );
            const updatedObj = result.user || { ...(currentData.users?.[userId] || {}), userId, isActive: nextActive };
            await refreshUsersUI({ upsertUser: updatedObj });
        } else {
            window.NotificationUtils?.error?.(result?.message || 'No se pudo actualizar el estado del consultor');
        }
    } catch (error) {
        console.error('❌ Error cambiando estado de consultor:', error);
        window.NotificationUtils?.error?.(error.message || 'Error al actualizar el estado del consultor');
    }
}
window.toggleConsultorActiveConfirm = toggleConsultorActiveConfirm;

/**
 * Abrir ficha completa del usuario en pestaña/workspace (Super Admin)
 * o modal limpio de edición de consultor (Project Manager)
 */
async function editUser(userId) {
    if (isOperationalAdminUser()) {
        if (window.userModule && typeof window.userModule.editUser === 'function') {
            await window.userModule.editUser(userId);
        }
        return;
    }

    if (window.AccountWorkspace) {
        document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.sidebar-menu-item').forEach(m => m.classList.remove('active'));
        
        const section = document.getElementById('mi-cuenta-section');
        if (section) {
            section.classList.add('active');
            await window.AccountWorkspace.render('accountWorkspaceRoot', 'datos', userId);
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    } else if (window.userModule && typeof window.userModule.editUser === 'function') {
        window.userModule.editUser(userId);
    }
}
window.editUser = editUser;

/**
 * Helper para abrir el modal de edición genérico
 */
function openEditModal(title, currentValue, onSave) {
    if (window.ArvicDialog) {
        window.ArvicDialog.prompt({
            title: title || 'Editar Elemento',
            message: 'Actualiza el nombre o valor y guarda los cambios.',
            defaultValue: currentValue || '',
            placeholder: 'Ingresa el nuevo nombre...',
            confirmText: 'Guardar cambios',
            cancelText: 'Cancelar',
            variant: 'primary',
            icon: 'fa-pen-to-square',
            required: true
        }).then((val) => {
            if (val && val.trim()) onSave(val.trim());
        });
        return;
    }

    const modal = document.getElementById('editEntityModal');
    if (!modal) {
        return;
    }
    
    document.getElementById('editEntityTitle').textContent = title;
    const input = document.getElementById('editEntityName');
    input.value = currentValue;
    modal.style.display = 'flex';
    input.focus();
    
    // Clonar botón y form para limpiar event listeners pasados
    const btn = document.getElementById('saveEntityEditBtn');
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    
    const form = document.getElementById('editEntityForm');
    const newForm = form.cloneNode(true);
    form.parentNode.replaceChild(newForm, form);
    
    const saveHandler = (e) => {
        if (e) e.preventDefault();
        const newVal = document.getElementById('editEntityName').value;
        if (newVal && newVal.trim()) {
            modal.style.display = 'none';
            onSave(newVal.trim());
        } else {
            window.NotificationUtils.error('El valor no puede estar vacío');
        }
    };
    
    document.getElementById('saveEntityEditBtn').addEventListener('click', saveHandler);
    document.getElementById('editEntityForm').addEventListener('submit', saveHandler);
}

// Global listeners for closing modal
document.addEventListener('DOMContentLoaded', () => {
    const closeBtn = document.getElementById('closeEditEntityModal');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            document.getElementById('editEntityModal').style.display = 'none';
        });
    }
    
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('editEntityModal');
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
});

function editCompany(companyId) {
    if (window.AccountWorkspace && typeof window.AccountWorkspace.openCompanyForm === 'function') {
        window.AccountWorkspace.openCompanyForm(companyId);
    } else {
        const company = currentData.companies[companyId] || Object.values(currentData.companies || {}).find(c => (c.companyId || c.id) === companyId);
        if (!company) return;
        window.ModalUtils.open('companyModal');
    }
}
window.editCompany = editCompany;

function openCompanyModal() {
    if (window.AccountWorkspace && typeof window.AccountWorkspace.openCompanyForm === 'function') {
        window.AccountWorkspace.openCompanyForm(null);
    } else {
        window.ModalUtils.open('companyModal');
    }
}
window.openCompanyModal = openCompanyModal;


/*
function editProject(projectId) {
    const project = currentData.projects[projectId];
    if (!project) return;
    openEditModal('Editar Proyecto', project.name, (newName) => {
        const result = window.PortalDB.updateProject(projectId, { name: newName });
        if (result.success) {
            window.NotificationUtils.success('Proyecto actualizado');
            loadAllData();
        }
    });
}
*/
function editModule(moduleId) {
    const module = currentData.modules[moduleId];
    if (!module) return;
    openEditModal('Editar Módulo', module.name, async (newName) => {
        const result = await window.PortalDB.updateModule(moduleId, { name: newName });
        if (result.success) {
            window.NotificationUtils.success('Módulo actualizado');
            await refreshModulesUI({ upsertModule: result.module || { ...module, name: newName } });
        } else {
            window.NotificationUtils.error(result.message || 'Error al actualizar');
        }
    });
}

/**
 * Controla el redimensionamiento del sidebar de administración arrastrando su borde derecho
 * @param {HTMLElement} sidebar - Elemento sidebar
 * @param {HTMLElement} resizer - Elemento resizer drag handle
 */
function setupSidebarResize(sidebar, resizer) {
    let isResizing = false;
    
    // Cargar ancho preferido de localStorage si existe, si no, usar 220px por defecto
    const savedWidth = localStorage.getItem('adminSidebarWidth');
    if (savedWidth) {
        sidebar.style.width = savedWidth + 'px';
    } else {
        sidebar.style.width = '220px';
    }
    
    resizer.addEventListener('mousedown', (e) => {
        isResizing = true;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none'; // Evitar selección de textos
        
        // Quitar transiciones temporales durante el drag
        sidebar.classList.add('resizing');
    });
    
    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        
        const sidebarRect = sidebar.getBoundingClientRect();
        let newWidth = e.clientX - sidebarRect.left;
        
        // Límites razonables para una buena UX (mínimo 220px, máximo 450px)
        if (newWidth < 220) newWidth = 220;
        if (newWidth > 450) newWidth = 450;
        
        sidebar.style.width = newWidth + 'px';
    });
    
    document.addEventListener('mouseup', () => {
        if (isResizing) {
            isResizing = false;
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
            sidebar.classList.remove('resizing');
            
            // Guardar el ancho preferido en LocalStorage
            localStorage.setItem('adminSidebarWidth', sidebar.offsetWidth);
        }
    });
}

// Función global para reintentar la carga de datos del administrador
window.retryLoadingData = function() {
    console.log('🔄 Reintentando cargar portal de administrador...');
    loadAllData();
};

// Función para alternar el sidebar colapsable en móvil
window.toggleMobileSidebar = function() {
    const wrapper = document.querySelector('.admin-layout-wrapper');
    if (wrapper) {
        wrapper.classList.toggle('sidebar-open');
    }
};

/* ==========================================================================
   ENTERPRISE UX EXTENSIONS: HUB TABS, DRAWER & COMMAND PALETTE (CTRL+K)
   ========================================================================== */

// --- 1. HUB TABS MANAGEMENT ---
const HUB_CONFIGS = {
    asignaciones: {
        sections: [
            'lista-asignaciones',
            'lista-soportes-asignados',
            'lista-proyectos-asignados',
            'taskAssignments',
            'asignaciones-recientes',
            'crear-asignacion',
            'asignar-proyectos'
        ],
        tabs: [
            { id: 'lista-asignaciones', label: 'Todas las Asignaciones', icon: 'fa-solid fa-list-check' },
            { id: 'lista-soportes-asignados', label: 'Soportes Asignados', icon: 'fa-solid fa-headset' },
            { id: 'lista-proyectos-asignados', label: 'Proyectos Asignados', icon: 'fa-solid fa-folder-open' },
            { id: 'taskAssignments', label: 'Tareas', icon: 'fa-solid fa-tasks' },
            { id: 'asignaciones-recientes', label: 'Recientes', icon: 'fa-solid fa-clock-rotate-left' },
            { id: 'crear-asignacion', label: '+ Asignar Soporte', icon: 'fa-solid fa-plus' },
            { id: 'asignar-proyectos', label: '+ Asignar Proyecto', icon: 'fa-solid fa-plus' }
        ]
    },
    reportes: {
        sections: [
            'timesheets-semanales',
            'permisos-timesheet',
            'reportes-pendientes',
            'reportes-validados',
            'reportes-aprobados',
            'generar-reporte',
            'historial-reportes'
        ],
        tabs: [
            { id: 'timesheets-semanales', label: 'Timesheets Semanales', icon: 'fa-solid fa-table-columns' },
            { id: 'permisos-timesheet', label: 'Seguimiento y Prórrogas', icon: 'fa-solid fa-key' },
            { id: 'reportes-aprobados', label: 'Reportes Aprobados', icon: 'fa-solid fa-circle-check' },
            { id: 'generar-reporte', label: 'Sistema de Reportes', icon: 'fa-solid fa-file-excel' },
            { id: 'historial-reportes', label: 'Historial', icon: 'fa-solid fa-history' }
        ]
    },
    catalogos: {
        sections: [
            'consultores',
            'empresas',
            'proyectos',
            'soportes',
            'modulos',
            'tarifario',
            'machotes',
            'tickets-abiertos'
        ],
        tabs: [
            { id: 'consultores', label: 'Consultores', icon: 'fa-solid fa-users' },
            { id: 'empresas', label: 'Empresas', icon: 'fa-solid fa-building' },
            { id: 'proyectos', label: 'Proyectos', icon: 'fa-solid fa-folder-open' },
            { id: 'soportes', label: 'Soportes', icon: 'fa-solid fa-headset' },
            { id: 'modulos', label: 'Módulos', icon: 'fa-solid fa-puzzle-piece' },
            { id: 'tarifario', label: 'Tarifario', icon: 'fa-solid fa-dollar-sign' },
            { id: 'machotes', label: 'Machotes y Plantillas', icon: 'fa-solid fa-file-contract' },
            { id: 'tickets-abiertos', label: 'Tickets Abiertos', icon: 'fa-solid fa-ticket' }
        ]
    }
};

function initHubTabs() {
    const isPM = typeof isOperationalAdminUser === 'function' && isOperationalAdminUser();
    Object.keys(HUB_CONFIGS).forEach(hubKey => {
        const config = HUB_CONFIGS[hubKey];
        const allowedTabs = isPM
            ? config.tabs.filter(tab => OPERATIONAL_ADMIN_ALLOWED_SECTIONS.includes(tab.id))
            : config.tabs.filter(tab => !tab.pmOnly);

        config.sections.forEach(sectionId => {
            if (isPM && !OPERATIONAL_ADMIN_ALLOWED_SECTIONS.includes(sectionId)) return;
            if (!isPM && sectionId === 'reportes-validados') return;
            const sectionEl = document.getElementById(`${sectionId}-section`);
            if (!sectionEl) return;
            
            // Si ya existe el contenedor de tabs, no duplicar
            if (sectionEl.querySelector('.hub-tabs-container')) return;
            
            const tabsNav = document.createElement('div');
            tabsNav.className = 'hub-tabs-container';
            
            allowedTabs.forEach(tab => {
                const tabBtn = document.createElement('button');
                tabBtn.type = 'button';
                tabBtn.className = `hub-tab-btn ${tab.id === sectionId ? 'active' : ''}`;
                tabBtn.setAttribute('data-tab-id', tab.id);
                tabBtn.innerHTML = `<span>${tab.label}</span>`;
                tabBtn.onclick = () => {
                    if (typeof showSection === 'function') {
                        showSection(tab.id);
                    }
                };
                tabsNav.appendChild(tabBtn);
            });
            
            // Insertar arriba del header de la sección
            const header = sectionEl.querySelector('.section-header');
            if (header) {
                sectionEl.insertBefore(tabsNav, header);
            } else {
                sectionEl.insertBefore(tabsNav, sectionEl.firstChild);
            }
        });
    });

    if (isPM && typeof updatePMValidatedTabBadge === 'function') {
        updatePMValidatedTabBadge();
    }
    if (typeof refreshAdminPermRequestsBadge === 'function') {
        refreshAdminPermRequestsBadge();
    }
}

// --- 2. SLIDE-OVER DETAIL DRAWER ---
function openSlideDrawer(title, contentHtml, footerHtml = null) {
    const overlay = document.getElementById('slideDrawerOverlay');
    const drawer = document.getElementById('sideDetailDrawer');
    const titleEl = document.getElementById('drawerTitle');
    const bodyEl = document.getElementById('drawerBody');
    const footerEl = document.getElementById('drawerFooter');
    
    if (!drawer) return;
    
    if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-circle-info"></i> ${title}`;
    if (bodyEl) bodyEl.innerHTML = contentHtml;
    
    if (footerEl) {
        if (footerHtml) {
            footerEl.innerHTML = footerHtml;
        } else {
            footerEl.innerHTML = `<button type="button" class="btn btn-secondary" onclick="closeSlideDrawer()">Cerrar</button>`;
        }
    }
    
    if (overlay) overlay.classList.add('active');
    drawer.classList.add('active');
}

function closeSlideDrawer() {
    const overlay = document.getElementById('slideDrawerOverlay');
    const drawer = document.getElementById('sideDetailDrawer');
    if (overlay) overlay.classList.remove('active');
    if (drawer) drawer.classList.remove('active');
}

window.openSlideDrawer = openSlideDrawer;
window.closeSlideDrawer = closeSlideDrawer;

// --- 3. QUICK COMMAND PALETTE (CTRL+K) ---
const SEARCH_NAV_ITEMS = [
    { title: 'Panel General', section: 'panel-general', category: 'Navegación', icon: 'fa-solid fa-gauge-high' },
    { title: 'Consultores', section: 'consultores', category: 'Catálogos', icon: 'fa-solid fa-users' },
    { title: 'Empresas', section: 'empresas', category: 'Catálogos', icon: 'fa-solid fa-building' },
    { title: 'Proyectos', section: 'proyectos', category: 'Catálogos', icon: 'fa-solid fa-folder-open' },
    { title: 'Soportes', section: 'soportes', category: 'Catálogos', icon: 'fa-solid fa-headset' },
    { title: 'Módulos', section: 'modulos', category: 'Catálogos', icon: 'fa-solid fa-puzzle-piece' },
    { title: 'Tarifario', section: 'tarifario', category: 'Catálogos', icon: 'fa-solid fa-dollar-sign' },
    { title: 'Todas las Asignaciones', section: 'lista-asignaciones', category: 'Asignaciones', icon: 'fa-solid fa-list-check' },
    { title: 'Crear Asignación de Soporte', section: 'crear-asignacion', category: 'Asignaciones', icon: 'fa-solid fa-plus' },
    { title: 'Crear Asignación de Proyecto', section: 'asignar-proyectos', category: 'Asignaciones', icon: 'fa-solid fa-plus' },
    { title: 'Asignaciones de Tareas', section: 'taskAssignments', category: 'Asignaciones', icon: 'fa-solid fa-tasks' },
    { title: 'Timesheets Semanales', section: 'timesheets-semanales', category: 'Reportes', icon: 'fa-solid fa-table-columns' },
    { title: 'Seguimiento y Prórrogas (Extemporáneo / Fin de Semana)', section: 'permisos-timesheet', category: 'Reportes', icon: 'fa-solid fa-key' },
    { title: 'Reportes Aprobados', section: 'reportes-aprobados', category: 'Reportes', icon: 'fa-solid fa-circle-check' },
    { title: 'Sistema de Reportes (Excel)', section: 'generar-reporte', category: 'Reportes', icon: 'fa-solid fa-file-excel' },
    { title: 'Historial de Reportes', section: 'historial-reportes', category: 'Reportes', icon: 'fa-solid fa-history' },
    { title: 'Calendario', section: 'calendario', category: 'Herramientas', icon: 'fa-solid fa-calendar-days' }
];

function openCommandPalette() {
    const overlay = document.getElementById('commandPaletteOverlay');
    const input = document.getElementById('commandPaletteInput');
    if (!overlay) return;
    
    overlay.classList.add('active');
    if (input) {
        input.value = '';
        input.focus();
        handleCommandPaletteSearch('');
    }
}

function closeCommandPalette() {
    const overlay = document.getElementById('commandPaletteOverlay');
    if (overlay) overlay.classList.remove('active');
}

function handleCommandPaletteOverlayClick(e) {
    if (e.target.id === 'commandPaletteOverlay') {
        closeCommandPalette();
    }
}

function handleCommandPaletteSearch(query) {
    const container = document.getElementById('commandPaletteResults');
    if (!container) return;
    
    const q = (query || '').toLowerCase().trim();
    const isPM = typeof isOperationalAdminUser === 'function' && isOperationalAdminUser();
    
    const filtered = SEARCH_NAV_ITEMS.filter(item => {
        if (isPM && !OPERATIONAL_ADMIN_ALLOWED_SECTIONS.includes(item.section)) return false;
        return !q || item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
    
    if (filtered.length === 0) {
        container.innerHTML = `
            <div style="padding: 24px; text-align: center; color: var(--gray-500); font-size: 0.85rem;">
                <i class="fa-solid fa-magnifying-glass" style="font-size: 1.5rem; margin-bottom: 8px; display: block; opacity: 0.5;"></i>
                No se encontraron resultados para "${query}"
            </div>
        `;
        return;
    }
    
    // Agrupar por categoría
    const grouped = {};
    filtered.forEach(item => {
        if (!grouped[item.category]) grouped[item.category] = [];
        grouped[item.category].push(item);
    });
    
    let html = '';
    Object.keys(grouped).forEach(category => {
        html += `<div class="command-palette-group-title">${category}</div>`;
        grouped[category].forEach(item => {
            html += `
                <div class="command-palette-item" onclick="triggerCommandPaletteNav('${item.section}')">
                    <div class="command-palette-item-left">
                        <i class="${item.icon}"></i>
                        <span>${item.title}</span>
                    </div>
                    <span class="command-palette-item-sub">${category}</span>
                </div>
            `;
        });
    });
    
    container.innerHTML = html;
}

function triggerCommandPaletteNav(sectionId) {
    closeCommandPalette();
    if (typeof showSection === 'function') {
        showSection(sectionId);
    }
}

window.openCommandPalette = openCommandPalette;
window.closeCommandPalette = closeCommandPalette;
window.handleCommandPaletteOverlayClick = handleCommandPaletteOverlayClick;
window.handleCommandPaletteSearch = handleCommandPaletteSearch;
window.triggerCommandPaletteNav = triggerCommandPaletteNav;

// --- 4. GLOBAL SHORTCUTS (CTRL+K, ESC) ---
document.addEventListener('keydown', (e) => {
    // Ctrl + K o Cmd + K
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const overlay = document.getElementById('commandPaletteOverlay');
        if (overlay && overlay.classList.contains('active')) {
            closeCommandPalette();
        } else {
            openCommandPalette();
        }
    }
    
    // ESC para cerrar modales/drawers
    if (e.key === 'Escape') {
        closeCommandPalette();
        closeSlideDrawer();
    }
});

// Inicializar Hub Tabs al cargar
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initHubTabs, 300);
});

// ==========================================
// FASE 3: GESTIÓN DE MACHOTES Y EXPEDIENTES DE PROYECTOS
// ==========================================

let activeMachotesList = [];
let pendingMachoteUploadId = null;
let currentActiveExpProjectId = null;

async function renderMachotesSection() {
    console.log('📑 Cargando catálogo de machotes y plantillas...');
    const container = document.getElementById('machotesGrid');
    if (!container) return;

    container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #64748b;">
            <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.8rem; color:#0284c7;"></i>
            <p style="margin-top: 10px;">Cargando plantillas oficiales...</p>
        </div>
    `;

    try {
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        if (!token || (window.AuthSys && window.AuthSys.isTokenExpired(token))) {
            if (window.AuthSys) {
                window.AuthSys.handleSessionExpired('Tu sesión ha caducado. Redirigiendo al inicio de sesión...');
                return;
            }
        }

        const apiUrl = window.getArvicApiUrl ? window.getArvicApiUrl('/api/expedientes/machotes') : '/api/expedientes/machotes';
        const res = await fetch(apiUrl, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();

        if (res.status === 401 || (res.status === 403 && json && json.message && json.message.toLowerCase().includes('token'))) {
            if (window.AuthSys) {
                window.AuthSys.handleSessionExpired('Tu sesión ha expirado por seguridad. Redirigiendo...');
                return;
            }
        }

        if (!json.success || !json.data) {
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #ef4444;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem;"></i>
                    <p>Error al cargar catálogo de machotes: ${json.message || 'Error de conexión'}</p>
                </div>
            `;
            return;
        }

        activeMachotesList = json.data;

        if (activeMachotesList.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #64748b;">
                    <i class="fa-solid fa-folder-open" style="font-size: 2rem;"></i>
                    <p>No hay plantillas registradas en el catálogo.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = activeMachotesList.map(m => {
            const isDraft = m.isDraft;
            const statusBadge = isDraft 
                ? `<span class="machote-status-pill draft"><i class="fa-solid fa-pen-ruler"></i> Plantilla Borrador Base</span>`
                : `<span class="machote-status-pill official"><i class="fa-solid fa-circle-check"></i> Documento Oficial Cargado</span>`;

            const icon = (m.category || '').includes('Consultor') ? 'fa-user-tie' :
                         (m.category || '').includes('Cliente') ? 'fa-building' :
                         (m.category || '').includes('Proyecto') ? 'fa-diagram-project' : 'fa-shield-halved';

            return `
                <div class="machote-card">
                    <div>
                        <div class="machote-card-top">
                            <div class="machote-icon-badge">
                                <i class="fa-solid ${icon}"></i>
                            </div>
                            <div class="machote-meta">
                                <span class="machote-category-pill">${m.category || 'General'}</span>
                                <h4 class="machote-title">${m.title}</h4>
                            </div>
                        </div>
                        <p class="machote-desc">${m.description || 'Plantilla legal de formalización institucional.'}</p>
                        <div class="machote-badges">
                            ${statusBadge}
                            <span style="font-size:0.75rem; color:#94a3b8;"><i class="fa-regular fa-file"></i> ${m.fileName}</span>
                        </div>
                    </div>
                    <div class="machote-actions" style="display: flex; gap: 6px; flex-wrap: wrap;">
                        <button type="button" class="btn-machote-download" style="background:#dc2626; border-color:#dc2626;" onclick="downloadMachoteFile('${m.id}', 'pdf')" title="Ver o Descargar formato oficial en PDF">
                            <i class="fa-solid fa-file-pdf"></i> PDF
                        </button>
                        <button type="button" class="btn-machote-download" onclick="downloadMachoteFile('${m.id}', 'doc')" title="Descargar borrador editable en Word (.doc)">
                            <i class="fa-solid fa-file-word"></i> Word
                        </button>
                        <button type="button" class="btn-machote-upload" onclick="triggerMachoteUpload('${m.id}')" title="Subir archivo oficial para sustituir borrador">
                            <i class="fa-solid fa-cloud-arrow-up"></i> Sustituir
                        </button>
                        ${!isDraft ? `
                            <button type="button" class="btn-machote-upload" style="background:#f1f5f9; color:#475569; border-color:#cbd5e1;" onclick="resetMachoteToBase('${m.id}')" title="Restaurar plantilla borrador base original (.doc)">
                                <i class="fa-solid fa-rotate-left"></i> Restaurar Base
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

    } catch (err) {
        console.error('Error renderizando machotes:', err);
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #ef4444;">
                <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem;"></i>
                <p>Error inesperado al cargar machotes.</p>
            </div>
        `;
    }
}

async function resetMachoteToBase(machoteId) {
    const confirmed = await window.ArvicDialog.confirm({
        title: 'Restablecer Plantilla Base',
        message: '¿Deseas restablecer esta plantilla a su versión borrador base (.doc) original?\n\nEl archivo personalizado actual será sustituido.',
        confirmText: 'Sí, restablecer',
        cancelText: 'Cancelar',
        variant: 'warning',
        icon: 'fa-rotate-left'
    });
    if (!confirmed) return;
    try {
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        const url = window.getArvicApiUrl ? window.getArvicApiUrl(`/api/expedientes/machotes/${machoteId}/reset`) : `/api/expedientes/machotes/${machoteId}/reset`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) {
            if (window.NotificationUtils) window.NotificationUtils.success('Plantilla restablecida a su versión base original.');
            else await window.ArvicDialog.alert({ title: 'Plantilla restablecida', message: 'La plantilla fue restablecida a su versión base original.', variant: 'success' });
            loadMachotesGrid();
        } else {
            if (window.NotificationUtils) window.NotificationUtils.error(json.message || 'No se pudo restablecer la plantilla.');
            else await window.ArvicDialog.alert({ title: 'Error', message: json.message || 'No se pudo restablecer la plantilla.', variant: 'danger' });
        }
    } catch (e) {
        console.error('Error restableciendo machote:', e);
        if (window.NotificationUtils) window.NotificationUtils.error('Error al restablecer la plantilla.');
    }
}

function downloadMachoteFile(machoteId, format = 'pdf') {
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    const baseUrl = window.getArvicApiUrl ? window.getArvicApiUrl(`/api/expedientes/machotes/${machoteId}/download`) : `/api/expedientes/machotes/${machoteId}/download`;
    window.open(`${baseUrl}?format=${format}&token=${encodeURIComponent(token || '')}`, '_blank');
}

function triggerMachoteUpload(machoteId) {
    pendingMachoteUploadId = machoteId;
    const input = document.getElementById('machoteFileInput');
    if (input) {
        input.value = '';
        input.click();
    }
}

async function handleMachoteFileSelected(event) {
    const file = event.target.files?.[0];
    if (!file || !pendingMachoteUploadId) return;

    const machoteId = pendingMachoteUploadId;
    console.log(`Cargando archivo para machote ${machoteId}: ${file.name} (${file.size} bytes)`);

    try {
        const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const res = reader.result;
                const b64 = res.split(',')[1] || res;
                resolve(b64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });

        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        const uploadUrl = window.getArvicApiUrl ? window.getArvicApiUrl(`/api/expedientes/machotes/${machoteId}/upload`) : `/api/expedientes/machotes/${machoteId}/upload`;
        const uploadRes = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                fileName: file.name,
                fileData: base64,
                fileSize: file.size,
                mimeType: file.type || 'application/pdf',
                notes: `Actualizado por el Administrador el ${new Date().toLocaleDateString()}`
            })
        });

        const json = await uploadRes.json();
        if (json.success) {
            if (window.ArvicToast) {
                window.ArvicToast.success('Plantilla Actualizada', 'El archivo definitivo se guardó exitosamente y sustituye al borrador base.');
            } else {
                alert('✅ Plantilla actualizada exitosamente');
            }
            await renderMachotesSection();
        } else {
            throw new Error(json.message || 'Error al actualizar plantilla');
        }
    } catch (err) {
        console.error('Error al subir archivo de machote:', err);
        if (window.ArvicToast) {
            window.ArvicToast.error('Error de Subida', err.message);
        } else {
            alert('❌ Error: ' + err.message);
        }
    } finally {
        pendingMachoteUploadId = null;
    }
}

// ----------------------------------------------------
// ----------------------------------------------------
// EXPEDIENTE POR PROYECTO Y SOPORTE (ADMIN)
// ----------------------------------------------------

let currentActiveExpType = 'proyecto'; // 'proyecto' | 'soporte'
let currentActiveExpId = null;

async function openProjectExpediente(projectId, projectName) {
    currentActiveExpType = 'proyecto';
    currentActiveExpId = projectId;
    currentActiveExpProjectId = projectId; // Retrocompatibilidad
    await openExpedienteModalCommon('proyecto', projectId, projectName);
}

async function openSupportExpediente(supportId, supportName) {
    currentActiveExpType = 'soporte';
    currentActiveExpId = supportId;
    currentActiveExpProjectId = supportId; // Retrocompatibilidad
    await openExpedienteModalCommon('soporte', supportId, supportName);
}

async function openExpedienteModalCommon(type, entityId, entityName) {
    console.log('📂 Abriendo modal de expediente:', { type, entityId, entityName });
    const modal = document.getElementById('projectExpedienteModal');
    if (!modal) {
        console.error('❌ Elemento #projectExpedienteModal no encontrado en el DOM');
        alert('Error: No se encontró el modal de expediente en la página.');
        return;
    }

    // Mostrar de inmediato con propiedades forzadas para garantizar visibilidad total
    modal.style.setProperty('display', 'flex', 'important');
    modal.style.setProperty('position', 'fixed', 'important');
    modal.style.setProperty('top', '0px', 'important');
    modal.style.setProperty('left', '0px', 'important');
    modal.style.setProperty('width', '100vw', 'important');
    modal.style.setProperty('height', '100vh', 'important');
    modal.style.setProperty('z-index', '99999', 'important');
    modal.style.setProperty('align-items', 'center', 'important');
    modal.style.setProperty('justify-content', 'center', 'important');
    console.log('✅ Modal de expediente desplegado en pantalla');

    if (!entityName) {
        if (type === 'soporte') {
            entityName = window.currentData?.supports?.[entityId]?.name || entityId;
        } else {
            entityName = window.currentData?.projects?.[entityId]?.name || entityId;
        }
    }

    const titleEl = document.getElementById('projectExpModalTitle');
    const idEl = document.getElementById('projectExpModalId');
    const nameEl = document.getElementById('projectExpModalName');
    const statusEl = document.getElementById('projectExpModalStatus');

    const isProj = type === 'proyecto';
    if (titleEl) titleEl.textContent = isProj ? `Expediente del Proyecto: ${entityName}` : `Expediente de Soporte: ${entityName}`;
    if (idEl) idEl.textContent = isProj ? `ID DE PROYECTO: ${entityId}` : `ID DE SOPORTE: ${entityId}`;
    if (nameEl) nameEl.textContent = entityName;
    if (statusEl) statusEl.textContent = isProj ? '● Proyecto Activo' : '● Bolsa de Soporte Activa';

    const attachTitleEl = document.getElementById('projDocAttachTitle');
    if (attachTitleEl) {
        attachTitleEl.textContent = isProj ? 'Adjuntar Contrato o Anexo al Proyecto' : 'Adjuntar Contrato o Anexo al Soporte';
    }
    const docTypeSelect = document.getElementById('projDocType');
    if (docTypeSelect) {
        docTypeSelect.value = isProj ? 'contrato_proyecto' : 'contrato_soporte';
    }

    // Resetear formulario de adjuntos
    const docTitle = document.getElementById('projDocTitle');
    const docFile = document.getElementById('projDocFile');
    const docValid = document.getElementById('projDocValidUntil');
    if (docTitle) docTitle.value = '';
    if (docFile) docFile.value = '';
    if (docValid) docValid.value = '';

    try {
        await Promise.all([
            loadExpedienteDocs(type, entityId),
            loadExpedienteConsultoresSignatures(type, entityId)
        ]);
    } catch (err) {
        console.error('Error cargando datos del expediente:', err);
    }
}

function closeProjectExpedienteModal() {
    currentActiveExpProjectId = null;
    currentActiveExpId = null;
    const modal = document.getElementById('projectExpedienteModal');
    if (modal) {
        modal.style.setProperty('display', 'none', 'important');
    }
}

function downloadExpedienteSowCliente(format = 'pdf') {
    const type = currentActiveExpType || 'proyecto';
    const id = currentActiveExpId || currentActiveExpProjectId;
    if (!id) return;
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    const url = window.getArvicApiUrl
        ? window.getArvicApiUrl(`/api/expedientes/${type}/${id}/generar-contrato?tipo=cliente&format=${format}&token=${token}`)
        : `/api/expedientes/${type}/${id}/generar-contrato?tipo=cliente&format=${format}&token=${token}`;
    window.open(url, '_blank');
}

function downloadProjectSowCliente(projectId, format = 'pdf') {
    const id = projectId || currentActiveExpId || currentActiveExpProjectId;
    const type = currentActiveExpType || 'proyecto';
    if (!id) return;
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    const url = window.getArvicApiUrl
        ? window.getArvicApiUrl(`/api/expedientes/${type}/${id}/generar-contrato?tipo=cliente&format=${format}&token=${token}`)
        : `/api/expedientes/${type}/${id}/generar-contrato?tipo=cliente&format=${format}&token=${token}`;
    window.open(url, '_blank');
}

function downloadExpedienteConvenioConsultor(type, entityId, consultorId, format = 'pdf') {
    if (!entityId || !consultorId) return;
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    const url = window.getArvicApiUrl
        ? window.getArvicApiUrl(`/api/expedientes/${type}/${entityId}/generar-contrato?tipo=consultor&consultorId=${consultorId}&format=${format}&token=${token}`)
        : `/api/expedientes/${type}/${entityId}/generar-contrato?tipo=consultor&consultorId=${consultorId}&format=${format}&token=${token}`;
    window.open(url, '_blank');
}

function downloadProjectConvenioConsultor(projectId, consultorId, format = 'pdf') {
    downloadExpedienteConvenioConsultor(currentActiveExpType || 'proyecto', projectId, consultorId, format);
}

async function loadExpedienteConsultoresSignatures(type, entityId) {
    const container = document.getElementById('projectConsultoresSignaturesContainer');
    const badge = document.getElementById('projectSignaturesSummaryBadge');
    if (!container) return;

    try {
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        const url = window.getArvicApiUrl
            ? window.getArvicApiUrl(`/api/expedientes/${type}/${entityId}/firmas`)
            : `/api/expedientes/${type}/${entityId}/firmas`;

        const res = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();

        if (!json.success || !json.data) {
            container.innerHTML = `<p style="padding:10px; color:#ef4444; font-size:0.8rem;">No se pudo consultar el estado de firmas.</p>`;
            return;
        }

        const consultores = json.data.consultores || [];
        const clientContract = json.data.clientContract;
        const total = consultores.length;
        const firmados = consultores.filter(c => c.hasSigned).length;
        const aprobados = consultores.filter(c => c.signatureStatus === 'aprobado').length;

        if (badge) {
            if (aprobados === total && total > 0) {
                badge.textContent = `${aprobados}/${total} convenios aprobados`;
                badge.style.background = '#dcfce7';
                badge.style.color = '#15803d';
            } else {
                badge.textContent = `${firmados}/${total} firmados (${aprobados} aprobados)`;
                badge.style.background = firmados > 0 ? '#e0f2fe' : '#fef3c7';
                badge.style.color = firmados > 0 ? '#0369a1' : '#b45309';
            }
        }

        // Renderizar banner de SOW Cliente si existe estado
        let clientSowBanner = '';
        if (clientContract && clientContract.hasSigned) {
            const isApproved = clientContract.signatureStatus === 'aprobado';
            clientSowBanner = `
                <div style="background: ${isApproved ? '#f0fdf4' : '#f0f9ff'}; border: 1px solid ${isApproved ? '#86efac' : '#bae6fd'}; border-radius: 6px; padding: 8px 12px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem;">
                    <div>
                        <strong style="color: #0f172a;"><i class="fa-solid fa-file-contract"></i> SOW Cliente Firmado:</strong>
                        <span style="color: #475569; margin-left: 6px;">${clientContract.fileName || 'SOW_Firmado.pdf'}</span>
                        <span style="margin-left: 8px; display: inline-block; padding: 2px 7px; border-radius: 8px; font-size: 0.72rem; font-weight: 700; background: ${isApproved ? '#dcfce7' : '#e0f2fe'}; color: ${isApproved ? '#15803d' : '#0284c7'};">
                            <i class="fa-solid ${isApproved ? 'fa-stamp' : 'fa-file-signature'}"></i> ${isApproved ? 'Aprobado' : 'Firmado (Validación pendiente)'}
                        </span>
                    </div>
                    <div style="display: flex; gap: 6px;">
                        <button type="button" style="background:#10b981; color:#fff; border:none; padding:3px 8px; border-radius:4px; font-size:0.75rem; cursor:pointer;" onclick="viewExpedienteDoc('${clientContract.docId}', '${clientContract.fileName || 'SOW.pdf'}')">
                            <i class="fa-solid fa-eye"></i> Ver
                        </button>
                        ${!isApproved && clientContract.docId ? `
                            <button type="button" style="background:#15803d; color:#fff; border:none; padding:3px 8px; border-radius:4px; font-size:0.75rem; cursor:pointer; font-weight:600;" onclick="approveExpedienteSignature('${clientContract.docId}', '${type}', '${entityId}')">
                                <i class="fa-solid fa-check"></i> Aprobar SOW
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        if (consultores.length === 0) {
            container.innerHTML = `
                ${clientSowBanner}
                <div style="padding: 12px; text-align: center; color: #64748b; font-size: 0.82rem;">
                    No hay consultores asignados formalmente a esta cuenta todavía.
                </div>
            `;
            return;
        }

        container.innerHTML = `
            ${clientSowBanner}
            <table style="width: 100%; border-collapse: collapse; font-size: 0.8rem;">
                <thead style="background: #f1f5f9; color: #475569; text-align: left;">
                    <tr>
                        <th style="padding: 6px 10px;">Consultor</th>
                        <th style="padding: 6px 10px;">Módulo / Rol</th>
                        <th style="padding: 6px 10px;">Tarifa</th>
                        <th style="padding: 6px 10px;">Estado Firma</th>
                        <th style="padding: 6px 10px; text-align: right;">Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    ${consultores.map(c => {
                        const isApproved = c.signatureStatus === 'aprobado';
                        const isSigned = c.hasSigned || c.signatureStatus === 'firmado';
                        
                        let badgeHtml = '';
                        if (isApproved) {
                            badgeHtml = `<span style="display:inline-block; padding:2px 8px; border-radius:10px; font-size:0.72rem; font-weight:700; background:#dcfce7; color:#15803d;">
                                           <i class="fa-solid fa-stamp"></i> Aprobado
                                         </span>`;
                        } else if (isSigned) {
                            badgeHtml = `<span style="display:inline-block; padding:2px 8px; border-radius:10px; font-size:0.72rem; font-weight:700; background:#e0f2fe; color:#0284c7;">
                                           <i class="fa-solid fa-file-signature"></i> Firmado
                                         </span>`;
                        } else {
                            badgeHtml = `<span style="display:inline-block; padding:2px 8px; border-radius:10px; font-size:0.72rem; font-weight:700; background:#fef3c7; color:#b45309;">
                                           <i class="fa-solid fa-clock"></i> Pendiente
                                         </span>`;
                        }

                        return `
                        <tr style="border-bottom: 1px solid #e2e8f0; background: #ffffff;">
                            <td style="padding: 7px 10px; font-weight: 600; color: #1e293b;">
                                ${c.name}
                                <div style="font-size: 0.72rem; color: #64748b; font-weight: normal;">${c.email}</div>
                            </td>
                            <td style="padding: 7px 10px; color: #334155;">${c.moduleName}</td>
                            <td style="padding: 7px 10px; font-weight: 600; color: #0284c7;">$${c.tarifaConsultor}/hr</td>
                            <td style="padding: 7px 10px;">${badgeHtml}</td>
                            <td style="padding: 7px 10px; text-align: right; white-space: nowrap;">
                                <button type="button" 
                                    style="background: #dc2626; color: #ffffff; border: none; padding: 4px 7px; border-radius: 4px; font-size: 0.74rem; cursor: pointer; font-weight: 600; margin-right: 3px;"
                                    title="Ver o Descargar Convenio en PDF"
                                    onclick="downloadExpedienteConvenioConsultor('${type}', '${entityId}', '${c.consultorId}', 'pdf')">
                                    <i class="fa-solid fa-file-pdf"></i> PDF
                                </button>
                                <button type="button" 
                                    style="background: #e0f2fe; color: #0369a1; border: none; padding: 4px 7px; border-radius: 4px; font-size: 0.74rem; cursor: pointer; font-weight: 600; margin-right: 3px;"
                                    title="Descargar Convenio editable en Word"
                                    onclick="downloadExpedienteConvenioConsultor('${type}', '${entityId}', '${c.consultorId}', 'doc')">
                                    <i class="fa-solid fa-file-word"></i> Word
                                </button>
                                ${c.signedDocId ? `
                                    <button type="button" 
                                        style="background: #10b981; color: #ffffff; border: none; padding: 4px 7px; border-radius: 4px; font-size: 0.74rem; cursor: pointer; font-weight: 600; margin-right: 3px;"
                                        title="Ver documento firmado"
                                        onclick="viewExpedienteDoc('${c.signedDocId}', '${c.signedFileName || 'Convenio_Firmado.pdf'}')">
                                        <i class="fa-solid fa-eye"></i> Ver
                                    </button>
                                ` : ''}
                                ${c.signedDocId && !isApproved ? `
                                    <button type="button" 
                                        style="background: #15803d; color: #ffffff; border: none; padding: 4px 8px; border-radius: 4px; font-size: 0.74rem; cursor: pointer; font-weight: 700;"
                                        title="Aprobar formalmente la firma del consultor"
                                        onclick="approveExpedienteSignature('${c.signedDocId}', '${type}', '${entityId}')">
                                        <i class="fa-solid fa-check"></i> Aprobar
                                    </button>
                                ` : ''}
                            </td>
                        </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        console.error('Error cargando estado de firmas:', error);
        container.innerHTML = `<p style="padding:10px; color:#ef4444; font-size:0.8rem;">Error de conexión.</p>`;
    }
}

async function loadProjectConsultoresSignatures(projectId) {
    await loadExpedienteConsultoresSignatures('proyecto', projectId);
}

async function loadExpedienteDocs(type, entityId) {
    const container = document.getElementById('projectExpDocsListContainer');
    if (!container) return;

    container.innerHTML = `
        <div style="text-align:center; padding: 24px; color:#64748b;">
            <i class="fa-solid fa-spinner fa-spin" style="font-size:1.5rem; color:#0284c7;"></i>
            <p style="margin-top:8px;">Consultando contratos y anexos...</p>
        </div>
    `;

    try {
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        const docsUrl = window.getArvicApiUrl 
            ? window.getArvicApiUrl(`/api/expedientes/${type}/${entityId}`) 
            : `/api/expedientes/${type}/${entityId}`;
            
        const res = await fetch(docsUrl, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();

        if (!json.success || !json.data) {
            container.innerHTML = `<p style="color:#ef4444; padding:10px;">Error al cargar documentos: ${json.message}</p>`;
            return;
        }

        const docs = json.data;
        if (docs.length === 0) {
            container.innerHTML = `
                <div style="background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px; padding:24px; text-align:center; color:#64748b;">
                    <i class="fa-solid fa-folder-open" style="font-size:1.8rem; margin-bottom:8px; color:#94a3b8;"></i>
                    <p style="margin:0; font-weight:500;">No hay contratos o documentos adjuntos aún.</p>
                    <small>Utilice el formulario superior para adjuntar el contrato, anexo SOW o especificación técnica.</small>
                </div>
            `;
            return;
        }

        const typeLabels = {
            'contrato_proyecto': 'Contrato de Proyecto',
            'contrato_soporte': 'Contrato de Soporte',
            'anexo_sow': 'Anexo SOW',
            'sow_soporte': 'SOW Soporte',
            'especificacion_tecnica': 'Especificación Técnica',
            'nda': 'Acuerdo de Confidencialidad (NDA)',
            'acta_entrega': 'Acta de Entrega',
            'otro': 'Documento Legal'
        };

        container.innerHTML = `
            <table class="crud-table" style="font-size:0.85rem;">
                <thead>
                    <tr>
                        <th>Tipo / Título</th>
                        <th>Archivo</th>
                        <th>Fecha de Carga</th>
                        <th>Vigencia</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    ${docs.map(d => {
                        const typeLabel = typeLabels[d.documentType] || d.documentType;
                        const dateStr = d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString() : '—';
                        const validStr = d.validUntil ? new Date(d.validUntil).toLocaleDateString() : '<span style="color:#94a3b8;">Permanente</span>';
                        const isApproved = d.signatureStatus === 'aprobado' || d.status === 'vigente';

                        return `
                            <tr>
                                <td>
                                    <div style="font-weight:600; color:#0f172a;">${d.documentTitle || d.fileName}</div>
                                    <span class="custom-badge" style="background:#f1f5f9; color:#475569; font-size:0.7rem; border:1px solid #cbd5e1; padding:1px 6px;">${typeLabel}</span>
                                </td>
                                <td>
                                    <span style="font-family:monospace; color:#0284c7; font-size:0.8rem;"><i class="fa-regular fa-file"></i> ${d.fileName}</span>
                                </td>
                                <td>${dateStr}</td>
                                <td>${validStr}</td>
                                <td>
                                    ${d.signatureStatus ? `
                                        <span class="crud-status-badge ${d.signatureStatus === 'aprobado' ? 'active' : d.signatureStatus === 'firmado' ? '' : 'inactive'}" style="${d.signatureStatus === 'firmado' ? 'background:#e0f2fe; color:#0284c7;' : ''}">
                                            ${d.signatureStatus === 'aprobado' ? '● Aprobado' : d.signatureStatus === 'firmado' ? '● Firmado' : '● Pendiente'}
                                        </span>
                                    ` : `
                                        <span class="crud-status-badge ${d.status === 'vigente' ? 'active' : 'inactive'}">
                                            ● ${d.status || 'Vigente'}
                                        </span>
                                    `}
                                </td>
                                <td>
                                    <div class="crud-actions">
                                        <a href="${(window.getArvicApiUrl ? window.getArvicApiUrl(`/api/expedientes/doc/${d.docId}/download`) : `/api/expedientes/doc/${d.docId}/download`)}?token=${encodeURIComponent(token || '')}" target="_blank" class="crud-action-btn" style="background:#e0f2fe; color:#0369a1;" title="Descargar o Ver Documento">
                                            <i class="fa-solid fa-download"></i>
                                        </a>
                                        ${d.signatureStatus === 'firmado' ? `
                                            <button type="button" class="crud-action-btn" style="background:#15803d; color:#fff;" onclick="approveExpedienteSignature('${d.docId}', '${type}', '${entityId}')" title="Aprobar Firma">
                                                <i class="fa-solid fa-check"></i>
                                            </button>
                                        ` : ''}
                                        <button type="button" class="crud-action-btn delete" onclick="deleteExpedienteDoc('${d.docId}', '${type}', '${entityId}')" title="Eliminar del expediente">
                                            <i class="fa-solid fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;

    } catch (err) {
        console.error('Error cargando documentos:', err);
        container.innerHTML = `<p style="color:#ef4444; padding:10px;">Error de red al consultar documentos.</p>`;
    }
}

async function loadProjectExpedienteDocs(projectId) {
    await loadExpedienteDocs('proyecto', projectId);
}

async function approveExpedienteSignature(docId, type, entityId) {
    if (!docId) return;

    try {
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        const url = window.getArvicApiUrl
            ? window.getArvicApiUrl(`/api/expedientes/doc/${docId}/approve-signature`)
            : `/api/expedientes/doc/${docId}/approve-signature`;

        const res = await fetch(url, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        const json = await res.json();

        if (json.success) {
            if (window.ArvicToast) {
                window.ArvicToast.success('Firma Aprobada', 'El contrato y su firma han sido validados y aprobados formalmente.');
            } else {
                alert('Firma aprobada con éxito.');
            }
            const activeType = type || currentActiveExpType || 'proyecto';
            const activeId = entityId || currentActiveExpId || currentActiveExpProjectId;
            await Promise.all([
                loadExpedienteConsultoresSignatures(activeType, activeId),
                loadExpedienteDocs(activeType, activeId)
            ]);
        } else {
            alert('Error: ' + (json.message || 'No se pudo aprobar la firma'));
        }
    } catch (err) {
        console.error('Error al aprobar firma:', err);
        alert('Error de red al aprobar firma');
    }
}

async function submitExpedienteDocUpload() {
    const type = currentActiveExpType || 'proyecto';
    const id = currentActiveExpId || currentActiveExpProjectId;
    if (!id) return;

    const typeEl = document.getElementById('projDocType');
    const titleEl = document.getElementById('projDocTitle');
    const fileEl = document.getElementById('projDocFile');
    const validEl = document.getElementById('projDocValidUntil');

    const file = fileEl?.files?.[0];
    if (!file) {
        alert('Seleccione un archivo (PDF, Word o Imagen) para adjuntar.');
        return;
    }

    const docType = typeEl?.value || (type === 'soporte' ? 'contrato_soporte' : 'contrato_proyecto');
    const docTitle = titleEl?.value.trim() || file.name;
    const validUntil = validEl?.value || null;

    try {
        const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve((reader.result || '').split(',')[1] || reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });

        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        const uploadUrl = window.getArvicApiUrl 
            ? window.getArvicApiUrl(`/api/expedientes/${type}/upload`) 
            : `/api/expedientes/${type}/upload`;
            
        const payload = {
            documentType: docType,
            documentTitle: docTitle,
            fileName: file.name,
            fileData: base64,
            fileSize: file.size,
            mimeType: file.type || 'application/pdf',
            validUntil
        };

        if (type === 'soporte') {
            payload.supportId = id;
        } else {
            payload.projectId = id;
        }

        const res = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        const json = await res.json();
        if (json.success) {
            if (window.ArvicToast) {
                window.ArvicToast.success('Documento Adjuntado', 'El contrato o anexo se vinculó correctamente al expediente.');
            }
            if (titleEl) titleEl.value = '';
            if (fileEl) fileEl.value = '';
            if (validEl) validEl.value = '';

            await loadExpedienteDocs(type, id);
        } else {
            throw new Error(json.message || 'Error al adjuntar documento');
        }
    } catch (err) {
        console.error('Error al subir documento:', err);
        alert('Error: ' + err.message);
    }
}

async function submitProjectDocUpload() {
    await submitExpedienteDocUpload();
}

async function deleteExpedienteDoc(docId, type, entityId) {
    const confirmed = await window.ArvicDialog.confirm({
        title: 'Eliminar Documento del Expediente',
        message: '¿Estás seguro de eliminar este documento del expediente?\n\nEsta acción no se puede deshacer.',
        confirmText: 'Sí, eliminar',
        cancelText: 'Cancelar',
        variant: 'danger',
        icon: 'fa-file-circle-xmark'
    });
    if (!confirmed) {
        return;
    }

    try {
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        const deleteDocUrl = window.getArvicApiUrl ? window.getArvicApiUrl(`/api/expedientes/doc/${docId}`) : `/api/expedientes/doc/${docId}`;
        const res = await fetch(deleteDocUrl, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) {
            if (window.ArvicToast) {
                window.ArvicToast.success('Eliminado', 'Documento eliminado del expediente.');
            }
            const activeType = type || currentActiveExpType || 'proyecto';
            const activeId = entityId || currentActiveExpId || currentActiveExpProjectId;
            if (activeId) {
                await loadExpedienteDocs(activeType, activeId);
            }
        } else {
            alert('Error: ' + json.message);
        }
    } catch (err) {
        console.error('Error al eliminar documento:', err);
        alert('Error al eliminar documento');
    }
}

async function deleteProjectDoc(docId) {
    await deleteExpedienteDoc(docId, currentActiveExpType, currentActiveExpId);
}

// Exponer en window para eventos inline
window.openProjectExpediente = openProjectExpediente;
window.openSupportExpediente = openSupportExpediente;
window.closeProjectExpedienteModal = closeProjectExpedienteModal;
window.downloadExpedienteSowCliente = downloadExpedienteSowCliente;
window.downloadProjectSowCliente = downloadProjectSowCliente;
window.downloadExpedienteConvenioConsultor = downloadExpedienteConvenioConsultor;
window.downloadProjectConvenioConsultor = downloadProjectConvenioConsultor;
window.approveExpedienteSignature = approveExpedienteSignature;
window.submitExpedienteDocUpload = submitExpedienteDocUpload;
window.submitProjectDocUpload = submitProjectDocUpload;
window.deleteExpedienteDoc = deleteExpedienteDoc;
window.deleteProjectDoc = deleteProjectDoc;
window.renderMachotesSection = renderMachotesSection;
window.downloadMachoteFile = downloadMachoteFile;
window.triggerMachoteUpload = triggerMachoteUpload;
window.handleMachoteFileSelected = handleMachoteFileSelected;

// ==========================================
// GESTOR DE TICKETS PENDIENTES (IMPORTACIÓN EXCEL Y ACUMULADO DE HORAS)
// ==========================================

let adminPendingTicketsCache = [];

async function openAdminPendingTicketsModal() {
    let modal = document.getElementById('adminPendingTicketsModal');
    if (modal) modal.remove();

    const isDark = document.body.classList.contains('dark-mode') || document.documentElement.getAttribute('data-theme') === 'dark';
    const bgCard = isDark ? '#111827' : '#ffffff';
    const textCol = isDark ? '#f8fafc' : '#0f172a';
    const subBg = isDark ? '#1e293b' : '#f8fafc';
    const borderCol = isDark ? '#334155' : '#e2e8f0';

    const companies = Object.values(window.PortalDB?.cache?.companies || {});
    const companyOptions = companies
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
        .map(c => `<option value="${escapeAdminHtml(c.companyId)}">${escapeAdminHtml(c.name)}</option>`)
        .join('');

    modal = document.createElement('div');
    modal.id = 'adminPendingTicketsModal';
    modal.className = 'modal';
    modal.style.cssText = 'display:flex; position:fixed; inset:0; background:rgba(15,23,42,0.72); backdrop-filter:blur(4px); z-index:99995; justify-content:center; align-items:center; padding:18px; box-sizing:border-box;';
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    modal.innerHTML = `
        <div style="background:${bgCard}; color:${textCol}; border-radius:16px; width:100%; max-width:980px; max-height:90vh; display:flex; flex-direction:column; overflow:hidden; border:1px solid ${borderCol}; box-shadow:0 25px 60px rgba(0,0,0,0.35);" onclick="event.stopPropagation()">
            <div style="background:#0f172a; color:#ffffff; padding:18px 22px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
                <div>
                    <h3 style="margin:0; font-size:1.12rem; color:#ffffff; display:flex; align-items:center; gap:8px;">
                        <i class="fa-solid fa-ticket" style="color:#38bdf8;"></i> Catálogo de Tickets Pendientes
                    </h3>
                    <p style="margin:4px 0 0; font-size:0.82rem; color:#cbd5e1;">
                        Importa tickets desde Excel (.xlsx / .csv) para que los consultores los seleccionen en su hoja de tiempo y se acumulen las horas por ticket.
                    </p>
                </div>
                <button type="button" onclick="document.getElementById('adminPendingTicketsModal')?.remove()" style="background:rgba(255,255,255,0.12); border:none; color:#ffffff; width:34px; height:34px; border-radius:8px; font-size:1.35rem; cursor:pointer;">&times;</button>
            </div>

            <div style="padding:16px 22px; background:${subBg}; border-bottom:1px solid ${borderCol}; display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between;">
                <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
                    <input type="file" id="adminTicketsExcelInput" accept=".xlsx,.csv" style="display:none;" onchange="handleAdminTicketsExcelUpload(this)">
                    <button type="button" class="btn btn-primary" style="background:#0f766e; border-color:#0f766e; font-size:0.84rem; padding:8px 14px;" onclick="document.getElementById('adminTicketsExcelInput')?.click()">
                        <i class="fa-solid fa-file-import"></i> Importar Excel (.xlsx / .csv)
                    </button>
                    <button type="button" class="btn btn-secondary" style="font-size:0.84rem; padding:8px 14px;" onclick="downloadAdminTicketsTemplate()">
                        <i class="fa-solid fa-download"></i> Descargar Plantilla Excel
                    </button>
                    <button type="button" class="btn btn-secondary" style="font-size:0.84rem; padding:8px 14px;" onclick="toggleAdminNewTicketForm()">
                        <i class="fa-solid fa-plus"></i> Nuevo Ticket Manual
                    </button>
                </div>
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                    <input type="text" id="adminTicketsSearch" placeholder="Buscar ticket, empresa..." oninput="renderAdminPendingTicketsTable()" style="padding:7px 11px; border:1px solid ${borderCol}; border-radius:8px; font-size:0.84rem; min-width:190px; background:${bgCard}; color:${textCol};">
                    <select id="adminTicketsStatusFilter" onchange="loadAdminPendingTickets()" style="padding:7px 10px; border:1px solid ${borderCol}; border-radius:8px; font-size:0.84rem; background:${bgCard}; color:${textCol};">
                        <option value="active">Activos (Pendiente / En Proceso)</option>
                        <option value="all">Todos</option>
                        <option value="Pendiente">Solo Pendientes</option>
                        <option value="En Proceso">Solo En Proceso</option>
                        <option value="Cerrado">Solo Cerrados</option>
                    </select>
                </div>
            </div>

            <div id="adminNewTicketFormWrap" style="display:none; padding:14px 22px; background:${isDark ? '#0f172a' : '#f0f9ff'}; border-bottom:1px solid ${borderCol};">
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; align-items:end;">
                    <div>
                        <label style="font-size:0.76rem; font-weight:700; display:block; margin-bottom:4px;">Nº Ticket *</label>
                        <input type="text" id="newTicketCodeInput" placeholder="Ej. INC-2026-005" style="width:100%; padding:7px 10px; border:1px solid ${borderCol}; border-radius:6px; font-size:0.84rem; background:${bgCard}; color:${textCol};">
                    </div>
                    <div>
                        <label style="font-size:0.76rem; font-weight:700; display:block; margin-bottom:4px;">Descripción / Asunto</label>
                        <input type="text" id="newTicketTitleInput" placeholder="Descripción breve..." style="width:100%; padding:7px 10px; border:1px solid ${borderCol}; border-radius:6px; font-size:0.84rem; background:${bgCard}; color:${textCol};">
                    </div>
                    <div>
                        <label style="font-size:0.76rem; font-weight:700; display:block; margin-bottom:4px;">Empresa (opcional)</label>
                        <select id="newTicketCompanySelect" style="width:100%; padding:7px 10px; border:1px solid ${borderCol}; border-radius:6px; font-size:0.84rem; background:${bgCard}; color:${textCol};">
                            <option value="">General / Todas</option>
                            ${companyOptions}
                        </select>
                    </div>
                    <div>
                        <label style="font-size:0.76rem; font-weight:700; display:block; margin-bottom:4px;">Soporte / Proyecto</label>
                        <input type="text" id="newTicketServiceInput" placeholder="Ej. Soporte DOAL" style="width:100%; padding:7px 10px; border:1px solid ${borderCol}; border-radius:6px; font-size:0.84rem; background:${bgCard}; color:${textCol};">
                    </div>
                    <div style="display:flex; gap:6px;">
                        <button type="button" class="btn btn-primary" style="font-size:0.82rem; padding:7px 14px;" onclick="submitAdminNewTicket()">
                            <i class="fa-solid fa-check"></i> Guardar
                        </button>
                        <button type="button" class="btn btn-secondary" style="font-size:0.82rem; padding:7px 10px;" onclick="toggleAdminNewTicketForm(false)">
                            Cancelar
                        </button>
                    </div>
                </div>
            </div>

            <div style="padding:16px 22px; overflow-y:auto; flex:1;">
                <div id="adminTicketsImportStatus" style="display:none; margin-bottom:12px; padding:10px 14px; border-radius:8px; font-size:0.84rem;"></div>
                <div style="overflow-x:auto;">
                    <table class="crud-table" style="width:100%; border-collapse:collapse;">
                        <thead>
                            <tr>
                                <th>Ticket</th>
                                <th>Descripción</th>
                                <th>Empresa / Servicio</th>
                                <th>Horas Acum.</th>
                                <th>Estado</th>
                                <th style="text-align:center;">Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="adminPendingTicketsBody">
                            <tr><td colspan="6" style="text-align:center; padding:26px; color:#64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Cargando tickets...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    await loadAdminPendingTickets();
}

function toggleAdminNewTicketForm(forceState = null) {
    const wrap = document.getElementById('adminNewTicketFormWrap');
    if (!wrap) return;
    const show = forceState !== null ? Boolean(forceState) : (wrap.style.display === 'none');
    wrap.style.display = show ? 'block' : 'none';
    if (show) {
        const input = document.getElementById('newTicketCodeInput');
        if (input) input.focus();
    }
}

function downloadAdminTicketsTemplate() {
    const url = window.PortalDB?.getPendingTicketsTemplateUrl?.();
    if (!url) return;
    window.open(url, '_blank');
}

async function loadAdminPendingTickets() {
    const tbody = document.getElementById('adminPendingTicketsBody');
    const statusFilter = document.getElementById('adminTicketsStatusFilter')?.value || 'active';
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:24px; color:#64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Cargando tickets...</td></tr>';
    }
    const res = await window.PortalDB.getPendingTickets({ status: statusFilter });
    if (res && res.success) {
        adminPendingTicketsCache = Array.isArray(res.data) ? res.data : [];
        renderAdminPendingTicketsTable();
    } else if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:#ef4444;">Error cargando tickets: ${escapeAdminHtml(res?.message || 'Error')}</td></tr>`;
    }
}

function renderAdminPendingTicketsTable() {
    const tbody = document.getElementById('adminPendingTicketsBody');
    if (!tbody) return;
    const q = String(document.getElementById('adminTicketsSearch')?.value || '').trim().toLowerCase();

    const filtered = adminPendingTicketsCache.filter(t => {
        if (!q) return true;
        return (
            String(t.ticketCode || '').toLowerCase().includes(q) ||
            String(t.title || '').toLowerCase().includes(q) ||
            String(t.companyName || '').toLowerCase().includes(q) ||
            String(t.serviceName || '').toLowerCase().includes(q) ||
            String(t.assignedUserName || '').toLowerCase().includes(q)
        );
    });

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:28px; color:#94a3b8;">No hay tickets registrados con este filtro. Importa un Excel o crea un ticket manualmente.</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(t => {
        const hrs = Number(t.accumulatedHours || 0);
        const acts = Number(t.activitiesCount || 0);
        const safeCodeAttr = escapeAdminHtml(String(t.ticketCode || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
        const hrsBadge = hrs > 0
            ? `<button type="button" onclick="openTicketBreakdownModal('${safeCodeAttr}')" style="background:#dbeafe; color:#1d4ed8; border:1px solid #bfdbfe; font-weight:700; padding:3px 9px; border-radius:999px; font-size:0.8rem; cursor:pointer;" title="Clic para ver desglose (${acts} actividad${acts === 1 ? '' : 'es'})"><i class="fa-solid fa-chart-pie" style="font-size:0.72rem;"></i> ${hrs.toFixed(1)} hrs (${acts})</button>`
            : `<button type="button" onclick="openTicketBreakdownModal('${safeCodeAttr}')" style="background:transparent; border:1px dashed #cbd5e1; color:#94a3b8; padding:2px 8px; border-radius:999px; font-size:0.78rem; cursor:pointer;" title="Ver desglose">0.0 hrs</button>`;

        return `
            <tr>
                <td>
                    <code style="background:#e0f2fe; color:#0369a1; padding:3px 8px; border-radius:6px; font-weight:700; font-size:0.84rem;">${escapeAdminHtml(t.ticketCode)}</code>
                </td>
                <td style="max-width:260px; font-size:0.85rem;">${escapeAdminHtml(t.title || '—')}</td>
                <td style="font-size:0.82rem;">
                    <div style="font-weight:600;">${escapeAdminHtml(t.companyName || 'General')}</div>
                    ${t.serviceName ? `<div style="color:#64748b; font-size:0.78rem;">${escapeAdminHtml(t.serviceName)}</div>` : ''}
                </td>
                <td>${hrsBadge}</td>
                <td>
                    <select onchange="updateAdminPendingTicketStatus('${escapeAdminHtml(t.ticketId)}', this.value)" style="padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1; font-size:0.8rem; font-weight:600;">
                        <option value="Pendiente" ${t.status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                        <option value="En Proceso" ${t.status === 'En Proceso' ? 'selected' : ''}>En Proceso</option>
                        <option value="Cerrado" ${t.status === 'Cerrado' ? 'selected' : ''}>Cerrado</option>
                    </select>
                </td>
                <td style="text-align:center;">
                    <button type="button" onclick="deleteAdminPendingTicket('${escapeAdminHtml(t.ticketId)}', '${escapeAdminHtml(t.ticketCode)}')" style="background:none; border:none; color:#ef4444; cursor:pointer; padding:4px 8px; font-size:0.95rem;" title="Eliminar ticket">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function handleAdminTicketsExcelUpload(input, targetContext = 'modal') {
    const file = input?.files?.[0];
    if (!file) return;
    const statusBox = document.getElementById(targetContext === 'page' ? 'pageTicketsImportStatus' : 'adminTicketsImportStatus');
    if (statusBox) {
        statusBox.style.display = 'block';
        statusBox.style.background = '#eff6ff';
        statusBox.style.color = '#1e40af';
        statusBox.style.border = '1px solid #bfdbfe';
        statusBox.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Procesando <strong>${escapeAdminHtml(file.name)}</strong>...`;
    }

    try {
        const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado'));
            reader.readAsDataURL(file);
        });

        const importDefaults = {};
        if (targetContext === 'page') {
            const defComp = document.getElementById('pageImportTicketCompany')?.value || '';
            const defSvc = document.getElementById('pageImportTicketServiceSelect')?.value || '';
            if (defComp) importDefaults.defaultCompanyId = defComp;
            if (defSvc.startsWith('sup:')) importDefaults.defaultSupportId = defSvc.slice(4);
            else if (defSvc.startsWith('prj:')) importDefaults.defaultProjectId = defSvc.slice(4);
        }

        const res = await window.PortalDB.importPendingTicketsExcel(base64, file.name, importDefaults);
        if (res && res.success) {
            if (statusBox) {
                statusBox.style.background = '#f0fdf4';
                statusBox.style.color = '#166534';
                statusBox.style.border = '1px solid #bbf7d0';
                statusBox.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${escapeAdminHtml(res.message)}`;
            }
            if (window.NotificationUtils) window.NotificationUtils.success(res.message);
            if (targetContext === 'page') {
                await loadPagePendingTickets();
            } else {
                await loadAdminPendingTickets();
            }
        } else {
            const errMsg = res?.message || 'Error al importar el archivo Excel';
            if (statusBox) {
                statusBox.style.background = '#fef2f2';
                statusBox.style.color = '#991b1b';
                statusBox.style.border = '1px solid #fecaca';
                statusBox.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${escapeAdminHtml(errMsg)}`;
            }
            if (window.NotificationUtils) window.NotificationUtils.error(errMsg);
        }
    } catch (err) {
        if (statusBox) {
            statusBox.style.background = '#fef2f2';
            statusBox.style.color = '#991b1b';
            statusBox.style.border = '1px solid #fecaca';
            statusBox.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${escapeAdminHtml(err.message || 'Error leyendo archivo')}`;
        }
    } finally {
        if (input) input.value = '';
    }
}

async function submitAdminNewTicket() {
    const code = document.getElementById('newTicketCodeInput')?.value?.trim();
    const title = document.getElementById('newTicketTitleInput')?.value?.trim() || '';
    const compSelect = document.getElementById('newTicketCompanySelect');
    const companyId = compSelect?.value || null;
    const companyName = companyId ? (compSelect.options[compSelect.selectedIndex]?.text || '') : '';
    const serviceName = document.getElementById('newTicketServiceInput')?.value?.trim() || '';

    if (!code) {
        if (window.NotificationUtils) window.NotificationUtils.warning('Ingresa el número o folio del ticket.');
        return;
    }

    const res = await window.PortalDB.createPendingTicket({
        ticketCode: code,
        title,
        companyId,
        companyName,
        serviceName,
        status: 'Pendiente'
    });

    if (res && res.success) {
        if (window.NotificationUtils) window.NotificationUtils.success(`Ticket ${code} agregado al catálogo`);
        document.getElementById('newTicketCodeInput').value = '';
        document.getElementById('newTicketTitleInput').value = '';
        document.getElementById('newTicketServiceInput').value = '';
        toggleAdminNewTicketForm(false);
        await loadAdminPendingTickets();
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'No se pudo crear el ticket');
    }
}

async function updateAdminPendingTicketStatus(ticketId, newStatus) {
    const res = await window.PortalDB.updatePendingTicket(ticketId, { status: newStatus });
    if (res && res.success) {
        if (window.NotificationUtils) window.NotificationUtils.success(`Estado actualizado a ${newStatus}`, 2000);
        await loadAdminPendingTickets();
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'Error actualizando ticket');
    }
}

async function deleteAdminPendingTicket(ticketId, ticketCode) {
    const confirmed = await window.ArvicDialog.confirm({
        title: 'Eliminar Ticket del Catálogo',
        message: `¿Deseas eliminar el ticket "${ticketCode}" del catálogo de tickets abiertos?\n\nLas horas ya capturadas en reportes previos permanecerán intactas.`,
        confirmText: 'Sí, eliminar',
        cancelText: 'Cancelar',
        variant: 'danger',
        icon: 'fa-ticket'
    });
    if (!confirmed) return;
    const res = await window.PortalDB.deletePendingTicket(ticketId);
    if (res && res.success) {
        if (window.NotificationUtils) window.NotificationUtils.info('Ticket eliminado');
        await loadAdminPendingTickets();
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'Error eliminando ticket');
    }
}

window.openAdminPendingTicketsModal = openAdminPendingTicketsModal;
window.toggleAdminNewTicketForm = toggleAdminNewTicketForm;
window.downloadAdminTicketsTemplate = downloadAdminTicketsTemplate;
window.loadAdminPendingTickets = loadAdminPendingTickets;
window.renderAdminPendingTicketsTable = renderAdminPendingTicketsTable;
window.handleAdminTicketsExcelUpload = handleAdminTicketsExcelUpload;
window.submitAdminNewTicket = submitAdminNewTicket;
window.updateAdminPendingTicketStatus = updateAdminPendingTicketStatus;
window.deleteAdminPendingTicket = deleteAdminPendingTicket;

// --- Sección completa de página: Catálogos > Tickets Abiertos ---
async function renderTicketsAbiertosSection() {
    populatePageTicketDropdowns();
    await loadPagePendingTickets();
}

function populatePageTicketDropdowns() {
    const compSelect = document.getElementById('pageNewTicketCompany');
    const importCompSelect = document.getElementById('pageImportTicketCompany');
    const consSelect = document.getElementById('pageNewTicketConsultor');

    const isPM = typeof isOperationalAdminUser === 'function' && isOperationalAdminUser();
    const pmAllowedCompanies = isPM && typeof getOperationalAdminCompanyIds === 'function'
        ? getOperationalAdminCompanyIds()
        : null;
    const activePMCompany = isPM && typeof getPMActiveCompanyFilter === 'function'
        ? getPMActiveCompanyFilter()
        : '';

    const companies = Object.values(currentData?.companies || window.PortalDB?.cache?.companies || {})
        .filter(c => !pmAllowedCompanies || pmAllowedCompanies.includes(c.companyId))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));

    const defaultSelectComp = activePMCompany || (isPM && companies.length === 1 ? companies[0].companyId : '');

    if (compSelect) {
        const prevVal = compSelect.value || defaultSelectComp;
        compSelect.innerHTML = '<option value="">General / Todas las empresas</option>' +
            companies.map(c => `<option value="${escapeAdminHtml(c.companyId)}">${escapeAdminHtml(c.name)}</option>`).join('');
        if (prevVal && companies.some(c => c.companyId === prevVal)) compSelect.value = prevVal;
    }
    if (importCompSelect) {
        const prevVal = importCompSelect.value || defaultSelectComp;
        importCompSelect.innerHTML = '<option value="">General / Detectar del archivo</option>' +
            companies.map(c => `<option value="${escapeAdminHtml(c.companyId)}">${escapeAdminHtml(c.name)}</option>`).join('');
        if (prevVal && companies.some(c => c.companyId === prevVal)) importCompSelect.value = prevVal;
    }

    const users = Object.values(currentData?.users || window.PortalDB?.cache?.users || {})
        .filter(u => u && u.role === 'consultor' && u.isActive !== false)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    if (consSelect) {
        const prevVal = consSelect.value;
        consSelect.innerHTML = '<option value="">Cualquier consultor</option>' +
            users.map(u => `<option value="${escapeAdminHtml(u.userId)}">${escapeAdminHtml(u.name)}</option>`).join('');
        if (prevVal) consSelect.value = prevVal;
    }

    updatePageTicketServicesByCompany();
    updatePageImportServicesByCompany();
}

function updatePageImportServicesByCompany() {
    const companyId = document.getElementById('pageImportTicketCompany')?.value || '';
    const svcSelect = document.getElementById('pageImportTicketServiceSelect');
    if (!svcSelect) return;

    const supports = Object.values(currentData?.supports || window.PortalDB?.cache?.supports || {})
        .filter(s => !companyId || s.companyId === companyId);
    const projects = Object.values(currentData?.projects || window.PortalDB?.cache?.projects || {})
        .filter(p => !companyId || p.companyId === companyId);

    let opts = '<option value="">Detectar del archivo / General</option>';
    if (supports.length > 0) {
        opts += '<optgroup label="Soportes">' +
            supports.map(s => `<option value="sup:${escapeAdminHtml(s.supportId)}">${escapeAdminHtml(s.name)}</option>`).join('') +
            '</optgroup>';
    }
    if (projects.length > 0) {
        opts += '<optgroup label="Proyectos">' +
            projects.map(p => `<option value="prj:${escapeAdminHtml(p.projectId)}">${escapeAdminHtml(p.name)}</option>`).join('') +
            '</optgroup>';
    }
    svcSelect.innerHTML = opts;
}

function togglePageExcelImportForm(forceState = null) {
    const wrap = document.getElementById('pageExcelImportFormWrap');
    const manualWrap = document.getElementById('pageNewTicketFormWrap');
    if (!wrap) return;
    const show = forceState !== null ? Boolean(forceState) : (wrap.style.display === 'none');
    wrap.style.display = show ? 'block' : 'none';
    if (show) {
        if (manualWrap) manualWrap.style.display = 'none';
        populatePageTicketDropdowns();
    }
}

function updatePageTicketServicesByCompany() {
    const companyId = document.getElementById('pageNewTicketCompany')?.value || '';
    const svcSelect = document.getElementById('pageNewTicketServiceSelect');
    if (!svcSelect) return;

    const supports = Object.values(currentData?.supports || window.PortalDB?.cache?.supports || {})
        .filter(s => !companyId || s.companyId === companyId);
    const projects = Object.values(currentData?.projects || window.PortalDB?.cache?.projects || {})
        .filter(p => !companyId || p.companyId === companyId);

    let opts = '<option value="">General / Sin especificar</option>';
    if (supports.length > 0) {
        opts += '<optgroup label="Soportes">' +
            supports.map(s => `<option value="sup:${escapeAdminHtml(s.supportId)}">${escapeAdminHtml(s.name)}</option>`).join('') +
            '</optgroup>';
    }
    if (projects.length > 0) {
        opts += '<optgroup label="Proyectos">' +
            projects.map(p => `<option value="prj:${escapeAdminHtml(p.projectId)}">${escapeAdminHtml(p.name)}</option>`).join('') +
            '</optgroup>';
    }
    svcSelect.innerHTML = opts;
}

function togglePageNewTicketForm(forceState = null) {
    const wrap = document.getElementById('pageNewTicketFormWrap');
    if (!wrap) return;
    const show = forceState !== null ? Boolean(forceState) : (wrap.style.display === 'none');
    wrap.style.display = show ? 'block' : 'none';
    if (show) {
        populatePageTicketDropdowns();
        const codeInput = document.getElementById('pageNewTicketCode');
        if (codeInput) codeInput.focus();
    }
}

async function submitPageNewTicket() {
    const code = document.getElementById('pageNewTicketCode')?.value?.trim();
    const title = document.getElementById('pageNewTicketTitle')?.value?.trim() || '';
    const compSelect = document.getElementById('pageNewTicketCompany');
    const companyId = compSelect?.value || null;
    const companyName = companyId ? (compSelect.options[compSelect.selectedIndex]?.text || '') : '';

    const svcSelect = document.getElementById('pageNewTicketServiceSelect');
    const svcVal = svcSelect?.value || '';
    let supportId = null;
    let projectId = null;
    let serviceName = '';
    if (svcVal.startsWith('sup:')) {
        supportId = svcVal.slice(4);
        serviceName = svcSelect.options[svcSelect.selectedIndex]?.text || '';
    } else if (svcVal.startsWith('prj:')) {
        projectId = svcVal.slice(4);
        serviceName = svcSelect.options[svcSelect.selectedIndex]?.text || '';
    }

    const consSelect = document.getElementById('pageNewTicketConsultor');
    const assignedUserId = consSelect?.value || null;
    const assignedUserName = assignedUserId ? (consSelect.options[consSelect.selectedIndex]?.text || '') : '';
    const priority = document.getElementById('pageNewTicketPriority')?.value || 'Media';

    if (!code) {
        if (window.NotificationUtils) window.NotificationUtils.warning('Ingresa el número o folio del ticket.');
        return;
    }

    const res = await window.PortalDB.createPendingTicket({
        ticketCode: code,
        title,
        companyId,
        companyName,
        supportId,
        projectId,
        serviceName,
        assignedUserId,
        assignedUserName,
        priority,
        status: 'Pendiente'
    });

    if (res && res.success) {
        if (window.NotificationUtils) window.NotificationUtils.success(`Ticket ${code} creado correctamente`);
        document.getElementById('pageNewTicketCode').value = '';
        document.getElementById('pageNewTicketTitle').value = '';
        togglePageNewTicketForm(false);
        await loadPagePendingTickets();
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'No se pudo crear el ticket');
    }
}

async function loadPagePendingTickets() {
    const tbody = document.getElementById('pagePendingTicketsBody');
    const statusFilter = document.getElementById('pageTicketsStatusFilter')?.value || 'active';
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:26px; color:#64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Cargando tickets abiertos...</td></tr>';
    }
    const res = await window.PortalDB.getPendingTickets({ status: statusFilter });
    if (res && res.success) {
        adminPendingTicketsCache = Array.isArray(res.data) ? res.data : [];
        renderPagePendingTicketsTable();
    } else if (tbody) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:26px; color:#ef4444;">Error cargando tickets: ${escapeAdminHtml(res?.message || 'Error')}</td></tr>`;
    }
}

function renderPagePendingTicketsTable() {
    const tbody = document.getElementById('pagePendingTicketsBody');
    const countBadge = document.getElementById('pageTicketsCountBadge');
    if (!tbody) return;
    const q = String(document.getElementById('pageTicketsSearch')?.value || '').trim().toLowerCase();

    const filtered = adminPendingTicketsCache.filter(t => {
        if (!q) return true;
        return (
            String(t.ticketCode || '').toLowerCase().includes(q) ||
            String(t.title || '').toLowerCase().includes(q) ||
            String(t.description || '').toLowerCase().includes(q) ||
            String(t.companyName || '').toLowerCase().includes(q) ||
            String(t.serviceName || '').toLowerCase().includes(q) ||
            String(t.assignedUserName || '').toLowerCase().includes(q)
        );
    });

    const selectAllEl = document.getElementById('pageTicketsSelectAll');
    if (selectAllEl) selectAllEl.checked = false;

    if (countBadge) {
        countBadge.textContent = `${filtered.length} ticket${filtered.length === 1 ? '' : 's'}`;
    }

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:32px; color:#94a3b8;">No hay tickets registrados. Haz clic en <strong>Cargar Excel</strong> o en <strong>Crear Ticket Manual</strong> para agregarlos.</td></tr>';
        updatePageTicketsBulkBar();
        return;
    }

    tbody.innerHTML = filtered.map(t => {
        const hrs = Number(t.accumulatedHours || 0);
        const acts = Number(t.activitiesCount || 0);
        const consCount = Number(t.consultantsCount || 0);
        const safeCodeAttr = escapeAdminHtml(String(t.ticketCode || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
        const hrsBadge = hrs > 0
            ? `<button type="button" onclick="openTicketBreakdownModal('${safeCodeAttr}')" style="background:#dbeafe; color:#1d4ed8; border:1px solid #bfdbfe; font-weight:700; padding:4px 10px; border-radius:999px; font-size:0.79rem; cursor:pointer; display:inline-flex; align-items:center; gap:5px; transition:all 0.15s;" title="Clic para ver desglose (${acts} actividad${acts === 1 ? '' : 'es'}${consCount > 0 ? ', ' + consCount + ' consultor' + (consCount === 1 ? '' : 'es') : ''})">
                <i class="fa-solid fa-chart-pie" style="font-size:0.72rem;"></i> ${hrs.toFixed(1)} hrs (${acts})
               </button>`
            : `<button type="button" onclick="openTicketBreakdownModal('${safeCodeAttr}')" style="background:transparent; border:1px dashed #cbd5e1; color:#94a3b8; padding:3px 9px; border-radius:999px; font-size:0.78rem; cursor:pointer;" title="Ver desglose del ticket">0.0 hrs</button>`;

        const prioColor = t.priority === 'Alta'
            ? 'background:#fee2e2; color:#b91c1c;'
            : t.priority === 'Baja'
                ? 'background:#f1f5f9; color:#475569;'
                : 'background:#fef3c7; color:#b45309;';

        const descSnippet = (t.description && t.description.trim() && t.description.trim().toLowerCase() !== String(t.title || '').trim().toLowerCase())
            ? `<div style="color:#64748b; font-size:0.76rem; margin-top:3px; line-height:1.35;" title="${escapeAdminHtml(t.description)}">${escapeAdminHtml(t.description.length > 130 ? t.description.slice(0, 127) + '...' : t.description)}</div>`
            : '';

        return `
            <tr>
                <td style="text-align:center;">
                    <input type="checkbox" class="page-ticket-row-chk" value="${escapeAdminHtml(t.ticketId)}" onchange="updatePageTicketsBulkBar()">
                </td>
                <td>
                    <code style="background:#e0f2fe; color:#0369a1; padding:3px 8px; border-radius:6px; font-weight:700; font-size:0.84rem;">${escapeAdminHtml(t.ticketCode)}</code>
                    ${t.isOverdue ? '<div style="margin-top:3px;"><span style="background:#fee2e2; color:#b91c1c; font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:999px;">Atrasado</span></div>' : ''}
                </td>
                <td style="max-width:300px; font-size:0.85rem;">
                    <div style="font-weight:500;">${escapeAdminHtml(t.title || '—')}</div>
                    ${descSnippet}
                    ${t.helpTopic ? `<div style="color:#0369a1; font-size:0.74rem; margin-top:2px;"><i class="fa-solid fa-tag"></i> ${escapeAdminHtml(t.helpTopic)}</div>` : ''}
                </td>
                <td style="font-size:0.83rem;">
                    <div style="font-weight:600;">${escapeAdminHtml(t.companyName || 'General')}</div>
                    ${t.serviceName ? `<div style="color:#64748b; font-size:0.78rem;">${escapeAdminHtml(t.serviceName)}</div>` : ''}
                </td>
                <td style="font-size:0.82rem; color:#475569;">${escapeAdminHtml(t.assignedUserName || 'Todos')}</td>
                <td><span style="${prioColor} padding:2px 8px; border-radius:999px; font-size:0.76rem; font-weight:700;">${escapeAdminHtml(t.priority || 'Media')}</span></td>
                <td>${hrsBadge}</td>
                <td>
                    <select onchange="updatePagePendingTicketStatus('${escapeAdminHtml(t.ticketId)}', this.value)" style="padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1; font-size:0.8rem; font-weight:600;">
                        <option value="Pendiente" ${t.status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                        <option value="En Proceso" ${t.status === 'En Proceso' ? 'selected' : ''}>En Proceso</option>
                        <option value="Cerrado" ${t.status === 'Cerrado' ? 'selected' : ''}>Cerrado</option>
                    </select>
                </td>
                <td style="text-align:center; white-space:nowrap;">
                    <button type="button" onclick="openTicketBreakdownModal('${safeCodeAttr}')" style="background:none; border:none; color:#0284c7; cursor:pointer; padding:4px 7px; font-size:0.95rem;" title="Ver desglose de horas por consultor y actividad">
                        <i class="fa-solid fa-list-check"></i>
                    </button>
                    <button type="button" onclick="deletePagePendingTicket('${escapeAdminHtml(t.ticketId)}', '${safeCodeAttr}')" style="background:none; border:none; color:#ef4444; cursor:pointer; padding:4px 7px; font-size:0.95rem;" title="Eliminar ticket">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    updatePageTicketsBulkBar();
}

function toggleAllPageTicketsSelection(checked) {
    document.querySelectorAll('.page-ticket-row-chk').forEach(chk => {
        chk.checked = Boolean(checked);
    });
    updatePageTicketsBulkBar();
}

function updatePageTicketsBulkBar() {
    const chks = Array.from(document.querySelectorAll('.page-ticket-row-chk'));
    const selected = chks.filter(c => c.checked);
    const btn = document.getElementById('pageTicketsBulkDeleteBtn');
    const cnt = document.getElementById('pageTicketsSelectedCount');
    const selectAll = document.getElementById('pageTicketsSelectAll');
    if (cnt) cnt.textContent = String(selected.length);
    if (btn) btn.style.display = selected.length > 0 ? 'inline-flex' : 'none';
    if (selectAll) {
        selectAll.checked = chks.length > 0 && selected.length === chks.length;
    }
}

async function bulkDeleteSelectedPageTickets() {
    const selectedIds = Array.from(document.querySelectorAll('.page-ticket-row-chk:checked'))
        .map(c => c.value)
        .filter(Boolean);
    if (selectedIds.length === 0) return;

    const confirmed = await window.ArvicDialog.confirm({
        title: 'Eliminar Tickets Seleccionados',
        message: `¿Deseas eliminar los ${selectedIds.length} ticket(s) seleccionados del catálogo?\n\nLas horas ya registradas en reportes previos no se borrarán.`,
        confirmText: `Eliminar (${selectedIds.length})`,
        cancelText: 'Cancelar',
        variant: 'danger',
        icon: 'fa-trash-can'
    });
    if (!confirmed) return;

    const res = await window.PortalDB.bulkDeletePendingTickets(selectedIds);
    if (res && res.success) {
        if (window.NotificationUtils) window.NotificationUtils.success(res.message || `${selectedIds.length} ticket(s) eliminados`);
        await loadPagePendingTickets();
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'Error eliminando tickets seleccionados');
    }
}

async function updatePagePendingTicketStatus(ticketId, newStatus) {
    const res = await window.PortalDB.updatePendingTicket(ticketId, { status: newStatus });
    if (res && res.success) {
        if (window.NotificationUtils) window.NotificationUtils.success(`Estado actualizado a ${newStatus}`, 2000);
        await loadPagePendingTickets();
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'Error actualizando ticket');
    }
}

async function deletePagePendingTicket(ticketId, ticketCode) {
    const confirmed = await window.ArvicDialog.confirm({
        title: 'Eliminar Ticket Abierto',
        message: `¿Deseas eliminar el ticket "${ticketCode}" del catálogo de tickets abiertos?\n\nLas horas ya registradas en reportes existentes no se borrarán.`,
        confirmText: 'Sí, eliminar',
        cancelText: 'Cancelar',
        variant: 'danger',
        icon: 'fa-ticket'
    });
    if (!confirmed) return;
    const res = await window.PortalDB.deletePendingTicket(ticketId);
    if (res && res.success) {
        if (window.NotificationUtils) window.NotificationUtils.info('Ticket eliminado');
        await loadPagePendingTickets();
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'Error eliminando ticket');
    }
}

let _activeTicketBreakdownState = null;

async function openTicketBreakdownModal(ticketCode) {
    if (!ticketCode) return;

    let modal = document.getElementById('ticketBreakdownModal');
    if (modal) modal.remove();

    const isDark = document.body.classList.contains('dark-mode') || document.documentElement.getAttribute('data-theme') === 'dark';
    const bgCard = isDark ? '#111827' : '#ffffff';
    const subBg = isDark ? '#1e293b' : '#f8fafc';
    const textCol = isDark ? '#f8fafc' : '#0f172a';
    const mutedCol = isDark ? '#94a3b8' : '#64748b';
    const borderCol = isDark ? '#334155' : '#e2e8f0';

    modal = document.createElement('div');
    modal.id = 'ticketBreakdownModal';
    modal.style.cssText = 'position:fixed; inset:0; z-index:9950; background:rgba(15,23,42,0.68); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; padding:18px; box-sizing:border-box;';

    const closeModalFn = () => {
        document.removeEventListener('keydown', onEscKey);
        modal.remove();
        _activeTicketBreakdownState = null;
    };
    const onEscKey = (e) => {
        if (e.key === 'Escape') closeModalFn();
    };
    document.addEventListener('keydown', onEscKey);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModalFn();
    });

    modal.innerHTML = `
        <div style="background:${bgCard}; color:${textCol}; border:1px solid ${borderCol}; border-radius:16px; width:100%; max-width:980px; max-height:90vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 26px 65px rgba(0,0,0,0.38);" onclick="event.stopPropagation()">
            <div style="background:linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color:#ffffff; padding:18px 22px; display:flex; justify-content:space-between; align-items:flex-start; gap:14px;">
                <div style="min-width:0; flex:1;">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span style="background:rgba(56,189,248,0.2); border:1px solid rgba(56,189,248,0.45); color:#7dd3fc; padding:3px 10px; border-radius:8px; font-family:monospace; font-weight:700; font-size:0.9rem;">
                            <i class="fa-solid fa-ticket"></i> ${escapeAdminHtml(ticketCode)}
                        </span>
                        <span id="tkBrkBadges" style="display:inline-flex; gap:6px; flex-wrap:wrap;"></span>
                    </div>
                    <h3 id="tkBrkTitle" style="margin:8px 0 0; font-size:1.08rem; font-weight:700; color:#ffffff; line-height:1.35;">Desglose de Horas y Actividades</h3>
                    <p id="tkBrkSubtitle" style="margin:4px 0 0; font-size:0.82rem; color:#cbd5e1;"></p>
                </div>
                <button type="button" id="tkBrkCloseTopBtn" style="background:rgba(255,255,255,0.12); border:none; color:#ffffff; width:34px; height:34px; border-radius:8px; font-size:1.3rem; cursor:pointer; flex-shrink:0;" title="Cerrar">&times;</button>
            </div>

            <div id="tkBrkContent" style="padding:20px 22px; overflow-y:auto; flex:1;">
                <div style="text-align:center; padding:42px 20px; color:${mutedCol};">
                    <i class="fa-solid fa-spinner fa-spin" style="font-size:1.7rem; color:#0284c7;"></i>
                    <p style="margin:10px 0 0; font-size:0.9rem;">Consultando desglose de actividades...</p>
                </div>
            </div>

            <div style="padding:14px 22px; background:${subBg}; border-top:1px solid ${borderCol}; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <span id="tkBrkFooterNote" style="font-size:0.78rem; color:${mutedCol};">Los registros rechazados no se suman al acumulado.</span>
                <div style="display:flex; gap:8px; align-items:center;">
                    <button type="button" id="tkBrkExportCsvBtn" style="display:none; background:#0f766e; color:#ffffff; border:none; padding:8px 14px; border-radius:8px; font-size:0.83rem; font-weight:600; cursor:pointer; align-items:center; gap:6px;">
                        <i class="fa-solid fa-file-csv"></i> Exportar Desglose (CSV)
                    </button>
                    <button type="button" id="tkBrkCloseBottomBtn" style="background:${isDark ? '#334155' : '#e2e8f0'}; color:${textCol}; border:none; padding:8px 16px; border-radius:8px; font-size:0.84rem; font-weight:600; cursor:pointer;">
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector('#tkBrkCloseTopBtn')?.addEventListener('click', closeModalFn);
    modal.querySelector('#tkBrkCloseBottomBtn')?.addEventListener('click', closeModalFn);

    const res = await window.PortalDB.getTicketBreakdown(ticketCode);
    const contentEl = document.getElementById('tkBrkContent');
    if (!contentEl) return;

    if (!res || !res.success) {
        contentEl.innerHTML = `
            <div style="text-align:center; padding:36px 20px; color:#ef4444;">
                <i class="fa-solid fa-circle-exclamation" style="font-size:2rem; margin-bottom:10px;"></i>
                <p style="margin:0; font-weight:600;">${escapeAdminHtml(res?.message || 'No se pudo cargar el desglose del ticket.')}</p>
            </div>
        `;
        return;
    }

    const { ticket, summary, byConsultant = [], activities = [] } = res;
    _activeTicketBreakdownState = { ticket, summary, byConsultant, activities, filterUserId: null, isDark };

    const titleEl = document.getElementById('tkBrkTitle');
    const subEl = document.getElementById('tkBrkSubtitle');
    const badgesEl = document.getElementById('tkBrkBadges');
    const exportBtn = document.getElementById('tkBrkExportCsvBtn');

    if (titleEl) {
        titleEl.textContent = ticket.title || `Ticket ${ticket.ticketCode}`;
    }
    if (subEl) {
        const metaParts = [ticket.companyName || 'General'];
        if (ticket.serviceName) metaParts.push(ticket.serviceName);
        if (ticket.description && ticket.description.trim() && ticket.description.trim().toLowerCase() !== String(ticket.title || '').trim().toLowerCase()) {
            subEl.innerHTML = `<div>${escapeAdminHtml(metaParts.join(' · '))}</div><div style="margin-top:4px; color:#94a3b8; font-size:0.8rem;">${escapeAdminHtml(ticket.description)}</div>`;
        } else {
            subEl.textContent = metaParts.join(' · ');
        }
    }
    if (badgesEl) {
        const stBg = ticket.status === 'Cerrado' ? '#dcfce7; color:#15803d;' : (ticket.status === 'En Proceso' ? '#dbeafe; color:#1d4ed8;' : '#fef3c7; color:#b45309;');
        const prBg = ticket.priority === 'Alta' ? '#fee2e2; color:#b91c1c;' : (ticket.priority === 'Baja' ? '#f1f5f9; color:#475569;' : '#fef3c7; color:#b45309;');
        badgesEl.innerHTML = `
            <span style="background:${stBg} padding:2px 9px; border-radius:999px; font-size:0.74rem; font-weight:700;">${escapeAdminHtml(ticket.status || 'Pendiente')}</span>
            <span style="background:${prBg} padding:2px 9px; border-radius:999px; font-size:0.74rem; font-weight:700;">Prioridad ${escapeAdminHtml(ticket.priority || 'Media')}</span>
        `;
    }
    if (exportBtn && activities.length > 0) {
        exportBtn.style.display = 'inline-flex';
        exportBtn.onclick = () => exportTicketBreakdownCsv();
    }

    renderTicketBreakdownBody();
}

function toggleTicketBreakdownConsultantFilter(userId) {
    if (!_activeTicketBreakdownState) return;
    _activeTicketBreakdownState.filterUserId = (_activeTicketBreakdownState.filterUserId === userId) ? null : userId;
    renderTicketBreakdownBody();
}

function renderTicketBreakdownBody() {
    const contentEl = document.getElementById('tkBrkContent');
    if (!contentEl || !_activeTicketBreakdownState) return;

    const { summary, byConsultant, activities, filterUserId, isDark } = _activeTicketBreakdownState;
    const subBg = isDark ? '#1e293b' : '#f8fafc';
    const cardBg = isDark ? '#0f172a' : '#ffffff';
    const textCol = isDark ? '#f8fafc' : '#0f172a';
    const mutedCol = isDark ? '#94a3b8' : '#64748b';
    const borderCol = isDark ? '#334155' : '#e2e8f0';

    const formatDateMx = (d) => {
        if (!d) return '—';
        try {
            const dt = new Date(d);
            if (isNaN(dt.getTime())) return String(d).slice(0, 10);
            return dt.toLocaleDateString('es-MX', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' });
        } catch (_) {
            return String(d).slice(0, 10);
        }
    };

    const statusBadgeHtml = (st) => {
        const styles = {
            'Aprobado': 'background:#dcfce7; color:#15803d;',
            'Validado': 'background:#dbeafe; color:#1d4ed8;',
            'Pendiente': 'background:#fef3c7; color:#b45309;',
            'Resubmitted': 'background:#fef3c7; color:#b45309;',
            'Borrador': 'background:#f1f5f9; color:#475569;'
        };
        const label = st === 'Resubmitted' ? 'Reenviado' : st;
        return `<span style="${styles[st] || 'background:#f1f5f9; color:#475569;'} padding:2px 8px; border-radius:999px; font-size:0.73rem; font-weight:700; white-space:nowrap;">${escapeAdminHtml(label)}</span>`;
    };

    if (activities.length === 0) {
        contentEl.innerHTML = `
            <div style="text-align:center; padding:42px 20px; background:${subBg}; border:1px dashed ${borderCol}; border-radius:12px;">
                <i class="fa-regular fa-clock" style="font-size:2.2rem; color:${mutedCol}; margin-bottom:10px;"></i>
                <h4 style="margin:0 0 6px; font-size:0.98rem; color:${textCol};">Sin horas registradas todavía</h4>
                <p style="margin:0; font-size:0.84rem; color:${mutedCol};">
                    Cuando uno o más consultores seleccionen este ticket en su hoja de tiempo, aquí aparecerá el desglose por consultor, fecha y actividad.
                </p>
            </div>
        `;
        return;
    }

    const reviewHrs = Number(((summary.validatedHours || 0) + (summary.pendingHours || 0)).toFixed(2));
    const filteredActivities = filterUserId
        ? activities.filter(a => a.userId === filterUserId)
        : activities;

    const consultantCardsHtml = byConsultant.map(c => {
        const isSelected = filterUserId === c.userId;
        const safeUid = escapeAdminHtml(String(c.userId || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
        return `
            <button type="button" onclick="toggleTicketBreakdownConsultantFilter('${safeUid}')" style="text-align:left; background:${isSelected ? (isDark ? '#1e3a8a' : '#eff6ff') : cardBg}; border:1.5px solid ${isSelected ? '#2563eb' : borderCol}; border-radius:11px; padding:12px 14px; cursor:pointer; transition:all 0.15s; width:100%; color:${textCol};">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
                    <span style="font-weight:700; font-size:0.86rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                        <i class="fa-solid fa-user-tie" style="color:#0284c7; margin-right:5px;"></i>${escapeAdminHtml(c.userName)}
                    </span>
                    <span style="font-weight:800; font-size:0.88rem; color:#0284c7; white-space:nowrap;">${Number(c.totalHours).toFixed(1)} hrs</span>
                </div>
                <div style="height:6px; background:${isDark ? '#334155' : '#e2e8f0'}; border-radius:999px; overflow:hidden; margin-bottom:6px;">
                    <div style="height:100%; width:${Math.max(4, c.sharePercent)}%; background:linear-gradient(90deg, #0284c7, #2563eb); border-radius:999px;"></div>
                </div>
                <div style="display:flex; justify-content:space-between; font-size:0.74rem; color:${mutedCol};">
                    <span>${c.activitiesCount} actividad${c.activitiesCount === 1 ? '' : 'es'}</span>
                    <span>${c.sharePercent}% del total</span>
                </div>
            </button>
        `;
    }).join('');

    const rowsHtml = filteredActivities.map(a => {
        const safeRepId = escapeAdminHtml(String(a.reportId || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
        const evHtml = a.evidenceCount > 0
            ? `<span style="background:#e0f2fe; color:#0369a1; padding:2px 7px; border-radius:999px; font-size:0.72rem; font-weight:700;" title="${escapeAdminHtml((a.evidenceNames || []).join(', '))}"><i class="fa-solid fa-paperclip"></i> ${a.evidenceCount}</span>`
            : `<span style="color:${mutedCol}; font-size:0.75rem;">—</span>`;

        return `
            <tr style="border-bottom:1px solid ${borderCol};">
                <td style="padding:10px 10px; font-size:0.81rem; white-space:nowrap; color:${mutedCol};">${escapeAdminHtml(formatDateMx(a.date))}</td>
                <td style="padding:10px 10px; font-size:0.83rem; font-weight:600; white-space:nowrap;">${escapeAdminHtml(a.userName)}</td>
                <td style="padding:10px 10px; font-size:0.8rem;">
                    <div style="font-weight:600;">${escapeAdminHtml(a.serviceName || '—')}</div>
                    ${a.moduleName ? `<div style="font-size:0.74rem; color:${mutedCol};">${escapeAdminHtml(a.moduleName)}</div>` : ''}
                </td>
                <td style="padding:10px 10px; font-size:0.82rem; line-height:1.4; max-width:300px;">${escapeAdminHtml(a.description)}</td>
                <td style="padding:10px 10px; text-align:right; font-weight:800; font-size:0.85rem; color:#0284c7; white-space:nowrap;">${Number(a.hours).toFixed(1)} h</td>
                <td style="padding:10px 10px; text-align:center;">${statusBadgeHtml(a.status)}</td>
                <td style="padding:10px 10px; text-align:center; white-space:nowrap;">
                    ${evHtml}
                    ${a.reportId ? `<button type="button" onclick="viewReport('${safeRepId}')" style="background:none; border:none; color:#0284c7; cursor:pointer; padding:2px 6px; margin-left:4px; font-size:0.85rem;" title="Ver detalle y evidencia del reporte"><i class="fa-solid fa-eye"></i></button>` : ''}
                </td>
            </tr>
        `;
    }).join('');

    contentEl.innerHTML = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; margin-bottom:20px;">
            <div style="background:${subBg}; border:1px solid ${borderCol}; border-radius:12px; padding:13px 15px;">
                <div style="font-size:0.74rem; font-weight:700; text-transform:uppercase; color:${mutedCol};">Total Acumulado</div>
                <div style="font-size:1.5rem; font-weight:800; color:#0284c7; margin-top:4px;">${Number(summary.totalHours).toFixed(1)} <span style="font-size:0.85rem; font-weight:600;">hrs</span></div>
            </div>
            <div style="background:${subBg}; border:1px solid ${borderCol}; border-radius:12px; padding:13px 15px;">
                <div style="font-size:0.74rem; font-weight:700; text-transform:uppercase; color:${mutedCol};">Consultores</div>
                <div style="font-size:1.5rem; font-weight:800; color:${textCol}; margin-top:4px;">${summary.consultantsCount}</div>
            </div>
            <div style="background:${subBg}; border:1px solid ${borderCol}; border-radius:12px; padding:13px 15px;">
                <div style="font-size:0.74rem; font-weight:700; text-transform:uppercase; color:${mutedCol};">Actividades</div>
                <div style="font-size:1.5rem; font-weight:800; color:${textCol}; margin-top:4px;">${summary.activitiesCount}</div>
            </div>
            <div style="background:${subBg}; border:1px solid ${borderCol}; border-radius:12px; padding:13px 15px;">
                <div style="font-size:0.74rem; font-weight:700; text-transform:uppercase; color:${mutedCol};">Estado de Horas</div>
                <div style="font-size:0.78rem; margin-top:6px; display:flex; flex-direction:column; gap:2px;">
                    <span style="color:#16a34a; font-weight:700;">Aprobadas: ${Number(summary.approvedHours || 0).toFixed(1)} h</span>
                    <span style="color:#d97706; font-weight:600;">En revisión: ${reviewHrs.toFixed(1)} h · Borrador: ${Number(summary.draftHours || 0).toFixed(1)} h</span>
                </div>
            </div>
        </div>

        <div style="margin-bottom:20px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">
                <h4 style="margin:0; font-size:0.9rem; font-weight:700; color:${textCol};">
                    <i class="fa-solid fa-users" style="color:#0284c7; margin-right:6px;"></i>Desglose por Consultor
                </h4>
                ${filterUserId
                    ? `<button type="button" onclick="toggleTicketBreakdownConsultantFilter(null)" style="background:#dbeafe; color:#1d4ed8; border:none; padding:4px 10px; border-radius:999px; font-size:0.75rem; font-weight:700; cursor:pointer;"><i class="fa-solid fa-filter-circle-xmark"></i> Mostrar todos</button>`
                    : `<span style="font-size:0.76rem; color:${mutedCol};">Haz clic en un consultor para filtrar sus actividades</span>`
                }
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:10px;">
                ${consultantCardsHtml}
            </div>
        </div>

        <div>
            <h4 style="margin:0 0 10px; font-size:0.9rem; font-weight:700; color:${textCol};">
                <i class="fa-solid fa-list-ul" style="color:#0284c7; margin-right:6px;"></i>Bitácora de Actividades (${filteredActivities.length})
            </h4>
            <div style="border:1px solid ${borderCol}; border-radius:12px; overflow-x:auto;">
                <table style="width:100%; border-collapse:collapse; background:${cardBg}; color:${textCol};">
                    <thead>
                        <tr style="background:${subBg}; border-bottom:1px solid ${borderCol}; text-align:left; font-size:0.74rem; text-transform:uppercase; color:${mutedCol};">
                            <th style="padding:10px;">Fecha</th>
                            <th style="padding:10px;">Consultor</th>
                            <th style="padding:10px;">Servicio / Módulo</th>
                            <th style="padding:10px;">Actividad</th>
                            <th style="padding:10px; text-align:right;">Horas</th>
                            <th style="padding:10px; text-align:center;">Estado</th>
                            <th style="padding:10px; text-align:center;">Evidencia</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function exportTicketBreakdownCsv() {
    if (!_activeTicketBreakdownState) return;
    const { ticket, activities } = _activeTicketBreakdownState;
    const escCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = ['Ticket', 'Fecha', 'Consultor', 'Empresa', 'Servicio', 'Modulo', 'Actividad', 'Horas', 'Estado', 'Evidencias'];
    const lines = [header.map(escCsv).join(',')];

    activities.forEach(a => {
        const dateStr = a.date ? new Date(a.date).toISOString().split('T')[0] : '';
        lines.push([
            ticket.ticketCode,
            dateStr,
            a.userName,
            a.companyName,
            a.serviceName,
            a.moduleName,
            a.description,
            Number(a.hours || 0).toFixed(2),
            a.status,
            a.evidenceCount || 0
        ].map(escCsv).join(','));
    });

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Desglose_Ticket_${String(ticket.ticketCode || 'ARVIC').replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

window.renderTicketsAbiertosSection = renderTicketsAbiertosSection;
window.openTicketBreakdownModal = openTicketBreakdownModal;
window.toggleTicketBreakdownConsultantFilter = toggleTicketBreakdownConsultantFilter;
window.exportTicketBreakdownCsv = exportTicketBreakdownCsv;
window.togglePageExcelImportForm = togglePageExcelImportForm;
window.updatePageImportServicesByCompany = updatePageImportServicesByCompany;
window.togglePageNewTicketForm = togglePageNewTicketForm;
window.updatePageTicketServicesByCompany = updatePageTicketServicesByCompany;
window.submitPageNewTicket = submitPageNewTicket;
window.loadPagePendingTickets = loadPagePendingTickets;
window.renderPagePendingTicketsTable = renderPagePendingTicketsTable;
window.toggleAllPageTicketsSelection = toggleAllPageTicketsSelection;
window.updatePageTicketsBulkBar = updatePageTicketsBulkBar;
window.bulkDeleteSelectedPageTickets = bulkDeleteSelectedPageTickets;
window.updatePagePendingTicketStatus = updatePagePendingTicketStatus;
window.deletePagePendingTicket = deletePagePendingTicket;

async function resetUserTwoFactorConfirm(userId, userName = '') {
    const label = userName ? `${userName} (${userId})` : userId;
    const confirmed = await window.ArvicDialog.confirm({
        title: 'Restablecer Verificación en 2 Pasos (2FA)',
        message: `¿Restablecer el código QR de verificación en 2 pasos para ${label}?\n\nEn su próximo inicio de sesión en producción tendrá que escanear un nuevo código QR con su celular.`,
        confirmText: 'Sí, restablecer 2FA',
        cancelText: 'Cancelar',
        variant: 'warning',
        icon: 'fa-qrcode'
    });
    if (!confirmed) {
        return;
    }
    const res = await window.PortalDB.resetUserTwoFactor(userId);
    if (res && res.success) {
        if (window.NotificationUtils) window.NotificationUtils.success(res.message || '2FA restablecido correctamente');
        if (currentData?.users?.[userId]) {
            currentData.users[userId].twoFactorEnabled = false;
        }
        renderConsultoresList();
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'No se pudo restablecer el 2FA');
    }
}
window.resetUserTwoFactorConfirm = resetUserTwoFactorConfirm;

async function resetMyOwnTwoFactorConfirm() {
    if (typeof closeSettingsDropdown === 'function') closeSettingsDropdown();
    const me = window.AuthSys?.getCurrentUser?.();
    if (!me || !me.userId) return;

    const ok = await window.ArvicDialog.confirm({
        title: 'Restablecer Mi Código QR (2FA)',
        message: `¿Restablecer la verificación en 2 pasos de tu cuenta (${me.userId})?\n\nAl confirmar, se eliminará la vinculación actual y se cerrará esta sesión para que en el próximo acceso se escanee un nuevo código QR.`,
        confirmText: 'Restablecer y salir',
        cancelText: 'Cancelar',
        variant: 'warning',
        icon: 'fa-qrcode'
    });
    if (!ok) return;

    const res = await window.PortalDB.resetUserTwoFactor(me.userId);
    if (res && res.success) {
        if (window.NotificationUtils) {
            window.NotificationUtils.success('2FA restablecido. Cerrando sesión para vincular nuevo código QR...', 2500);
        }
        setTimeout(() => {
            if (window.AuthSys) window.AuthSys.logout();
        }, 1200);
    } else {
        if (window.NotificationUtils) {
            window.NotificationUtils.error(res?.message || 'No se pudo restablecer el 2FA');
        }
    }
}
window.resetMyOwnTwoFactorConfirm = resetMyOwnTwoFactorConfirm;




