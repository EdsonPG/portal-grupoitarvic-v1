/**
 * === PANEL DE CONSULTOR SIMPLIFICADO ===
 * Solo maneja asignaciones y reportes de horas
 */

let pendingSubmitData = null;
let isSavingTimesheet = false;
let currentDraftWeek = null; // semana para la que está cargado timesheetDraft

// === PANEL DE AYUDA ===
function toggleHelpPanel() {
    const panel = document.getElementById('helpPanel');
    const btn = document.querySelector('.nav-action-btn[title="Ayuda"]');
    if (!panel) return;

    const isOpen = panel.classList.contains('active');

    if (isOpen) {
        panel.classList.remove('active');
        if (btn) btn.classList.remove('active');
        document.removeEventListener('click', closeHelpOnOutsideClick);
    } else {
        panel.classList.add('active');
        if (btn) btn.classList.add('active');
        setTimeout(() => {
            document.addEventListener('click', closeHelpOnOutsideClick);
        }, 100);
    }
}

function closeHelpOnOutsideClick(e) {
    const panel = document.getElementById('helpPanel');
    const btn = document.querySelector('.nav-action-btn[title="Ayuda"]');
    if (!panel) return;

    if (!panel.contains(e.target) && !btn.contains(e.target)) {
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

    items.forEach(item => {
        if (!normalizedQuery) {
            item.classList.remove('hidden');
            return;
        }
        const searchData = (item.getAttribute('data-search') || '') + ' ' + (item.textContent || '');
        if (searchData.toLowerCase().includes(normalizedQuery)) {
            item.classList.remove('hidden');
        } else {
            item.classList.add('hidden');
        }
    });
}


// === PANEL DE NOTIFICACIONES ===
let notifCurrentUserId = null;

function toggleNotificationsPanel() {
    const panel = document.getElementById('notificationsPanel');
    const btn = document.querySelector('.nav-action-btn[title="Notificaciones"]');
    if (!panel) return;

    // Cerrar panel de ayuda si está abierto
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

    if (!panel.contains(e.target) && (!btn || !btn.contains(e.target))) {
        panel.classList.remove('active');
        if (btn) btn.classList.remove('active');
        document.removeEventListener('click', closeNotifOnOutsideClick);
    }
}

let _cachedConsultorNotifications = [];
let _currentConsultorNotifTab = 'all';

function deleteConsultorNotificationSilently(notificationId) {
    if (!notificationId || !window.PortalDB || !window.PortalDB.API_URL) return Promise.resolve();
    const headers = typeof window.PortalDB.getHeaders === 'function'
        ? window.PortalDB.getHeaders()
        : { 'Authorization': `Bearer ${localStorage.getItem('arvic_token') || ''}` };
    return fetch(`${window.PortalDB.API_URL}/notifications/${notificationId}`, {
        method: 'DELETE',
        headers
    }).catch(() => { });
}

function dismissConsultorNotification(notifId, event) {
    if (event) event.stopPropagation();
    _cachedConsultorNotifications = _cachedConsultorNotifications.filter(n => n.notificationId !== notifId);
    renderNotifications(_cachedConsultorNotifications, true);
    deleteConsultorNotificationSilently(notifId).then(() => {
        updateNotificationBadge();
    });
}
window.dismissConsultorNotification = dismissConsultorNotification;

function filterConsultorNotifTab(tab, btn) {
    _currentConsultorNotifTab = tab;
    document.querySelectorAll('#notificationsPanel .notif-tab').forEach(t => t.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderNotifications(_cachedConsultorNotifications, true);
}
window.filterConsultorNotifTab = filterConsultorNotifTab;

async function loadNotifications() {
    const userId = notifCurrentUserId || (currentUser ? currentUser.userId : null);
    if (!userId) return;
    try {
        const notifications = await window.PortalDB.getNotifications(userId);
        renderNotifications(notifications);
    } catch (error) {
        console.error('Error cargando notificaciones:', error);
    }
}

function renderNotifications(notifications, isFilterOnly = false) {
    const container = document.getElementById('notificationsList');
    if (!container) return;

    if (!isFilterOnly) {
        // Mostrar solo notificaciones activas (no descartadas)
        _cachedConsultorNotifications = (notifications || []).filter(n => n && !n._dismissed);
    }

    const allBadge = document.getElementById('notifTabAllBadge');
    if (allBadge) {
        const unreadCount = _cachedConsultorNotifications.filter(n => !n.read).length;
        allBadge.textContent = unreadCount;
    }

    let filtered = _cachedConsultorNotifications;
    if (_currentConsultorNotifTab === 'pending') {
        filtered = _cachedConsultorNotifications.filter(n =>
            !n.read || n.type === 'report_rejected' || n.type === 'contract_assigned' || n.type === 'assignment_new'
        );
    } else if (_currentConsultorNotifTab === 'system') {
        filtered = _cachedConsultorNotifications.filter(n => n.type === 'system');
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
        const relIdEsc = (n.relatedId || '').replace(/'/g, "\\'");
        const actUrlEsc = (n.actionUrl || '').replace(/'/g, "\\'");
        let actionButtons = '';
        if (n.type === 'report_rejected') {
            actionButtons = `
                <div class="notif-actions-group" onclick="event.stopPropagation()">
                    <button class="notif-action-btn primary" onclick="handleConsultorNotificationClick('${n.notificationId}', '${n.type}', '${actUrlEsc}', this.closest('.notif-item'), '${relIdEsc}')">Ver motivo y corregir</button>
                    <button class="notif-action-btn secondary" onclick="dismissConsultorNotification('${n.notificationId}', event)">Descartar</button>
                </div>`;
        } else if (n.type === 'report_approved') {
            actionButtons = `
                <div class="notif-actions-group" onclick="event.stopPropagation()">
                    <button class="notif-action-btn primary" onclick="handleConsultorNotificationClick('${n.notificationId}', '${n.type}', '${actUrlEsc}', this.closest('.notif-item'), '${relIdEsc}')">Ver detalle</button>
                    <button class="notif-action-btn secondary" onclick="dismissConsultorNotification('${n.notificationId}', event)">Entendido</button>
                </div>`;
        } else if (n.type === 'contract_assigned' || n.type === 'contract_signed') {
            actionButtons = `
                <div class="notif-actions-group" onclick="event.stopPropagation()">
                    <button class="notif-action-btn primary" onclick="handleConsultorNotificationClick('${n.notificationId}', '${n.type}', '${actUrlEsc}', this.closest('.notif-item'), '${relIdEsc}')">Ver documento</button>
                    <button class="notif-action-btn secondary" onclick="dismissConsultorNotification('${n.notificationId}', event)">Descartar</button>
                </div>`;
        } else if (n.type === 'assignment_new') {
            actionButtons = `
                <div class="notif-actions-group" onclick="event.stopPropagation()">
                    <button class="notif-action-btn primary" onclick="handleConsultorNotificationClick('${n.notificationId}', '${n.type}', '${actUrlEsc}', this.closest('.notif-item'), '${relIdEsc}')">Ir a Timesheet</button>
                    <button class="notif-action-btn secondary" onclick="dismissConsultorNotification('${n.notificationId}', event)">Entendido</button>
                </div>`;
        } else {
            actionButtons = `
                <div class="notif-actions-group" onclick="event.stopPropagation()">
                    <button class="notif-action-btn secondary" onclick="dismissConsultorNotification('${n.notificationId}', event)">Descartar</button>
                </div>`;
        }

        return `
            <div class="notif-item ${n.read ? '' : 'unread'}" 
                 data-notif-id="${n.notificationId}"
                 data-type="${n.type}"
                 data-related-id="${n.relatedId || ''}"
                 data-title="${encodeURIComponent(n.title || '')}"
                 data-message="${encodeURIComponent(n.message || '')}"
                 onclick="handleConsultorNotificationClick('${n.notificationId}', '${n.type}', '${actUrlEsc}', this, '${relIdEsc}')">
                <div class="notif-icon type-${n.type}">
                    <i class="${iconMap[n.type] || 'fa-solid fa-bell'}"></i>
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

async function handleConsultorNotificationClick(notifId, type, actionUrl, element, relatedId = '') {
    // 1. Cerrar panel flotante de inmediato (0ms de latencia)
    const panel = document.getElementById('notificationsPanel');
    if (panel) panel.classList.remove('active');

    // 2. Feedback visual instantáneo en el ítem
    if (element) {
        element.classList.remove('unread');
        const dot = element.querySelector('.notif-unread-dot');
        if (dot) dot.remove();
        if (!relatedId && element.dataset && element.dataset.relatedId) {
            relatedId = element.dataset.relatedId;
        }
    }

    // 3. Extraer textos exactos de la notificación
    let notifTitle = 'Notificación';
    let notifMessage = '';
    if (element && element.dataset && element.dataset.title) {
        try { notifTitle = decodeURIComponent(element.dataset.title); } catch (e) { notifTitle = element.dataset.title; }
    } else {
        const titleEl = element ? element.querySelector('.notif-title') : null;
        if (titleEl) notifTitle = titleEl.textContent;
    }
    if (element && element.dataset && element.dataset.message) {
        try { notifMessage = decodeURIComponent(element.dataset.message); } catch (e) { notifMessage = element.dataset.message; }
    } else {
        const msgEl = element ? element.querySelector('.notif-message') : null;
        if (msgEl) notifMessage = msgEl.textContent;
    }

    // 4. Si es informativa (ej. aprobación / nueva asignación / sistema), eliminarla al abrirla para que no se acumule;
    // si es rechazo o contrato pendiente, marcar como leída para que siga visible hasta resolverse o descartarse
    if (type === 'report_approved' || type === 'assignment_new' || type === 'system') {
        _cachedConsultorNotifications = _cachedConsultorNotifications.filter(n => n.notificationId !== notifId);
        renderNotifications(_cachedConsultorNotifications, true);
        deleteConsultorNotificationSilently(notifId).then(updateNotificationBadge);
    } else if (window.PortalDB && window.PortalDB.markNotificationAsRead) {
        const cached = _cachedConsultorNotifications.find(n => n.notificationId === notifId);
        if (cached) cached.read = true;
        renderNotifications(_cachedConsultorNotifications, true);
        window.PortalDB.markNotificationAsRead(notifId).then(updateNotificationBadge).catch(console.error);
    }

    // 5. Navegar / abrir modal de detalle específico según tipo
    if (type === 'contract_assigned' || type === 'contract_signed' || type === 'documento_firmado') {
        await switchConsultorView('contratos');
        return;
    }

    if (type === 'report_rejected') {
        showConsultorRejectedNotificationModal(notifTitle, notifMessage);
        await switchConsultorView('timesheet');
        return;
    }

    if (type === 'report_approved') {
        // Asegurar reportes cargados para localizar el ticket o timesheet exacto
        let userReportsMap = (window.PortalDB && window.PortalDB.cache && window.PortalDB.cache.reports) || {};
        if (currentUser && window.PortalDB && window.PortalDB.getReportsByUser && Object.keys(userReportsMap).length === 0) {
            try { userReportsMap = (await window.PortalDB.getReportsByUser(currentUser.userId)) || {}; } catch (_) { }
        }

        // Caso A: apunta a un timesheet semanal (ts_...)
        if (relatedId && relatedId.startsWith('ts_')) {
            await switchConsultorView('historial');
            showConsultorTimesheetDetailModal(relatedId);
            return;
        }

        // Caso B: apunta a un reporte individual por relatedId
        let matchedReport = relatedId
            ? (userReportsMap[relatedId] || Object.values(userReportsMap).find(r => r.reportId === relatedId || r.id === relatedId))
            : null;

        // Caso C: buscar reporte por título citado en el mensaje (ej. "Timesheet Mié 25 Nov — Soporte SAP FI — DOAL")
        if (!matchedReport && notifMessage) {
            const quotedMatch = notifMessage.match(/"([^"]+)"/);
            if (quotedMatch && quotedMatch[1]) {
                const targetTitle = quotedMatch[1].trim().toLowerCase();
                matchedReport = Object.values(userReportsMap).find(r =>
                    r && r.userId === currentUser?.userId &&
                    (r.title || '').trim().toLowerCase() === targetTitle
                );
            }
        }

        if (matchedReport) {
            showConsultorReportDetailModal(matchedReport);
            return;
        }

        // Caso D: buscar timesheet semanal por fecha YYYY-MM-DD en el mensaje (ej. "semana 2026-11-23")
        const weekMatch = notifMessage && notifMessage.match(/(\d{4}-\d{2}-\d{2})/);
        if (weekMatch && currentUser && window.PortalDB && window.PortalDB.getTimesheetByWeek) {
            const matchedTs = window.PortalDB.getTimesheetByWeek(currentUser.userId, weekMatch[1]);
            if (matchedTs) {
                await switchConsultorView('historial');
                showConsultorTimesheetDetailModal(matchedTs.timesheetId);
                return;
            }
        }

        await switchConsultorView('historial');
        return;
    }

    if (type === 'assignment_new') {
        await switchConsultorView('timesheet');
        return;
    }

    if (actionUrl && typeof switchConsultorView === 'function') {
        await switchConsultorView(actionUrl);
        return;
    }

    // Para tipo 'system' o deducir por texto
    const text = (element ? element.textContent : '').toLowerCase();
    if (text.includes('contrato') || text.includes('convenio') || text.includes('firma') || text.includes('sow')) {
        await switchConsultorView('contratos');
    } else if (text.includes('reporte') || text.includes('hora') || text.includes('aprobado') || text.includes('rechazado')) {
        await switchConsultorView('historial');
    } else if (text.includes('cumplimiento') || text.includes('32-d') || text.includes('sat') || text.includes('expediente') || text.includes('csf')) {
        await switchConsultorView('mi-cuenta');
    } else {
        showConsultorNotificationDetailModal(notifTitle, notifMessage, type);
    }
}

function showConsultorRejectedNotificationModal(title, message) {
    let modal = document.getElementById('consultorRejectedNotificationModal');
    const backdropStyles = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(2, 6, 23, 0.92); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); z-index:100000; display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;';
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'consultorRejectedNotificationModal';
        modal.className = 'modal-backdrop-custom';
        modal.style.cssText = backdropStyles;
        document.body.appendChild(modal);
    } else {
        modal.style.cssText = backdropStyles;
    }

    const isDark = document.body.classList.contains('dark-mode') || document.documentElement.getAttribute('data-theme') === 'dark';
    const bgCard = isDark ? '#111827' : '#ffffff';
    const textColor = isDark ? '#f9fafb' : '#0f172a';
    const boxObsBg = isDark ? '#1f2937' : '#fef2f2';
    const boxObsBorder = isDark ? '#374151' : '#fecaca';
    const obsText = isDark ? '#f3f4f6' : '#1e293b';
    const subText = isDark ? '#9ca3af' : '#4b5563';
    const cardBorder = isDark ? '#374151' : '#e5e7eb';
    const cardShadow = isDark
        ? '0 25px 60px rgba(0,0,0,0.95), 0 0 0 1px rgba(255,255,255,0.08)'
        : '0 25px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,0,0,0.08)';

    const cleanTitle = String(title || 'Reporte de Horas Rechazado').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const cleanMsg = String(message || 'Se requiere revisión de este reporte.').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    modal.innerHTML = `
        <div style="background:${bgCard}; border-radius:16px; max-width:540px; width:100%; box-shadow:${cardShadow}; overflow:hidden; border:1px solid ${cardBorder}; animation:fadeIn 0.2s ease;">
            <div style="background:linear-gradient(135deg, #dc2626 0%, #991c1c 100%); color:#ffffff; padding:18px 24px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(0,0,0,0.2);">
                <div>
                    <span style="display:inline-block; background:rgba(255,255,255,0.22); font-size:0.68rem; font-weight:700; letter-spacing:0.05em; text-transform:uppercase; padding:2px 8px; border-radius:4px; margin-bottom:4px;">
                        Acción Requerida
                    </span>
                    <h3 style="margin:0; font-size:1.1rem; font-weight:700; display:flex; align-items:center; gap:10px; color:#ffffff;">
                        <i class="fa-solid fa-circle-xmark"></i> ${cleanTitle}
                    </h3>
                </div>
                <button type="button" onclick="document.getElementById('consultorRejectedNotificationModal').style.display='none'" style="background:rgba(255,255,255,0.15); border:none; color:#ffffff; width:32px; height:32px; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:1.3rem; cursor:pointer; transition:all 0.2s; line-height:1;" onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.15)'">&times;</button>
            </div>
            <div style="padding:24px; color:${textColor};">
                <div style="background:${boxObsBg}; border:1px solid ${boxObsBorder}; border-left:4px solid #ef4444; padding:16px 18px; border-radius:10px; margin-bottom:18px;">
                    <div style="font-weight:700; color:#ef4444; font-size:0.88rem; margin-bottom:8px; display:flex; align-items:center; gap:8px;">
                        <i class="fa-solid fa-triangle-exclamation"></i> Observaciones de Administración:
                    </div>
                    <div style="font-size:0.95rem; color:${obsText}; line-height:1.6; word-break:break-word; font-weight:500;">
                        ${cleanMsg}
                    </div>
                </div>
                <p style="font-size:0.86rem; color:${subText}; margin:0 0 24px 0; line-height:1.55;">
                    Para solventar este reporte, puedes consultar el historial de semanas anteriores o dirigirte directamente a tu captura semanal de Timesheet para modificar y reenviar los datos a revisión.
                </p>
                <div style="display:flex; justify-content:flex-end; gap:12px; flex-wrap:wrap;">
                    <button type="button" class="btn" style="background:${isDark ? '#374151' : '#f3f4f6'}; color:${isDark ? '#f9fafb' : '#374151'}; border:1px solid ${isDark ? '#4b5563' : '#d1d5db'}; padding:10px 18px; font-size:0.86rem; font-weight:600; border-radius:8px; cursor:pointer; display:flex; align-items:center; gap:8px;" onclick="document.getElementById('consultorRejectedNotificationModal').style.display='none'; switchConsultorView('historial');">
                        <i class="fa-solid fa-table-list"></i> Ver en Historial
                    </button>
                    <button type="button" class="btn" style="background:#0284c7; color:#ffffff; border:none; padding:10px 20px; font-size:0.86rem; font-weight:700; border-radius:8px; cursor:pointer; display:flex; align-items:center; gap:8px; box-shadow:0 4px 12px rgba(2,132,199,0.35);" onclick="document.getElementById('consultorRejectedNotificationModal').style.display='none'; switchConsultorView('timesheet');">
                        <i class="fa-solid fa-pen-to-square"></i> Ir a Captura Semanal
                    </button>
                </div>
            </div>
        </div>
    `;

    modal.style.display = 'flex';
}

function showConsultorNotificationDetailModal(title, message, type) {
    let modal = document.getElementById('consultorNotificationDetailModal');
    const backdropStyles = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(2, 6, 23, 0.92); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); z-index:100000; display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;';
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'consultorNotificationDetailModal';
        modal.className = 'modal-backdrop-custom';
        modal.style.cssText = backdropStyles;
        document.body.appendChild(modal);
    } else {
        modal.style.cssText = backdropStyles;
    }

    const isDark = document.body.classList.contains('dark-mode') || document.documentElement.getAttribute('data-theme') === 'dark';
    const bgCard = isDark ? '#111827' : '#ffffff';
    const textColor = isDark ? '#f9fafb' : '#0f172a';
    const msgText = isDark ? '#e5e7eb' : '#334155';
    const cardBorder = isDark ? '#374151' : '#e5e7eb';
    const cardShadow = isDark
        ? '0 25px 60px rgba(0,0,0,0.95), 0 0 0 1px rgba(255,255,255,0.08)'
        : '0 25px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,0,0,0.08)';

    const cleanTitle = String(title || 'Notificación').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const cleanMsg = String(message || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    modal.innerHTML = `
        <div style="background:${bgCard}; border-radius:16px; max-width:520px; width:100%; box-shadow:${cardShadow}; overflow:hidden; border:1px solid ${cardBorder}; animation:fadeIn 0.2s ease;">
            <div style="background:linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color:#ffffff; padding:18px 22px; display:flex; justify-content:space-between; align-items:center;">
                <h3 style="margin:0; font-size:1.05rem; font-weight:700; display:flex; align-items:center; gap:10px; color:#ffffff;">
                    <i class="fa-solid fa-bell"></i> ${cleanTitle}
                </h3>
                <button type="button" onclick="document.getElementById('consultorNotificationDetailModal').style.display='none'" style="background:rgba(255,255,255,0.15); border:none; color:#ffffff; width:30px; height:30px; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:1.3rem; cursor:pointer; opacity:0.85; line-height:1;" onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.15)'">&times;</button>
            </div>
            <div style="padding:24px; color:${textColor};">
                <div style="font-size:0.95rem; color:${msgText}; line-height:1.65; margin-bottom:24px; word-break:break-word;">
                    ${cleanMsg}
                </div>
                <div style="display:flex; justify-content:flex-end; gap:10px;">
                    <button type="button" class="btn" style="background:#0284c7; color:#ffffff; border:none; padding:10px 22px; font-size:0.86rem; font-weight:600; border-radius:8px; cursor:pointer; box-shadow:0 4px 12px rgba(2,132,199,0.35);" onclick="document.getElementById('consultorNotificationDetailModal').style.display='none'">
                        Entendido
                    </button>
                </div>
            </div>
        </div>
    `;

    modal.style.display = 'flex';
}

async function markNotificationRead(notifId, element) {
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
}

async function markAllNotificationsRead() {
    const userId = notifCurrentUserId || (currentUser ? currentUser.userId : null);
    if (!userId) return;
    try {
        // Eliminar notificaciones informativas ya leídas/aprobadas y marcar todas como leídas
        const toDelete = _cachedConsultorNotifications
            .filter(n => n.type === 'report_approved' || n.type === 'system' || n.type === 'assignment_new')
            .map(n => n.notificationId);
        if (toDelete.length > 0) {
            await Promise.all(toDelete.map(id => deleteConsultorNotificationSilently(id)));
        }
        await window.PortalDB.markAllNotificationsAsRead(userId);
        await loadNotifications();
        updateNotificationBadge();
    } catch (error) {
        console.error('Error marcando todas:', error);
    }
}

async function updateNotificationBadge() {
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    if (!token || window.AuthSys?._isRedirecting) return;

    const userId = notifCurrentUserId || (currentUser ? currentUser.userId : null);
    if (!userId) return;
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
    if (window.PortalDB && currentUser && !document.hidden && hasToken && !window.AuthSys?._isRedirecting) {
        updateNotificationBadge();
    }
}, 30000);

// Helper para enviar notificaciones
async function sendNotification(userId, type, title, message, relatedId = null) {
    try {
        await window.PortalDB.createNotification({
            userId, type, title, message, relatedId
        });
    } catch (error) {
        console.error('Error enviando notificación:', error);
    }
}


// Variables globales
let isUpdatingRejectedReports = false;
let currentUser = null;
let userAssignments = [];
let currentAssignmentId = null;
let isInitialized = false;
let pendingRealtimeRefresh = false;

// === MANEJO DE ERRORES ===
function showError(message) {
    console.error('Error:', message);
    if (window.ArvicToast) {
        window.ArvicToast.error('Error', message, 5000);
        return;
    }

    // Fallback
    const errorContainer = document.getElementById('errorContainer');
    const errorText = document.getElementById('errorText');

    if (errorContainer && errorText) {
        errorText.textContent = message;
        errorContainer.style.display = 'block';

        setTimeout(() => {
            hideError();
        }, 5000);
    } else {
        alert('Error: ' + message);
    }
}

function hideError() {
    const errorContainer = document.getElementById('errorContainer');
    if (errorContainer) {
        errorContainer.style.display = 'none';
    }
}

function hideLoadingSpinner() {
    const spinner = document.getElementById('loadingSpinner');
    const mainContent = document.getElementById('mainContent');

    if (spinner) {
        spinner.style.display = 'none';
    }
    if (mainContent) {
        mainContent.style.display = 'block';
    }
}

// === VERIFICACIÓN DE DEPENDENCIAS ===
function checkDependencies() {
    const requiredObjects = ['PortalDB', 'AuthSys', 'NotificationUtils', 'DateUtils', 'ModalUtils'];
    const missing = [];

    for (const obj of requiredObjects) {
        if (!window[obj]) {
            missing.push(obj);
        }
    }

    if (missing.length > 0) {
        showError(`Faltan dependencias: ${missing.join(', ')}. Por favor verifica que todos los archivos JS estén cargados.`);
        return false;
    }

    return true;
}

// === INICIALIZACIÓN ===
document.addEventListener('DOMContentLoaded', function () {
    console.log('🚀 Iniciando panel de consultor simplificado...');

    try {
        let retries = 0;
        const maxRetries = 10;

        const checkAndInit = () => {
            if (checkDependencies()) {
                initializeConsultor();
            } else {
                retries++;
                if (retries < maxRetries) {
                    console.log(`Reintentando carga de dependencias (${retries}/${maxRetries})...`);
                    setTimeout(checkAndInit, 500);
                } else {
                    showError('Error crítico: No se pudieron cargar las dependencias necesarias. Recarga la página.');
                }
            }
        };

        checkAndInit();

    } catch (error) {
        console.error('Error durante la inicialización:', error);
        showError('Error durante la inicialización: ' + error.message);
    }
});

async function initializeConsultor() {
    try {
        console.log('✅ Dependencias cargadas, verificando autenticación...');

        // Verificar autenticación
        if (!window.AuthSys || !window.AuthSys.isAuthenticated()) {
            console.error('❌ Usuario no autenticado');
            showError('Sesión no válida. Redirigiendo al login...');
            setTimeout(() => {
                if (window.AuthSys) window.AuthSys.logout();
                else window.location.href = window.location.protocol === 'file:' ? '../index.html' : '/';
            }, 2000);
            return;
        }

        currentUser = window.AuthSys.getCurrentUser();

        if (!currentUser) {
            console.error('❌ No se pudo obtener información del usuario');
            showError('Error al obtener información del usuario');
            return;
        }

        if (currentUser.role !== 'consultor') {
            console.error('❌ Usuario no es consultor:', currentUser.role);
            showError('Acceso denegado: No tienes permisos de consultor');
            setTimeout(() => {
                window.AuthSys.logout();
            }, 2000);
            return;
        }

        console.log('✅ Usuario autenticado como consultor:', currentUser.name);

        // Inicializar panel
        setupConsultorPanel();
        setupEventListeners();
        await loadUserAssignments();
        await checkPendingTimesheet();

        isInitialized = true;

        console.log('🎉 Panel de consultor inicializado correctamente');

    } catch (error) {
        console.error('Error en initializeConsultor:', error);
        showError('Error de inicialización: ' + error.message);
    }
}

function setupConsultorPanel() {
    try {
        // Actualizar información del usuario
        const userNameElement = document.getElementById('consultorUserName');
        if (userNameElement) userNameElement.textContent = currentUser.name;

        // Sidebar user info
        const sidebarUserName = document.getElementById('sidebarUserName');
        const sidebarUserId = document.getElementById('sidebarUserId');
        if (sidebarUserName) sidebarUserName.textContent = currentUser.name;
        if (sidebarUserId) sidebarUserId.textContent = 'ID: ' + currentUser.userId;

        if (window.NotificationUtils) {
            window.NotificationUtils.success(`¡Bienvenido ${currentUser.name}!`, 3000);
        }

    } catch (error) {
        console.error('Error en setupConsultorPanel:', error);
        showError('Error al configurar panel: ' + error.message);
    }

    setTimeout(() => {
        updateRejectedReportsSection();
    }, 1000);
}

function setupEventListeners() {
    try {
        // Formulario de reportes
        const reportForm = document.getElementById('reportForm');
        if (reportForm) {
            reportForm.addEventListener('submit', handleCreateReport);
        }

        // Auto-refresh en segundo plano cada 30 segundos (pausado si la pestaña está oculta o cerrando sesión)
        setInterval(() => {
            const hasToken = !!(localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token'));
            if (document.hidden || !hasToken || window.AuthSys?._isRedirecting) return;
            if (isInitialized && !isUserInteracting() && !isSavingTimesheet) {
                if (pendingRealtimeRefresh) {
                    console.log('🔄 Ejecutando refresco en tiempo real pospuesto...');
                    pendingRealtimeRefresh = false;
                    silentDataRefresh();
                } else {
                    silentDataRefresh();
                }
            }
        }, 30000);

        // Escuchar eventos en tiempo real via SSE
        document.addEventListener('timesheetUpdated', async (e) => {
            const data = e.detail;
            console.log('🔔 Evento de timesheetUpdated capturado en Consultor:', data);

            // Determinar si el cambio afecta al consultor actual
            const isCurrentUser = currentUser && (data.userId === currentUser.userId);
            const isMassUpdate = data.action === 'mass-update' || !data.userId;

            if (isCurrentUser || isMassUpdate) {
                if (!isUserInteracting() && !isSavingTimesheet) {
                    console.log('🔄 Actualizando grid de timesheet de inmediato via SSE...');
                    pendingRealtimeRefresh = false;
                    await silentDataRefresh();
                } else {
                    console.log('⏳ Usuario interactuando, posponiendo actualización en tiempo real.');
                    pendingRealtimeRefresh = true;
                }
            }
        });

    } catch (error) {
        console.error('Error en setupEventListeners:', error);
        showError('Error al configurar eventos: ' + error.message);
    }
}

// Detectar si el usuario está interactuando
function isUserInteracting() {
    // Si el modal de detalle/evidencias está abierto, bloquear actualización automática
    if (activeDetailPopover || activeDetailBackdrop || document.getElementById('tsDetailModalBackdrop')) {
        return true;
    }

    // Verificar si hay modales abiertos
    const modals = document.querySelectorAll('.modal');
    for (let modal of modals) {
        if (modal.style.display === 'block' || modal.style.display === 'flex') {
            return true;
        }
    }

    // Verificar si hay inputs con foco
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName === 'INPUT' ||
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.tagName === 'SELECT')) {
        return true;
    }

    return false;
}

// Cache local para optimizar el rendimiento y evitar múltiples llamadas fetch secuenciales
let consultorCache = {
    companies: {},
    supports: {},
    modules: {},
    projects: {},
    reports: []
};

// Actualización silenciosa en segundo plano
let isSilentConsultorRefreshing = false;
async function silentDataRefresh() {
    if (isSilentConsultorRefreshing || document.hidden) return;
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    if (!token || window.AuthSys?._isRedirecting) {
        if (!token && window.AuthSys && !window.AuthSys._isRedirecting) {
            window.AuthSys.redirectToLogin();
        }
        return;
    }

    isSilentConsultorRefreshing = true;
    try {
        const oldAssignmentsCount = userAssignments.length;

        const res = await window.PortalDB.getAllConsultorData();
        if (res && res.status === 401) {
            if (window.AuthSys && typeof window.AuthSys.handleSessionExpired === 'function') {
                window.AuthSys.handleSessionExpired();
            }
            return;
        }
        if (!res || !res.success || !res.data) {
            console.warn('⚠️ No se pudieron obtener los datos actualizados del consultor');
            return;
        }

        window.PortalDB.prefillConsultorCacheFromAllData(res.data);

        // Sincronizar consultorCache con la caché del PortalDB recién cargada
        consultorCache.companies = window.PortalDB.cache.companies || {};
        consultorCache.supports = window.PortalDB.cache.supports || {};
        consultorCache.modules = window.PortalDB.cache.modules || {};
        consultorCache.projects = window.PortalDB.cache.projects || {};

        // reports
        consultorCache.reports = Object.values(window.PortalDB.cache.reports || {});

        // Support Assignments
        const supportAssignments = Object.values(window.PortalDB.cache.assignments || {});

        // Project Assignments
        const projectAssignmentsArray = Object.values(window.PortalDB.cache.projectAssignments || {});

        // Task Assignments
        const taskAssignmentsArray = Object.values(window.PortalDB.cache.taskAssignments || {});

        const combinedAssignments = [
            ...supportAssignments.map(a => ({ ...a, assignmentType: 'support' })),
            ...projectAssignmentsArray.map(a => ({ ...a, assignmentType: 'project' })),
            ...taskAssignmentsArray.map(a => ({ ...a, assignmentType: 'task' }))
        ];

        userAssignments = combinedAssignments;

        updateCountersOnly();

        if (combinedAssignments.length > oldAssignmentsCount) {
            if (window.NotificationUtils) {
                window.NotificationUtils.info('Tienes nuevas asignaciones disponibles', 3000);
            }
        }

        // Sincronizar reportes y actualizar grid/historial en segundo plano solo si hay evento pendiente
        const currentViewEl = document.querySelector('.consultor-sidebar .menu-item.active');
        const currentView = currentViewEl ? currentViewEl.dataset.view : 'timesheet';

        if (currentView === 'timesheet') {
            if (activeDetailPopover || activeDetailBackdrop || document.getElementById('tsDetailModalBackdrop')) {
                console.log('⏳ Editor de detalle abierto, posponiendo sincronización de timesheet en segundo plano...');
                return;
            }
            if (pendingRealtimeRefresh) {
                console.log('🔄 Sincronizando timesheet semanal en segundo plano por evento en tiempo real...');
                pendingRealtimeRefresh = false;
                await renderTimesheetGrid();
            }
        } else if (currentView === 'historial') {
            if (pendingRealtimeRefresh) {
                console.log('🔄 Sincronizando historial en segundo plano...');
                pendingRealtimeRefresh = false;
                await renderHistorial();
            }
        }

    } catch (error) {
        console.error('Error en actualización silenciosa:', error);
    } finally {
        isSilentConsultorRefreshing = false;
    }
}


// Actualizar solo contadores sin regenerar HTML
async function updateCountersOnly() {
    try {
        // Actualizar contador de asignaciones
        const assignmentsCount = document.getElementById('assignmentsCount');
        if (assignmentsCount) {
            assignmentsCount.textContent = userAssignments.length;
        }

        const allReports = consultorCache.reports || [];

        const rejectedReports = allReports.filter(
            r => r.userId === currentUser.userId && r.status === 'Rechazado'
        );

        const rejectedCount = document.getElementById('rejectedReportsCount');
        if (rejectedCount) {
            rejectedCount.textContent = rejectedReports.length;
        }

    } catch (error) {
        console.error('Error actualizando contadores:', error);
    }
}

// === GESTIÓN DE ASIGNACIONES ===
async function loadUserAssignments() {
    console.log('🔄 Cargando asignaciones para usuario:', currentUser.userId);

    // Mostrar overlay de carga
    const overlay = document.getElementById('loadingSpinner');
    const loadingState = document.getElementById('portalLoadingState');
    const errorCard = document.getElementById('portalLoadingErrorCard');
    const mainContent = document.getElementById('mainContent');

    // Si el overlay ya está visible (porque estamos reintentando tras un error),
    // mostramos el spinner y ocultamos el mensaje de error.
    if (overlay && overlay.style.display === 'flex') {
        if (loadingState) loadingState.style.display = 'block';
        if (errorCard) errorCard.style.display = 'none';
        if (mainContent) mainContent.style.display = 'none';
    } else {
        // De lo contrario, aseguramos que esté oculto y la interfaz sea visible de inmediato.
        if (overlay) overlay.style.display = 'none';
        if (mainContent) mainContent.style.display = 'block';
    }

    try {
        let supportAssignmentsData, allProjectAssignments, allTaskAssignments, companiesList, supportsList, modulesList, projectsList, allReportsList;

        // Intentar leer de los datos precargados desde el login
        const prefetchedRaw = localStorage.getItem('arvic_consultor_prefetched_data');
        let parsed = null;
        if (prefetchedRaw) {
            try {
                parsed = JSON.parse(prefetchedRaw);
            } catch (e) {
                console.error('Error parsing prefetched data:', e);
            }
        }

        // Validar que los datos precargados existan y sean frescos (menos de 30 segundos)
        if (parsed && parsed.timestamp && (Date.now() - parsed.timestamp < 30000)) {
            console.log('⚡ Usando datos precargados desde el login (Consultor)...');
            supportAssignmentsData = parsed.supportAssignmentsData;
            allProjectAssignments = parsed.allProjectAssignments;
            allTaskAssignments = parsed.allTaskAssignments;
            companiesList = parsed.companiesList;
            supportsList = parsed.supportsList;
            modulesList = parsed.modulesList;
            projectsList = parsed.projectsList;
            allReportsList = parsed.allReportsList;

            // Consumido, borrar para próximas recargas normales (F5)
            localStorage.removeItem('arvic_consultor_prefetched_data');
        } else {
            console.log('📡 Fetching all portal data consolidated from server...');
            const res = await window.PortalDB.getAllConsultorData();
            if (res && res.success && res.data) {
                window.PortalDB.prefillConsultorCacheFromAllData(res.data);

                companiesList = Object.values(window.PortalDB.cache.companies || {});
                supportsList = Object.values(window.PortalDB.cache.supports || {});
                modulesList = Object.values(window.PortalDB.cache.modules || {});
                projectsList = Object.values(window.PortalDB.cache.projects || {});

                supportAssignmentsData = Object.values(window.PortalDB.cache.assignments || {});
                allProjectAssignments = Object.values(window.PortalDB.cache.projectAssignments || {});
                allTaskAssignments = Object.values(window.PortalDB.cache.taskAssignments || {});
                allReportsList = Object.values(window.PortalDB.cache.reports || {});
            } else {
                throw new Error(res.message || 'Error al obtener datos del consultor');
            }
        }

        // Cache these for instant lookup
        consultorCache.companies = {};
        if (Array.isArray(companiesList)) {
            companiesList.forEach(c => {
                consultorCache.companies[c.id || c.companyId] = c;
            });
        }

        consultorCache.supports = {};
        if (Array.isArray(supportsList)) {
            supportsList.forEach(s => {
                consultorCache.supports[s.id || s.supportId] = s;
            });
        }

        consultorCache.modules = {};
        if (Array.isArray(modulesList)) {
            modulesList.forEach(m => {
                consultorCache.modules[m.id || m.moduleId] = m;
            });
        }

        consultorCache.projects = {};
        if (Array.isArray(projectsList)) {
            projectsList.forEach(p => {
                consultorCache.projects[p.id || p.projectId] = p;
            });
        }

        consultorCache.reports = Array.isArray(allReportsList) ? allReportsList : Object.values(allReportsList || {});

        // Support Assignments
        const supportAssignments = Array.isArray(supportAssignmentsData)
            ? supportAssignmentsData
            : Object.values(supportAssignmentsData || {});

        // Project Assignments
        const projectAssignmentsArray = Array.isArray(allProjectAssignments)
            ? allProjectAssignments
            : Object.values(allProjectAssignments || {});

        const userProjectAssignments = projectAssignmentsArray.filter(pa => {
            const assignmentUserId = pa.consultorId || pa.userId;
            return assignmentUserId === currentUser.userId && (pa.isActive !== false);
        });

        // Task Assignments
        const taskAssignmentsArray = Array.isArray(allTaskAssignments)
            ? allTaskAssignments
            : Object.values(allTaskAssignments || {});

        const userTaskAssignments = taskAssignmentsArray.filter(ta => {
            const assignmentUserId = ta.consultorId || ta.userId;
            return assignmentUserId === currentUser.userId && (ta.isActive !== false);
        });

        // Combinar
        userAssignments = [
            ...supportAssignments.map(a => ({ ...a, assignmentType: 'support' })),
            ...userProjectAssignments.map(a => ({ ...a, assignmentType: 'project' })),
            ...userTaskAssignments.map(a => ({ ...a, assignmentType: 'task' }))
        ];

        console.log('📊 Asignaciones cargadas y cacheadas:', {
            support: supportAssignments.length,
            projects: userProjectAssignments.length,
            tasks: userTaskAssignments.length,
            total: userAssignments.length
        });

        // Render lists and update UI
        updateAssignmentsList();
        updateCountersOnly();
        updateNotificationBadge();

        setTimeout(() => {
            updateRejectedReportsSection();
        }, 100);

        // Ocultar overlay con transición
        if (overlay) {
            overlay.style.opacity = '0';
            overlay.style.visibility = 'hidden';
            setTimeout(() => {
                overlay.style.display = 'none';
            }, 400);
        }
        if (mainContent) mainContent.style.display = 'block';

        // Quitar la clase de carga inicial para mostrar todo al mismo tiempo
        document.body.classList.remove('portal-loading-active');

    } catch (error) {
        console.error('❌ Error en loadUserAssignments:', error);
        document.body.classList.remove('portal-loading-active');
        if (overlay) {
            overlay.style.display = 'flex';
            overlay.style.opacity = '1';
            overlay.style.visibility = 'visible';
        }
        if (loadingState) loadingState.style.display = 'none';
        if (errorCard) errorCard.style.display = 'block';
        if (mainContent) mainContent.style.display = 'none';
    }
}

function updateAssignmentsList() {
    try {
        const container = document.getElementById('assignmentsList');
        if (!container) return;

        const supportAssignments = userAssignments.filter(a => a.assignmentType === 'support');
        const taskAssignments = userAssignments.filter(a => a.assignmentType === 'task');
        const projectAssignments = userAssignments.filter(a => a.assignmentType === 'project');

        let html = '';

        // Helper to normalize reports array
        const normalizeReports = (rData) => {
            return Array.isArray(rData) ? rData : Object.values(rData || {});
        };

        // === SUPPORT ASSIGNMENTS ===
        for (const assignment of supportAssignments) {
            const assignmentReports = consultorCache.reports.filter(r => r.assignmentId === assignment.assignmentId);
            const totalHours = assignmentReports.reduce((sum, r) => sum + (parseFloat(r.hours) || 0), 0);

            const company = consultorCache.companies[assignment.companyId];
            const support = consultorCache.supports[assignment.supportId];
            const module = consultorCache.modules[assignment.moduleId];

            html += `
                <div class="assignment-card support-card">
                    <div class="assignment-header">
                        <div class="assignment-title">
                            <i class="fa-solid fa-headset"></i>
                            <h3>${company?.name || 'Empresa no encontrada'}</h3>
                            <span class="badge badge-support">SOPORTE</span>
                            <span class="assignment-id">${assignment.assignmentId.slice(-6)}</span>
                        </div>
                    </div>
                    <div class="assignment-body">
                        <div class="assignment-info">
                            <p><strong><i class="fa-solid fa-tools"></i> Soporte:</strong> ${support?.name || 'Soporte no encontrado'}</p>
                            <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'Módulo no encontrado'}</p>
                            <p><strong><i class="fa-solid fa-file-alt"></i> Reportes:</strong> ${assignmentReports.length} reportes | <strong><i class="fa-solid fa-clock"></i> Total:</strong> ${totalHours.toFixed(1)} hrs</p>
                            <p><strong><i class="fa-solid fa-calendar"></i> Asignado:</strong> ${window.DateUtils.formatDate(assignment.createdAt)}</p>
                        </div>
                        <div class="assignment-actions">
                            <button class="btn btn-primary" onclick="openCreateReportModal('${assignment.assignmentId}')">
                                <i class="fa-solid fa-file-alt"></i> Crear Ticket
                            </button>
                            <button class="btn btn-secondary" onclick="viewAssignmentReports('${assignment.assignmentId}')">
                                <i class="fa-solid fa-chart-line"></i> Ver Tickets (${assignmentReports.length})
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        // === TASK ASSIGNMENTS ===
        for (const assignment of taskAssignments) {
            const assignmentReports = consultorCache.reports.filter(r => r.assignmentId === assignment.taskAssignmentId);
            const totalHours = assignmentReports.reduce((sum, r) => sum + (parseFloat(r.hours) || 0), 0);

            const company = consultorCache.companies[assignment.companyId];
            const support = consultorCache.supports[assignment.linkedSupportId];
            const module = consultorCache.modules[assignment.moduleId];

            html += `
                <div class="assignment-card task-card">
                    <div class="assignment-header">
                        <div class="assignment-title">
                            <i class="fa-solid fa-tasks"></i>
                            <h3>${company?.name || 'Empresa no encontrada'}</h3>
                            <span class="badge badge-task">TAREA</span>
                            <span class="assignment-id">${assignment.taskAssignmentId.slice(-6)}</span>
                        </div>
                    </div>
                    <div class="assignment-body">
                        <div class="assignment-info">
                            <p><strong><i class="fa-solid fa-headset"></i> Soporte:</strong> ${support?.name || 'Soporte no encontrado'}</p>
                            <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'Módulo no encontrado'}</p>
                            <p><strong><i class="fa-solid fa-clipboard-list"></i> Descripción:</strong> ${assignment.descripcion || 'Sin descripción'}</p>
                            <p><strong><i class="fa-solid fa-file-alt"></i> Reportes:</strong> ${assignmentReports.length} reportes | <strong><i class="fa-solid fa-clock"></i> Total:</strong> ${totalHours.toFixed(1)} hrs</p>
                            <p><strong><i class="fa-solid fa-calendar"></i> Asignado:</strong> ${window.DateUtils.formatDate(assignment.createdAt)}</p>
                        </div>
                        <div class="assignment-actions">
                            <button class="btn btn-primary" onclick="openCreateReportModal('${assignment.taskAssignmentId}')">
                                <i class="fa-solid fa-file-alt"></i> Crear Ticket
                            </button>
                            <button class="btn btn-secondary" onclick="viewAssignmentReports('${assignment.taskAssignmentId}')">
                                <i class="fa-solid fa-chart-line"></i> Ver Tickets (${assignmentReports.length})
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        // === PROJECT ASSIGNMENTS ===
        for (const assignment of projectAssignments) {
            const assignmentReports = consultorCache.reports.filter(r => r.assignmentId === assignment.projectAssignmentId);
            const totalHours = assignmentReports.reduce((sum, r) => sum + (parseFloat(r.hours) || 0), 0);

            const company = consultorCache.companies[assignment.companyId];
            const project = consultorCache.projects[assignment.projectId];
            const module = consultorCache.modules[assignment.moduleId];

            html += `
                <div class="assignment-card project-card">
                    <div class="assignment-header">
                        <div class="assignment-title">
                            <i class="fa-solid fa-diagram-project"></i>
                            <h3>${company?.name || 'Empresa no encontrada'}</h3>
                            <span class="badge badge-project">PROYECTO</span>
                            <span class="assignment-id">${assignment.projectAssignmentId.slice(-8)}</span>
                        </div>
                    </div>
                    <div class="assignment-body">
                        <div class="assignment-info">
                            <p><strong><i class="fa-solid fa-diagram-project"></i> Proyecto:</strong> ${project?.name || 'Proyecto no encontrado'}</p>
                            <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'Módulo no encontrado'}</p>
                            <p><strong><i class="fa-solid fa-file-alt"></i> Reportes:</strong> ${assignmentReports.length} reportes | <strong><i class="fa-solid fa-clock"></i> Total:</strong> ${totalHours.toFixed(1)} hrs</p>
                            <p><strong><i class="fa-solid fa-calendar"></i> Asignado:</strong> ${window.DateUtils.formatDate(assignment.createdAt)}</p>
                        </div>
                        <div class="assignment-actions">
                            <button class="btn btn-success" onclick="openProjectReportModal('${assignment.projectAssignmentId}')">
                                <i class="fa-solid fa-file-alt"></i> Crear Ticket
                            </button>
                            <button class="btn btn-secondary" onclick="viewAssignmentReports('${assignment.projectAssignmentId}')">
                                <i class="fa-solid fa-chart-line"></i> Ver Tickets (${assignmentReports.length})
                            </button>
                            <button class="btn btn-info" onclick="viewProjectDetails('${assignment.projectAssignmentId}')">
                                <i class="fa-solid fa-info-circle"></i> Ver Detalles
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        // Si no hay asignaciones
        if (html === '') {
            html = `
                <div class="empty-state">
                    <div class="empty-state-icon"><i class="fa-solid fa-bullseye"></i></div>
                    <div class="empty-state-title">No hay asignaciones</div>
                    <div class="empty-state-desc">Las asignaciones del administrador aparecerán aquí</div>
                </div>
            `;
        }

        container.innerHTML = html;

    } catch (error) {
        console.error('Error en updateAssignmentsList:', error);
    }
}

function updateAssignmentsCount() {
    try {
        const countElement = document.getElementById('assignmentsCount');
        if (countElement) {
            countElement.textContent = userAssignments.length;
        }
    } catch (error) {
        console.error('Error en updateAssignmentsCount:', error);
    }
}

// === GESTIÓN DE REPORTES ===
async function openCreateReportModal(assignmentId) {  // ✅ Agregar async
    try {
        currentAssignmentId = assignmentId;

        const assignment = userAssignments.find(a => {
            if (a.assignmentType === 'support') {
                return a.assignmentId === assignmentId;
            } else if (a.assignmentType === 'project') {
                return a.projectAssignmentId === assignmentId;
            } else if (a.assignmentType === 'task') {
                return a.taskAssignmentId === assignmentId;
            }
            return false;
        });

        if (!assignment) {
            showError('Asignación no encontrada');
            return;
        }

        console.log('✅ Asignación encontrada:', assignment);

        // ✅ Agregar await
        const company = await window.PortalDB.getCompany(assignment.companyId);
        const module = await window.PortalDB.getModule(assignment.moduleId);

        // NUEVO: Llenar información del empleado
        const employeeDisplay = document.getElementById('employeeDisplay');
        if (employeeDisplay) {
            employeeDisplay.innerHTML = `${currentUser.name} (ID: ${currentUser.userId})`;
        }

        const assignmentInfoElement = document.getElementById('selectedAssignmentInfo');
        if (assignmentInfoElement) {
            let assignmentDetails = '';

            if (assignment.assignmentType === 'project') {
                // ✅ Agregar await
                const project = await window.PortalDB.getProject(assignment.projectId);
                assignmentDetails = `
                    <h4><i class="fa-solid fa-bullseye"></i> Proyecto</h4>
                    <p><strong>Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                    <p><strong>Proyecto:</strong> ${project?.name || 'No encontrado'}</p>
                    <p><strong>Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                `;
            }
            else if (assignment.assignmentType === 'task') {
                // ✅ Agregar await
                const support = await window.PortalDB.getSupport(assignment.linkedSupportId);

                assignmentDetails = `
                    <h4><i class="fa-solid fa-tasks"></i> Tarea</h4>
                    <p><strong>Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                    <p><strong>Soporte:</strong> ${support?.name || 'No encontrado'}</p>
                    <p><strong>Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                `;
            }
            else {
                // ✅ Agregar await
                const support = await window.PortalDB.getSupport(assignment.supportId);
                assignmentDetails = `
                    <h4><i class="fa-solid fa-headset"></i> Soporte</h4>
                    <p><strong>Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                    <p><strong>Soporte:</strong> ${support?.name || 'No encontrado'}</p>
                    <p><strong>Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                `;
            }

            assignmentInfoElement.innerHTML = assignmentDetails;
        }

        document.getElementById('reportForm').reset();
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('reportDate').value = today;

        openModal('createReportModal');

    } catch (error) {
        console.error('Error en openCreateReportModal:', error);
        showError('Error al abrir modal de ticket: ' + error.message);
    }
}

function getAssignmentDisplayInfo(assignmentId) {
    let assignmentInfo = {
        assignment: null,
        company: null,
        assignmentType: null,
        specificInfo: null, // soporte o proyecto
        module: null,
        displayData: null
    };

    try {
        // 1️⃣ BUSCAR EN ASIGNACIONES DE SOPORTE PRIMERO
        const supportAssignment = window.PortalDB.getAssignment(assignmentId);
        if (supportAssignment) {
            assignmentInfo.assignment = supportAssignment;
            assignmentInfo.company = window.PortalDB.getCompany(supportAssignment.companyId);
            assignmentInfo.specificInfo = window.PortalDB.getSupport(supportAssignment.supportId);
            assignmentInfo.module = window.PortalDB.getModule(supportAssignment.moduleId);
            assignmentInfo.assignmentType = 'support';

            // Datos para mostrar (igual que en tu dashboard)
            assignmentInfo.displayData = {
                typeIcon: '<i class="fa-solid fa-headset"></i>',
                typeName: 'SOPORTE',
                typeClass: 'support-badge',
                mainTitle: assignmentInfo.specificInfo?.name || 'Soporte no encontrado',
                companyName: assignmentInfo.company?.name || 'Empresa no encontrada',
                moduleName: assignmentInfo.module?.name || 'Módulo no encontrado'
            };
        } else {
            // 2️⃣ SI NO SE ENCUENTRA, BUSCAR EN ASIGNACIONES DE PROYECTO
            const projectAssignment = window.PortalDB.getProjectAssignment(assignmentId);
            if (projectAssignment) {
                assignmentInfo.assignment = projectAssignment;
                assignmentInfo.company = window.PortalDB.getCompany(projectAssignment.companyId);
                assignmentInfo.specificInfo = window.PortalDB.getProject(projectAssignment.projectId);
                assignmentInfo.module = window.PortalDB.getModule(projectAssignment.moduleId);
                assignmentInfo.assignmentType = 'project';

                // Datos para mostrar (igual que en tu dashboard)
                assignmentInfo.displayData = {
                    typeIcon: '<i class="fa-solid fa-folder-open"></i>',
                    typeName: 'PROYECTO',
                    typeClass: 'project-badge',
                    mainTitle: assignmentInfo.specificInfo?.name || 'Proyecto no encontrado',
                    companyName: assignmentInfo.company?.name || 'Empresa no encontrada',
                    moduleName: assignmentInfo.module?.name || 'Módulo no encontrado'
                };
            }
        }
    } catch (error) {
        console.error('Error obteniendo información de asignación:', error);
    }

    return assignmentInfo;
}

async function handleCreateReport(event) {
    event.preventDefault();

    try {
        const modal = event.target.closest('.modal');
        const isEditing = modal?.dataset.isEditing === 'true';
        const editingReportId = modal?.dataset.editingReportId;

        // Obtener datos del formulario
        const formData = {
            title: document.getElementById('reportTitle')?.value?.trim(),
            description: document.getElementById('reportDescription')?.value?.trim(),
            hours: parseFloat(document.getElementById('reportHours')?.value),
            reportDate: document.getElementById('reportDate')?.value
        };

        // Validaciones comunes
        if (!formData.title || !formData.description || !formData.hours || !formData.reportDate) {
            showError('Todos los campos son obligatorios');
            return;
        }

        if (formData.hours <= 0 || formData.hours > 24) {
            showError('Las horas deben estar entre 0.5 y 24');
            return;
        }

        if (isEditing && editingReportId) {
            // ============================================================================
            // MODO EDICIÓN: SOLO GUARDAR CAMBIOS, NO REENVIAR
            // ============================================================================
            console.log('Guardando cambios en reporte rechazado:', editingReportId);

            const result = await editRejectedReport(editingReportId, {
                title: formData.title,
                description: formData.description,
                hours: formData.hours,
                date: formData.reportDate
            });

            if (result.success) {
                cleanupEditingMode(modal);
                closeModal('createReportModal');

                if (window.NotificationUtils) {
                    window.NotificationUtils.success('<i class="fa-solid fa-pencil-alt"></i> Cambios guardados. Puedes reenviar el ticket cuando estés listo.');
                }

                setTimeout(() => {
                    loadUserAssignments();
                    if (typeof updateRejectedReportsSection === 'function') {
                        updateRejectedReportsSection();
                    }
                }, 500);
            }

        } else {
            // ============================================================================
            // MODO CREACIÓN: CREAR REPORTE NUEVO NORMAL
            // ============================================================================

            if (!currentAssignmentId) {
                showError('No se ha seleccionado una asignación');
                return;
            }

            const assignment = userAssignments.find(a => {
                if (a.assignmentType === 'support') return a.assignmentId === currentAssignmentId;
                if (a.assignmentType === 'project') return a.projectAssignmentId === currentAssignmentId;
                if (a.assignmentType === 'task') return a.taskAssignmentId === currentAssignmentId;
                return false;
            });

            if (!assignment) {
                showError('No se encontró la asignación');
                return;
            }

            // ✅ GENERAR reportId único
            const reportId = 'REP' + Math.random().toString(36).substring(2, 6).toUpperCase() + Date.now().toString().slice(-4);

            const reportData = {
                reportId: reportId,
                userId: currentUser.userId,
                assignmentId: currentAssignmentId,
                assignmentType: assignment.assignmentType,
                companyId: assignment.companyId,
                moduleId: assignment.moduleId,
                title: formData.title,
                description: formData.description,
                hours: formData.hours,
                date: formData.reportDate
            };

            if (assignment.assignmentType === 'support') {
                reportData.supportId = assignment.supportId;
            } else if (assignment.assignmentType === 'project') {
                reportData.projectId = assignment.projectId;
            } else if (assignment.assignmentType === 'task') {
                reportData.linkedSupportId = assignment.linkedSupportId;
            }

            console.log('Creando reporte nuevo:', reportData);

            const result = await window.PortalDB.createReport(reportData);

            if (result.success) {
                if (window.NotificationUtils) {
                    window.NotificationUtils.success('¡Ticket creado exitosamente!');
                }

                closeModal('createReportModal');

                setTimeout(() => {
                    loadUserAssignments();
                    if (typeof updateRejectedReportsSection === 'function') {
                        updateRejectedReportsSection();
                    }
                }, 500);
            } else {
                showError('Error al crear ticket: ' + result.message);
            }
        }

    } catch (error) {
        console.error('Error en handleCreateReport:', error);
        showError('Error al procesar ticket: ' + error.message);
    }
}

function cleanupEditingMode(modal) {
    if (!modal) return;

    try {
        // Limpiar marcadores de edición
        modal.dataset.isEditing = 'false';
        modal.dataset.editingReportId = '';

        // Restaurar título original
        const modalTitle = modal.querySelector('.modal-title');
        if (modalTitle) {
            modalTitle.textContent = '<i class="fa-solid fa-file-alt"></i> Crear Ticket de Horas';
        }

        // Restaurar botón original
        const submitButton = modal.querySelector('button[type="submit"]');
        if (submitButton) {
            submitButton.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Enviar Ticket';
            submitButton.style.background = '';
            submitButton.style.borderColor = '';
            submitButton.classList.remove('editing-mode');
        }

        // Remover contenedores de edición
        const infoContainer = modal.querySelector('.editing-info');
        if (infoContainer) {
            infoContainer.remove();
        }

        const feedbackContainer = modal.querySelector('.rejection-feedback');
        if (feedbackContainer) {
            feedbackContainer.remove();
        }

    } catch (error) {
        console.error('Error limpiando modo edición:', error);
    }
}

async function viewAssignmentReports(assignmentId) {
    try {
        const assignment = userAssignments.find(a => {
            if (a.assignmentType === 'support') return a.assignmentId === assignmentId;
            if (a.assignmentType === 'project') return a.projectAssignmentId === assignmentId;
            if (a.assignmentType === 'task') return a.taskAssignmentId === assignmentId;
            return false;
        });

        if (!assignment) {
            showError('Asignación no encontrada');
            return;
        }

        // ✅ Agregar await
        const company = await window.PortalDB.getCompany(assignment.companyId);
        const module = await window.PortalDB.getModule(assignment.moduleId);

        const reportsData = await window.PortalDB.getReportsByAssignment(assignmentId);
        const reports = normalizeReports(reportsData);

        const assignmentInfoElement = document.getElementById('assignmentReportsInfo');
        if (assignmentInfoElement) {
            let assignmentDetails = '';

            if (assignment.assignmentType === 'project') {
                // ✅ Agregar await
                const project = await window.PortalDB.getProject(assignment.projectId);
                assignmentDetails = `
                    <div class="assignment-info-display">
                        <h4><i class="fa-solid fa-file-alt"></i> Información de la Asignación</h4>
                        <p><strong><i class="fa-solid fa-building"></i> Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                        <p><strong><i class="fa-solid fa-bullseye"></i> Proyecto:</strong> ${project?.name || 'No encontrado'}</p>
                        <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                        <p><strong><i class="fa-solid fa-file-alt"></i> Descripción:</strong> ${project?.description || 'Sin descripción'}</p>
                    </div>
                `;
            } else if (assignment.assignmentType === 'task') {
                // ✅ Agregar await
                const support = await window.PortalDB.getSupport(assignment.linkedSupportId);
                assignmentDetails = `
                    <div class="assignment-info-display">
                        <h4><i class="fa-solid fa-file-alt"></i> Información de la Asignación</h4>
                        <p><strong><i class="fa-solid fa-building"></i> Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                        <p><strong><i class="fa-solid fa-headset"></i> Soporte:</strong> ${support?.name || 'No encontrado'}</p>
                        <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                        <p><strong><i class="fa-solid fa-clipboard-list"></i> Descripción:</strong> ${assignment.descripcion || 'Sin descripción'}</p>
                    </div>
                `;
            } else {
                // ✅ Agregar await
                const support = await window.PortalDB.getSupport(assignment.supportId);
                assignmentDetails = `
                    <div class="assignment-info-display">
                        <h4><i class="fa-solid fa-file-alt"></i> Información de la Asignación</h4>
                        <p><strong><i class="fa-solid fa-building"></i> Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                        <p><strong><i class="fa-solid fa-headset"></i> Soporte:</strong> ${support?.name || 'No encontrado'}</p>
                        <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                    </div>
                `;
            }

            assignmentInfoElement.innerHTML = assignmentDetails;
        }

        // Mostrar lista de reportes...
        const reportsListElement = document.getElementById('reportsList');
        if (reportsListElement) {
            if (reports.length === 0) {
                reportsListElement.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon"><i class="fa-solid fa-file-alt"></i></div>
                        <div class="empty-state-title">No hay Tickets</div>
                        <div class="empty-state-desc">No has creado tickets para esta asignación</div>
                    </div>
                `;
            } else {
                reportsListElement.innerHTML = '<h4><i class="fa-solid fa-chart-line"></i> Tickets Enviados</h4>';

                reports.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

                reports.forEach(report => {
                    const reportDiv = document.createElement('div');
                    reportDiv.className = 'report-item';
                    reportDiv.innerHTML = `
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                            <h5 style="margin: 0; color: #2c3e50;">${report.title}</h5>
                            <span class="report-status status-${report.status.toLowerCase()}">${report.status}</span>
                        </div>
                        <p style="margin: 5px 0; color: #666; font-size: 0.9em;">
                            <strong><i class="fa-solid fa-clock"></i> Horas:</strong> ${report.hours}h | 
                            <strong><i class="fa-solid fa-calendar"></i> Fecha:</strong> ${window.DateUtils.formatDate(report.reportDate)} |
                            <strong><i class="fa-solid fa-paper-plane"></i> Enviado:</strong> ${window.DateUtils.formatDateTime(report.createdAt)}
                        </p>
                        <p style="margin: 10px 0 0 0; color: #555; font-size: 0.9em; line-height: 1.4;">
                            ${report.description}
                        </p>
                        ${report.feedback ? `
                            <div style="background: var(--gray-50); padding: 10px; border-radius: 6px; border-left: 3px solid var(--accent-color); margin-top: 10px;">
                                <strong style="color: var(--accent-color);">Comentarios de revisión:</strong>
                                <p style="margin: 5px 0 0 0; color: var(--gray-600);">${report.feedback}</p>
                            </div>
                        ` : ''}
                        <div style="margin-top:10px;">
                            <button class="btn btn-sm" style="background: var(--primary-light); color: white; padding: 5px 10px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.85em;" onclick="if(window.chatWidget) window.chatWidget.setContext('${report.reportId || report.id}', true, 'Chat de Ticket: ${report.reportId || report.id}')">
                                <i class="fa-solid fa-comments"></i> Chat del Ticket
                            </button>
                        </div>
                    `;
                    reportsListElement.appendChild(reportDiv);
                });
            }
        }

        if (window.ModalUtils) {
            window.ModalUtils.open('viewReportsModal');
        }

    } catch (error) {
        console.error('Error en viewAssignmentReports:', error);
        showError('Error al ver reportes: ' + error.message);
        showError('Error al guardar cambios: ' + result.message);
    }
}

// === UTILIDADES MEJORADAS PARA MODALES ===
function closeModal(modalId) {
    try {
        const modal = document.getElementById(modalId);
        if (modal) {
            // Animación de salida
            modal.style.animation = 'fadeOut 0.3s ease';

            setTimeout(() => {
                modal.style.display = 'none';
                modal.style.animation = '';

                // Restaurar scroll del body
                document.body.style.overflow = 'auto';

                // Limpiar formularios
                const forms = modal.querySelectorAll('form');
                forms.forEach(form => form.reset());
            }, 300);
        }

        // Limpiar variables de estado
        if (modalId === 'createReportModal') {
            currentAssignmentId = null;
        }

    } catch (error) {
        console.error('Error en closeModal:', error);
    }
}

// Función mejorada para abrir modales
function openModal(modalId) {
    try {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'block';

            // Prevenir scroll del body cuando el modal está abierto
            document.body.style.overflow = 'hidden';

            // Focus en el primer input del modal
            const firstInput = modal.querySelector('input, select, textarea');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 100);
            }
        }
    } catch (error) {
        console.error('Error en openModal:', error);
    }
}

function logout() {
    try {
        if (window.AuthSys) {
            window.AuthSys.logout();
        } else {
            window.location.href = window.location.protocol === 'file:' ? '../index.html' : '/';
        }
    } catch (error) {
        console.error('Error en logout:', error);
        window.location.href = window.location.protocol === 'file:' ? '../index.html' : '/';
    }
}

// === FUNCIONES AUXILIARES PARA PROYECTOS ===
function openProjectReportModal(projectAssignmentId) {
    console.log('Abriendo modal de reporte para proyecto:', projectAssignmentId);
    // ✅ CORRECTO: Usar la función que realmente existe
    openCreateReportModal(projectAssignmentId);
}

async function viewProjectDetails(projectAssignmentId) {  // ✅ Agregar async
    const assignment = userAssignments.find(a => a.projectAssignmentId === projectAssignmentId);

    if (!assignment) {
        window.NotificationUtils.error('No se encontró la asignación del proyecto');
        return;
    }

    // ✅ Agregar await
    const project = await window.PortalDB.getProject(assignment.projectId);
    const company = await window.PortalDB.getCompany(assignment.companyId);
    const module = await window.PortalDB.getModule(assignment.moduleId);

    const details = `
   DETALLES DEL PROYECTO
════════════════════════════
   Proyecto: ${project?.name || 'No encontrado'}
   Cliente: ${company?.name || 'No encontrado'}  
   Módulo: ${module?.name || 'No encontrado'}
   Descripción: ${project?.description || 'Sin descripción'}
   Fecha de asignación: ${window.DateUtils.formatDate(assignment.createdAt)}
   ID de asignación: ${assignment.projectAssignmentId}
    `;

    if (window.ModalUtils && window.ModalUtils.showInfo) {
        window.ModalUtils.showInfo('Detalles del Proyecto', details);
    } else {
        alert(details);
    }
}

// === ACTUALIZAR CONTADOR EN SIDEBAR ===
function updateAssignmentsCount() {
    const badge = document.getElementById('assignmentsCount');
    if (badge) {
        badge.textContent = userAssignments.length;
    }
}

// ============================================================================
// SISTEMA DE REPORTES RECHAZADOS
// ============================================================================

/**
 * Cargar reportes rechazados del usuario actual
 */
async function loadRejectedReports() {
    try {
        // ✅ CORRECCIÓN: Convertir a array si viene como objeto
        const allReportsData = await window.PortalDB.getReports();
        const allReports = normalizeReports(allReportsData);

        const rejectedReports = allReports.filter(r =>
            r.userId === currentUser.userId && r.status === 'Rechazado'
        );

        console.log('📋 Reportes rechazados encontrados:', rejectedReports.length);
        return rejectedReports;

    } catch (error) {
        console.error('Error cargando reportes rechazados:', error);
        return [];
    }
}

/**
 * Editar un reporte rechazado
 */
// Línea ~1120-1180

async function editRejectedReport(reportId, updateData) {  // ✅ Agregar async
    try {
        if (!currentUser || !window.PortalDB) {
            throw new Error('Usuario no autenticado o PortalDB no disponible');
        }

        // ✅ Buscar el reporte correctamente en MongoDB
        const allReportsData = await window.PortalDB.getReports();
        const allReports = normalizeReports(allReportsData);

        const report = allReports.find(r => r.reportId === reportId);

        if (!report) {
            throw new Error('Reporte no encontrado');
        }

        if (report.userId !== currentUser.userId) {
            throw new Error('No tienes permisos para editar este reporte');
        }

        if (report.status !== 'Rechazado') {
            throw new Error('Solo se pueden editar reportes rechazados');
        }

        // Validaciones
        if (!updateData.title || !updateData.description || !updateData.hours || !updateData.date) {
            throw new Error('Todos los campos son obligatorios');
        }

        if (updateData.hours < 0.5 || updateData.hours > 24) {
            throw new Error('Las horas deben estar entre 0.5 y 24');
        }

        // ✅ Actualizar el reporte en MongoDB
        const result = await window.PortalDB.updateReport(reportId, {
            title: updateData.title,
            description: updateData.description,
            hours: updateData.hours,
            date: updateData.date,
            // NO cambiar el status aquí, eso lo hace resubmitReport
            updatedAt: new Date().toISOString()
        });

        if (result.success) {
            console.log('✅ Cambios guardados en reporte rechazado:', reportId);
            return result;
        } else {
            throw new Error(result.message);
        }

    } catch (error) {
        console.error('❌ Error editando reporte:', error);
        return { success: false, message: error.message };
    }
}

/**
 * Reenviar un reporte rechazado
 */
// Línea ~1195-1240

async function resubmitRejectedReport(reportId) {  // ✅ Agregar async
    try {
        if (!currentUser || !window.PortalDB) {
            throw new Error('Usuario no autenticado o PortalDB no disponible');
        }

        // ✅ Buscar el reporte correctamente en MongoDB
        const allReportsData = await window.PortalDB.getReports();
        const allReports = normalizeReports(allReportsData);

        const report = allReports.find(r => r.reportId === reportId);

        if (!report) {
            throw new Error('Ticket no encontrado');
        }

        if (report.userId !== currentUser.userId) {
            throw new Error('No tienes permisos para reenviar este ticket');
        }

        if (report.status !== 'Rechazado') {
            throw new Error('Solo se pueden reenviar reportes rechazados');
        }

        // ✅ Reenviar el reporte (cambiar status a "Pendiente" o "Resubmitted")
        const result = await window.PortalDB.updateReport(reportId, {
            status: 'Pendiente',  // O "Resubmitted" si prefieres
            resubmittedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        if (result.success) {
            console.log('✅ Reporte reenviado:', reportId);

            if (window.NotificationUtils) {
                window.NotificationUtils.success('Ticket reenviado al administrador para revisión');
            }

            // Actualizar la vista
            setTimeout(() => {
                loadUserAssignments();
                updateRejectedReportsSection();
            }, 500);

            return result;
        } else {
            throw new Error(result.message);
        }

    } catch (error) {
        console.error('❌ Error reenviando reporte:', error);
        if (window.NotificationUtils) {
            window.NotificationUtils.error('Error: ' + error.message);
        }
        return { success: false, message: error.message };
    }
}

/**
 * Abrir modal para editar reporte rechazado
 */
// Línea ~1230-1320

async function openEditRejectedReportModal(reportId) {
    try {
        console.log('🔍 Buscando ticket rechazado:', reportId);

        // Buscar en MongoDB
        const allReportsData = await window.PortalDB.getReports();
        const allReports = normalizeReports(allReportsData);

        const report = allReports.find(r => r.reportId === reportId);

        if (!report) {
            console.error('❌ Ticket no encontrado:', reportId);
            showError('Ticket no encontrado');
            return;
        }

        console.log('✅ Ticket encontrado:', report);

        // Buscar la asignación completa
        const assignment = userAssignments.find(a => {
            if (report.assignmentType === 'support') return a.assignmentId === report.assignmentId;
            if (report.assignmentType === 'project') return a.projectAssignmentId === report.assignmentId;
            if (report.assignmentType === 'task') return a.taskAssignmentId === report.assignmentId;
            return false;
        });

        if (!assignment) {
            console.error('❌ Asignación no encontrada para el reporte');
            showError('No se encontró la asignación asociada al ticket');
            return;
        }

        console.log('✅ Asignación encontrada:', assignment);

        // Configurar el modal
        currentAssignmentId = report.assignmentId;
        const modal = document.getElementById('createReportModal');

        // ✅ CARGAR INFORMACIÓN DE LA ASIGNACIÓN EN EL MODAL (en lugar de loadAssignmentInfoInModal)
        const company = await window.PortalDB.getCompany(assignment.companyId);
        const module = await window.PortalDB.getModule(assignment.moduleId);

        // Llenar información del empleado
        const employeeDisplay = document.getElementById('employeeDisplay');
        if (employeeDisplay) {
            employeeDisplay.innerHTML = `${currentUser.name} (ID: ${currentUser.userId})`;
        }

        // Llenar información de la asignación
        const assignmentInfoElement = document.getElementById('selectedAssignmentInfo');
        if (assignmentInfoElement) {
            let assignmentDetails = '';

            if (assignment.assignmentType === 'project') {
                const project = await window.PortalDB.getProject(assignment.projectId);
                assignmentDetails = `
                    <h4><i class="fa-solid fa-bullseye"></i> Proyecto</h4>
                    <p><strong>Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                    <p><strong>Proyecto:</strong> ${project?.name || 'No encontrado'}</p>
                    <p><strong>Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                `;
            } else if (assignment.assignmentType === 'task') {
                const support = await window.PortalDB.getSupport(assignment.linkedSupportId);
                assignmentDetails = `
                    <h4><i class="fa-solid fa-tasks"></i> Tarea</h4>
                    <p><strong>Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                    <p><strong>Soporte:</strong> ${support?.name || 'No encontrado'}</p>
                    <p><strong>Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                `;
            } else {
                const support = await window.PortalDB.getSupport(assignment.supportId);
                assignmentDetails = `
                    <h4><i class="fa-solid fa-headset"></i> Soporte</h4>
                    <p><strong>Empresa:</strong> ${company?.name || 'No encontrada'}</p>
                    <p><strong>Soporte:</strong> ${support?.name || 'No encontrado'}</p>
                    <p><strong>Módulo:</strong> ${module?.name || 'No encontrado'}</p>
                `;
            }

            assignmentInfoElement.innerHTML = assignmentDetails;
        }

        // Pre-cargar datos del reporte
        document.getElementById('reportTitle').value = report.title || '';
        document.getElementById('reportDescription').value = report.description || '';
        document.getElementById('reportHours').value = report.hours || '';
        document.getElementById('reportDate').value = report.date ? report.date.split('T')[0] : '';

        // Marcar el modal como modo edición
        modal.dataset.isEditing = 'true';
        modal.dataset.editingReportId = reportId;

        // Cambiar el título del modal
        const modalTitle = modal.querySelector('.modal-title');
        if (modalTitle) {
            modalTitle.innerHTML = '<i class="fa-solid fa-edit"></i> Editar Ticket Rechazado';
        }

        // Cambiar el texto del botón submit
        const submitBtn = modal.querySelector('.btn-submit');
        if (submitBtn) {
            submitBtn.innerHTML = '<i class="fa-solid fa-save"></i> Guardar Cambios';
        }

        // Agregar feedback del admin si existe
        if (report.feedback) {
            const feedbackHtml = `
                        <div class="form-section feedback-section" style="background: var(--gray-100); border-left: 4px solid var(--warning-color); padding: 15px; margin-bottom: 20px;">
                    <div class="section-title" style="color: var(--warning-color);">
                        <i class="fa-solid fa-comment-dots"></i> Comentarios del Administrador
                    </div>
                    <p style="margin: 10px 0 0 0; color: var(--gray-700);">${report.feedback}</p>
                </div>
            `;

            // Insertar antes del primer form-section
            const firstSection = modal.querySelector('.form-section');
            if (firstSection) {
                firstSection.insertAdjacentHTML('beforebegin', feedbackHtml);
            }
        }

        // Mostrar el modal
        modal.style.display = 'flex';

        console.log('✅ Modal abierto en modo edición');

    } catch (error) {
        console.error('❌ Error abriendo modal de edición:', error);
        showError('Error al abrir ticket: ' + error.message);
    }
}

/**
 * Reenvío rápido de reporte sin edición
 */
// Línea ~1345-1370

async function quickResubmitReport(reportId) {  // ✅ Agregar async
    const ok = await window.ArvicDialog.confirm({
        title: 'Reenviar Reporte a Revisión',
        message: '¿Estás seguro de que quieres reenviar este ticket al administrador para nueva revisión?\n\nEl reporte cambiará de estado "Rechazado" a "Pendiente".',
        confirmText: 'Reenviar',
        variant: 'primary',
        icon: 'fa-rotate'
    });
    if (!ok) {
        return;
    }

    const result = await resubmitRejectedReport(reportId);  // ✅ Agregar await

    if (result.success) {
        // Mensaje más claro
        if (window.NotificationUtils) {
            window.NotificationUtils.success('<i class="fa-solid fa-redo"></i> Reporte reenviado exitosamente. El administrador lo revisará nuevamente.');
        }

        // Actualizar la vista
        setTimeout(() => {
            if (typeof loadUserAssignments === 'function') {
                loadUserAssignments();
            }
            if (typeof updateRejectedReportsSection === 'function') {
                updateRejectedReportsSection();
            }
        }, 500);
    }
}

/**
 * Actualizar la sección de reportes rechazados en la vista
 */
// Línea ~1148

// Línea ~1148

async function updateRejectedReportsSection() {
    // Bloque legacy desactivado: los rechazos se gestionan de forma unificada en #rejectedTimesheetsAlert (checkRejectedTimesheets)
    const container = document.getElementById('rejectedReportsSection');
    if (container) {
        container.style.display = 'none';
    }
    const rejectedContainer = document.getElementById('rejectedReportsContainer');
    if (rejectedContainer) {
        rejectedContainer.innerHTML = '';
    }
    return;
}

/**
 * Renderizar tarjeta de reporte rechazado
 */
// Línea ~1402

async function renderRejectedReportCard(report) {
    console.log('🎨 Iniciando renderizado de tarjeta para:', report.reportId);

    const card = document.createElement('div');
    card.className = 'rejected-report-card';

    console.log('📋 Buscando asignación para:', report.assignmentId, 'tipo:', report.assignmentType);

    const assignment = userAssignments.find(a => {
        if (report.assignmentType === 'support') return a.assignmentId === report.assignmentId;
        if (report.assignmentType === 'project') return a.projectAssignmentId === report.assignmentId;
        if (report.assignmentType === 'task') return a.taskAssignmentId === report.assignmentId;
        return false;
    });

    console.log('✅ Asignación encontrada:', assignment);

    if (!assignment) {
        console.log('⚠️ No se encontró asignación para el reporte rechazado');
    }

    const company = assignment ? await window.PortalDB.getCompany(assignment.companyId) : null;
    console.log('🏢 Company:', company);

    const module = assignment ? await window.PortalDB.getModule(assignment.moduleId) : null;
    console.log('🧩 Module:', module);

    let typeInfo = '';

    if (report.assignmentType === 'support' && assignment) {
        console.log('🔧 Cargando info de soporte...');
        const support = await window.PortalDB.getSupport(assignment.supportId);
        console.log('🛠️ Support:', support);

        typeInfo = `
            <p><strong><i class="fa-solid fa-headset"></i> Soporte:</strong> ${support?.name || 'Soporte no encontrado'}</p>
            <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'Módulo no encontrado'}</p>
        `;
    } else if (report.assignmentType === 'project' && assignment) {
        console.log('📂 Cargando info de proyecto...');
        const project = await window.PortalDB.getProject(assignment.projectId);
        console.log('📊 Project:', project);

        typeInfo = `
            <p><strong><i class="fa-solid fa-diagram-project"></i> Proyecto:</strong> ${project?.name || 'Proyecto no encontrado'}</p>
            <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'Módulo no encontrado'}</p>
        `;
    } else if (report.assignmentType === 'task' && assignment) {
        console.log('📋 Cargando info de tarea...');
        const support = await window.PortalDB.getSupport(assignment.linkedSupportId);
        console.log('🛠️ Linked Support:', support);

        typeInfo = `
            <p><strong><i class="fa-solid fa-tasks"></i> Tarea vinculada a:</strong> ${support?.name || 'Soporte no encontrado'}</p>
            <p><strong><i class="fa-solid fa-puzzle-piece"></i> Módulo:</strong> ${module?.name || 'Módulo no encontrado'}</p>
        `;
    }

    const typeLabel = report.assignmentType === 'support' ? 'SOPORTE' :
        report.assignmentType === 'project' ? 'PROYECTO' : 'TAREA';
    const typeClass = report.assignmentType === 'support' ? 'badge-support' :
        report.assignmentType === 'project' ? 'badge-project' : 'badge-task';

    console.log('🎨 Generando HTML de la tarjeta...');

    card.innerHTML = `
        <div class="rejected-report-header">
            <div class="rejected-report-title">
                <i class="fa-solid fa-ban"></i>
                <h3>${company?.name || 'Empresa no encontrada'}</h3>
                <span class="badge ${typeClass}">${typeLabel}</span>
                <span class="badge badge-rejected">RECHAZADO</span>
            </div>
        </div>
        <div class="rejected-report-body">
            <div class="rejected-report-info">
                ${typeInfo}
                <p><strong><i class="fa-solid fa-file-alt"></i> Ticket:</strong> ${report.title || report.description?.substring(0, 50) || 'Sin título'}</p>
                <p><strong><i class="fa-solid fa-clock"></i> Horas:</strong> ${report.hours} hrs | <strong><i class="fa-solid fa-calendar"></i> Fecha:</strong> ${window.DateUtils.formatDate(report.reportDate)}</p>
            </div>
            <div class="rejected-feedback">
                <h4><i class="fa-solid fa-comment-dots"></i> Comentarios del Administrador:</h4>
                <div class="feedback-content">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    <p>${report.feedback || 'Sin comentarios'}</p>
                </div>
            </div>
            <div class="rejected-report-actions">
                <button class="btn btn-warning" onclick="openEditRejectedReportModal('${report.reportId}')">
                    <i class="fa-solid fa-edit"></i> EDITAR
                </button>
                <button class="btn btn-success" onclick="resubmitRejectedReport('${report.reportId}')">
                    <i class="fa-solid fa-paper-plane"></i> REENVIAR
                </button>
            </div>
        </div>
    `;

    console.log('✅ Tarjeta HTML generada');

    return card;
}

function formatReportDate(report) {
    try {
        if (report.reportDate) {
            return new Date(report.reportDate).toLocaleDateString('es-ES');
        } else if (report.date) {
            return new Date(report.date).toLocaleDateString('es-ES');
        } else if (report.createdAt) {
            return new Date(report.createdAt).toLocaleDateString('es-ES');
        }
        return 'Fecha no disponible';
    } catch (error) {
        return 'Fecha inválida';
    }
}

function renderRejectionFeedback(report) {
    if (!report.feedback) {
        return '';
    }

    return `
        <div class="rejection-feedback" style="
            background: var(--gray-50); 
            border: 1px solid var(--accent-color); 
            border-radius: 6px; 
            padding: 12px; 
            margin-bottom: 15px;
        ">
            <strong style="color: var(--accent-color);"><i class="fa-solid fa-comments"></i> Comentarios del Administrador:</strong><br>
            <span style="color: var(--gray-600);">${report.feedback}</span>
        </div>
    `;
}

function renderReportActions(reportId) {
    return `
        <div class="assignment-actions report-actions" style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 15px;">
            <button class="btn btn-primary" onclick="openEditRejectedReportModal('${reportId}')" style="
                background: var(--warning-color); 
                color: white; 
                border: none; 
                padding: 8px 16px; 
                border-radius: 6px; 
                cursor: pointer;
            ">
                <i class="fa-solid fa-pencil-alt"></i> Editar
            </button>
            <button class="btn btn-secondary" onclick="quickResubmitReport('${reportId}')" style="
                background: var(--success-color); 
                color: white; 
                border: none; 
                padding: 8px 16px; 
                border-radius: 6px; 
                cursor: pointer;
            ">
                <i class="fa-solid fa-redo"></i> Reenviar
            </button>
        </div>
    `;
}

/**
 * Normalizar campos de reporte para compatibilidad
 * MongoDB puede usar "date" o "reportDate", "title" puede estar vacío
 */
function normalizeReport(report) {
    return {
        ...report,
        // ✅ Asegurar que siempre haya "title"
        title: report.title || report.description?.substring(0, 50) || 'Sin título',

        // ✅ Unificar fecha: priorizar reportDate, luego date
        reportDate: report.reportDate || report.date || report.createdAt,

        // ✅ También agregar "date" para compatibilidad inversa
        date: report.date || report.reportDate || report.createdAt,

        // ✅ Asegurar que hours sea número
        hours: parseFloat(report.hours) || 0
    };
}

/**
 * Normalizar array de reportes
 */
function normalizeReports(reports) {
    const reportsArray = Array.isArray(reports)
        ? reports
        : Object.values(reports || {});

    return reportsArray.map(normalizeReport);
}

// Exportar nuevas funciones
window.getAssignmentDisplayInfo = getAssignmentDisplayInfo;
window.renderRejectedReportCard = renderRejectedReportCard;
window.updateRejectedReportsSection = updateRejectedReportsSection;
window.formatReportDate = formatReportDate;

// Exportar funciones globalmente
window.loadRejectedReports = loadRejectedReports;
window.editRejectedReport = editRejectedReport;
window.resubmitRejectedReport = resubmitRejectedReport;
window.openEditRejectedReportModal = openEditRejectedReportModal;
window.quickResubmitReport = quickResubmitReport;
window.cleanupEditingMode = cleanupEditingMode;


// === FUNCIONES EXPORTADAS GLOBALMENTE ===
window.openCreateReportModal = openCreateReportModal;
window.viewAssignmentReports = viewAssignmentReports;
window.closeModal = closeModal;
window.logout = logout;
window.hideError = hideError;

window.openProjectReportModal = openProjectReportModal;
window.viewProjectDetails = viewProjectDetails;

window.silentDataRefresh = silentDataRefresh;
window.updateCountersOnly = updateCountersOnly;

window.normalizeReport = normalizeReport;
window.normalizeReports = normalizeReports;

console.log('✅ Funciones del consultor exportadas globalmente');

// ==============================================
// TIMESHEET SEMANAL — SISTEMA DE CUADRÍCULA
// ==============================================

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
let currentWeekStart = null; // Date object for Monday of current week
let timesheetDraft = {}; // { rowId: { rowId, assignmentId, ticket, days: { mon: {hours,detail}, ... } } }
let activeDetailPopover = null;
let activeDetailBackdrop = null;
let consultorPendingTickets = [];
let consultorTicketHoursMap = {};
let consultorTicketsLoaded = false;
let manualTicketRowIds = new Set();

function escapeConsultorAttr(val) {
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizeTicketKey(code) {
    return String(code || '').trim().toUpperCase();
}

async function loadConsultorPendingTickets(force = false) {
    if (!window.PortalDB || typeof window.PortalDB.getPendingTickets !== 'function') return;
    if (consultorTicketsLoaded && !force) return;
    try {
        const res = await window.PortalDB.getPendingTickets({ status: 'active' });
        if (res && res.success) {
            consultorPendingTickets = Array.isArray(res.data) ? res.data : [];
            consultorTicketHoursMap = res.hoursByTicket || {};
            consultorTicketsLoaded = true;
        }
    } catch (err) {
        console.warn('No se pudieron cargar tickets pendientes:', err);
    }
}

function getAccumulatedHoursForTicket(ticketCode) {
    const norm = normalizeTicketKey(ticketCode);
    if (!norm) return { total: 0, weekTotal: 0, rowsCount: 0 };

    let weekDraftHours = 0;
    let rowsCount = 0;
    Object.values(timesheetDraft || {}).forEach(r => {
        if (!r || normalizeTicketKey(r.ticket) !== norm) return;
        rowsCount++;
        DAY_KEYS.forEach(dk => {
            weekDraftHours += Number(r.days?.[dk]?.hours) || 0;
        });
    });

    let weekSavedInDbHours = 0;
    if (currentWeekStart && window.PortalDB?.cache?.reports) {
        const weekStartStr = toISODate(currentWeekStart);
        const weekEndStr = toISODate(getSunday(currentWeekStart));
        Object.values(window.PortalDB.cache.reports).forEach(rep => {
            if (!rep || rep.status === 'Rechazado') return;
            const repTicket = (rep.ticket && String(rep.ticket).trim()) || deserializeDescription(rep.description || '').ticket;
            if (normalizeTicketKey(repTicket) !== norm) return;
            const dStr = String(rep.reportDate || rep.date || '').split('T')[0];
            if (dStr >= weekStartStr && dStr <= weekEndStr) {
                weekSavedInDbHours += Number(rep.hours) || 0;
            }
        });
    }

    const dbTotal = Number(consultorTicketHoursMap?.[norm]?.totalHours || 0);
    const total = Math.max(weekDraftHours, Number((dbTotal - weekSavedInDbHours + weekDraftHours).toFixed(2)));
    return {
        total: Number(total.toFixed(2)),
        weekTotal: Number(weekDraftHours.toFixed(2)),
        rowsCount
    };
}

function updateTicketAccumulatedBadges() {
    // Oculto intencionalmente para el rol de consultor (no exponer horas acumuladas por ticket)
    document.querySelectorAll('.ts-ticket-accum').forEach(el => {
        el.style.display = 'none';
    });
}

// Funciones de utilidad para codificar/decodificar tickets en la descripción del reporte de MongoDB
function serializeDescription(ticket, detail) {
    if (ticket && ticket.trim()) {
        return `[TICKET:${ticket.trim()}] ${detail || ''}`;
    }
    return detail || '';
}

function deserializeDescription(description) {
    const match = description?.match(/^\[TICKET:(.*?)\] (.*)$/);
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
}

/**
 * Get Monday of the week containing the given date
 */
function getMonday(d) {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
}

/**
 * Get the Sunday (end) of a week given its Monday
 */
function getSunday(monday) {
    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    return sunday;
}

/**
 * Format date as "dd MMM"
 */
function formatShortDate(date) {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return date.getDate() + ' ' + months[date.getMonth()];
}

/**
 * Genera un rowId único e inmutable para una fila del timesheet.
 * No debe depender de ningún dato mutable (ticket, assignmentId, etc.)
 * para evitar que cambie de identidad mientras el usuario edita la fila.
 */
function generateRowId() {
    return `row_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Format date as YYYY-MM-DD
 */
function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

/**
 * Get day index (0=Mon, 6=Sun) for today relative to current week
 */
function getTodayDayIndex() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (!currentWeekStart) return -1;
    const diff = Math.floor((today - currentWeekStart) / 86400000);
    if (diff < 0 || diff > 6) return -1;
    return diff;
}

let currentWeekPermission = null;

/**
 * Obtiene fecha y hora actual en zona horaria oficial de México (America/Mexico_City)
 */
function getMexicoNowInfo() {
    const now = new Date();
    try {
        const fmt = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Mexico_City',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
        const parts = {};
        for (const p of fmt.formatToParts(now)) {
            if (p.type !== 'literal') parts[p.type] = p.value;
        }
        const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
        const todayDate = new Date(dateStr + 'T00:00:00');
        return {
            dateStr,
            todayDate,
            dayOfWeek: todayDate.getDay(), // 0=Dom..6=Sáb
            hour: Number(parts.hour === '24' ? 0 : parts.hour)
        };
    } catch (_) {
        const todayDate = new Date();
        todayDate.setHours(0, 0, 0, 0);
        return {
            dateStr: toISODate(todayDate),
            todayDate,
            dayOfWeek: todayDate.getDay(),
            hour: now.getHours()
        };
    }
}

function addDaysToISO(dateStr, days) {
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return toISODate(d);
}

/**
 * Evalúa ventana de envío semanal en hora de México:
 * - Estándar (L-V): abre Viernes, cierra Sábado 23:59
 * - Con fin de semana autorizado: cierra Lunes 23:59 de la semana siguiente
 * - Con prórroga vigente: abierto como envío extemporáneo
 */
function evaluateClientSubmissionWindow(weekStartStr, permission) {
    const mx = getMexicoNowInfo();
    const allowWeekend = Boolean(permission && permission.allowWeekend);
    const lateActive = Boolean(
        permission &&
        permission.allowLateSubmission &&
        (!permission.lateExpiresAt || new Date(permission.lateExpiresAt).getTime() > Date.now())
    );

    const fridayStr = addDaysToISO(weekStartStr, 4);
    const saturdayStr = addDaysToISO(weekStartStr, 5);
    const mondayNextStr = addDaysToISO(weekStartStr, 7);
    const deadlineDateStr = allowWeekend ? mondayNextStr : saturdayStr;

    const isBeforeFriday = mx.dateStr < fridayStr;
    const isAfterDeadline = mx.dateStr > deadlineDateStr;

    if (lateActive) {
        return { canSubmit: true, isBeforeFriday: false, isExpired: false, isLate: isAfterDeadline, allowWeekend, deadlineDateStr, lateActive: true };
    }
    if (isBeforeFriday) {
        return { canSubmit: false, isBeforeFriday: true, isExpired: false, isLate: false, allowWeekend, deadlineDateStr, lateActive: false };
    }
    if (isAfterDeadline) {
        return { canSubmit: false, isBeforeFriday: false, isExpired: true, isLate: true, allowWeekend, deadlineDateStr, lateActive: false };
    }
    return { canSubmit: true, isBeforeFriday: false, isExpired: false, isLate: false, allowWeekend, deadlineDateStr, lateActive: false };
}

/**
 * Check if a day index is editable
 * Rules:
 * - Lunes a Viernes (0..4): editables hasta hoy (sin días futuros).
 * - Sábado y Domingo (5..6): bloqueados por defecto salvo permiso allowWeekend del Administrador.
 * - Semanas vencidas: bloqueadas salvo que el timesheet sea Rechazado o tenga prórroga extemporánea vigente.
 */
function isDayEditable(dayIndex, existingTs = null) {
    if (!currentWeekStart) return false;
    const mx = getMexicoNowInfo();
    const weekStartStr = toISODate(currentWeekStart);
    const ts = existingTs || window.PortalDB?.getTimesheetByWeek?.(currentUser?.userId, weekStartStr);
    const win = evaluateClientSubmissionWindow(weekStartStr, currentWeekPermission);

    // 1. Fin de semana (Sáb=5, Dom=6): bloqueado salvo permiso autorizado por Admin
    if ((dayIndex === 5 || dayIndex === 6) && !win.allowWeekend) {
        return false;
    }

    // 2. Si la ventana de envío ya venció, solo editable si el Admin rechazó/habilitó corrección o dio prórroga vigente
    if (win.isExpired && (!ts || ts.status !== 'Rechazado')) {
        return false;
    }

    // 3. No permitir capturar días futuros respecto a la fecha actual en México
    const cellDateStr = addDaysToISO(weekStartStr, dayIndex);
    return cellDateStr <= mx.dateStr;
}

function renderTimesheetPolicyBanner(weekStartStr, weekStatus, win, hasSubmittedInWeek) {
    const banner = document.getElementById('timesheetPolicyBanner');
    if (!banner) return;

    const mx = getMexicoNowInfo();
    const perm = currentWeekPermission || {};
    const messages = [];
    const actions = [];

    // 1. Estado de Fin de Semana
    if (win.allowWeekend) {
        messages.push('<span style="color:#047857; font-weight:600;"><i class="fa-solid fa-unlock"></i> Fin de semana (Sáb/Dom) habilitado — Cierre: Lunes ' + win.deadlineDateStr + ' 23:59</span>');
    } else if (perm.weekendRequested) {
        messages.push('<span style="color:#b45309; font-weight:600;"><i class="fa-solid fa-hourglass-half"></i> Solicitud de fin de semana enviada (pendiente de autorización)</span>');
    } else if (!win.isExpired) {
        messages.push('<span style="color:#475569;"><i class="fa-solid fa-lock"></i> Captura estándar <strong>Lunes a Viernes</strong> (Sáb/Dom requieren permiso del Admin)</span>');
        actions.push(`<button type="button" class="btn btn-secondary" style="padding:5px 12px; font-size:0.78rem;" onclick="requestConsultorWeekPermission('${weekStartStr}', 'weekend')"><i class="fa-solid fa-calendar-plus"></i> Solicitar Fin de Semana</button>`);
    }

    // 2. Estado de Ventana / Vencimiento / Recordatorio de Viernes
    if (win.lateActive && win.isLate) {
        const expStr = perm.lateExpiresAt ? new Date(perm.lateExpiresAt).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
        messages.push(`<span style="color:#1d4ed8; font-weight:600;"><i class="fa-solid fa-clock-rotate-left"></i> Prórroga extemporánea activa${expStr ? ' hasta ' + expStr : ''}</span>`);
    } else if (win.isExpired && weekStatus !== 'Aprobado' && weekStatus !== 'Pendiente' && weekStatus !== 'Rechazado') {
        if (perm.lateRequested) {
            messages.push('<span style="color:#b45309; font-weight:600;"><i class="fa-solid fa-hourglass-half"></i> Solicitud de envío extemporáneo enviada al Administrador</span>');
        } else {
            messages.push('<span style="color:#dc2626; font-weight:600;"><i class="fa-solid fa-triangle-exclamation"></i> Plazo de envío semanal vencido (' + win.deadlineDateStr + ' 23:59 MX)</span>');
            actions.push(`<button type="button" class="btn btn-primary" style="padding:5px 12px; font-size:0.78rem; background:#dc2626; border-color:#dc2626;" onclick="requestConsultorWeekPermission('${weekStartStr}', 'late')"><i class="fa-solid fa-key"></i> Solicitar envío extemporáneo</button>`);
        }
    } else if (win.canSubmit && !hasSubmittedInWeek && (mx.dayOfWeek === 5 || mx.dayOfWeek === 6 || (win.allowWeekend && (mx.dayOfWeek === 0 || mx.dayOfWeek === 1)))) {
        messages.push(`<span style="color:#0369a1; font-weight:600;"><i class="fa-solid fa-bell"></i> Ventana de envío abierta — Recuerda enviar tu timesheet antes del ${win.deadlineDateStr} a las 23:59</span>`);
    } else if (win.isBeforeFriday && weekStatus !== 'Rechazado' && !hasSubmittedInWeek) {
        messages.push('<span style="color:#64748b;"><i class="fa-regular fa-clock"></i> El botón <strong>Enviar Semana</strong> se habilita a partir del viernes; mientras tanto usa <strong>Guardar Borrador</strong>.</span>');
    }

    if (messages.length === 0 && actions.length === 0) {
        banner.style.display = 'none';
        return;
    }

    banner.style.display = 'flex';
    banner.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:4px; flex:1; min-width:240px;">
            ${messages.join('')}
        </div>
        ${actions.length > 0 ? `<div style="display:flex; gap:8px; flex-wrap:wrap;">${actions.join('')}</div>` : ''}
    `;

    // Actualizar encabezados Sáb / Dom con candado visual
    const satTh = document.querySelector('#timesheetTable th[data-day="sat"]');
    const sunTh = document.querySelector('#timesheetTable th[data-day="sun"]');
    if (satTh) satTh.innerHTML = win.allowWeekend ? 'Sáb <i class="fa-solid fa-unlock" style="font-size:0.72em; color:#10b981;" title="Habilitado"></i>' : 'Sáb <i class="fa-solid fa-lock" style="font-size:0.72em; color:#94a3b8;" title="Bloqueado (requiere permiso)"></i>';
    if (sunTh) sunTh.innerHTML = win.allowWeekend ? 'Dom <i class="fa-solid fa-unlock" style="font-size:0.72em; color:#10b981;" title="Habilitado"></i>' : 'Dom <i class="fa-solid fa-lock" style="font-size:0.72em; color:#94a3b8;" title="Bloqueado (requiere permiso)"></i>';
}

async function requestConsultorWeekPermission(weekStartStr, requestType) {
    const label = requestType === 'weekend'
        ? 'trabajar y capturar horas en fin de semana (Sáb/Dom)'
        : 'habilitar envío extemporáneo fuera de plazo';
    const reason = await window.ArvicDialog.prompt({
        title: requestType === 'weekend' ? 'Solicitar Permiso de Fin de Semana' : 'Solicitar Envío Extemporáneo',
        message: `Indica el motivo para solicitar permiso de ${label} en la semana ${weekStartStr}:`,
        placeholder: 'Describe brevemente el motivo...',
        confirmText: 'Enviar Solicitud',
        variant: 'primary',
        icon: requestType === 'weekend' ? 'fa-calendar-plus' : 'fa-key',
        multiline: true,
        required: true
    });
    if (reason === null) return;
    if (!reason.trim()) {
        if (window.NotificationUtils) window.NotificationUtils.warning('Debes escribir un motivo para la solicitud.');
        return;
    }
    const res = await window.PortalDB.requestTimesheetPermission(weekStartStr, requestType, reason.trim());
    if (res && res.success) {
        currentWeekPermission = res.data || currentWeekPermission;
        if (window.NotificationUtils) window.NotificationUtils.success('Solicitud enviada al Administrador.');
        await renderTimesheetGrid({ skipSync: true });
    } else {
        if (window.NotificationUtils) window.NotificationUtils.error(res?.message || 'No se pudo enviar la solicitud');
    }
}
window.requestConsultorWeekPermission = requestConsultorWeekPermission;

/**
 * Initialize the timesheet grid for the current week
 */
function initTimesheetGrid() {
    if (!currentWeekStart) {
        currentWeekStart = getMonday(new Date());
    }
    renderTimesheetGrid();
}

/**
 * Navigate between weeks
 */
function navigateWeek(direction) {
    if (!currentWeekStart) currentWeekStart = getMonday(new Date());

    // Don't allow navigating to future weeks
    const nextMonday = new Date(currentWeekStart);
    nextMonday.setDate(nextMonday.getDate() + (direction * 7));

    const thisMonday = getMonday(new Date());
    if (direction > 0 && nextMonday > thisMonday) return;

    // Save current draft before navigating
    saveTimesheetDraft();

    currentWeekStart = nextMonday;
    renderTimesheetGrid();
}

/**
 * Navega directamente a una semana específica (a diferencia de navigateWeek,
 * que es relativo +1/-1). Usado por el aviso de timesheet pendiente.
 */
function goToWeek(targetDate) {
    const targetMonday = getMonday(targetDate);

    // No permitir ir a semanas futuras (misma regla que navigateWeek)
    const thisMonday = getMonday(new Date());
    if (targetMonday > thisMonday) return;

    // Guardar el draft de la semana actual antes de saltar
    saveTimesheetDraft();

    currentWeekStart = targetMonday;
    renderTimesheetGrid();

    // Ocultar el aviso una vez que el consultor ya fue llevado a la semana
    const alertBox = document.getElementById('pendingTimesheetAlert');
    if (alertBox) alertBox.style.display = 'none';
}

/**
 * Helpers para control de asignaciones únicas y estado visual de celdas
 */
function getAssignmentIdFromObj(a) {
    if (!a) return '';
    return a.assignmentId || a.projectAssignmentId || a.taskAssignmentId || '';
}

function getUsedAssignmentIds(excludeRowId = null) {
    const used = new Set();
    Object.values(timesheetDraft || {}).forEach(r => {
        if (!r || !r.assignmentId) return;
        if (excludeRowId && r.rowId === excludeRowId) return;
        used.add(r.assignmentId);
    });
    return used;
}

function getCellCompletenessState(cell) {
    const hours = Number(cell?.hours) || 0;
    if (hours <= 0) return 'empty';
    const hasDetail = Boolean(cell?.detail && cell.detail.trim().length > 0);
    const hasEvidence = Boolean(Array.isArray(cell?.evidence) && cell.evidence.length > 0);
    return (hasDetail && hasEvidence) ? 'complete' : 'incomplete';
}

function updateCellVisualState(rowId, dayKey) {
    const input = document.querySelector(`.ts-hour-input[data-row-id="${rowId}"][data-day="${dayKey}"]`);
    const badge = document.querySelector(`.ts-cell-badge[data-row-id="${rowId}"][data-day="${dayKey}"]`);
    const cell = timesheetDraft[rowId]?.days?.[dayKey] || { hours: 0, detail: '', evidence: [] };
    const hours = Number(cell.hours) || 0;
    const detail = (cell.detail || '').trim();
    const evCount = Array.isArray(cell.evidence) ? cell.evidence.length : 0;
    const state = getCellCompletenessState(cell);

    if (input) {
        input.classList.remove('has-value', 'ts-state-complete', 'ts-state-incomplete');
        if (state === 'complete') {
            input.classList.add('has-value', 'ts-state-complete');
            input.title = `Detalle: ${detail} (${evCount} evidencia${evCount > 1 ? 's' : ''}) — Doble clic o clic en el ícono para editar`;
        } else if (state === 'incomplete') {
            input.classList.add('ts-state-incomplete');
            const missing = [];
            if (!detail) missing.push('descripción');
            if (evCount === 0) missing.push('evidencia');
            input.title = `Falta ${missing.join(' y ')} (Clic en el ícono o doble clic para completar)`;
        } else {
            input.title = input.disabled ? 'Día bloqueado' : 'Clic para ingresar horas';
        }
    }

    if (badge) {
        badge.className = 'ts-cell-badge';
        if (state === 'complete') {
            badge.classList.add('visible', 'complete');
            badge.innerHTML = '<i class="fa-solid fa-paperclip"></i>';
            badge.title = `Detalle y ${evCount} evidencia${evCount > 1 ? 's' : ''} adjunta${evCount > 1 ? 's' : ''} (Clic para ver o editar)`;
        } else if (state === 'incomplete') {
            badge.classList.add('visible', 'incomplete');
            badge.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i>';
            badge.title = 'Falta detalle y/o evidencia obligatoria (Clic para completar)';
        } else {
            badge.innerHTML = '';
            badge.title = '';
        }
    }
}

function compressEvidenceImage(file, maxDim = 1600, quality = 0.82) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
        reader.onload = (e) => {
            const rawDataUrl = e.target.result;
            // Si la imagen ya es ligera (< 350KB), devolver tal cual
            if (file.size <= 350 * 1024) {
                return resolve(rawDataUrl);
            }
            const img = new Image();
            img.onerror = () => resolve(rawDataUrl);
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    const ratio = Math.min(maxDim / width, maxDim / height);
                    width = Math.round(width * ratio);
                    height = Math.round(height * ratio);
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                try {
                    const compressed = canvas.toDataURL('image/jpeg', quality);
                    resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
                } catch (_) {
                    resolve(rawDataUrl);
                }
            };
            img.src = rawDataUrl;
        };
        reader.readAsDataURL(file);
    });
}

/**
 * Main render function for the timesheet grid
 */
async function renderTimesheetGrid(options = {}) {
    const skipSync = Boolean(options && options.skipSync);
    console.log('📊 Renderizando timesheet semanal...', skipSync ? '(modo rápido local)' : '(sincronizando BD)');

    // Sincronizar borradores y reportes desde MongoDB Atlas solo cuando corresponde
    if (!skipSync && window.PortalDB && window.PortalDB.getReportsByUser && currentUser) {
        try {
            await window.PortalDB.getReportsByUser(currentUser.userId);
        } catch (e) {
            console.error('Error al sincronizar reportes desde la BD:', e);
        }
    }

    if (!currentWeekStart) currentWeekStart = getMonday(new Date());

    const sunday = getSunday(currentWeekStart);
    const weekStartStr = toISODate(currentWeekStart);
    const thisMonday = getMonday(new Date());

    // Update week navigator display
    const weekRange = document.getElementById('weekRangeDisplay');
    if (weekRange) {
        weekRange.textContent = `${formatShortDate(currentWeekStart)} — ${formatShortDate(sunday)} ${sunday.getFullYear()}`;
    }

    // Disable next button if we're on current week
    const nextBtn = document.getElementById('weekNextBtn');
    if (nextBtn) {
        nextBtn.disabled = currentWeekStart >= thisMonday;
    }

    // Update date headers
    for (let i = 0; i < 7; i++) {
        const date = new Date(currentWeekStart);
        date.setDate(date.getDate() + i);
        const el = document.getElementById('date' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]);
        if (el) el.textContent = formatShortDate(date);
    }

    // Check if there's an existing timesheet for this week
    const existingTs = window.PortalDB.getTimesheetByWeek(currentUser.userId, weekStartStr);
    const weekStatus = existingTs ? existingTs.status : 'Borrador';

    // Cargar permisos semanales del consultor (fin de semana / prórroga extemporánea)
    if (!skipSync && window.PortalDB && window.PortalDB.getTimesheetPermissions && currentUser) {
        try {
            const permRes = await window.PortalDB.getTimesheetPermissions({ userId: currentUser.userId, weekStart: weekStartStr });
            currentWeekPermission = (permRes && permRes.success && Array.isArray(permRes.data) && permRes.data[0]) ? permRes.data[0] : null;
        } catch (permErr) {
            console.warn('No se pudieron cargar permisos semanales:', permErr);
            currentWeekPermission = null;
        }
    }

    const win = evaluateClientSubmissionWindow(weekStartStr, currentWeekPermission);
    const hasSubmittedInWeek = Boolean(existingTs && (existingTs.status === 'Pendiente' || existingTs.status === 'Validado' || existingTs.status === 'Aprobado'));
    const canAddAdditionalRows = (!win.isExpired || weekStatus === 'Rechazado');
    const isWeekCompletelyLocked = win.isExpired && weekStatus !== 'Rechazado';
    const isReadOnly = isWeekCompletelyLocked;

    renderTimesheetPolicyBanner(weekStartStr, weekStatus, win, hasSubmittedInWeek);

    // Update status badge
    const statusBadge = document.getElementById('weekStatusBadge');
    if (statusBadge) {
        statusBadge.setAttribute('data-status', weekStatus);
        statusBadge.querySelector('.week-status-text').textContent = weekStatus;
    }

    // Cargar catálogo de tickets pendientes (importados desde Excel) y acumulado por ticket
    await loadConsultorPendingTickets(!skipSync);

    // Solo recargar si es una semana diferente a la que ya tenemos en memoria
    // Nota: El ticket NO se auto-llena automáticamente; el consultor elige de la lista de pendientes o escribe uno manual.
    if (currentDraftWeek !== weekStartStr) {
        loadTimesheetDraft(weekStartStr, existingTs);
        currentDraftWeek = weekStartStr;
    }

    // Build table body
    const tbody = document.getElementById('timesheetBody');
    if (!tbody) return;

    const rows = Object.values(timesheetDraft);

    if (rows.length === 0 && userAssignments.length === 0) {
        tbody.innerHTML = '';
        document.getElementById('timesheetTable').style.display = 'none';
        document.getElementById('timesheetEmptyState').style.display = 'block';
        document.getElementById('timesheetGridFooterActions').style.display = 'none';
        document.getElementById('timesheetActions').style.display = 'none';
        return;
    }

    document.getElementById('timesheetTable').style.display = '';
    document.getElementById('timesheetEmptyState').style.display = 'none';
    document.getElementById('timesheetGridFooterActions').style.display = '';
    document.getElementById('timesheetActions').style.display = '';

    // Hide or disable Add Row button only if week is expired/locked or user has no assignments
    // Se permiten múltiples filas con la misma asignación (para desglosar distintas actividades/tickets)
    const btnAddRow = document.getElementById('btnAddRow');
    if (btnAddRow) {
        const hasAnyAssignment = userAssignments.length > 0;
        btnAddRow.style.display = canAddAdditionalRows ? 'flex' : 'none';
        btnAddRow.disabled = !hasAnyAssignment;
        btnAddRow.title = hasAnyAssignment
            ? (hasSubmittedInWeek
                ? 'Agregar otra fila para enviar horas adicionales esta semana (puedes repetir la misma asignación)'
                : 'Agregar una nueva fila de actividad (puedes usar la misma asignación en varias filas)')
            : 'No tienes asignaciones activas disponibles';
    }

    let html = '';
    const todayIdx = getTodayDayIndex();

    for (const row of rows) {
        const { rowId, assignmentId, ticket, days } = row;

        const assignment = userAssignments.find(a =>
            (a.assignmentId === assignmentId || a.projectAssignmentId === assignmentId || a.taskAssignmentId === assignmentId)
        );

        let companyName = '';
        let entityName = '';
        let aType = 'support';
        let moduleText = 'GENERAL';
        let icon = 'fa-headset';

        if (assignment) {
            aType = assignment.assignmentType;
            const company = await window.PortalDB.getCompany(assignment.companyId);
            companyName = company?.name || '';
            const module = await window.PortalDB.getModule(assignment.moduleId);
            moduleText = module ? (window.convertModuleToAcronym(module.name) || module.name) : 'GENERAL';

            if (aType === 'support') {
                const support = await window.PortalDB.getSupport(assignment.supportId);
                entityName = support?.name || 'Soporte';
                icon = 'fa-headset';
            } else if (aType === 'project') {
                const project = await window.PortalDB.getProject(assignment.projectId);
                entityName = project?.name || 'Proyecto';
                icon = 'fa-folder-open';
            } else if (aType === 'task') {
                entityName = assignment.descripcion || 'Tarea';
                icon = 'fa-tasks';
            }
        } else {
            // Fallback for historical/existing timesheet entries
            const entry = existingTs?.entries?.find(e => e.assignmentId === assignmentId || e.rowId === rowId);
            const label = entry?.assignmentLabel || '';
            const parts = label.split(' — ');
            entityName = parts[0] || 'Asignación';
            companyName = parts[1] || '';
            aType = entry?.assignmentType || 'support';
            icon = aType === 'support' ? 'fa-headset' : aType === 'project' ? 'fa-folder-open' : 'fa-tasks';
        }

        const draft = days || {};
        let rowTotal = 0;
        const rowHasSubmittedCells = DAY_KEYS.some(dk => draft[dk]?.status === 'Pendiente' || draft[dk]?.status === 'Validado' || draft[dk]?.status === 'Aprobado');

        let dayCells = '';
        for (let i = 0; i < 7; i++) {
            const dayKey = DAY_KEYS[i];
            const cell = draft[dayKey] || {};
            const hours = cell.hours || 0;
            const detail = cell.detail || '';
            rowTotal += hours;

            const isCellSubmittedLocked = cell.status === 'Pendiente' || cell.status === 'Validado' || cell.status === 'Aprobado';
            const editable = isDayEditable(i, existingTs) && !isCellSubmittedLocked;
            const isToday = i === todayIdx;
            const cellState = getCellCompletenessState(cell);
            const hasDetailText = detail && detail.trim().length > 0;
            const evCount = Array.isArray(cell?.evidence) ? cell.evidence.length : 0;

            let inputClass = 'ts-hour-input';
            if (cellState === 'complete') {
                inputClass += ' has-value ts-state-complete';
            } else if (cellState === 'incomplete') {
                inputClass += ' ts-state-incomplete';
            }
            if (isToday && cellState === 'empty') inputClass += ' today';
            if (!editable) inputClass += ' locked';

            let badgeClass = 'ts-cell-badge';
            let badgeIcon = '';
            let badgeTitle = '';
            const isWeekendLockedCell = (i === 5 || i === 6) && !win.allowWeekend;
            let inputTitle = editable
                ? 'Clic para ingresar horas'
                : (isCellSubmittedLocked
                    ? `Enviado (${cell.status}) — Solo lectura`
                    : (isWeekendLockedCell ? 'Fin de semana bloqueado (requiere permiso del Administrador)' : 'Día bloqueado'));

            if (cellState === 'complete') {
                badgeClass += ' visible complete';
                badgeIcon = isCellSubmittedLocked ? '<i class="fa-solid fa-lock"></i>' : '<i class="fa-solid fa-paperclip"></i>';
                badgeTitle = isCellSubmittedLocked
                    ? `Solo lectura (${cell.status}) — Clic para ver detalle y ${evCount} evidencia(s)`
                    : `Detalle y ${evCount} evidencia${evCount > 1 ? 's' : ''} adjunta${evCount > 1 ? 's' : ''} (Clic para ver o editar)`;
                inputTitle = `Detalle: ${detail} (${evCount} evidencia${evCount > 1 ? 's' : ''}) — ${isCellSubmittedLocked ? 'Solo lectura' : 'Doble clic para editar'}`;
            } else if (cellState === 'incomplete') {
                badgeClass += ' visible incomplete';
                badgeIcon = '<i class="fa-solid fa-circle-exclamation"></i>';
                const missingParts = [];
                if (!hasDetailText) missingParts.push('descripción');
                if (evCount === 0) missingParts.push('evidencia');
                badgeTitle = `Falta ${missingParts.join(' y ')} obligatoria (Clic para completar)`;
                inputTitle = badgeTitle;
            }

            const safeInputTitle = inputTitle.replace(/"/g, '&quot;');
            const safeBadgeTitle = badgeTitle.replace(/"/g, '&quot;');

            dayCells += `
                <td class="ts-day-cell">
                    <div class="ts-cell-wrapper">
                        <input type="number" 
                            class="${inputClass}" 
                            value="${hours || ''}" 
                            min="0" max="24" step="0.5"
                            data-row-id="${rowId}" 
                            data-day="${dayKey}"
                            ${!editable ? 'disabled' : ''}
                            onchange="onHourChange(this)"
                            onfocus="onHourFocus(this)"
                            ondblclick="if(parseFloat(this.value) > 0) window.showDetailPopover(this, '${rowId}', '${dayKey}')"
                            title="${safeInputTitle}"
                        >
                        <button type="button"
                            class="${badgeClass}" 
                            data-row-id="${rowId}" 
                            data-day="${dayKey}"
                            onclick="window.showDetailPopover(this.parentNode.querySelector('input'), '${rowId}', '${dayKey}', { readOnly: ${!editable} })"
                            title="${safeBadgeTitle}"
                        >${badgeIcon}</button>
                    </div>
                </td>
            `;
        }

        // Render assignment column: select dropdown if row has no submitted cells, static label if locked
        // Se permite elegir la misma asignación en múltiples filas para registrar actividades separadas
        const isRowLocked = isReadOnly || rowHasSubmittedCells;
        let assignmentDisplayHtml = '';
        if (!isRowLocked && userAssignments.length > 0) {
            assignmentDisplayHtml = `
                <select class="ts-assignment-select" data-row-id="${rowId}" onchange="onAssignmentChange('${rowId}', this.value)" style="width: 100%; border: 1px solid var(--gray-200); border-radius: 6px; padding: 6px; font-size: 0.85em; background: white;">
                    ${userAssignments.map(a => {
                const id = getAssignmentIdFromObj(a);
                const compName = window.PortalDB.cache.companies?.[a.companyId]?.name || 'GENERAL';
                let asgName = '';
                if (a.assignmentType === 'support') {
                    asgName = window.PortalDB.cache.supports?.[a.supportId]?.name || 'Soporte';
                } else if (a.assignmentType === 'project') {
                    asgName = window.PortalDB.cache.projects?.[a.projectId]?.name || 'Proyecto';
                } else if (a.assignmentType === 'task') {
                    asgName = a.descripcion || 'Tarea';
                }
                const selectLabel = `${asgName} — ${compName}`;

                return `<option value="${id}" ${id === assignmentId ? 'selected' : ''}>${selectLabel}</option>`;
            }).join('')}
                </select>
            `;
        } else {
            assignmentDisplayHtml = `
                <div class="ts-assignment-label">
                    <div class="ts-assignment-icon ${aType}">
                        <i class="fa-solid ${icon}"></i>
                    </div>
                    <div>
                        <div class="ts-assignment-name">${entityName}</div>
                        <div class="ts-assignment-company">
                            ${companyName} 
                            <span class="ts-type-badge ${aType}">${aType === 'support' ? 'Soporte' : aType === 'project' ? 'Proyecto' : 'Tarea'}</span>
                            ${assignment ? `<span class="ts-module-badge">${moduleText}</span>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }

        // Render ticket column cell: Menú desplegable de tickets pendientes (importados de Excel) + opción manual + acumulado
        let ticketCellHtml = '';
        const cleanTicket = String(ticket || '').trim();
        const normCurrentTicket = normalizeTicketKey(cleanTicket);
        const matchesCatalog = Boolean(
            normCurrentTicket &&
            consultorPendingTickets.some(pt => normalizeTicketKey(pt.ticketCode) === normCurrentTicket)
        );
        const isManualMode = manualTicketRowIds.has(rowId) || (Boolean(cleanTicket) && !matchesCatalog);
        // No mostrar badge de horas acumuladas al consultor debajo del ticket
        const accumBadgeHtml = '';

        if (!isRowLocked) {
            if (isManualMode) {
                ticketCellHtml = `
                    <td style="text-align:center; padding:6px; min-width:155px;">
                        <div style="display:flex; align-items:center; gap:4px; justify-content:center;">
                            <input type="text" 
                                class="ts-ticket-input" 
                                data-row-id="${rowId}"
                                value="${escapeConsultorAttr(cleanTicket)}" 
                                placeholder="Escribir ticket..." 
                                onchange="onTicketChange('${rowId}', this.value)"
                                style="width: 118px; height: 36px; border: 2px solid #0284c7; border-radius: 8px; text-align: center; font-size: 0.82em; font-weight: 600; outline: none; background: white; padding:0 6px;"
                            >
                            <button type="button" onclick="toggleManualTicketMode('${rowId}', false)" title="Volver a lista de tickets pendientes" style="height:36px; width:30px; border:1px solid var(--gray-200); border-radius:8px; background:#f8fafc; color:#475569; cursor:pointer; flex-shrink:0;">
                                <i class="fa-solid fa-list-ul"></i>
                            </button>
                        </div>
                        ${accumBadgeHtml}
                    </td>
                `;
            } else {
                const asgCompId = assignment?.companyId || null;
                const asgSupId = assignment?.supportId || null;
                const asgPrjId = assignment?.projectId || null;

                const myAssignedTickets = [];
                const relevantTickets = [];
                const otherTickets = [];
                const myUserId = currentUser?.userId || null;

                consultorPendingTickets.forEach(pt => {
                    const isMine = Boolean(myUserId && pt.assignedUserId && pt.assignedUserId === myUserId);
                    const isRelevant = (
                        (asgSupId && pt.supportId === asgSupId) ||
                        (asgPrjId && pt.projectId === asgPrjId) ||
                        (asgCompId && pt.companyId === asgCompId) ||
                        (!pt.companyId && !pt.supportId && !pt.projectId)
                    );
                    if (isMine && isRelevant) myAssignedTickets.push(pt);
                    else if (isRelevant) relevantTickets.push(pt);
                    else if (isMine) myAssignedTickets.push(pt);
                    else otherTickets.push(pt);
                });

                const buildTicketOption = (pt) => {
                    const selected = normalizeTicketKey(pt.ticketCode) === normCurrentTicket ? 'selected' : '';
                    const shortTitle = pt.title ? ` — ${pt.title.substring(0, 30)}${pt.title.length > 30 ? '…' : ''}` : '';
                    return `<option value="${escapeConsultorAttr(pt.ticketCode)}" ${selected}>${escapeConsultorAttr(pt.ticketCode)}${escapeConsultorAttr(shortTitle)}</option>`;
                };

                let optionsHtml = `<option value="">-- Seleccionar ticket --</option>`;
                if (myAssignedTickets.length > 0) {
                    optionsHtml += `<optgroup label="Mis tickets asignados">${myAssignedTickets.map(buildTicketOption).join('')}</optgroup>`;
                }
                if (relevantTickets.length > 0) {
                    optionsHtml += `<optgroup label="Tickets de esta asignación">${relevantTickets.map(buildTicketOption).join('')}</optgroup>`;
                }
                if (otherTickets.length > 0) {
                    optionsHtml += `<optgroup label="Otros tickets abiertos">${otherTickets.map(buildTicketOption).join('')}</optgroup>`;
                }
                optionsHtml += `<option value="__MANUAL__">✏️ Escribir ticket manualmente...</option>`;

                ticketCellHtml = `
                    <td style="text-align:center; padding:6px; min-width:155px;">
                        <select
                            class="ts-ticket-select"
                            data-row-id="${rowId}"
                            onchange="onTicketSelectChange('${rowId}', this.value)"
                            style="width: 152px; height: 36px; border: 2px solid var(--gray-200); border-radius: 8px; font-size: 0.8em; font-weight: 600; outline: none; background: white; padding: 0 6px; color: var(--gray-800);"
                            title="Selecciona un ticket pendiente o elige escribirlo manualmente"
                        >
                            ${optionsHtml}
                        </select>
                        ${accumBadgeHtml}
                    </td>
                `;
            }
        } else {
            ticketCellHtml = `
                <td style="text-align:center; padding:6px;">
                    <span class="ts-ticket-static" style="font-weight: 600; color: var(--gray-700);">${cleanTicket ? escapeConsultorAttr(cleanTicket) : '<span style="color:#94a3b8; font-style:italic;">—</span>'}</span>
                    ${accumBadgeHtml}
                </td>
            `;
        }

        // Render delete button column
        let actionCellHtml = '';
        if (!isRowLocked) {
            actionCellHtml = `
                <td style="text-align:center;">
                    <button type="button" class="ts-delete-row-btn" onclick="deleteRow('${rowId}')" title="Eliminar fila" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 6px; font-size: 1.1em; transition: transform 0.2s ease;">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            `;
        } else {
            actionCellHtml = `<td style="text-align:center; color:#94a3b8;" title="Fila enviada (solo lectura)"><i class="fa-solid fa-lock" style="font-size:0.85em;"></i></td>`;
        }

        html += `
            <tr data-row-id="${rowId}">
                <td class="ts-assignment-cell">
                    ${assignmentDisplayHtml}
                </td>
                ${ticketCellHtml}
                ${dayCells}
                <td class="ts-row-total" id="rowTotal_${rowId}">${rowTotal > 0 ? rowTotal.toFixed(1) : '0'}</td>
                ${actionCellHtml}
            </tr>
        `;
    }

    tbody.innerHTML = html;
    updateTimesheetTotals();

    // Update buttons state (considerando ventana Vie-Sáb, prórroga y modo Horas Adicionales)
    const submitBtn = document.getElementById('btnSubmitWeek');
    const clearBtn = document.getElementById('btnClearDraft');
    const draftBtn = document.getElementById('btnSaveDraft');

    let hasNewEditableHours = false;
    Object.values(timesheetDraft).forEach(r => {
        DAY_KEYS.forEach(dk => {
            const c = r.days?.[dk];
            if (c && Number(c.hours) > 0 && c.status !== 'Pendiente' && c.status !== 'Validado' && c.status !== 'Aprobado') {
                hasNewEditableHours = true;
            }
        });
    });

    if (submitBtn) {
        if (hasSubmittedInWeek && !hasNewEditableHours) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = weekStatus === 'Pendiente'
                ? '<i class="fa-solid fa-clock"></i> Enviado — Pendiente'
                : (weekStatus === 'Validado'
                    ? '<i class="fa-solid fa-clipboard-check"></i> Validado — En Aprobación Final'
                    : '<i class="fa-solid fa-check-circle"></i> Aprobado');
        } else if (hasSubmittedInWeek && hasNewEditableHours) {
            const canSendExtra = win.canSubmit || weekStatus === 'Rechazado';
            submitBtn.disabled = !canSendExtra;
            submitBtn.innerHTML = canSendExtra
                ? '<i class="fa-solid fa-plus-circle"></i> Enviar Horas Adicionales'
                : (win.isBeforeFriday ? '<i class="fa-solid fa-clock"></i> Adicionales desde Viernes' : '<i class="fa-solid fa-lock"></i> Plazo vencido');
        } else if (weekStatus === 'Rechazado') {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> Reenviar Semana Corregida';
        } else if (win.isBeforeFriday) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-clock"></i> Envío disponible desde Viernes';
        } else if (win.isExpired) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-lock"></i> Plazo Vencido';
        } else {
            submitBtn.disabled = false;
            submitBtn.innerHTML = (win.lateActive && win.isLate)
                ? '<i class="fa-solid fa-paper-plane"></i> Enviar Semana (Extemporáneo)'
                : '<i class="fa-solid fa-paper-plane"></i> Enviar Semana';
        }
    }
    if (clearBtn) clearBtn.disabled = hasSubmittedInWeek || isReadOnly;
    if (draftBtn) draftBtn.disabled = isReadOnly;

    // Check for rejected timesheets
    checkRejectedTimesheets();
}

/**
 * Handle hour input change — save draft and prompt for detail
 */
function onHourChange(input) {
    const rowId = input.dataset.rowId;
    const dayKey = input.dataset.day;
    let hours = parseFloat(input.value) || 0;

    if (hours < 0) hours = 0;
    if (hours > 24) hours = 24;
    input.value = hours || '';

    if (!timesheetDraft[rowId]) return;
    if (!timesheetDraft[rowId].days) timesheetDraft[rowId].days = {};
    if (!timesheetDraft[rowId].days[dayKey]) timesheetDraft[rowId].days[dayKey] = { hours: 0, detail: '', evidence: [] };

    timesheetDraft[rowId].days[dayKey].hours = hours;

    // Actualizar estado visual del recuadro (Blanco / Rojo / Verde)
    updateCellVisualState(rowId, dayKey);

    // Update row total
    updateRowTotal(rowId);
    updateTimesheetTotals();
    saveTimesheetDraft();

    // Si la semana ya tenía reportes enviados, refrescar botón para activar "Enviar Horas Adicionales" al instante
    const weekStartStr = toISODate(currentWeekStart);
    const existingTs = window.PortalDB?.getTimesheetByWeek?.(currentUser?.userId, weekStartStr);
    if (existingTs && (existingTs.status === 'Pendiente' || existingTs.status === 'Validado' || existingTs.status === 'Aprobado')) {
        const win = evaluateClientSubmissionWindow(weekStartStr, currentWeekPermission);
        const submitBtn = document.getElementById('btnSubmitWeek');
        let hasNewHours = false;
        Object.values(timesheetDraft).forEach(r => {
            DAY_KEYS.forEach(dk => {
                const c = r.days?.[dk];
                if (c && Number(c.hours) > 0 && c.status !== 'Pendiente' && c.status !== 'Validado' && c.status !== 'Aprobado') hasNewHours = true;
            });
        });
        if (submitBtn && hasNewHours && win.canSubmit) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-plus-circle"></i> Enviar Horas Adicionales';
        }
    }

    // Si borró las horas (0), limpiar también borrador en MongoDB si existía
    if (hours === 0) {
        saveDraftCellToMongoDB(rowId, dayKey, 0, '').catch(err => {
            console.warn('Advertencia limpiando celda en MongoDB:', err);
        });
        return;
    }

    // Si ya tiene horas, verificar si está completo (detalle + evidencia); si falta alguno, abrir modal
    // Se difiere ligeramente (setTimeout) para que el clic/blur actual termine antes de montar el modal,
    // evitando que un clic accidental caiga sobre el botón/dropzone de evidencia y abra el explorador de archivos.
    const cellState = getCellCompletenessState(timesheetDraft[rowId].days[dayKey]);
    if (cellState === 'incomplete') {
        setTimeout(() => {
            if (!document.getElementById('tsDetailModalBackdrop')) {
                showDetailPopover(input, rowId, dayKey);
            }
        }, 60);
    } else {
        saveDraftCellToMongoDB(rowId, dayKey, hours, timesheetDraft[rowId].days[dayKey].detail || '').catch(err => {
            console.warn('Advertencia guardando horas en MongoDB:', err);
        });
    }
}

/**
 * Handle hour input focus — show detail popover if there are hours
 */
function onHourFocus(input) {
    // No cerrar modal si está abierto
    if (document.getElementById('tsDetailModalBackdrop')) {
        return;
    }
}

let activePopoverEvidence = [];
let detailModalMountedAt = 0;
let isOpeningEvidencePicker = false;
let lastEvidencePickerOpenAt = 0;

function isEvidenceImage(ev) {
    if (!ev) return false;
    const mime = String(ev.mimeType || '').toLowerCase();
    const url = String(ev.url || '');
    const name = String(ev.name || '');
    if (mime.startsWith('image/') || url.startsWith('data:image/')) return true;
    return /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(name);
}

function getEvidenceFileMeta(ev) {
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
    if (['zip', 'rar', '7z', 'gz', 'tar'].includes(ext) || mime.includes('zip') || mime.includes('rar')) {
        return { icon: 'fa-file-zipper', color: '#7c3aed', bg: '#f5f3ff', label: ext ? ext.toUpperCase() : 'ZIP', isPdf: false };
    }
    if (['txt', 'log', 'json', 'xml', 'md'].includes(ext) || mime.startsWith('text/')) {
        return { icon: 'fa-file-lines', color: '#475569', bg: '#f1f5f9', label: ext ? ext.toUpperCase() : 'TXT', isPdf: false };
    }
    return { icon: 'fa-file', color: '#0284c7', bg: '#f0f9ff', label: ext ? ext.toUpperCase().slice(0, 5) : 'DOC', isPdf: false };
}

function downloadDataUrlFile(fileUrl, fileName = 'evidencia') {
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
        console.error('Error descargando archivo de evidencia:', err);
        window.open(fileUrl, '_blank');
    }
}
window.downloadDataUrlFile = downloadDataUrlFile;

function renderConsultorEvidenceCard(ev, options = {}) {
    const { size = 82, removable = false, index = 0, labelSuffix = '' } = options;
    const safeName = escapeConsultorAttr(ev.name || 'Evidencia');
    const displayTitle = escapeConsultorAttr(labelSuffix ? `${ev.name || 'Evidencia'} — ${labelSuffix}` : (ev.name || 'Evidencia'));
    const safeMime = escapeConsultorAttr(ev.mimeType || '');
    const removeBtn = removable
        ? `<button type="button" class="btn-remove-ev" onclick="event.stopPropagation(); window.removePopoverEvidence(${index})" title="Eliminar evidencia">&times;</button>`
        : '';

    if (isEvidenceImage(ev)) {
        return `
            <div class="ts-evidence-thumb" style="width:${size}px; height:${size}px; position:relative;" title="${displayTitle}">
                <img src="${ev.url}" alt="${displayTitle}" style="width:100%; height:100%; object-fit:cover; cursor:pointer;" onclick="window.previewEvidenceFull(this.src, this.alt, 'image/*')">
                ${removeBtn}
            </div>
        `;
    }

    const meta = getEvidenceFileMeta(ev);
    const shortName = (ev.name || 'Documento').length > 14 ? (ev.name || 'Documento').slice(0, 12) + '…' : (ev.name || 'Documento');
    const safeShort = escapeConsultorAttr(shortName);
    const evStoreKey = `ev_ref_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    window._arvicEvidenceCache = window._arvicEvidenceCache || {};
    window._arvicEvidenceCache[evStoreKey] = { url: ev.url, name: ev.name || 'Documento', mimeType: ev.mimeType || '' };

    return `
        <div class="ts-evidence-thumb ts-evidence-doc" style="width:${size + 18}px; height:${size}px; position:relative; background:${meta.bg}; border:1px solid #cbd5e1; border-radius:8px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:6px; gap:4px; cursor:pointer; text-align:center; box-sizing:border-box;" title="${displayTitle} (Clic para ver/descargar)" onclick="window.openCachedEvidence('${evStoreKey}')">
            <i class="fa-solid ${meta.icon}" style="font-size:1.6rem; color:${meta.color};"></i>
            <span style="font-size:0.65rem; font-weight:700; color:${meta.color}; line-height:1;">${meta.label}</span>
            <span style="font-size:0.66rem; color:#334155; width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${safeShort}</span>
            ${removeBtn}
        </div>
    `;
}

function openCachedEvidence(key) {
    const item = window._arvicEvidenceCache && window._arvicEvidenceCache[key];
    if (!item) return;
    window.previewEvidenceFull(item.url, item.name, item.mimeType);
}
window.openCachedEvidence = openCachedEvidence;

function triggerEvidenceFilePicker(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
        if (event.currentTarget && typeof event.currentTarget.blur === 'function') {
            event.currentTarget.blur();
        }
    }

    // Evitar aperturas accidentales justo al montar el modal (ghost click desde onHourChange)
    if (Date.now() - detailModalMountedAt < 350) {
        return;
    }

    // Evitar múltiples aperturas simultáneas del explorador de archivos
    const now = Date.now();
    if (isOpeningEvidencePicker || (now - lastEvidencePickerOpenAt < 800)) {
        return;
    }

    const input = document.getElementById('evidenceFileInput');
    if (!input) return;

    isOpeningEvidencePicker = true;
    lastEvidencePickerOpenAt = now;

    const releaseLock = () => {
        setTimeout(() => {
            isOpeningEvidencePicker = false;
        }, 300);
    };
    window.addEventListener('focus', releaseLock, { once: true });
    setTimeout(releaseLock, 1500);

    input.click();
}
window.triggerEvidenceFilePicker = triggerEvidenceFilePicker;

function renderEvidenceThumbnails(readOnly = false) {
    const gallery = document.getElementById('evidenceGallery');
    const countEl = document.getElementById('evidenceCount');
    if (!gallery) return;

    if (countEl) countEl.textContent = activePopoverEvidence.length;

    if (activePopoverEvidence.length === 0) {
        gallery.innerHTML = '<span style="color:#94a3b8; font-size:0.8em; font-style:italic; padding:6px 0; display:block;">No hay archivos ni capturas adjuntas aún</span>';
        return;
    }

    gallery.innerHTML = activePopoverEvidence.map((ev, idx) =>
        renderConsultorEvidenceCard(ev, { size: 84, removable: !readOnly, index: idx })
    ).join('');
}
window.renderEvidenceThumbnails = renderEvidenceThumbnails;

function removePopoverEvidence(index) {
    if (index >= 0 && index < activePopoverEvidence.length) {
        activePopoverEvidence.splice(index, 1);
        renderEvidenceThumbnails();
    }
}
window.removePopoverEvidence = removePopoverEvidence;

function previewEvidenceFull(fileUrl, title, mimeType = '') {
    const fakeEv = { url: fileUrl, name: title || 'Evidencia', mimeType };
    const isImg = isEvidenceImage(fakeEv);
    const meta = getEvidenceFileMeta(fakeEv);

    // Si es un documento no-imagen y no-PDF (Excel, Word, ZIP, TXT, etc.), descargar directamente
    if (!isImg && !meta.isPdf) {
        downloadDataUrlFile(fileUrl, title || 'evidencia');
        return;
    }

    let modal = document.getElementById('evidencePreviewModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'evidencePreviewModal';
        modal.className = 'modal';
        modal.style.cssText = 'display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); z-index:100000; justify-content:center; align-items:center; padding:20px; box-sizing:border-box;';
        modal.innerHTML = `
            <div style="position:relative; width:min(940px, 94%); max-height:92%; display:flex; flex-direction:column; align-items:center;">
                <div style="display:flex; justify-content:space-between; align-items:center; width:100%; color:white; margin-bottom:10px; gap:12px;">
                    <span id="evidencePreviewTitle" style="font-weight:600; font-size:1rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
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

    document.getElementById('evidencePreviewTitle').textContent = title || 'Evidencia';
    const imgEl = document.getElementById('evidencePreviewImg');
    const pdfEl = document.getElementById('evidencePreviewPdf');
    const dlBtn = document.getElementById('evidencePreviewDownloadBtn');
    if (dlBtn) dlBtn.onclick = () => downloadDataUrlFile(fileUrl, title || 'evidencia');

    if (isImg) {
        if (pdfEl) { pdfEl.style.display = 'none'; pdfEl.src = ''; }
        if (imgEl) { imgEl.src = fileUrl; imgEl.style.display = 'block'; }
    } else {
        if (imgEl) { imgEl.style.display = 'none'; imgEl.src = ''; }
        if (pdfEl) { pdfEl.src = fileUrl; pdfEl.style.display = 'block'; }
    }
    modal.style.display = 'flex';
}
window.previewEvidenceFull = previewEvidenceFull;

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(file);
    });
}

function handleEvidenceFileSelect(source) {
    isOpeningEvidencePicker = false;
    const files = source?.files ? Array.from(source.files) : [];
    if (files.length === 0) return;

    const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB (se comprime)
    const MAX_DOC_BYTES = 3.2 * 1024 * 1024; // 3.2 MB (seguro para límite de payload en Vercel)

    files.forEach(async file => {
        const isImg = Boolean(file.type && file.type.startsWith('image/')) || /\.(png|jpe?g|gif|webp|bmp)$/i.test(file.name || '');

        if (isImg && file.size > MAX_IMAGE_BYTES) {
            if (window.NotificationUtils) window.NotificationUtils.warning(`La imagen "${file.name}" supera el máximo permitido (8 MB).`);
            return;
        }
        if (!isImg && file.size > MAX_DOC_BYTES) {
            if (window.NotificationUtils) window.NotificationUtils.warning(`El archivo "${file.name}" supera el máximo permitido de 3.2 MB por documento.`);
            return;
        }

        try {
            const fileDataUrl = isImg
                ? await compressEvidenceImage(file)
                : await readFileAsDataUrl(file);

            activePopoverEvidence.push({
                id: 'ev_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                name: file.name || (isImg ? 'Captura.png' : 'Documento'),
                mimeType: file.type || (isImg ? 'image/jpeg' : 'application/octet-stream'),
                size: file.size || 0,
                url: fileDataUrl,
                uploadedAt: new Date().toISOString()
            });
            const dz = document.getElementById('evidenceDropZone');
            if (dz) dz.style.borderColor = '';
            renderEvidenceThumbnails();
            if (window.NotificationUtils) {
                window.NotificationUtils.success(isImg ? '📸 Imagen agregada como evidencia' : `📎 Archivo "${file.name}" agregado como evidencia`);
            }
        } catch (err) {
            console.error('Error procesando archivo de evidencia:', err);
            if (window.NotificationUtils) window.NotificationUtils.error(`No se pudo adjuntar "${file.name}"`);
        }
    });
    if (source && source.value !== undefined) source.value = '';
}
window.handleEvidenceFileSelect = handleEvidenceFileSelect;

/**
 * Show detail modal for entering work description and evidence
 */
function showDetailPopover(anchor, rowId, dayKey, options = {}) {
    closeDetailPopover();
    detailModalMountedAt = Date.now();
    isOpeningEvidencePicker = false;

    const isReadOnlyModal = Boolean(options && options.readOnly);
    const row = timesheetDraft[rowId] || {};
    const dayData = row.days?.[dayKey] || { hours: 0, detail: '', evidence: [] };
    const currentDetail = dayData.detail || '';
    const existingEvidence = dayData.evidence || [];
    activePopoverEvidence = Array.isArray(existingEvidence) ? JSON.parse(JSON.stringify(existingEvidence)) : [];

    // Si el día tiene evidencias diferidas (sin url base64), hidratarlas bajo demanda desde MongoDB
    if (activePopoverEvidence.some(ev => ev && !ev.url) && dayData.reportId && window.PortalDB?.getReportEvidence) {
        window.PortalDB.getReportEvidence(dayData.reportId).then((fullEv) => {
            if (!Array.isArray(fullEv) || fullEv.length === 0) return;
            if (!document.getElementById('tsDetailModalBackdrop')) return;
            const merged = fullEv.map(ev => ({ ...ev, _reportId: dayData.reportId }));
            // Conservar cualquier evidencia recién agregada en esta apertura
            const newlyAdded = activePopoverEvidence.filter(ev => ev && ev.url && !merged.some(m => m.url === ev.url));
            activePopoverEvidence = [...merged, ...newlyAdded];
            if (timesheetDraft[rowId]?.days?.[dayKey]) {
                timesheetDraft[rowId].days[dayKey].evidence = JSON.parse(JSON.stringify(activePopoverEvidence));
            }
            if (typeof renderEvidenceThumbnails === 'function') {
                renderEvidenceThumbnails();
            }
        }).catch(err => console.warn('⚠️ Error hidratando evidencias del día:', err));
    }

    const dayNames = { mon: 'Lunes', tue: 'Martes', wed: 'Miércoles', thu: 'Jueves', fri: 'Viernes', sat: 'Sábado', sun: 'Domingo' };
    const dayIndexMap = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };
    const dIdx = dayIndexMap[dayKey] ?? 0;

    let formattedDate = '';
    if (currentWeekStart) {
        const targetDate = new Date(currentWeekStart);
        targetDate.setDate(targetDate.getDate() + dIdx);
        formattedDate = targetDate.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    // Identificar asignación y ticket
    const aId = row.assignmentId;
    const assignment = userAssignments.find(a =>
        (a.assignmentId === aId || a.projectAssignmentId === aId || a.taskAssignmentId === aId)
    );
    let compName = 'GENERAL';
    let asgName = 'Asignación';
    if (assignment) {
        compName = window.PortalDB?.cache?.companies?.[assignment.companyId]?.name || 'GENERAL';
        if (assignment.assignmentType === 'support') {
            asgName = window.PortalDB?.cache?.supports?.[assignment.supportId]?.name || 'Soporte';
        } else if (assignment.assignmentType === 'project') {
            asgName = window.PortalDB?.cache?.projects?.[assignment.projectId]?.name || 'Proyecto';
        } else {
            asgName = assignment.descripcion || 'Tarea';
        }
    }
    const ticketStr = row.ticket ? row.ticket : 'Sin ticket';
    const hoursVal = dayData.hours || 0;

    // Crear Backdrop y Modal centrado montado directamente en document.body
    const backdrop = document.createElement('div');
    backdrop.id = 'tsDetailModalBackdrop';
    backdrop.className = 'ts-detail-modal-backdrop';

    backdrop.innerHTML = `
        <div class="ts-detail-modal-card" id="tsDetailModalCard" role="dialog" aria-modal="true" onclick="event.stopPropagation()">
            <div class="ts-detail-modal-header">
                <div class="ts-modal-header-left">
                    <div class="ts-modal-header-title">
                        <i class="fa-solid fa-file-pen" style="color:#60a5fa;"></i> Detalle de Actividad — ${dayNames[dayKey]} ${formattedDate ? '(' + formattedDate + ')' : ''}
                    </div>
                    <div class="ts-modal-header-badges">
                        <span class="ts-modal-badge ts-badge-assignment" title="${compName} — ${asgName}">
                            <i class="fa-solid fa-briefcase"></i> ${compName} &bull; ${asgName}
                        </span>
                        <span class="ts-modal-badge ts-badge-ticket">
                            <i class="fa-solid fa-ticket"></i> ${ticketStr}
                        </span>
                        <span class="ts-modal-badge ts-badge-hours">
                            <i class="fa-regular fa-clock"></i> ${hoursVal} hrs
                        </span>
                    </div>
                </div>
                <button type="button" class="ts-modal-close-btn" onclick="window.closeDetailPopover()" title="Cerrar sin guardar">&times;</button>
            </div>

            <div class="ts-detail-modal-body">
                ${isReadOnlyModal ? `
                    <div style="background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; padding:10px 14px; border-radius:8px; font-size:0.84rem; display:flex; align-items:center; gap:8px; margin-bottom:14px;">
                        <i class="fa-solid fa-lock"></i>
                        <span><strong>Solo lectura:</strong> Esta semana ya fue enviada o aprobada y no puede modificarse sin autorización del Administrador.</span>
                    </div>
                ` : ''}
                <div class="ts-form-group">
                    <label for="detailTextarea" class="ts-form-label">
                        <span><i class="fa-solid fa-align-left"></i> Descripción del Trabajo Realizado ${isReadOnlyModal ? '' : '<b style="color:#ef4444;">*</b>'}</span>
                        ${isReadOnlyModal ? '' : '<span class="ts-form-hint"><i class="fa-solid fa-camera"></i> Pega capturas con <b>Ctrl+V</b></span>'}
                    </label>
                    <textarea id="detailTextarea" class="ts-modal-textarea" rows="4" ${isReadOnlyModal ? 'readonly' : ''} placeholder="Describe detalladamente las tareas realizadas, incidencias resueltas o actividades desarrolladas... (Obligatorio para justificar las horas)">${currentDetail}</textarea>
                </div>

                <div class="ts-evidence-section">
                    <div class="ts-evidence-section-header">
                        <label class="ts-form-label" style="margin:0;">
                            <span><i class="fa-solid fa-paperclip"></i> Evidencias y Archivos Adjuntos (<span id="evidenceCount">0</span>) ${isReadOnlyModal ? '' : '<b style="color:#ef4444;">*</b>'}</span>
                        </label>
                        ${isReadOnlyModal ? '' : `
                            <button type="button" class="btn-add-evidence" onclick="window.triggerEvidenceFilePicker(event)">
                                <i class="fa-solid fa-cloud-arrow-up"></i> Adjuntar Archivos
                            </button>
                            <input type="file" id="evidenceFileInput" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.zip,.rar,.xml,.json" multiple style="display:none;" onclick="event.stopPropagation()" onchange="window.handleEvidenceFileSelect(this)">
                        `}
                    </div>

                    ${isReadOnlyModal ? '' : `
                        <div id="evidenceDropZone" class="ts-evidence-dropzone" onclick="window.triggerEvidenceFilePicker(event)" title="Haz clic o arrastra imágenes, PDF, Excel, Word u otros documentos">
                            <i class="fa-solid fa-file-arrow-up" style="font-size:1.8rem; color:#3b82f6;"></i>
                            <div style="display:flex; flex-direction:column; gap:2px;">
                                <span style="font-weight:600; color:#334155;">Arrastra archivos o capturas aquí, o haz clic para seleccionar</span>
                                <span style="font-size:0.8rem; color:#64748b;">Soporta imágenes, PDF, Word, Excel, CSV, TXT, ZIP &bull; También puedes pegar capturas con <b>Ctrl+V</b></span>
                            </div>
                        </div>
                    `}

                    <div id="evidenceGallery" class="ts-evidence-gallery"></div>
                </div>
            </div>

            <div class="ts-detail-modal-footer">
                <div class="ts-modal-footer-hint">
                    ${isReadOnlyModal ? '<i class="fa-solid fa-eye"></i> Haz clic en cualquier captura para ampliarla' : '<i class="fa-regular fa-keyboard"></i> Atajo: <b>Ctrl + Enter</b> para guardar'}
                </div>
                <div class="ts-modal-footer-actions">
                    ${isReadOnlyModal ? `
                        <button type="button" class="btn btn-primary" onclick="window.closeDetailPopover()">Cerrar</button>
                    ` : `
                        <button type="button" class="btn btn-secondary" onclick="window.closeDetailPopover()">Cancelar</button>
                        <button type="button" class="btn btn-primary" id="btnSaveDetail" onclick="window.saveDetail('${rowId}','${dayKey}')">
                            <i class="fa-solid fa-check"></i> Guardar Detalle
                        </button>
                    `}
                </div>
            </div>
        </div>
    `;

    // Cerrar al hacer clic en el backdrop exterior
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
            closeDetailPopover();
        }
    });

    // Interceptar pegado de capturas de pantalla con Ctrl+V (solo si es editable)
    if (!isReadOnlyModal) {
        backdrop.addEventListener('paste', (e) => {
            const items = (e.clipboardData || window.clipboardData)?.items;
            if (!items) return;
            for (let i = 0; i < items.length; i++) {
                if (items[i].type && items[i].type.indexOf('image') !== -1) {
                    const file = items[i].getAsFile();
                    if (file) {
                        compressEvidenceImage(file).then((optimizedUrl) => {
                            const timeStr = new Date().toLocaleTimeString('es-MX', { hour12: false }).replace(/:/g, '');
                            activePopoverEvidence.push({
                                id: 'ev_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                                name: `Captura_${timeStr}.png`,
                                url: optimizedUrl,
                                uploadedAt: new Date().toISOString()
                            });
                            const dz = document.getElementById('evidenceDropZone');
                            if (dz) dz.style.borderColor = '';
                            renderEvidenceThumbnails();
                            if (window.NotificationUtils) {
                                window.NotificationUtils.success('📸 Captura agregada como evidencia');
                            }
                        }).catch(err => console.error('Error pegando captura:', err));
                    }
                }
            }
        });
    }

    // Drag and drop en dropzone
    setTimeout(() => {
        const dropzone = document.getElementById('evidenceDropZone');
        if (dropzone) {
            ['dragenter', 'dragover'].forEach(evtName => {
                dropzone.addEventListener(evtName, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dropzone.classList.add('drag-active');
                });
            });
            ['dragleave', 'drop'].forEach(evtName => {
                dropzone.addEventListener(evtName, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dropzone.classList.remove('drag-active');
                });
            });
            dropzone.addEventListener('drop', (e) => {
                const dt = e.dataTransfer;
                const files = dt?.files;
                if (files && files.length > 0) {
                    window.handleEvidenceFileSelect({ files });
                }
            });
        }
    }, 50);

    // Atajos de teclado: Escape y Ctrl+Enter
    const handleKeyDown = (e) => {
        if (!document.getElementById('tsDetailModalBackdrop')) {
            document.removeEventListener('keydown', handleKeyDown);
            return;
        }
        if (e.key === 'Escape') {
            document.removeEventListener('keydown', handleKeyDown);
            closeDetailPopover();
        } else if (!isReadOnlyModal && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            document.removeEventListener('keydown', handleKeyDown);
            saveDetail(rowId, dayKey);
        }
    };
    document.addEventListener('keydown', handleKeyDown);

    document.body.appendChild(backdrop);
    activeDetailPopover = backdrop;
    activeDetailBackdrop = backdrop;

    setTimeout(() => {
        renderEvidenceThumbnails(isReadOnlyModal);
        const textarea = document.getElementById('detailTextarea');
        if (textarea && !isReadOnlyModal) textarea.focus();
    }, 80);
}
window.showDetailPopover = showDetailPopover;

function closeDetailPopover() {
    const backdrop = document.getElementById('tsDetailModalBackdrop');
    if (backdrop) {
        backdrop.remove();
    }
    if (activeDetailPopover) {
        activeDetailPopover.remove();
        activeDetailPopover = null;
    }
    if (activeDetailBackdrop) {
        activeDetailBackdrop.remove();
        activeDetailBackdrop = null;
    }
}
window.closeDetailPopover = closeDetailPopover;

async function saveDetail(rowId, dayKey) {
    const textarea = document.getElementById('detailTextarea');
    if (!textarea) return;

    if (!timesheetDraft[rowId]) return;

    const val = textarea.value.trim();
    const hours = timesheetDraft[rowId].days?.[dayKey]?.hours || 0;

    if (hours > 0 && !val) {
        if (window.NotificationUtils) {
            window.NotificationUtils.warning('La descripción de actividades es obligatoria para justificar las horas.');
        }
        textarea.focus();
        textarea.style.borderColor = '#ef4444';
        return;
    }

    if (hours > 0 && (!Array.isArray(activePopoverEvidence) || activePopoverEvidence.length === 0)) {
        if (window.NotificationUtils) {
            window.NotificationUtils.warning('Debes adjuntar al menos un archivo o captura como evidencia para guardar.');
        }
        const dropzone = document.getElementById('evidenceDropZone');
        if (dropzone) {
            dropzone.style.borderColor = '#ef4444';
            dropzone.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
    }

    if (!timesheetDraft[rowId].days) timesheetDraft[rowId].days = {};
    if (!timesheetDraft[rowId].days[dayKey]) timesheetDraft[rowId].days[dayKey] = { hours: 0 };

    timesheetDraft[rowId].days[dayKey].detail = val;
    timesheetDraft[rowId].days[dayKey].evidence = [...activePopoverEvidence];

    // Actualizar estado visual de la celda (Verde si tiene detalle + evidencia, Rojo si falta alguno)
    updateCellVisualState(rowId, dayKey);

    closeDetailPopover();
    saveTimesheetDraft();

    // Guardar borrador en MongoDB Atlas de fondo
    saveDraftCellToMongoDB(rowId, dayKey, hours, val).catch(err => {
        console.warn('Advertencia guardando celda en MongoDB:', err);
    });

    if (window.NotificationUtils) {
        window.NotificationUtils.success('Detalle y evidencias guardados correctamente', 2000);
    }
}
window.saveDetail = saveDetail;

/**
 * Update row total for assignment
 */
function updateRowTotal(rowId) {
    const draft = timesheetDraft[rowId] || {};
    let total = 0;
    DAY_KEYS.forEach(dk => { total += (draft.days?.[dk]?.hours || 0); });

    const el = document.getElementById('rowTotal_' + rowId);
    if (el) el.textContent = total > 0 ? total.toFixed(1) : '0';
}

/**
 * Update all column totals and grand total
 */
function updateTimesheetTotals() {
    let grandTotal = 0;

    DAY_KEYS.forEach((dk, i) => {
        let dayTotal = 0;
        Object.keys(timesheetDraft).forEach(rowId => {
            dayTotal += (timesheetDraft[rowId]?.days?.[dk]?.hours || 0);
        });

        const el = document.getElementById('total' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]);
        if (el) el.textContent = dayTotal > 0 ? dayTotal.toFixed(1) : '0';

        grandTotal += dayTotal;
    });

    const el = document.getElementById('totalWeek');
    if (el) el.textContent = grandTotal > 0 ? grandTotal.toFixed(1) : '0';
    updateTicketAccumulatedBadges();
}

async function validateTimesheetForSubmit(isAdditionalMode = false) {
    let totalHours = 0;
    let entries = [];
    const missingItems = [];
    const weekStartStr = toISODate(currentWeekStart);
    const win = evaluateClientSubmissionWindow(weekStartStr, currentWeekPermission);
    const dayTotalsAllRows = [0, 0, 0, 0, 0, 0, 0];

    for (const rowId of Object.keys(timesheetDraft)) {
        const row = timesheetDraft[rowId];
        const aId = row.assignmentId;
        const ticket = row.ticket || '';
        let entryTotal = 0;
        const days = {};

        const assignment = userAssignments.find(a =>
            (a.assignmentId === aId || a.projectAssignmentId === aId || a.taskAssignmentId === aId)
        );
        let label = aId || 'Asignación';
        if (assignment) {
            const company = await window.PortalDB.getCompany(assignment.companyId);
            if (assignment.assignmentType === 'support') {
                const support = await window.PortalDB.getSupport(assignment.supportId);
                label = (support?.name || 'Soporte') + ' — ' + (company?.name || '');
            } else if (assignment.assignmentType === 'project') {
                const project = await window.PortalDB.getProject(assignment.projectId);
                label = (project?.name || 'Proyecto') + ' — ' + (company?.name || '');
            } else {
                label = (assignment.descripcion || 'Tarea') + ' — ' + (company?.name || '');
            }
        }

        DAY_KEYS.forEach((dk, idx) => {
            const cell = row.days?.[dk] || {};
            const h = Number(cell.hours) || 0;
            const d = (cell.detail || '').trim();
            const ev = Array.isArray(cell.evidence) ? cell.evidence.filter(e => e && (e.url || e._id || e.name || e._storedInDB)) : [];
            const isAlreadySubmitted = cell.status === 'Pendiente' || cell.status === 'Validado' || cell.status === 'Aprobado';

            dayTotalsAllRows[idx] += h;

            // En modo adicional, omitir celdas que ya fueron enviadas previamente
            if (isAdditionalMode && isAlreadySubmitted) {
                days[dk] = { hours: 0, detail: '', evidence: [], _skipAlreadySubmitted: true };
                return;
            }

            days[dk] = { hours: h, detail: d, evidence: ev, reportId: cell.reportId || null };
            entryTotal += h;

            if (h > 0) {
                const missingParts = [];
                if (!d) missingParts.push('descripción');
                if (ev.length === 0) missingParts.push('evidencia');
                if (missingParts.length > 0) {
                    const cellDate = new Date(currentWeekStart);
                    cellDate.setDate(cellDate.getDate() + idx);
                    missingItems.push(`${DAY_LABELS[idx]} ${formatShortDate(cellDate)} (${label}): falta ${missingParts.join(' y ')}`);
                }
            }
        });

        if (entryTotal > 0) {
            entries.push({
                rowId: rowId,
                assignmentId: aId,
                assignmentType: assignment?.assignmentType || 'support',
                assignmentLabel: label,
                ticket: ticket,
                days,
                totalHours: entryTotal
            });
            totalHours += entryTotal;
        }
    }

    if (totalHours === 0) {
        return {
            valid: false,
            errorMessage: isAdditionalMode
                ? 'No tienes horas nuevas pendientes de enviar en esta semana.'
                : 'Debes ingresar al menos una hora antes de enviar.'
        };
    }

    if (missingItems.length > 0) {
        const preview = missingItems.slice(0, 3).join(' | ');
        const extra = missingItems.length > 3 ? ` (+${missingItems.length - 3} más)` : '';
        return {
            valid: false,
            errorMessage: `No se puede enviar. Faltan datos obligatorios: ${preview}${extra}`
        };
    }

    // Identificar días hábiles vacíos (0 hrs) para advertir explícitamente al consultor antes de confirmar
    const maxDayIdx = win.allowWeekend ? 7 : 5; // L-V o L-D si tiene fin de semana autorizado
    const emptyDaysList = [];
    for (let i = 0; i < maxDayIdx; i++) {
        if (dayTotalsAllRows[i] === 0) {
            const dObj = new Date(currentWeekStart);
            dObj.setDate(dObj.getDate() + i);
            emptyDaysList.push(`${DAY_LABELS[i]} ${formatShortDate(dObj)}`);
        }
    }

    return { valid: true, entries, totalHours, emptyDaysList, isAdditionalMode };
}

async function confirmSubmitWeeklyTimesheet() {
    if (!currentUser || !currentWeekStart || isSavingTimesheet) return;

    const runValidation = async () => {
        const weekStartStr = toISODate(currentWeekStart);
        const existing = window.PortalDB.getTimesheetByWeek(currentUser.userId, weekStartStr);
        const isAdditionalMode = Boolean(existing && (existing.status === 'Pendiente' || existing.status === 'Validado' || existing.status === 'Aprobado'));
        const isRejected = Boolean(existing && existing.status === 'Rechazado');
        const win = evaluateClientSubmissionWindow(weekStartStr, currentWeekPermission);

        if (!isRejected && !win.canSubmit) {
            if (window.NotificationUtils) {
                window.NotificationUtils.warning(
                    win.isBeforeFriday
                        ? 'El envío semanal se habilita a partir del viernes. Mientras tanto guarda tus avances con "Guardar Borrador".'
                        : 'El plazo de envío para esta semana ya venció. Solicita envío extemporáneo al Administrador.'
                );
            }
            return;
        }

        const validation = await validateTimesheetForSubmit(isAdditionalMode);
        if (!validation.valid) {
            if (window.NotificationUtils) {
                window.NotificationUtils.error(validation.errorMessage, 6500);
            } else {
                alert(validation.errorMessage);
            }
            return;
        }

        pendingSubmitData = {
            entries: validation.entries,
            totalHours: validation.totalHours,
            isAdditionalMode: validation.isAdditionalMode,
            emptyDaysList: validation.emptyDaysList
        };
        showSubmitConfirmModal(validation.totalHours, validation.entries.length, validation.emptyDaysList, validation.isAdditionalMode);
    };

    if (typeof window.withActionLock === 'function') {
        await window.withActionLock('ts_confirm_submit', 'btnSubmitWeek', 'Validando...', runValidation);
    } else {
        await runValidation();
    }
}

function showSubmitConfirmModal(totalHours, entryCount, emptyDaysList = [], isAdditionalMode = false) {
    const summaryEl = document.getElementById('submitConfirmSummary');
    if (summaryEl) {
        summaryEl.textContent = isAdditionalMode
            ? `Horas adicionales nuevas: ${totalHours.toFixed(1)} horas en ${entryCount} asignación(es) (los registros ya enviados permanecerán intactos)`
            : `Total: ${totalHours.toFixed(1)} horas en ${entryCount} asignación(es)`;
    }

    const zeroWarnEl = document.getElementById('submitConfirmZeroWarning');
    if (zeroWarnEl) {
        if (!isAdditionalMode && Array.isArray(emptyDaysList) && emptyDaysList.length > 0) {
            zeroWarnEl.style.display = 'block';
            zeroWarnEl.innerHTML = `<i class="fa-solid fa-circle-info"></i> Los siguientes días están vacíos y se tomarán como <strong>0 horas</strong> (sin requerir detalle ni evidencia): <strong>${emptyDaysList.join(', ')}</strong>.`;
        } else {
            zeroWarnEl.style.display = 'none';
            zeroWarnEl.innerHTML = '';
        }
    }

    if (window.ModalUtils) {
        window.ModalUtils.open('submitConfirmModal');
    }
}

function closeSubmitConfirmModal() {
    if (window.ModalUtils) {
        window.ModalUtils.close('submitConfirmModal');
    }
    pendingSubmitData = null;
}

async function executeConfirmedSubmit() {
    if (isSavingTimesheet) return;
    const dataToSubmit = pendingSubmitData;
    pendingSubmitData = null;
    closeSubmitConfirmModal();
    if (!dataToSubmit) return;

    await submitWeeklyTimesheet(dataToSubmit.entries, dataToSubmit.totalHours, {
        skipConfirm: true,
        isAdditionalMode: Boolean(dataToSubmit.isAdditionalMode)
    });
}

async function saveWeekDraft() {
    if (!currentUser || !currentWeekStart || isSavingTimesheet) return;

    isSavingTimesheet = true; // ← bloquear refresh automático

    const btn = document.getElementById('btnSaveDraft');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';
    }

    try {
        for (const rowId of Object.keys(timesheetDraft)) {
            const row = timesheetDraft[rowId];
            if (!row) continue; // protección extra por si acaso
            for (const dayKey of DAY_KEYS) {
                const cell = row.days?.[dayKey];
                const hours = cell?.hours || 0;
                const detail = cell?.detail || '';
                await saveDraftCellToMongoDB(rowId, dayKey, hours, detail);
            }
        }

        saveTimesheetDraft();

        const status = document.getElementById('autosaveStatus');
        if (status) {
            status.innerHTML = '<i class="fa-solid fa-cloud-check"></i> Borrador guardado ' +
                new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
        }

        if (window.NotificationUtils) {
            window.NotificationUtils.success('Borrador guardado correctamente');
        }
    } catch (error) {
        console.error('Error guardando borrador:', error);
        if (window.NotificationUtils) {
            window.NotificationUtils.error('Error al guardar borrador: ' + error.message);
        }
    } finally {
        isSavingTimesheet = false; // ← liberar el bloqueo
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar Borrador';
        }
    }
}

/**
 * Save draft to localStorage (con protección contra QuotaExceededError por evidencias Base64)
 */
function saveTimesheetDraft() {
    if (!currentUser || !currentWeekStart) return;
    const key = `ts_draft_${currentUser.userId}_${toISODate(currentWeekStart)}`;

    try {
        localStorage.setItem(key, JSON.stringify(timesheetDraft));
    } catch (quotaErr) {
        console.warn('⚠️ localStorage lleno al guardar imágenes Base64; guardando versión ligera de filas en localStorage (evidencias completas se respaldan en MongoDB).', quotaErr);
        try {
            const lightweightDraft = {};
            Object.entries(timesheetDraft).forEach(([rId, row]) => {
                const lightDays = {};
                DAY_KEYS.forEach(dk => {
                    const c = row.days?.[dk] || { hours: 0, detail: '', evidence: [] };
                    lightDays[dk] = {
                        hours: c.hours || 0,
                        detail: c.detail || '',
                        evidence: Array.isArray(c.evidence)
                            ? c.evidence.map(ev => ({ id: ev.id, name: ev.name, uploadedAt: ev.uploadedAt, _storedInDB: true }))
                            : []
                    };
                });
                lightweightDraft[rId] = {
                    rowId: row.rowId || rId,
                    assignmentId: row.assignmentId,
                    ticket: row.ticket || '',
                    days: lightDays
                };
            });
            localStorage.setItem(key, JSON.stringify(lightweightDraft));
        } catch (fallbackErr) {
            console.error('Error guardando borrador ligero en localStorage:', fallbackErr);
        }
    }

    const status = document.getElementById('autosaveStatus');
    if (status) {
        status.innerHTML = '<i class="fa-solid fa-cloud-check"></i> Guardado ' + new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    }

    currentDraftWeek = toISODate(currentWeekStart); // Mantener sincronizada la semana activa en memoria
}

/**
 * Guardar una celda individual de borrador en MongoDB Atlas
 */
async function saveDraftCellToMongoDB(rowId, dayKey, hours, detail) {
    if (!currentUser || !currentWeekStart || !window.PortalDB) return;

    const dayIndex = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].indexOf(dayKey);
    if (dayIndex === -1) return;

    const cellDate = new Date(currentWeekStart);
    cellDate.setDate(cellDate.getDate() + dayIndex);
    const dateStr = toISODate(cellDate);

    const reportId = `rep_draft_${currentUser.userId}_${rowId}_${dateStr.replace(/-/g, '')}`;

    const row = timesheetDraft[rowId];
    if (!row) return;

    const aId = row.assignmentId;
    const ticket = row.ticket || '';

    try {
        const reports = await window.PortalDB.getReports();
        const existingReport = reports[reportId];

        if (hours === 0) {
            if (existingReport) {
                console.log(`🗑️ Eliminando borrador en la BD: ${reportId}`);
                await window.PortalDB.deleteReport(reportId);
            }
            return;
        }

        const assignment = userAssignments.find(a =>
            (a.assignmentId === aId || a.projectAssignmentId === aId || a.taskAssignmentId === aId)
        );

        let label = aId;
        if (assignment) {
            const company = await window.PortalDB.getCompany(assignment.companyId);
            if (assignment.assignmentType === 'support') {
                const support = await window.PortalDB.getSupport(assignment.supportId);
                label = (support?.name || 'Soporte') + ' — ' + (company?.name || '');
            } else if (assignment.assignmentType === 'project') {
                const project = await window.PortalDB.getProject(assignment.projectId);
                label = (project?.name || 'Proyecto') + ' — ' + (company?.name || '');
            } else {
                label = (assignment.descripcion || 'Tarea') + ' — ' + (company?.name || '');
            }
        }

        const finalDescription = serializeDescription(ticket, detail);

        const cellEvidence = row.days?.[dayKey]?.evidence || [];
        const reportData = {
            reportId,
            rowId,
            userId: currentUser.userId,
            assignmentId: aId,
            assignmentType: assignment?.assignmentType || 'support',
            companyId: assignment?.companyId || 'GENERAL',
            moduleId: assignment?.moduleId || 'GENERAL',
            title: `Timesheet ${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][dayIndex]} ${formatShortDate(cellDate)} — ${label}`,
            ticket: ticket,
            description: finalDescription,
            evidence: cellEvidence,
            hours,
            date: dateStr,
            reportDate: dateStr,
            status: 'Borrador'
        };

        if (assignment) {
            if (assignment.supportId) reportData.supportId = assignment.supportId;
            else if (assignment.linkedSupportId) reportData.supportId = assignment.linkedSupportId;
            if (assignment.projectId) reportData.projectId = assignment.projectId;
        }

        const updatePayload = {
            rowId,
            assignmentId: aId,
            assignmentType: reportData.assignmentType,
            companyId: reportData.companyId,
            moduleId: reportData.moduleId,
            supportId: reportData.supportId || null,
            projectId: reportData.projectId || null,
            hours,
            ticket: ticket,
            evidence: cellEvidence,
            description: finalDescription,
            title: reportData.title
        };

        if (existingReport) {
            console.log(`📝 Actualizando borrador en la BD: ${reportId}`);
            const updRes = await window.PortalDB.updateReport(reportId, updatePayload);
            if (!updRes || !updRes.success) {
                console.warn('Advertencia actualizando borrador, reintentando creación:', updRes?.message);
                await window.PortalDB.createReport(reportData);
            }
        } else {
            console.log(`➕ Creando borrador en la BD: ${reportId}`);
            const crtRes = await window.PortalDB.createReport(reportData);
            if (crtRes && !crtRes.success && /ya existe/i.test(String(crtRes.message || ''))) {
                console.log(`📝 El borrador ${reportId} ya existía en BD; actualizando en su lugar...`);
                await window.PortalDB.updateReport(reportId, updatePayload);
            }
        }
    } catch (e) {
        console.error('Error guardando celda de borrador en MongoDB:', e);
    }
}

/**
 * Load draft from localStorage and merge with existing MongoDB timesheet (if editable)
 */
function loadTimesheetDraft(weekStartStr, existingTs) {
    timesheetDraft = {};

    const createEmptyDays = () => ({
        mon: { hours: 0, detail: '', evidence: [] },
        tue: { hours: 0, detail: '', evidence: [] },
        wed: { hours: 0, detail: '', evidence: [] },
        thu: { hours: 0, detail: '', evidence: [] },
        fri: { hours: 0, detail: '', evidence: [] },
        sat: { hours: 0, detail: '', evidence: [] },
        sun: { hours: 0, detail: '', evidence: [] }
    });

    const normalizeDays = (rawDays) => {
        const base = createEmptyDays();
        if (!rawDays) return base;
        DAY_KEYS.forEach(dk => {
            const c = rawDays[dk];
            if (c) {
                base[dk] = {
                    hours: Number(c.hours) || 0,
                    detail: c.detail || '',
                    evidence: Array.isArray(c.evidence) ? c.evidence.filter(ev => ev && (ev.url || ev._id || ev.name || ev._storedInDB)) : [],
                    status: c.status || 'Borrador',
                    reportId: c.reportId || null
                };
            }
        });
        return base;
    };

    const win = evaluateClientSubmissionWindow(weekStartStr, currentWeekPermission);
    const isReadOnlyTs = Boolean(existingTs && (existingTs.status === 'Pendiente' || existingTs.status === 'Validado' || existingTs.status === 'Aprobado') && win.isExpired);

    if (isReadOnlyTs && existingTs.entries) {
        // Semanas enviadas/aprobadas ya vencidas: leer estrictamente de MongoDB
        existingTs.entries.forEach((entry) => {
            const rowId = entry.rowId || generateRowId();
            timesheetDraft[rowId] = {
                rowId: rowId,
                assignmentId: entry.assignmentId,
                ticket: entry.ticket || '',
                days: normalizeDays(entry.days)
            };
        });
        return;
    }

    // Semanas editables (Borrador / Rechazado / nueva / horas adicionales):
    // 1. Cargar filas guardadas en MongoDB indexadas por rowId (permite múltiples filas con la misma asignación)
    if (existingTs && Array.isArray(existingTs.entries)) {
        existingTs.entries.forEach((entry) => {
            const aId = entry.assignmentId;
            const rowId = entry.rowId && !timesheetDraft[entry.rowId] ? entry.rowId : generateRowId();
            timesheetDraft[rowId] = {
                rowId: rowId,
                assignmentId: aId,
                ticket: entry.ticket || '',
                days: normalizeDays(entry.days)
            };
        });
    }

    // 2. Fusionar filas del borrador en localStorage por rowId (conserva filas nuevas agregadas aunque compartan asignación o tengan 0 horas)
    const key = `ts_draft_${currentUser.userId}_${weekStartStr}`;
    const saved = localStorage.getItem(key);
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            Object.entries(parsed).forEach(([keyId, val]) => {
                if (!val || typeof val !== 'object') return;
                const isOldFormat = !val.days && Object.keys(val).some(k => DAY_KEYS.includes(k));
                const localRow = isOldFormat
                    ? { rowId: generateRowId(), assignmentId: keyId, ticket: '', days: normalizeDays(val) }
                    : { rowId: val.rowId || keyId, assignmentId: val.assignmentId, ticket: val.ticket || '', days: normalizeDays(val.days) };

                if (!localRow.assignmentId) return;

                if (timesheetDraft[localRow.rowId]) {
                    // Misma fila (mismo rowId) ya cargada desde MongoDB: completar celdas/ticket sin perder evidencias de BD
                    const dbRow = timesheetDraft[localRow.rowId];
                    if (!dbRow.ticket && localRow.ticket) {
                        dbRow.ticket = localRow.ticket;
                    }
                    DAY_KEYS.forEach(dk => {
                        const dbCell = dbRow.days[dk];
                        const lcCell = localRow.days[dk];
                        if (dbCell.hours === 0 && lcCell.hours > 0) {
                            dbRow.days[dk] = lcCell;
                        } else if (dbCell.hours > 0) {
                            if (!dbCell.detail && lcCell.detail) dbCell.detail = lcCell.detail;
                            if (dbCell.evidence.length === 0 && lcCell.evidence.length > 0) {
                                dbCell.evidence = lcCell.evidence;
                            } else if (dbCell.evidence.length > 0 && lcCell.evidence.length > 0) {
                                // Rescatar URLs Base64 desde localStorage si la BD vino en modo ligero (sin url)
                                dbCell.evidence = dbCell.evidence.map((dbEv) => {
                                    if (!dbEv || (dbEv.url && String(dbEv.url).trim() !== '')) return dbEv;
                                    const matchLocal = lcCell.evidence.find(lEv =>
                                        lEv && lEv.url && (
                                            (dbEv._id && lEv._id && String(dbEv._id) === String(lEv._id)) ||
                                            (dbEv.name && lEv.name === dbEv.name)
                                        )
                                    );
                                    return matchLocal ? { ...dbEv, url: matchLocal.url, mimeType: dbEv.mimeType || matchLocal.mimeType || '' } : dbEv;
                                });
                            }
                        }
                    });
                } else {
                    // Fila independiente agregada en localStorage (puede tener la misma asignación que otra fila)
                    timesheetDraft[localRow.rowId] = localRow;
                }
            });
        } catch (e) {
            console.warn('Error leyendo borrador local de timesheet:', e);
        }
    }

    // 3. Si la semana está totalmente vacía y hay asignaciones, precargar la primera asignación
    if (Object.keys(timesheetDraft).length === 0 && userAssignments.length > 0) {
        const firstAsg = userAssignments[0];
        const aId = getAssignmentIdFromObj(firstAsg);
        const rowId = generateRowId();
        timesheetDraft[rowId] = {
            rowId: rowId,
            assignmentId: aId,
            ticket: '',
            days: createEmptyDays()
        };
    }
}

/**
 * Clear the current week's draft
 */
async function clearWeekDraft() {
    if (isSavingTimesheet) return;
    const runClear = async () => {
        const ok = await window.ArvicDialog.confirm({
            title: 'Limpiar Borrador Semanal',
            message: '¿Estás seguro de limpiar todas las horas en borrador de esta semana? Esta acción eliminará las horas no enviadas.',
            confirmText: 'Limpiar Borrador',
            variant: 'danger',
            icon: 'fa-broom'
        });
        if (!ok) return;

        isSavingTimesheet = true;
        try {
            timesheetDraft = {};
            const key = `ts_draft_${currentUser.userId}_${toISODate(currentWeekStart)}`;
            localStorage.removeItem(key);

            // Eliminar reportes de borrador en MongoDB Atlas antes de re-renderizar (evita condición de carrera)
            if (window.PortalDB && currentUser && currentWeekStart) {
                const weekStartStr = toISODate(currentWeekStart);
                try {
                    if (typeof window.PortalDB.invalidateCache === 'function') window.PortalDB.invalidateCache('reports');
                    const reports = await window.PortalDB.getReports();
                    const toDelete = Object.values(reports || {}).filter(report => {
                        if (report.userId !== currentUser.userId || report.status !== 'Borrador') return false;
                        const dateStr = report.reportDate || report.date;
                        if (!dateStr) return false;
                        const d = new Date(dateStr.split('T')[0] + 'T00:00:00');
                        const day = d.getDay();
                        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
                        const monday = new Date(d.setDate(diff));
                        return toISODate(monday) === weekStartStr;
                    });
                    if (toDelete.length > 0) {
                        await Promise.all(toDelete.map(r => window.PortalDB.deleteReport(r.reportId).catch(e => {
                            console.error('Error eliminando borrador en BD:', e);
                        })));
                    }
                } catch (e) {
                    console.error('Error limpiando borradores en BD:', e);
                }
            }

            currentDraftWeek = null;
            await renderTimesheetGrid();

            if (window.NotificationUtils) {
                window.NotificationUtils.info('Borrador limpiado', 2000);
            }
        } finally {
            isSavingTimesheet = false;
        }
    };

    if (typeof window.withActionLock === 'function') {
        await window.withActionLock('ts_clear_draft', 'btnClearDraft', 'Limpiando...', runClear);
    } else {
        await runClear();
    }
}

/**
 * Add a new empty row to the timesheet draft.
 * Permite repetir la misma asignación en múltiples filas (ej. distintas actividades del mismo soporte/proyecto).
 * El campo de ticket inicia vacío para que el consultor elija un ticket pendiente o escriba uno manualmente.
 */
async function addEmptyRow(preferredAssignmentId = null) {
    if (userAssignments.length === 0) {
        if (window.NotificationUtils) {
            window.NotificationUtils.error('No tienes asignaciones activas para agregar filas.');
        }
        return;
    }

    let defaultAssignment = null;
    if (preferredAssignmentId) {
        defaultAssignment = userAssignments.find(a => getAssignmentIdFromObj(a) === preferredAssignmentId) || null;
    }
    if (!defaultAssignment) {
        // Si ya hay filas, usar por defecto la asignación de la última fila o la primera asignación activa
        const existingRows = Object.values(timesheetDraft || {});
        const lastAssignmentId = existingRows.length > 0 ? existingRows[existingRows.length - 1]?.assignmentId : null;
        defaultAssignment = (lastAssignmentId && userAssignments.find(a => getAssignmentIdFromObj(a) === lastAssignmentId)) || userAssignments[0];
    }

    const rowId = generateRowId();
    const defaultAssignmentId = getAssignmentIdFromObj(defaultAssignment);

    timesheetDraft[rowId] = {
        rowId: rowId,
        assignmentId: defaultAssignmentId,
        ticket: '',
        days: {
            mon: { hours: 0, detail: '', evidence: [] },
            tue: { hours: 0, detail: '', evidence: [] },
            wed: { hours: 0, detail: '', evidence: [] },
            thu: { hours: 0, detail: '', evidence: [] },
            fri: { hours: 0, detail: '', evidence: [] },
            sat: { hours: 0, detail: '', evidence: [] },
            sun: { hours: 0, detail: '', evidence: [] }
        }
    };

    saveTimesheetDraft();
    await renderTimesheetGrid({ skipSync: true });

    if (window.NotificationUtils) {
        window.NotificationUtils.success('Nueva fila agregada — selecciona el ticket o escríbelo manualmente');
    }
}
window.addEmptyRow = addEmptyRow;

/**
 * Delete a row from the timesheet draft
 */
async function deleteRow(rowId) {
    const runDelete = async () => {
        const ok = await window.ArvicDialog.confirm({
            title: 'Eliminar Fila',
            message: '¿Seguro que deseas eliminar esta fila?\nSe borrarán las horas registradas en ella.',
            confirmText: 'Eliminar Fila',
            variant: 'danger',
            icon: 'fa-trash-can'
        });
        if (!ok) {
            return;
        }

        const rowData = timesheetDraft[rowId];
        if (!rowData) return;

        // 1. Actualizar UI inmediatamente — no esperar a MongoDB
        delete timesheetDraft[rowId];
        saveTimesheetDraft();
        await renderTimesheetGrid({ skipSync: true });

        if (window.NotificationUtils) {
            window.NotificationUtils.info('Fila eliminada');
        }

        // 2. Eliminar borradores en MongoDB en paralelo y en segundo plano
        if (window.PortalDB && currentUser && currentWeekStart) {
            const deletePromises = [];
            for (let i = 0; i < 7; i++) {
                const cellDate = new Date(currentWeekStart);
                cellDate.setDate(cellDate.getDate() + i);
                const dateStr = toISODate(cellDate);
                const draftReportId = `rep_draft_${currentUser.userId}_${rowId}_${dateStr.replace(/-/g, '')}`;
                deletePromises.push(
                    window.PortalDB.deleteReport(draftReportId).catch(() => { /* ignorar si no existe */ })
                );
            }
            Promise.all(deletePromises).catch(err => {
                console.error('Error eliminando borradores de fila:', err);
            });
        }
    };

    if (typeof window.withActionLock === 'function') {
        await window.withActionLock(`ts_delete_row_${rowId}`, null, null, runDelete);
    } else {
        await runDelete();
    }
}
window.deleteRow = deleteRow;

/**
 * Handle changing assignment in an editable dropdown (se permiten múltiples filas con la misma asignación; no auto-llena ticket)
 */
async function onAssignmentChange(rowId, newAssignmentId) {
    if (!timesheetDraft[rowId]) return;

    timesheetDraft[rowId].assignmentId = newAssignmentId;
    saveTimesheetDraft();

    // Re-render inmediato para actualizar lista de tickets pendientes relevantes a esa asignación
    await renderTimesheetGrid({ skipSync: true });

    // Sincronizar borradores con horas en MongoDB en segundo plano
    DAY_KEYS.forEach((dayKey) => {
        const cell = timesheetDraft[rowId]?.days?.[dayKey];
        if (cell && cell.hours > 0) {
            saveDraftCellToMongoDB(rowId, dayKey, cell.hours, cell.detail || '').catch(err => {
                console.warn('Error sincronizando cambio de asignación en BD:', err);
            });
        }
    });
}
window.onAssignmentChange = onAssignmentChange;

/**
 * Cambiar modo manual / desplegable del campo de ticket en una fila
 */
async function toggleManualTicketMode(rowId, enableManual) {
    if (!timesheetDraft[rowId]) return;
    if (enableManual) {
        manualTicketRowIds.add(rowId);
    } else {
        manualTicketRowIds.delete(rowId);
        // Si el ticket manual no pertenece al catálogo, limpiarlo para mostrar la lista
        const cur = normalizeTicketKey(timesheetDraft[rowId].ticket);
        const inCatalog = cur && consultorPendingTickets.some(pt => normalizeTicketKey(pt.ticketCode) === cur);
        if (!inCatalog) {
            timesheetDraft[rowId].ticket = '';
            saveTimesheetDraft();
        }
    }
    await renderTimesheetGrid({ skipSync: true });
    if (enableManual) {
        const input = document.querySelector(`.ts-ticket-input[data-row-id="${rowId}"]`);
        if (input) input.focus();
    }
}
window.toggleManualTicketMode = toggleManualTicketMode;

/**
 * Manejar selección desde el menú desplegable de tickets pendientes
 */
async function onTicketSelectChange(rowId, value) {
    if (!timesheetDraft[rowId]) return;
    if (value === '__MANUAL__') {
        await toggleManualTicketMode(rowId, true);
        return;
    }
    manualTicketRowIds.delete(rowId);
    onTicketChange(rowId, value);
    await renderTimesheetGrid({ skipSync: true });
}
window.onTicketSelectChange = onTicketSelectChange;

/**
 * Handle changing ticket field in a row
 */
function onTicketChange(rowId, ticketVal) {
    if (timesheetDraft[rowId]) {
        const cleanVal = String(ticketVal || '').trim();
        timesheetDraft[rowId].ticket = cleanVal;
        saveTimesheetDraft();

        // Actualizar badge acumulado de la fila y todas las filas con el mismo ticket
        const tr = document.querySelector(`tr[data-row-id="${rowId}"]`);
        const badge = tr ? tr.querySelector('.ts-ticket-accum') : null;
        if (badge) badge.dataset.ticketCode = cleanVal;
        updateTicketAccumulatedBadges();

        // Sincronizar todos los borradores del día en MongoDB
        DAY_KEYS.forEach(async (dayKey) => {
            const cell = timesheetDraft[rowId].days[dayKey];
            if (cell && cell.hours > 0) {
                await saveDraftCellToMongoDB(rowId, dayKey, cell.hours, cell.detail || '');
            }
        });
    }
}
window.onTicketChange = onTicketChange;

/**
 * Submit the weekly timesheet — generates individual reports for compatibility
 */

/**
 * Revisa si hay un timesheet pendiente (Caso 1: borrador en BD)
 * o datos sin guardar de una sesión anterior (Caso 2: localStorage huérfano)
 */
async function checkPendingTimesheet() {
    if (!currentUser) return;

    // ── CASO 2 primero: datos en localStorage que no se guardaron en BD ──
    // Es más urgente porque se puede perder al seguir navegando
    const orphanWeek = findOrphanLocalDraft();
    if (orphanWeek) {
        showPendingAlert({
            type: 'orphan',
            title: 'Tienes cambios sin guardar',
            message: `Detectamos datos de tu sesión anterior para la semana del ${orphanWeek.label} que no se guardaron como borrador. ¿Deseas recuperarlos?`,
            actionLabel: 'Recuperar y ver semana',
            weekStart: orphanWeek.weekStart
        });
        return; // Mostrar solo uno a la vez
    }

    // ── CASO 1: borrador guardado en MongoDB sin enviar ──
    try {
        const allTimesheets = window.PortalDB.getTimesheets();
        const myDrafts = Object.values(allTimesheets).filter(ts =>
            ts.userId === currentUser.userId && ts.status === 'Borrador'
        );

        if (myDrafts.length > 0) {
            // Quedarnos con el más reciente
            myDrafts.sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart));
            const mostRecent = myDrafts[0];

            showPendingAlert({
                type: 'draft',
                title: 'Tienes un timesheet pendiente',
                message: `Tu timesheet de la semana del ${formatShortDate(parseISODate(mostRecent.weekStart))} sigue en borrador. Complétalo y envíalo a revisión.`,
                actionLabel: 'Ir a esa semana',
                weekStart: mostRecent.weekStart
            });
        }
    } catch (error) {
        console.error('Error revisando timesheets pendientes:', error);
    }
}

/**
 * Convierte un string 'YYYY-MM-DD' a un objeto Date en hora LOCAL (medianoche local),
 * evitando el corrimiento de un día que provoca new Date('YYYY-MM-DD') por interpretarlo como UTC.
 */
function parseISODate(dateStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day); // mes es 0-indexado
}

/**
 * Busca en localStorage algún draft de timesheet del usuario actual
 * que no tenga su contraparte guardada en MongoDB como Borrador.
 */
function findOrphanLocalDraft() {
    const prefix = `ts_draft_${currentUser.userId}_`;
    const allTimesheets = window.PortalDB.getTimesheets();

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(prefix)) continue;

        const weekStartStr = key.substring(prefix.length);
        const raw = localStorage.getItem(key);
        if (!raw) continue;

        let localData;
        try {
            localData = JSON.parse(raw);
        } catch (e) {
            continue;
        }

        // ¿Hay contenido real en este draft local? (al menos una celda con horas)
        const hasContent = Object.values(localData).some(row =>
            row.days && Object.values(row.days).some(d => (d.hours || 0) > 0)
        );
        if (!hasContent) continue;

        // ¿Existe ya un timesheet guardado en BD para esta semana?
        const existingInDb = Object.values(allTimesheets).find(ts =>
            ts.userId === currentUser.userId && ts.weekStart === weekStartStr
        );

        // Es "huérfano" si no existe en BD, o existe pero ya fue enviado/aprobado
        // (en cuyo caso el localStorage es basura vieja, no datos por recuperar)
        if (!existingInDb) {
            return {
                weekStart: weekStartStr,
                label: formatShortDate(parseISODate(weekStartStr))
            };
        }
    }

    return null;
}

function showPendingAlert({ title, message, actionLabel, weekStart }) {
    const alertBox = document.getElementById('pendingTimesheetAlert');
    if (!alertBox) return;

    document.getElementById('pendingAlertTitle').textContent = title;
    document.getElementById('pendingAlertMessage').textContent = message;

    const btn = document.getElementById('pendingAlertActionBtn');
    btn.textContent = actionLabel;
    btn.onclick = () => goToWeek(parseISODate(weekStart));

    alertBox.style.display = 'block';
}

async function submitWeeklyTimesheet(entries, totalHours, options = {}) {
    if (!currentUser || !currentWeekStart) return;
    if (isSavingTimesheet) {
        console.warn('⏳ Envío de timesheet ya en progreso, ignorando clic duplicado.');
        return;
    }

    const skipConfirm = Boolean(options && options.skipConfirm);
    const isAdditionalMode = Boolean(options && options.isAdditionalMode);
    const weekStartStr = toISODate(currentWeekStart);
    const sundayStr = toISODate(getSunday(currentWeekStart));

    // Check if already submitted (solo bloquear si NO es envío de horas adicionales)
    const existing = window.PortalDB.getTimesheetByWeek(currentUser.userId, weekStartStr);
    if (!isAdditionalMode && existing && (existing.status === 'Pendiente' || existing.status === 'Validado' || existing.status === 'Aprobado')) {
        if (window.NotificationUtils) {
            window.NotificationUtils.error('Esta semana ya fue enviada y está ' + existing.status.toLowerCase());
        }
        return;
    }

    // Nota: La bolsa de horas (maxHours) es confidencial para el consultor.
    // El backend evalúa silenciosamente si existen horas extras y alerta solo al Administrador.

    if (!skipConfirm) {
        const ok = await window.ArvicDialog.confirm({
            title: isAdditionalMode ? 'Enviar Horas Adicionales' : 'Enviar Timesheet Semanal',
            message: `¿Enviar ${isAdditionalMode ? 'horas adicionales' : 'timesheet'} de la semana ${formatShortDate(currentWeekStart)} — ${formatShortDate(getSunday(currentWeekStart))}?\n\nTotal: ${totalHours.toFixed(1)} horas en ${entries.length} asignación(es).`,
            confirmText: 'Enviar Ahora',
            variant: 'success',
            icon: 'fa-paper-plane'
        });
        if (!ok) return;
    }

    // Bloquear doble clic y refresh en segundo plano durante el envío
    isSavingTimesheet = true;
    const submitBtn = document.getElementById('btnSubmitWeek');
    const draftBtn = document.getElementById('btnSaveDraft');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = isAdditionalMode
            ? '<i class="fa-solid fa-spinner fa-spin"></i> Enviando adicionales...'
            : '<i class="fa-solid fa-spinner fa-spin"></i> Enviando semana...';
    }
    if (draftBtn) {
        draftBtn.disabled = true;
    }

    try {
        // 1. Obtener estado real de reportes en MongoDB (NUNCA borrar borradores antes de confirmar el envío)
        const rawUserReports = await window.PortalDB.getReportsByUser(currentUser.userId);
        const reports = {};
        if (Array.isArray(rawUserReports)) {
            rawUserReports.forEach(r => { if (r && r.reportId) reports[r.reportId] = r; });
        } else if (rawUserReports && typeof rawUserReports === 'object') {
            Object.assign(reports, rawUserReports);
        }

        // 1b. Hidratar en lote cualquier evidencia diferida (sin url Base64) antes de enviar
        const reportIdsToHydrate = new Set();
        for (const entry of entries) {
            for (let i = 0; i < 7; i++) {
                const dk = DAY_KEYS[i];
                const dayData = entry.days?.[dk];
                if (!dayData || dayData._skipAlreadySubmitted || Number(dayData.hours) <= 0) continue;

                const cellDate = new Date(currentWeekStart);
                cellDate.setDate(cellDate.getDate() + i);
                const dateStr = toISODate(cellDate);
                const draftReportId = `rep_draft_${currentUser.userId}_${entry.rowId}_${dateStr.replace(/-/g, '')}`;

                const evList = Array.isArray(dayData.evidence) ? dayData.evidence : [];
                const needsHydration = evList.some(ev => ev && !ev.url);
                if (needsHydration) {
                    if (dayData.reportId && reports[dayData.reportId]) {
                        reportIdsToHydrate.add(dayData.reportId);
                    }
                    if (reports[draftReportId]) {
                        reportIdsToHydrate.add(draftReportId);
                    }
                    evList.forEach(ev => {
                        if (ev && ev._reportId) reportIdsToHydrate.add(ev._reportId);
                    });
                }
            }
        }

        const hydratedEvidenceMap = (reportIdsToHydrate.size > 0 && window.PortalDB?.getReportEvidencesBatch)
            ? await window.PortalDB.getReportEvidencesBatch(Array.from(reportIdsToHydrate))
            : {};

        // Recolectar reportes rechazados/borradores antiguos para limpiar SOLO DESPUÉS de confirmar éxito total
        const obsoleteIdsToDeleteAfterSuccess = new Set();
        if (!isAdditionalMode && existing && Array.isArray(existing.generatedReportIds)) {
            for (const reportId of existing.generatedReportIds) {
                if (reports[reportId] && reports[reportId].status === 'Rechazado') {
                    obsoleteIdsToDeleteAfterSuccess.add(reportId);
                }
            }
        }

        // 2. Promover borradores o crear nuevos reportes permanentes en MongoDB (sin borrar borradores antes)
        const generatedReportIds = isAdditionalMode && existing && Array.isArray(existing.generatedReportIds)
            ? [...existing.generatedReportIds]
            : [];

        for (const entry of entries) {
            for (let i = 0; i < 7; i++) {
                const dk = DAY_KEYS[i];
                const dayData = entry.days[dk];
                if (dayData && !dayData._skipAlreadySubmitted && Number(dayData.hours) > 0) {
                    const cellDate = new Date(currentWeekStart);
                    cellDate.setDate(cellDate.getDate() + i);
                    const dateStr = toISODate(cellDate);
                    const draftReportId = `rep_draft_${currentUser.userId}_${entry.rowId}_${dateStr.replace(/-/g, '')}`;
                    const matchingDraftId = (reports[draftReportId] && reports[draftReportId].status === 'Borrador')
                        ? draftReportId
                        : ((dayData.reportId && reports[dayData.reportId] && reports[dayData.reportId].status === 'Borrador') ? dayData.reportId : null);

                    // Fusionar evidencias hidratadas con las que ya tenían URL en memoria
                    let resolvedEvidence = Array.isArray(dayData.evidence) ? [...dayData.evidence] : [];
                    if (resolvedEvidence.some(ev => ev && !ev.url)) {
                        const candidatePool = [];
                        const sourceIds = new Set();
                        if (matchingDraftId) sourceIds.add(matchingDraftId);
                        if (dayData.reportId) sourceIds.add(dayData.reportId);
                        resolvedEvidence.forEach(ev => { if (ev && ev._reportId) sourceIds.add(ev._reportId); });
                        sourceIds.forEach(sid => {
                            if (Array.isArray(hydratedEvidenceMap[sid])) {
                                hydratedEvidenceMap[sid].forEach(hEv => {
                                    if (hEv && hEv.url) candidatePool.push(hEv);
                                });
                            }
                        });

                        const usedPoolIdx = new Set();
                        resolvedEvidence = resolvedEvidence.map(ev => {
                            if (!ev || (ev.url && String(ev.url).trim() !== '')) return ev;
                            let idx = -1;
                            if (ev._id) {
                                idx = candidatePool.findIndex((c, pIdx) => !usedPoolIdx.has(pIdx) && c._id && String(c._id) === String(ev._id));
                            }
                            if (idx === -1 && ev.name) {
                                idx = candidatePool.findIndex((c, pIdx) => !usedPoolIdx.has(pIdx) && c.name === ev.name && (!ev.size || c.size === ev.size));
                            }
                            if (idx === -1 && ev.name) {
                                idx = candidatePool.findIndex((c, pIdx) => !usedPoolIdx.has(pIdx) && c.name === ev.name);
                            }
                            if (idx === -1) {
                                idx = candidatePool.findIndex((c, pIdx) => !usedPoolIdx.has(pIdx) && c.url);
                            }
                            if (idx !== -1) {
                                usedPoolIdx.add(idx);
                                const match = candidatePool[idx];
                                return {
                                    ...ev,
                                    _id: match._id || ev._id,
                                    name: ev.name || match.name,
                                    url: match.url,
                                    mimeType: ev.mimeType || match.mimeType || '',
                                    size: ev.size || match.size || 0,
                                    uploadedAt: match.uploadedAt || ev.uploadedAt
                                };
                            }
                            return ev;
                        });
                    }

                    const assignment = userAssignments.find(a =>
                    (a.assignmentId === entry.assignmentId ||
                        a.projectAssignmentId === entry.assignmentId ||
                        a.taskAssignmentId === entry.assignmentId)
                    );

                    if (assignment) {
                        const reportId = 'REP' + Math.random().toString(36).substring(2, 6).toUpperCase() + Date.now().toString().slice(-4);
                        const serializedDesc = serializeDescription(entry.ticket, dayData.detail);

                        const reportData = {
                            reportId,
                            sourceDraftReportId: matchingDraftId || undefined,
                            rowId: entry.rowId || null,
                            userId: currentUser.userId,
                            assignmentId: entry.assignmentId,
                            assignmentType: entry.assignmentType,
                            companyId: assignment.companyId || 'GENERAL',
                            moduleId: assignment.moduleId || 'GENERAL',
                            title: `Timesheet ${DAY_LABELS[i]} ${formatShortDate(cellDate)} — ${entry.assignmentLabel}`,
                            ticket: entry.ticket || '',
                            description: serializedDesc,
                            evidence: resolvedEvidence,
                            hours: dayData.hours,
                            date: dateStr,
                            reportDate: dateStr,
                            status: 'Pendiente',
                            isAdditionalSubmission: isAdditionalMode,
                            suppressNotification: true
                        };

                        if (assignment.supportId) reportData.supportId = assignment.supportId;
                        else if (assignment.linkedSupportId) reportData.supportId = assignment.linkedSupportId;
                        if (assignment.projectId) reportData.projectId = assignment.projectId;

                        const result = await window.PortalDB.createReport(reportData);
                        if (result.success && result.report) {
                            const finalId = result.report.id || result.report.reportId;
                            if (finalId && !generatedReportIds.includes(finalId)) {
                                generatedReportIds.push(finalId);
                            }
                        } else {
                            console.error('❌ Error al crear reporte en timesheet:', result);
                            throw new Error(`Error al registrar día ${DAY_LABELS[i]} (${dateStr}): ${result.message || 'Error desconocido'}`);
                        }
                    }
                }
            }
        }

        // 2b. Limpiar reportes rechazados obsoletos SOLO después de que todos los nuevos reportes se guardaron con éxito
        const safeObsoleteIds = Array.from(obsoleteIdsToDeleteAfterSuccess).filter(id => !generatedReportIds.includes(id));
        if (safeObsoleteIds.length > 0) {
            await Promise.all(
                safeObsoleteIds.map(id =>
                    window.PortalDB.deleteReport(id).catch(e => {
                        console.warn('Advertencia limpiando reporte rechazado previo:', id, e?.message || e);
                    })
                )
            );
        }

        // 3. Reconstruir desde MongoDB y limpiar borrador local
        const deterministicTsId = `ts_${currentUser.userId}_${weekStartStr.replace(/-/g, '')}`;
        if (!isAdditionalMode) {
            window.PortalDB.createTimesheet({
                timesheetId: deterministicTsId,
                userId: currentUser.userId,
                userName: currentUser.name,
                weekStart: weekStartStr,
                weekEnd: sundayStr,
                entries,
                totalWeekHours: totalHours,
                status: 'Pendiente',
                generatedReportIds,
                submittedAt: new Date().toISOString()
            });
        }

        // Clean localStorage draft
        const key = `ts_draft_${currentUser.userId}_${weekStartStr}`;
        localStorage.removeItem(key);
        currentDraftWeek = null;

        // Limpiar alertas viejas de rechazo del consultor al reenviar su timesheet
        if (Array.isArray(_cachedConsultorNotifications)) {
            const rejectedNotifs = _cachedConsultorNotifications.filter(n => n.type === 'report_rejected');
            if (rejectedNotifs.length > 0) {
                await Promise.all(rejectedNotifs.map(n => deleteConsultorNotificationSilently(n.notificationId)));
                _cachedConsultorNotifications = _cachedConsultorNotifications.filter(n => n.type !== 'report_rejected');
                updateNotificationBadge();
            }
        }

        // Send 1 consolidated notification to admin linked to this timesheetId
        if (typeof sendNotification === 'function') {
            await sendNotification('admin', 'report_created',
                isAdditionalMode ? 'Horas Adicionales en Timesheet' : 'Nuevo Timesheet Semanal',
                isAdditionalMode
                    ? `${currentUser.name} envió ${totalHours.toFixed(1)} hrs adicionales para la semana ${formatShortDate(currentWeekStart)} — ${formatShortDate(getSunday(currentWeekStart))}`
                    : `${currentUser.name} envió su timesheet de la semana ${formatShortDate(currentWeekStart)} — ${formatShortDate(getSunday(currentWeekStart))} (${totalHours.toFixed(1)} hrs)`,
                deterministicTsId
            );
        }

        if (window.NotificationUtils) {
            window.NotificationUtils.success(
                isAdditionalMode
                    ? `¡Horas adicionales enviadas! +${totalHours.toFixed(1)} hrs enviadas a revisión`
                    : `¡Timesheet enviado! ${totalHours.toFixed(1)} hrs en ${entries.length} asignación(es)`,
                4000
            );
        }

        await renderTimesheetGrid();

    } catch (error) {
        console.error('Error enviando timesheet:', error);
        if (window.NotificationUtils) {
            window.NotificationUtils.error('Error al enviar: ' + error.message);
        }
        // Forzar recarga real desde MongoDB para bloquear cualquier día ya guardado y evitar duplicaciones en reintento
        currentDraftWeek = null;
        await renderTimesheetGrid();
    } finally {
        isSavingTimesheet = false;
        if (draftBtn) draftBtn.disabled = false;
    }
}

/**
 * Check for rejected timesheets and show alert
 */
function checkRejectedTimesheets() {
    if (!currentUser) return;

    const allTs = window.PortalDB.getTimesheetsByUser(currentUser.userId);
    const rejected = allTs.filter(ts => ts.status === 'Rechazado');

    const alert = document.getElementById('rejectedTimesheetsAlert');
    const list = document.getElementById('rejectedTimesheetsList');

    if (rejected.length === 0) {
        if (alert) alert.style.display = 'none';
        return;
    }

    if (alert) alert.style.display = 'block';
    if (list) {
        const DAY_NAMES_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
        list.innerHTML = rejected.map(ts => {
            const rejectedDayPills = [];
            if (Array.isArray(ts.entries) && ts.weekStart) {
                const wkStartDate = parseISODate(ts.weekStart);
                ts.entries.forEach(entry => {
                    DAY_KEYS.forEach((dk, idx) => {
                        const cell = entry.days?.[dk];
                        if (cell && cell.status === 'Rechazado' && Number(cell.hours) > 0) {
                            const dObj = new Date(wkStartDate);
                            dObj.setDate(dObj.getDate() + idx);
                            rejectedDayPills.push(`${DAY_NAMES_SHORT[idx]} ${formatShortDate(dObj)} (${Number(cell.hours).toFixed(1)}h)`);
                        }
                    });
                });
            }
            const daysChipsHtml = rejectedDayPills.length > 0
                ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">
                        ${rejectedDayPills.map(label => `<span style="background:#fef2f2; color:#b91c1c; border:1px solid #fecaca; padding:2px 8px; border-radius:999px; font-size:0.76rem; font-weight:600;"><i class="fa-solid fa-calendar-xmark" style="margin-right:4px;"></i>${label}</span>`).join('')}
                   </div>`
                : '';
            const reasonHtml = ts.rejectionReason
                ? `<div style="margin-top:8px; padding:8px 10px; background:#fff7ed; border-left:3px solid #f59e0b; border-radius:6px; font-size:0.82rem; color:#9a3412;">
                        <strong><i class="fa-solid fa-comment-dots"></i> Motivo:</strong> ${String(ts.rejectionReason).replace(/</g, '&lt;').replace(/>/g, '&gt;')}
                   </div>`
                : '';

            return `
                <div style="background:#ffffff; padding:14px 16px; border-radius:10px; margin-bottom:10px; border:1px solid #fecaca; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                    <div style="flex:1; min-width:240px;">
                        <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px;">
                            <strong style="color:#0f172a; font-size:0.95rem;"><i class="fa-regular fa-calendar" style="color:#dc2626; margin-right:5px;"></i>Semana: ${ts.weekStart} — ${ts.weekEnd}</strong>
                            <span style="background:#f1f5f9; color:#334155; padding:2px 8px; border-radius:999px; font-size:0.78rem; font-weight:700;">${Number(ts.totalWeekHours || 0).toFixed(1)} hrs</span>
                            <span style="background:#fee2e2; color:#b91c1c; padding:2px 8px; border-radius:999px; font-size:0.76rem; font-weight:700;">Rechazado</span>
                        </div>
                        ${daysChipsHtml}
                        ${reasonHtml}
                    </div>
                    <button type="button" class="btn btn-primary" style="padding:8px 16px; font-size:0.84rem; background:#1e293b; border-color:#1e293b; white-space:nowrap;" onclick="reopenRejectedTimesheet('${ts.timesheetId}', this)">
                        <i class="fa-solid fa-pen-to-square"></i> Corregir y Reenviar
                    </button>
                </div>
            `;
        }).join('');
    }
}

let isReopeningRejectedTimesheet = false;

/**
 * Reopen a rejected timesheet for editing
 */
async function reopenRejectedTimesheet(timesheetId, triggerBtn = null) {
    if (isReopeningRejectedTimesheet) return;
    const ts = Object.values(window.PortalDB.getTimesheets()).find(t => t.timesheetId === timesheetId);
    if (!ts) return;

    isReopeningRejectedTimesheet = true;
    const originalBtnHtml = triggerBtn ? triggerBtn.innerHTML : null;
    if (triggerBtn) {
        triggerBtn.disabled = true;
        triggerBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Abriendo semana...';
    }

    try {
        // Navigate to that week
        currentWeekStart = new Date(ts.weekStart + 'T00:00:00');

        // Update status to Borrador so it can be re-edited
        window.PortalDB.updateTimesheet(timesheetId, { status: 'Borrador' });

        // Convertir reportes rechazados a borradores en MongoDB Atlas
        if (ts.generatedReportIds && ts.generatedReportIds.length > 0) {
            try {
                if (typeof window.PortalDB.invalidateCache === 'function') window.PortalDB.invalidateCache('reports');
                const reports = await window.PortalDB.getReports();
                const rejectedIds = ts.generatedReportIds.filter(rid => reports[rid] && reports[rid].status === 'Rechazado');
                const hydratedEvMap = (rejectedIds.length > 0 && window.PortalDB?.getReportEvidencesBatch)
                    ? await window.PortalDB.getReportEvidencesBatch(rejectedIds)
                    : {};

                for (const reportId of rejectedIds) {
                    const report = reports[reportId];
                    // Solo convertir a borrador los reportes realmente rechazados (NUNCA tocar días ya aprobados o validados)
                    if (report && report.status === 'Rechazado') {
                        const dateStr = report.reportDate || report.date;
                        const aId = report.assignmentId;
                        const rowId = report.rowId || ts.entries?.find(e => e.assignmentId === aId && (e.ticket || '') === (report.ticket || ''))?.rowId || generateRowId();
                        const draftReportId = `rep_draft_${currentUser.userId}_${rowId}_${dateStr.split('T')[0].replace(/-/g, '')}`;
                        const fullEvidence = Array.isArray(hydratedEvMap[reportId]) && hydratedEvMap[reportId].length > 0
                            ? hydratedEvMap[reportId]
                            : (Array.isArray(report.evidence) ? report.evidence.filter(ev => ev && ev.url) : []);

                        const draftPayload = {
                            reportId: draftReportId,
                            rowId: rowId,
                            userId: currentUser.userId,
                            assignmentId: aId,
                            assignmentType: report.assignmentType,
                            companyId: report.companyId,
                            moduleId: report.moduleId,
                            title: report.title,
                            ticket: report.ticket || '',
                            description: report.description,
                            evidence: fullEvidence,
                            hours: report.hours,
                            date: dateStr,
                            reportDate: dateStr,
                            status: 'Borrador',
                            supportId: report.supportId || undefined,
                            projectId: report.projectId || undefined
                        };

                        // Crear (o actualizar si ya existía) el borrador conservando evidencias completas
                        let createDraftRes = await window.PortalDB.createReport(draftPayload);
                        if (createDraftRes && !createDraftRes.success && /ya existe/i.test(String(createDraftRes.message || ''))) {
                            createDraftRes = await window.PortalDB.updateReport(draftReportId, draftPayload);
                        }

                        // Eliminar el reporte rechazado antiguo SOLO si el borrador se guardó correctamente
                        if (createDraftRes && createDraftRes.success) {
                            await window.PortalDB.deleteReport(reportId);
                        } else {
                            console.warn('No se eliminó reporte rechazado porque falló crear su borrador:', reportId, createDraftRes?.message);
                        }
                    }
                }
            } catch (e) {
                console.error('Error al convertir reportes rechazados a borradores:', e);
            }
        }

        currentDraftWeek = null;
        await renderTimesheetGrid();

        // Desplazar suavemente hacia la cuadrícula semanal recién abierta para editar
        const gridEl = document.getElementById('timesheetTable') || document.getElementById('timesheetView');
        if (gridEl && typeof gridEl.scrollIntoView === 'function') {
            gridEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        if (window.NotificationUtils) {
            window.NotificationUtils.info('Timesheet reabierto para corrección. Edita y vuelve a enviar.');
        }
    } finally {
        isReopeningRejectedTimesheet = false;
        if (triggerBtn && document.body.contains(triggerBtn)) {
            triggerBtn.disabled = false;
            if (originalBtnHtml !== null) triggerBtn.innerHTML = originalBtnHtml;
        }
    }
}

/**
 * Switch between timesheet, historial, and mi-cuenta views
 */
async function switchConsultorView(viewName) {
    // Normalizar alias de actionUrl para nunca dejar pantalla en blanco
    const viewAliases = {
        'timesheet': 'timesheet',
        'captura': 'timesheet',
        'asignaciones': 'timesheet',
        'horas': 'historial',
        'reportes': 'historial',
        'historial': 'historial',
        'contratos': 'contratos',
        'convenios': 'contratos',
        'documentos': 'contratos',
        'expedientes': 'contratos',
        'mi-cuenta': 'mi-cuenta',
        'micuenta': 'mi-cuenta',
        'perfil': 'mi-cuenta',
        'expediente': 'mi-cuenta'
    };
    const normalizedKey = String(viewName || '').trim().toLowerCase();
    const resolvedView = viewAliases[normalizedKey] || 'timesheet';

    let targetId = resolvedView + 'View';
    if (resolvedView === 'mi-cuenta') targetId = 'miCuentaView';

    const targetView = document.getElementById(targetId) || document.getElementById('timesheetView');
    const finalViewName = targetView && targetView.id === targetId ? resolvedView : 'timesheet';

    // Update sidebar active state
    document.querySelectorAll('.consultor-sidebar .menu-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === finalViewName);
    });

    // Toggle views
    document.querySelectorAll('.consultor-view').forEach(v => {
        v.classList.remove('active');
        v.style.display = 'none';
    });

    if (targetView) {
        targetView.classList.add('active');
        targetView.style.display = 'block';
    }

    if (finalViewName === 'historial') {
        renderHistorial();
    } else if (finalViewName === 'contratos') {
        await loadConsultorContracts();
    } else if (finalViewName === 'mi-cuenta' && window.AccountWorkspace) {
        await window.AccountWorkspace.render('consultorAccountWorkspaceRoot', 'personal');
    }
}

/**
 * Render historial table
 */
async function renderHistorial() {
    const tbody = document.getElementById('historialBody');
    if (!tbody || !currentUser) return;

    // Sincronizar borradores y reportes desde MongoDB Atlas
    if (window.PortalDB && window.PortalDB.getReportsByUser) {
        try {
            await window.PortalDB.getReportsByUser(currentUser.userId);
        } catch (e) {
            console.error('Error al sincronizar reportes desde la BD:', e);
        }
    }

    const allTs = window.PortalDB.getTimesheetsByUser(currentUser.userId);

    if (allTs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-cell"><i class="fa-solid fa-inbox"></i> No hay timesheets anteriores</td></tr>';
        return;
    }

    // Sort by weekStart desc
    allTs.sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart));

    tbody.innerHTML = allTs.map(ts => {
        let badgeHtml = '';
        if (ts.status === 'Aprobado') {
            badgeHtml = '<span class="doc-status-badge status-vigente"><i class="fa-solid fa-circle-check"></i> Aprobado</span>';
        } else if (ts.status === 'Validado') {
            badgeHtml = '<span class="doc-status-badge status-en_revision"><i class="fa-solid fa-clipboard-check"></i> En Aprobación Final</span>';
        } else if (ts.status === 'Pendiente') {
            badgeHtml = '<span class="doc-status-badge status-en_revision"><i class="fa-solid fa-clock"></i> Pendiente</span>';
        } else if (ts.status === 'Rechazado') {
            badgeHtml = '<span class="doc-status-badge status-rechazado"><i class="fa-solid fa-circle-xmark"></i> Rechazado</span>';
        } else {
            badgeHtml = '<span class="doc-status-badge status-faltante"><i class="fa-solid fa-pen"></i> Borrador</span>';
        }

        return `
            <tr>
                <td style="font-weight:600; color:inherit;">
                    <i class="fa-regular fa-calendar" style="color:#0284c7; margin-right:6px;"></i>
                    ${ts.weekStart} &nbsp;—&nbsp; ${ts.weekEnd}
                </td>
                <td style="font-weight:700; color:#0369a1;">
                    ${ts.totalWeekHours.toFixed(1)} hrs
                </td>
                <td>${badgeHtml}</td>
                <td style="color:#64748b; font-size:0.85rem;">
                    ${ts.submittedAt ? new Date(ts.submittedAt).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                </td>
                <td>
                    <button class="btn btn-secondary" style="padding:5px 12px; font-size:0.82rem; border-radius:6px;" onclick="showConsultorTimesheetDetailModal('${ts.timesheetId}')" title="Ver detalle y evidencias de esta semana">
                        <i class="fa-solid fa-eye"></i> Ver
                    </button>
                </td>
                <td>
                    <button class="btn" style="padding:5px 12px; font-size:0.82rem; background:#0f172a; color:#ffffff; border:none; border-radius:6px; cursor:pointer;" onclick="openActivityReport('${ts.timesheetId}')" title="Generar Reporte de Actividades">
                        <i class="fa-solid fa-file-invoice"></i> Reporte
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Navigate to a specific week from historial
 */
function viewTimesheetWeek(weekStartStr) {
    currentWeekStart = new Date(weekStartStr + 'T00:00:00');
    currentDraftWeek = null;
    switchConsultorView('timesheet');
    renderTimesheetGrid();
}
window.viewTimesheetWeek = viewTimesheetWeek;

/**
 * Modal emergente de detalle de un reporte / ticket individual (desde notificaciones)
 */
async function showConsultorReportDetailModal(report) {
    if (!report) return;
    const existingModal = document.getElementById('consultorReportDetailModal');
    if (existingModal) existingModal.remove();

    // Hidratar evidencias completas bajo demanda si llegaron diferidas
    const rid = report.reportId || report.id;
    if (rid && Array.isArray(report.evidence) && report.evidence.some(ev => ev && !ev.url) && window.PortalDB?.getReportEvidence) {
        const fullEv = await window.PortalDB.getReportEvidence(rid);
        if (Array.isArray(fullEv) && fullEv.length > 0) {
            report.evidence = fullEv;
        }
    }

    const isDark = document.body.classList.contains('dark-mode') || document.documentElement.getAttribute('data-theme') === 'dark';
    const bgCard = isDark ? '#111827' : '#ffffff';
    const textColor = isDark ? '#f9fafb' : '#0f172a';
    const subBg = isDark ? '#1e293b' : '#f8fafc';
    const borderCol = isDark ? '#334155' : '#e2e8f0';

    const status = report.status || report.estado || 'Pendiente';
    const isLocked = status === 'Aprobado' || status === 'Pendiente' || status === 'Validado';
    const statusBadge = status === 'Aprobado'
        ? '<span style="background:#dcfce7; color:#15803d; padding:4px 10px; border-radius:999px; font-size:0.78rem; font-weight:700;"><i class="fa-solid fa-circle-check"></i> Aprobado</span>'
        : status === 'Rechazado'
            ? '<span style="background:#fee2e2; color:#b91c1c; padding:4px 10px; border-radius:999px; font-size:0.78rem; font-weight:700;"><i class="fa-solid fa-circle-xmark"></i> Rechazado</span>'
            : '<span style="background:#fef3c7; color:#b45309; padding:4px 10px; border-radius:999px; font-size:0.78rem; font-weight:700;"><i class="fa-solid fa-clock"></i> ' + status + '</span>';

    const { ticket: parsedTicket, detail: parsedDetail } = deserializeDescription(report.description || '');
    const ticketVal = (report.ticket && report.ticket.trim()) ? report.ticket.trim() : parsedTicket;
    const detailText = (parsedDetail || report.description || 'Sin descripción').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    const rawDate = (report.date || report.reportDate || '').split('T')[0];
    let formattedDate = rawDate || '—';
    let weekStartStr = '';
    if (rawDate) {
        const dObj = new Date(rawDate + 'T00:00:00');
        formattedDate = dObj.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
        weekStartStr = toISODate(getMonday(dObj));
    }

    const evidences = Array.isArray(report.evidence) ? report.evidence.filter(ev => ev && ev.url) : [];
    const evidenceHtml = evidences.length > 0
        ? `
            <div style="margin-top:14px;">
                <div style="font-size:0.82rem; font-weight:700; color:${isDark ? '#cbd5e1' : '#334155'}; margin-bottom:8px;">
                    <i class="fa-solid fa-paperclip" style="color:#0284c7;"></i> Evidencias adjuntas (${evidences.length}) — clic para ver o descargar:
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:10px;">
                    ${evidences.map(ev => renderConsultorEvidenceCard(ev, { size: 86 })).join('')}
                </div>
            </div>
        `
        : `<p style="margin:12px 0 0; font-size:0.82rem; color:#94a3b8; font-style:italic;">Sin archivos ni capturas adjuntas en este registro.</p>`;

    const tsId = (currentUser && weekStartStr) ? `ts_${currentUser.userId}_${weekStartStr.replace(/-/g, '')}` : '';

    const backdrop = document.createElement('div');
    backdrop.id = 'consultorReportDetailModal';
    backdrop.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.72); backdrop-filter:blur(4px); z-index:100000; display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;';
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };

    backdrop.innerHTML = `
        <div style="background:${bgCard}; color:${textColor}; border-radius:16px; max-width:620px; width:100%; max-height:90vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 25px 60px rgba(0,0,0,0.35); border:1px solid ${borderCol};" onclick="event.stopPropagation()">
            <div style="background:#0f172a; color:#ffffff; padding:18px 22px; display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                <div>
                    <div style="font-size:0.75rem; color:#94a3b8; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:4px;">Detalle de Registro Individual</div>
                    <h3 style="margin:0; font-size:1.05rem; color:#ffffff;">${(report.title || 'Reporte de Horas').replace(/</g, '&lt;')}</h3>
                </div>
                <button type="button" onclick="document.getElementById('consultorReportDetailModal')?.remove()" style="background:rgba(255,255,255,0.12); border:none; color:#fff; width:32px; height:32px; border-radius:8px; font-size:1.3rem; cursor:pointer; line-height:1;">&times;</button>
            </div>
            <div style="padding:20px 22px; overflow-y:auto;">
                ${isLocked ? `
                    <div style="background:${isDark ? '#172554' : '#eff6ff'}; border:1px solid ${isDark ? '#1d4ed8' : '#bfdbfe'}; color:${isDark ? '#93c5fd' : '#1e40af'}; padding:10px 14px; border-radius:8px; font-size:0.82rem; display:flex; align-items:center; gap:8px; margin-bottom:14px;">
                        <i class="fa-solid fa-lock"></i>
                        <span><strong>Solo lectura:</strong> Este registro está ${status.toLowerCase()} y no puede editarse sin autorización del Administrador.</span>
                    </div>
                ` : ''}
                <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; background:${subBg}; border:1px solid ${borderCol}; border-radius:10px; padding:12px 14px; margin-bottom:14px;">
                    <div>
                        <div style="font-size:0.75rem; color:#64748b;">Fecha</div>
                        <div style="font-weight:600; text-transform:capitalize;">${formattedDate}</div>
                    </div>
                    <div>
                        <div style="font-size:0.75rem; color:#64748b;">Ticket</div>
                        <div style="font-family:monospace; font-weight:700; color:#0284c7;">${ticketVal || '—'}</div>
                    </div>
                    <div>
                        <div style="font-size:0.75rem; color:#64748b;">Horas</div>
                        <div style="font-weight:800; font-size:1.05rem; color:#059669;">${Number(report.hours || 0).toFixed(1)} hrs</div>
                    </div>
                    <div>${statusBadge}</div>
                </div>
                <div style="background:${subBg}; border:1px solid ${borderCol}; border-radius:10px; padding:14px;">
                    <div style="font-size:0.8rem; font-weight:700; color:#64748b; margin-bottom:6px;"><i class="fa-solid fa-align-left"></i> Actividad / Justificación</div>
                    <div style="font-size:0.9rem; line-height:1.55;">${detailText}</div>
                    ${evidenceHtml}
                </div>
            </div>
            <div style="padding:14px 22px; background:${subBg}; border-top:1px solid ${borderCol}; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    ${tsId ? `
                        <button type="button" class="btn btn-secondary" style="font-size:0.84rem;" onclick="document.getElementById('consultorReportDetailModal')?.remove(); showConsultorTimesheetDetailModal('${tsId}');">
                            <i class="fa-solid fa-calendar-week"></i> Ver semana completa
                        </button>
                    ` : ''}
                    ${status === 'Aprobado' && tsId ? `
                        <button type="button" class="btn" style="font-size:0.84rem; background:#f59e0b; color:#fff; border:none; border-radius:8px; padding:8px 14px; cursor:pointer;" onclick="requestTimesheetCorrection('${tsId}')">
                            <i class="fa-solid fa-key"></i> Solicitar corrección
                        </button>
                    ` : ''}
                </div>
                <button type="button" class="btn btn-primary" style="font-size:0.84rem;" onclick="document.getElementById('consultorReportDetailModal')?.remove()">Cerrar</button>
            </div>
        </div>
    `;
    document.body.appendChild(backdrop);
}
window.showConsultorReportDetailModal = showConsultorReportDetailModal;

/**
 * Modal emergente de detalle completo de un Timesheet semanal con evidencias (solo lectura cuando Aprobado/Pendiente)
 */
async function showConsultorTimesheetDetailModal(timesheetId) {
    const existingModal = document.getElementById('consultorTimesheetDetailModal');
    if (existingModal) existingModal.remove();

    // Asegurar datos frescos de reportes/timesheets
    if (currentUser && window.PortalDB && window.PortalDB.getReportsByUser) {
        try { await window.PortalDB.getReportsByUser(currentUser.userId); } catch (_) { }
    }

    const timesheets = (window.PortalDB && window.PortalDB.getTimesheets) ? (window.PortalDB.getTimesheets() || {}) : {};
    const ts = timesheets[timesheetId] || Object.values(timesheets).find(t => t.timesheetId === timesheetId);
    if (!ts) {
        if (window.NotificationUtils) window.NotificationUtils.warning('No se encontró el detalle de esa semana.');
        return;
    }

    const isDark = document.body.classList.contains('dark-mode') || document.documentElement.getAttribute('data-theme') === 'dark';
    const bgCard = isDark ? '#111827' : '#ffffff';
    const textColor = isDark ? '#f9fafb' : '#0f172a';
    const subBg = isDark ? '#1e293b' : '#f8fafc';
    const itemBg = isDark ? '#0f172a' : '#ffffff';
    const borderCol = isDark ? '#334155' : '#e2e8f0';

    const isApproved = ts.status === 'Aprobado';
    const isPending = ts.status === 'Pendiente' || ts.status === 'Validado';
    const isEditable = !isApproved && !isPending;

    const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const weekStartObj = new Date(ts.weekStart + 'T00:00:00');

    // Hidratar evidencias completas de la semana en un solo lote bajo demanda
    if (Array.isArray(ts.entries) && window.PortalDB?.getReportEvidencesBatch) {
        const missingIds = new Set();
        ts.entries.forEach(entry => {
            DAY_KEYS.forEach(dk => {
                const dayData = entry.days?.[dk];
                if (!dayData || !Array.isArray(dayData.evidence) || !dayData.evidence.some(ev => ev && !ev.url)) return;
                const rIds = Array.isArray(dayData.reportIds) && dayData.reportIds.length > 0
                    ? dayData.reportIds
                    : (dayData.reportId ? [dayData.reportId] : []);
                rIds.forEach(id => missingIds.add(id));
                dayData.evidence.forEach(ev => { if (ev?._reportId) missingIds.add(ev._reportId); });
            });
        });
        if (missingIds.size > 0) {
            const evMap = await window.PortalDB.getReportEvidencesBatch(Array.from(missingIds));
            ts.entries.forEach(entry => {
                DAY_KEYS.forEach(dk => {
                    const dayData = entry.days?.[dk];
                    if (!dayData || !Array.isArray(dayData.evidence) || !dayData.evidence.some(ev => ev && !ev.url)) return;
                    const rIds = Array.isArray(dayData.reportIds) && dayData.reportIds.length > 0
                        ? dayData.reportIds
                        : (dayData.reportId ? [dayData.reportId] : []);
                    const hydrated = [];
                    rIds.forEach(id => {
                        if (Array.isArray(evMap[id])) evMap[id].forEach(ev => hydrated.push({ ...ev, _reportId: id }));
                    });
                    if (hydrated.length > 0) dayData.evidence = hydrated;
                });
            });
        }
    }

    let entriesHtml = '';
    if (Array.isArray(ts.entries) && ts.entries.length > 0) {
        ts.entries.forEach(entry => {
            const ticketBadge = entry.ticket
                ? `<span style="background:${isDark ? '#0c4a6e' : '#e0f2fe'}; color:${isDark ? '#7dd3fc' : '#0369a1'}; padding:3px 9px; border-radius:6px; font-weight:700; font-family:monospace; font-size:0.82rem;">${entry.ticket}</span>`
                : `<span style="color:#94a3b8; font-style:italic; font-size:0.82rem;">Sin ticket</span>`;

            let daysHtml = '';
            DAY_KEYS.forEach((dk, idx) => {
                const dayData = entry.days?.[dk];
                if (dayData && Number(dayData.hours) > 0) {
                    const dDate = new Date(weekStartObj);
                    dDate.setDate(dDate.getDate() + idx);
                    const dateTxt = dDate.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
                    const evidences = Array.isArray(dayData.evidence) ? dayData.evidence.filter(ev => ev && ev.url) : [];

                    const evGallery = evidences.length > 0
                        ? `
                            <div style="margin-top:8px;">
                                <div style="font-size:0.76rem; font-weight:600; color:#64748b; margin-bottom:6px;">
                                    <i class="fa-solid fa-paperclip" style="color:#0284c7;"></i> Evidencias adjuntas (${evidences.length}) — clic para ver o descargar:
                                </div>
                                <div style="display:flex; flex-wrap:wrap; gap:8px;">
                                    ${evidences.map(ev => renderConsultorEvidenceCard(ev, { size: 74, labelSuffix: DAY_NAMES[idx] })).join('')}
                                </div>
                            </div>
                        `
                        : `<div style="margin-top:6px; font-size:0.76rem; color:#94a3b8; font-style:italic;">Sin archivos adjuntos</div>`;

                    const safeDetail = (dayData.detail || '').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
                    daysHtml += `
                        <div style="background:${itemBg}; border:1px solid ${borderCol}; border-radius:8px; padding:12px; margin-bottom:10px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                                <strong style="font-size:0.88rem;"><i class="fa-solid fa-calendar-day" style="color:#0284c7;"></i> ${DAY_NAMES[idx]} (${dateTxt})</strong>
                                <span style="background:${isDark ? '#1e293b' : '#f1f5f9'}; font-weight:700; padding:2px 9px; border-radius:6px; font-size:0.82rem;">${Number(dayData.hours).toFixed(1)} hrs</span>
                            </div>
                            <div style="font-size:0.86rem; line-height:1.45; background:${subBg}; padding:8px 10px; border-radius:6px;">
                                ${safeDetail || '<span style="color:#94a3b8; font-style:italic;">Sin descripción</span>'}
                            </div>
                            ${evGallery}
                        </div>
                    `;
                }
            });

            if (daysHtml) {
                entriesHtml += `
                    <div style="background:${subBg}; border:1px solid ${borderCol}; border-radius:10px; padding:14px; margin-bottom:14px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; border-bottom:1px solid ${borderCol}; padding-bottom:10px; margin-bottom:12px; flex-wrap:wrap;">
                            <div>
                                <div style="font-size:0.7rem; text-transform:uppercase; color:#64748b; font-weight:700;">Asignación</div>
                                <div style="font-weight:700; font-size:0.98rem;">${(entry.assignmentLabel || entry.assignmentId || 'Asignación').replace(/</g, '&lt;')}</div>
                            </div>
                            <div style="text-align:right;">
                                <div style="font-size:0.7rem; text-transform:uppercase; color:#64748b; font-weight:700; margin-bottom:2px;">Ticket</div>
                                ${ticketBadge}
                            </div>
                        </div>
                        ${daysHtml}
                    </div>
                `;
            }
        });
    }

    if (!entriesHtml) {
        entriesHtml = '<p style="text-align:center; color:#94a3b8; padding:24px;">No hay actividades registradas en esta semana.</p>';
    }

    const statusBadge = isApproved
        ? '<span style="background:#dcfce7; color:#15803d; padding:4px 10px; border-radius:999px; font-size:0.78rem; font-weight:700;"><i class="fa-solid fa-circle-check"></i> Aprobado</span>'
        : isPending
            ? '<span style="background:#fef3c7; color:#b45309; padding:4px 10px; border-radius:999px; font-size:0.78rem; font-weight:700;"><i class="fa-solid fa-clock"></i> Pendiente</span>'
            : ts.status === 'Rechazado'
                ? '<span style="background:#fee2e2; color:#b91c1c; padding:4px 10px; border-radius:999px; font-size:0.78rem; font-weight:700;"><i class="fa-solid fa-circle-xmark"></i> Rechazado</span>'
                : '<span style="background:#e2e8f0; color:#334155; padding:4px 10px; border-radius:999px; font-size:0.78rem; font-weight:700;"><i class="fa-solid fa-pen"></i> Borrador</span>';

    const backdrop = document.createElement('div');
    backdrop.id = 'consultorTimesheetDetailModal';
    backdrop.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.75); backdrop-filter:blur(4px); z-index:99998; display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;';
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };

    backdrop.innerHTML = `
        <div style="background:${bgCard}; color:${textColor}; border-radius:16px; max-width:760px; width:100%; max-height:90vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 25px 60px rgba(0,0,0,0.38); border:1px solid ${borderCol};" onclick="event.stopPropagation()">
            <div style="background:#0f172a; color:#ffffff; padding:18px 22px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
                <div>
                    <h3 style="margin:0; font-size:1.1rem; color:#ffffff; display:flex; align-items:center; gap:8px;">
                        <i class="fa-solid fa-calendar-check" style="color:#38bdf8;"></i>
                        Detalle del Timesheet (${ts.weekStart} — ${ts.weekEnd})
                    </h3>
                    <div style="margin-top:6px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                        ${statusBadge}
                        <span style="font-size:0.85rem; color:#cbd5e1;">Total semanal: <strong style="color:#38bdf8;">${Number(ts.totalWeekHours || 0).toFixed(1)} hrs</strong></span>
                    </div>
                </div>
                <button type="button" onclick="document.getElementById('consultorTimesheetDetailModal')?.remove()" style="background:rgba(255,255,255,0.12); border:none; color:#fff; width:34px; height:34px; border-radius:8px; font-size:1.4rem; cursor:pointer; line-height:1;">&times;</button>
            </div>
            <div style="padding:18px 22px; overflow-y:auto; flex:1;">
                ${isApproved ? `
                    <div style="background:${isDark ? '#14532d' : '#f0fdf4'}; border:1px solid ${isDark ? '#166534' : '#bbf7d0'}; color:${isDark ? '#bbf7d0' : '#166534'}; padding:10px 14px; border-radius:8px; font-size:0.83rem; display:flex; align-items:center; gap:8px; margin-bottom:14px;">
                        <i class="fa-solid fa-lock"></i>
                        <span><strong>Timesheet aprobado (Solo lectura):</strong> No puede modificarse. Si necesitas ajustar un dato, solicita permiso de corrección al Administrador.</span>
                    </div>
                ` : isPending ? `
                    <div style="background:${isDark ? '#451a03' : '#fffbeb'}; border:1px solid ${isDark ? '#92400e' : '#fde68a'}; color:${isDark ? '#fde68a' : '#92400e'}; padding:10px 14px; border-radius:8px; font-size:0.83rem; display:flex; align-items:center; gap:8px; margin-bottom:14px;">
                        <i class="fa-solid fa-clock"></i>
                        <span><strong>En revisión (Solo lectura):</strong> Esta semana está pendiente de aprobación por el Administrador.</span>
                    </div>
                ` : ''}
                ${entriesHtml}
            </div>
            <div style="padding:14px 22px; background:${subBg}; border-top:1px solid ${borderCol}; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    ${isEditable ? `
                        <button type="button" class="btn btn-primary" style="font-size:0.84rem;" onclick="document.getElementById('consultorTimesheetDetailModal')?.remove(); viewTimesheetWeek('${ts.weekStart}');">
                            <i class="fa-solid fa-pen-to-square"></i> Editar en Captura Semanal
                        </button>
                    ` : ''}
                    ${isApproved ? `
                        <button type="button" class="btn" style="font-size:0.84rem; background:#f59e0b; color:#fff; border:none; border-radius:8px; padding:8px 14px; cursor:pointer; font-weight:600;" onclick="requestTimesheetCorrection('${ts.timesheetId}')">
                            <i class="fa-solid fa-key"></i> Solicitar permiso de corrección
                        </button>
                    ` : ''}
                    <button type="button" class="btn btn-secondary" style="font-size:0.84rem;" onclick="document.getElementById('consultorTimesheetDetailModal')?.remove(); viewTimesheetWeek('${ts.weekStart}');">
                        <i class="fa-solid fa-table"></i> Ver en cuadrícula
                    </button>
                </div>
                <button type="button" class="btn btn-secondary" style="font-size:0.84rem;" onclick="document.getElementById('consultorTimesheetDetailModal')?.remove()">Cerrar</button>
            </div>
        </div>
    `;
    document.body.appendChild(backdrop);
}
window.showConsultorTimesheetDetailModal = showConsultorTimesheetDetailModal;

/**
 * Solicitar permiso al Administrador para corregir un timesheet aprobado
 */
async function requestTimesheetCorrection(timesheetId) {
    if (!currentUser) return;
    const timesheets = (window.PortalDB && window.PortalDB.getTimesheets) ? (window.PortalDB.getTimesheets() || {}) : {};
    const ts = timesheets[timesheetId];
    const weekLabel = ts ? `${ts.weekStart} — ${ts.weekEnd}` : timesheetId;

    const reason = await window.ArvicDialog.prompt({
        title: 'Solicitar Corrección de Timesheet',
        message: `Indica el motivo por el cual necesitas permiso para corregir el timesheet (${weekLabel}):`,
        placeholder: 'Describe qué necesitas ajustar...',
        confirmText: 'Enviar Solicitud',
        variant: 'warning',
        icon: 'fa-key',
        multiline: true,
        required: true
    });
    if (reason === null) return;
    const cleanReason = reason.trim();
    if (!cleanReason) {
        if (window.NotificationUtils) window.NotificationUtils.warning('Debes indicar un motivo para solicitar permiso de corrección.');
        return;
    }

    try {
        await sendNotification(
            'admin',
            'report_resubmitted',
            'Solicitud de corrección de Timesheet',
            `${currentUser.name} solicita permiso para corregir el timesheet aprobado de la semana ${weekLabel}. Motivo: ${cleanReason}`,
            timesheetId
        );
        if (window.NotificationUtils) {
            window.NotificationUtils.success('Solicitud enviada al Administrador. Cuando la autorice podrás editar esa semana.');
        }
    } catch (err) {
        console.error('Error enviando solicitud de corrección:', err);
        if (window.NotificationUtils) window.NotificationUtils.error('No se pudo enviar la solicitud.');
    }
}
window.requestTimesheetCorrection = requestTimesheetCorrection;

// === OVERRIDE: loadUserAssignments should also render the grid ===
const _originalLoadUserAssignments = loadUserAssignments;
loadUserAssignments = async function () {
    await _originalLoadUserAssignments.call(this);
    // After assignments are loaded, render the timesheet grid
    setTimeout(() => {
        initTimesheetGrid();
    }, 200);
};

// Export new functions globally
window.navigateWeek = navigateWeek;
window.onHourChange = onHourChange;
window.onHourFocus = onHourFocus;
window.showDetailPopover = showDetailPopover;
window.closeDetailPopover = closeDetailPopover;
window.saveDetail = saveDetail;
window.clearWeekDraft = clearWeekDraft;
window.submitWeeklyTimesheet = submitWeeklyTimesheet;
window.switchConsultorView = switchConsultorView;
window.reopenRejectedTimesheet = reopenRejectedTimesheet;
window.viewTimesheetWeek = viewTimesheetWeek;

// Función para actualizar el avatar del header con la foto del usuario
function updateHeaderAvatar(photoUrl) {
    const avatar = document.querySelector('.user-avatar');
    if (avatar && photoUrl) {
        avatar.innerHTML = `<img src="${photoUrl}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        const session = JSON.parse(localStorage.getItem('arvic_current_session'));
        if (session && session.user && session.user.profilePhoto) {
            updateHeaderAvatar(session.user.profilePhoto);
        }
    }, 1500);
});

// Función global para reintentar la carga del portal del consultor
window.retryLoadingConsultor = function () {
    console.log('🔄 Reintentando cargar portal de consultor...');
    loadUserAssignments();
};

// Función para alternar el sidebar colapsable en móvil
window.toggleMobileSidebar = function () {
    const wrapper = document.querySelector('.content-wrapper');
    if (wrapper) {
        wrapper.classList.toggle('sidebar-open');
    }
};

// ============================================
// GESTIÓN DE CONTRATOS Y CONVENIOS (CONSULTOR)
// ============================================

async function loadConsultorContracts() {
    const container = document.getElementById('consultorContractsContainer');
    const badge = document.getElementById('consultorContractsPendingBadge');
    if (!container) return;

    container.innerHTML = `
        <div style="text-align:center; padding: 40px; color:#64748b;">
            <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.6rem; color:#0284c7;"></i>
            <p style="margin-top: 10px;">Cargando contratos y convenios vigentes...</p>
        </div>
    `;

    try {
        const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
        const url = window.getArvicApiUrl
            ? window.getArvicApiUrl('/api/expedientes/mis-contratos')
            : (window.PortalDB && window.PortalDB.API_URL
                ? `${window.PortalDB.API_URL}/expedientes/mis-contratos`
                : '/api/expedientes/mis-contratos');
        const res = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();

        if (!json.success || !json.data) {
            container.innerHTML = `<p style="color:#ef4444; text-align:center; padding:20px;">Error al obtener contratos: ${json.message}</p>`;
            return;
        }

        const { contratoMarco, proyectos, soportes } = json.data;

        // Calcular pendientes
        let pendingCount = 0;
        if (!contratoMarco.hasSigned) pendingCount++;
        proyectos.forEach(p => { if (!p.hasSigned) pendingCount++; });
        soportes.forEach(s => { if (!s.hasSigned) pendingCount++; });

        if (badge) {
            if (pendingCount > 0) {
                badge.textContent = pendingCount;
                badge.title = `${pendingCount} convenios pendientes de firma`;
                badge.style.display = 'inline-flex';
                badge.style.alignItems = 'center';
                badge.style.justifyContent = 'center';
                badge.style.minWidth = '22px';
                badge.style.height = '22px';
                badge.style.padding = '0 6px';
                badge.style.borderRadius = '11px';
                badge.style.fontSize = '0.75rem';
                badge.style.fontWeight = '700';
                badge.style.background = '#f59e0b';
                badge.style.color = '#ffffff';
                badge.style.flexShrink = '0';
            } else {
                badge.style.display = 'none';
            }
        }

        container.innerHTML = `
            <!-- 1. CONTRATO MARCO GENERAL ARVIC -->
            <div class="consultor-contract-card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 44px; height: 44px; border-radius: 10px; background: #e0f2fe; color: #0284c7; display: flex; align-items: center; justify-content: center; font-size: 1.3rem;">
                            <i class="fa-solid fa-stamp"></i>
                        </div>
                        <div>
                            <div class="consultor-contract-title" style="font-weight: 700; font-size: 1.05rem;">${contratoMarco.title}</div>
                            <div class="consultor-contract-desc" style="font-size: 0.8rem; color: #64748b;">Vínculo y acuerdo marco general de prestación de servicios profesionales con GRUPO IT ARVIC</div>
                        </div>
                    </div>
                    <div>
                        ${contratoMarco.hasSigned ? `
                            <span style="display:inline-block; padding: 4px 10px; border-radius: 12px; background: #dcfce7; color: #15803d; font-size: 0.8rem; font-weight: 700;">
                                <i class="fa-solid fa-circle-check"></i> Firmado y Vigente
                            </span>
                        ` : `
                            <span style="display:inline-block; padding: 4px 10px; border-radius: 12px; background: #fef3c7; color: #b45309; font-size: 0.8rem; font-weight: 700;">
                                <i class="fa-solid fa-clock"></i> Pendiente de Firma
                            </span>
                        `}
                    </div>
                </div>

                ${!contratoMarco.hasSigned ? `
                    <div class="consultor-contract-subcard" style="margin-top: 14px; display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap;">
                        <div style="font-size: 0.83rem; color: inherit;">
                            Descargue su contrato marco en PDF o Word (.doc), fírmelo y adjúntelo formalizado:
                        </div>
                        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                            <a href="${window.getArvicApiUrl ? window.getArvicApiUrl('/api/expedientes/machotes/MACHOTE_CONTRATO_CONSULTOR/download?format=pdf') : '/api/expedientes/machotes/MACHOTE_CONTRATO_CONSULTOR/download?format=pdf'}&token=${token}" 
                               target="_blank" 
                               class="btn" 
                               style="background: #dc2626; color: #fff; padding: 6px 12px; font-size: 0.8rem; text-decoration: none; border-radius: 6px;">
                                <i class="fa-solid fa-file-pdf"></i> Descargar Borrador (PDF)
                            </a>
                            <a href="${window.getArvicApiUrl ? window.getArvicApiUrl('/api/expedientes/machotes/MACHOTE_CONTRATO_CONSULTOR/download?format=doc') : '/api/expedientes/machotes/MACHOTE_CONTRATO_CONSULTOR/download?format=doc'}&token=${token}" 
                               target="_blank" 
                               class="btn btn-secondary" 
                               style="padding: 6px 12px; font-size: 0.8rem; text-decoration: none; border-radius: 6px;">
                                <i class="fa-solid fa-file-word"></i> Word (.doc)
                            </a>
                            <input type="file" id="signedContractMarcoFile" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" style="display:none;" onchange="submitConsultorSignedDoc('consultor', 'marco', 'contrato_arvic', 'signedContractMarcoFile')">
                            <button type="button" class="btn" style="background:#16a34a; color:#fff; padding:6px 14px; font-size:0.8rem; border-radius:6px; cursor:pointer;" onclick="document.getElementById('signedContractMarcoFile').click()">
                                <i class="fa-solid fa-cloud-arrow-up"></i> Subir Firmado
                            </button>
                        </div>
                    </div>
                ` : `
                    <div style="margin-top: 10px; font-size: 0.8rem; color: #166534; display: flex; align-items: center; justify-content: space-between;">
                        <span><i class="fa-solid fa-file-pdf"></i> Archivo: ${contratoMarco.fileName || 'Contrato_Marco_Firmado.pdf'}</span>
                        ${contratoMarco.docId ? `
                            <a href="${window.getArvicApiUrl ? window.getArvicApiUrl(`/api/expedientes/doc/${contratoMarco.docId}/download`) : `/api/expedientes/doc/${contratoMarco.docId}/download`}?token=${token}" target="_blank" style="color: #0284c7; font-weight: 600; text-decoration: none;">
                                <i class="fa-solid fa-eye"></i> Ver Documento
                            </a>
                        ` : ''}
                    </div>
                `}
            </div>

            <!-- 2. CONVENIOS DE ASIGNACIÓN A PROYECTOS -->
            <div style="margin-bottom: 28px;">
                <h3 class="consultor-contract-section-title" style="font-size: 1.1rem; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-diagram-project" style="color: #0284c7;"></i> Convenios de Asignación por Proyecto (${proyectos.length})
                </h3>

                ${proyectos.length === 0 ? `
                    <div class="consultor-contract-subcard" style="text-align: center; color: #64748b; font-size: 0.88rem; padding: 20px;">
                        No tienes proyectos asignados en este momento.
                    </div>
                ` : `
                    <div style="display: flex; flex-direction: column; gap: 14px;">
                        ${proyectos.map(p => `
                            <div class="consultor-contract-card" style="padding: 16px; margin-bottom: 0;">
                                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 10px;">
                                    <div>
                                        <div style="font-size: 0.75rem; text-transform: uppercase; color: #64748b; font-weight: 700;">PROYECTO • ${p.empresaCliente}</div>
                                        <div class="consultor-contract-title" style="font-size: 1rem; font-weight: 700; margin-top: 2px;">${p.nombreProyecto}</div>
                                        <div class="consultor-contract-desc" style="display: flex; gap: 14px; margin-top: 6px; font-size: 0.8rem; color: #475569;">
                                            <span><strong>Módulo:</strong> ${p.modulo}</span>
                                            <span><strong>Tarifa Pactada:</strong> <span style="color:#0284c7; font-weight:700;">$${p.tarifaConsultor}/hr</span></span>
                                            <span><strong>Horas Estimadas:</strong> ${p.horasEstimadas} hrs</span>
                                        </div>
                                    </div>
                                    <div>
                                        ${p.hasSigned ? `
                                            <span style="display:inline-block; padding: 3px 9px; border-radius: 12px; background: #dcfce7; color: #15803d; font-size: 0.75rem; font-weight: 700;">
                                                <i class="fa-solid fa-circle-check"></i> Firmado
                                            </span>
                                        ` : `
                                            <span style="display:inline-block; padding: 3px 9px; border-radius: 12px; background: #fef3c7; color: #b45309; font-size: 0.75rem; font-weight: 700;">
                                                <i class="fa-solid fa-clock"></i> Pendiente
                                            </span>
                                        `}
                                    </div>
                                </div>

                                <div class="consultor-contract-subcard" style="padding-top: 10px; margin-top: 10px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                                    <div style="font-size: 0.78rem; color: inherit;">
                                        ${p.hasSigned ? `Firmado y formalizado el ${new Date(p.signedAt).toLocaleDateString('es-MX')}` : 'Descarga tu convenio individual con tu tarifa asignada prellenada'}
                                    </div>
                                    <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                                        <button type="button" class="btn" style="background:#dc2626; color:#fff; padding: 5px 12px; font-size: 0.78rem; border-radius:6px; cursor:pointer;" onclick="downloadConsultorProjectConvenio('${p.projectId}', 'pdf')">
                                            <i class="fa-solid fa-file-pdf"></i> Convenio (PDF)
                                        </button>
                                        <button type="button" class="btn btn-secondary" style="padding: 5px 12px; font-size: 0.78rem; border-radius:6px;" onclick="downloadConsultorProjectConvenio('${p.projectId}', 'doc')">
                                            <i class="fa-solid fa-file-word"></i> Word (.doc)
                                        </button>
                                        ${p.hasSigned ? `
                                            ${p.docId ? `
                                                <a href="${window.getArvicApiUrl ? window.getArvicApiUrl(`/api/expedientes/doc/${p.docId}/download`) : `/api/expedientes/doc/${p.docId}/download`}?token=${token}" target="_blank" class="btn" style="background:#10b981; color:#fff; padding:5px 12px; font-size:0.78rem; text-decoration:none; border-radius:6px;">
                                                    <i class="fa-solid fa-eye"></i> Ver Firmado
                                                </a>
                                            ` : ''}
                                        ` : `
                                            <input type="file" id="signedPrjFile_${p.projectId}" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" style="display:none;" onchange="submitConsultorSignedDoc('proyecto', '${p.projectId}', 'convenio_asignacion_proyecto', 'signedPrjFile_${p.projectId}')">
                                            <button type="button" class="btn" style="background:#16a34a; color:#fff; padding:5px 12px; font-size:0.78rem; border-radius:6px; cursor:pointer;" onclick="document.getElementById('signedPrjFile_${p.projectId}').click()">
                                                <i class="fa-solid fa-cloud-arrow-up"></i> Subir Firmado
                                            </button>
                                        `}
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>

            <!-- 3. CONVENIOS DE ASIGNACIÓN A SOPORTES -->
            <div>
                <h3 class="consultor-contract-section-title" style="font-size: 1.1rem; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-headset" style="color: #dd6b20;"></i> Convenios de Asignación por Mesa de Soporte (${soportes.length})
                </h3>

                ${soportes.length === 0 ? `
                    <div class="consultor-contract-subcard" style="text-align: center; color: #64748b; font-size: 0.88rem; padding: 20px;">
                        No tienes cuentas de soporte asignadas actualmente.
                    </div>
                ` : `
                    <div style="display: flex; flex-direction: column; gap: 14px;">
                        ${soportes.map(s => `
                            <div class="consultor-contract-card" style="padding: 16px; margin-bottom: 0;">
                                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 10px;">
                                    <div>
                                        <div style="font-size: 0.75rem; text-transform: uppercase; color: #64748b; font-weight: 700;">SOPORTE • ${s.empresaCliente}</div>
                                        <div class="consultor-contract-title" style="font-size: 1rem; font-weight: 700; margin-top: 2px;">${s.nombreSoporte}</div>
                                        <div class="consultor-contract-desc" style="display: flex; gap: 14px; margin-top: 6px; font-size: 0.8rem; color: #475569;">
                                            <span><strong>Módulo:</strong> ${s.modulo}</span>
                                            <span><strong>Tarifa Soporte:</strong> <span style="color:#dd6b20; font-weight:700;">$${s.tarifaConsultor}/hr</span></span>
                                        </div>
                                    </div>
                                    <div>
                                        ${s.hasSigned ? `
                                            <span style="display:inline-block; padding: 3px 9px; border-radius: 12px; background: #dcfce7; color: #15803d; font-size: 0.75rem; font-weight: 700;">
                                                <i class="fa-solid fa-circle-check"></i> Firmado
                                            </span>
                                        ` : `
                                            <span style="display:inline-block; padding: 3px 9px; border-radius: 12px; background: #fef3c7; color: #b45309; font-size: 0.75rem; font-weight: 700;">
                                                <i class="fa-solid fa-clock"></i> Pendiente
                                            </span>
                                        `}
                                    </div>
                                </div>

                                <div class="consultor-contract-subcard" style="padding-top: 10px; margin-top: 10px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                                    <div style="font-size: 0.78rem; color: inherit;">
                                        ${s.hasSigned ? `Firmado y formalizado` : 'Descarga tu convenio de atención a mesa de soporte'}
                                    </div>
                                    <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                                        <button type="button" class="btn" style="background:#dc2626; color:#fff; padding: 5px 12px; font-size: 0.78rem; border-radius:6px; cursor:pointer;" onclick="downloadConsultorSupportConvenio('${s.supportId}', 'pdf')">
                                            <i class="fa-solid fa-file-pdf"></i> Convenio (PDF)
                                        </button>
                                        <button type="button" class="btn btn-secondary" style="padding: 5px 12px; font-size: 0.78rem; border-radius:6px;" onclick="downloadConsultorSupportConvenio('${s.supportId}', 'doc')">
                                            <i class="fa-solid fa-file-word"></i> Word (.doc)
                                        </button>
                                        ${s.hasSigned ? `
                                            ${s.docId ? `
                                                <a href="${window.getArvicApiUrl ? window.getArvicApiUrl(`/api/expedientes/doc/${s.docId}/download`) : `/api/expedientes/doc/${s.docId}/download`}?token=${token}" target="_blank" class="btn" style="background:#10b981; color:#fff; padding:5px 12px; font-size:0.78rem; text-decoration:none; border-radius:6px;">
                                                    <i class="fa-solid fa-eye"></i> Ver Firmado
                                                </a>
                                            ` : ''}
                                        ` : `
                                            <input type="file" id="signedSupFile_${s.supportId}" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" style="display:none;" onchange="submitConsultorSignedDoc('soporte', '${s.supportId}', 'convenio_asignacion_soporte', 'signedSupFile_${s.supportId}')">
                                            <button type="button" class="btn" style="background:#16a34a; color:#fff; padding:5px 12px; font-size:0.78rem; border-radius:6px; cursor:pointer;" onclick="document.getElementById('signedSupFile_${s.supportId}').click()">
                                                <i class="fa-solid fa-cloud-arrow-up"></i> Subir Firmado
                                            </button>
                                        `}
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>
        `;

    } catch (error) {
        console.error('Error al cargar contratos del consultor:', error);
        container.innerHTML = `<p style="color:#ef4444; text-align:center; padding:20px;">Error de conexión al cargar contratos.</p>`;
    }
}

function downloadConsultorProjectConvenio(projectId, format = 'pdf') {
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    const url = window.getArvicApiUrl
        ? window.getArvicApiUrl(`/api/expedientes/proyecto/${projectId}/generar-contrato?tipo=consultor&format=${format}&token=${token}`)
        : `/api/expedientes/proyecto/${projectId}/generar-contrato?tipo=consultor&format=${format}&token=${token}`;
    window.open(url, '_blank');
}

function downloadConsultorSupportConvenio(supportId, format = 'pdf') {
    const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
    const url = window.getArvicApiUrl
        ? window.getArvicApiUrl(`/api/expedientes/soporte/${supportId}/generar-contrato?tipo=consultor&format=${format}&token=${token}`)
        : `/api/expedientes/soporte/${supportId}/generar-contrato?tipo=consultor&format=${format}&token=${token}`;
    window.open(url, '_blank');
}

async function submitConsultorSignedDoc(entityType, targetId, documentType, fileInputId) {
    const fileInput = document.getElementById(fileInputId);
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        alert('Por favor seleccione un archivo firmado válido.');
        return;
    }

    const file = fileInput.files[0];
    if (file.size > 20 * 1024 * 1024) {
        alert('El archivo no debe superar 20 MB.');
        return;
    }

    const reader = new FileReader();
    reader.onload = async function (e) {
        const base64Data = e.target.result.split(',')[1];
        try {
            const token = localStorage.getItem('arvic_token') || sessionStorage.getItem('arvic_token');
            const url = window.getArvicApiUrl ? window.getArvicApiUrl('/api/expedientes/firmar') : '/api/expedientes/firmar';
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    entityType,
                    targetId,
                    documentType,
                    documentTitle: `${documentType} - ${file.name}`,
                    fileName: file.name,
                    fileData: base64Data,
                    fileSize: file.size,
                    mimeType: file.type || 'application/pdf'
                })
            });

            const json = await res.json();
            if (json.success) {
                alert('¡Convenio / Contrato firmado subido exitosamente!');
                loadConsultorContracts();
            } else {
                alert(`Error al guardar documento firmado: ${json.message}`);
            }
        } catch (err) {
            console.error('Error al subir documento firmado:', err);
            alert('Error de comunicación al subir el documento firmado.');
        }
    };
    reader.readAsDataURL(file);
}

window.loadConsultorContracts = loadConsultorContracts;
window.downloadConsultorProjectConvenio = downloadConsultorProjectConvenio;
window.downloadConsultorSupportConvenio = downloadConsultorSupportConvenio;
window.submitConsultorSignedDoc = submitConsultorSignedDoc;
