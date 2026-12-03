/**
 * === SISTEMA UNIFICADO DE DIÁLOGOS MODALES PORTAL ARVIC ===
 * Reemplaza los diálogos nativos del navegador (confirm, prompt, alert)
 * con ventanas modernas, accesibles y compatibles con Modo Claro / Modo Oscuro.
 */
(function () {
    if (window.ArvicDialog) return;

    function injectDialogStyles() {
        if (document.getElementById('arvic-dialog-styles')) return;
        const style = document.createElement('style');
        style.id = 'arvic-dialog-styles';
        style.textContent = `
            .arvic-dialog-backdrop {
                position: fixed;
                inset: 0;
                z-index: 120000;
                background: rgba(15, 23, 42, 0.62);
                backdrop-filter: blur(5px);
                -webkit-backdrop-filter: blur(5px);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 18px;
                box-sizing: border-box;
                opacity: 0;
                transition: opacity 0.18s ease;
            }
            .arvic-dialog-backdrop.visible {
                opacity: 1;
            }
            .arvic-dialog-card {
                position: relative;
                width: 100%;
                max-width: 440px;
                background: #ffffff;
                color: #0f172a;
                border-radius: 16px;
                border: 1px solid #e2e8f0;
                box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28), 0 4px 16px rgba(15, 23, 42, 0.12);
                overflow: hidden;
                transform: translateY(10px) scale(0.96);
                transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif;
            }
            .arvic-dialog-close {
                position: absolute;
                top: 12px;
                right: 12px;
                width: 30px;
                height: 30px;
                border-radius: 8px;
                border: none;
                background: transparent;
                color: #94a3b8;
                font-size: 1.15rem;
                line-height: 1;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background 0.15s ease, color 0.15s ease;
            }
            .arvic-dialog-close:hover {
                background: #f1f5f9;
                color: #334155;
            }
            .arvic-dialog-dark .arvic-dialog-close:hover {
                background: #1e293b;
                color: #f8fafc;
            }
            .arvic-dialog-backdrop.visible .arvic-dialog-card {
                transform: translateY(0) scale(1);
            }
            .arvic-dialog-card.arvic-dialog-dark {
                background: #111827;
                color: #f8fafc;
                border-color: #334155;
                box-shadow: 0 28px 65px rgba(0, 0, 0, 0.55);
            }
            .arvic-dialog-top-accent {
                height: 4px;
                width: 100%;
            }
            .arvic-dialog-top-accent.danger { background: linear-gradient(90deg, #dc2626, #ef4444); }
            .arvic-dialog-top-accent.warning { background: linear-gradient(90deg, #d97706, #f59e0b); }
            .arvic-dialog-top-accent.success { background: linear-gradient(90deg, #059669, #10b981); }
            .arvic-dialog-top-accent.primary,
            .arvic-dialog-top-accent.info { background: linear-gradient(90deg, #0284c7, #2563eb); }

            .arvic-dialog-body {
                padding: 24px 24px 18px;
                text-align: center;
            }
            .arvic-dialog-icon-wrap {
                width: 54px;
                height: 54px;
                border-radius: 50%;
                margin: 0 auto 14px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.45rem;
            }
            .arvic-dialog-icon-wrap.danger { background: #fee2e2; color: #dc2626; }
            .arvic-dialog-icon-wrap.warning { background: #fef3c7; color: #d97706; }
            .arvic-dialog-icon-wrap.success { background: #dcfce7; color: #16a34a; }
            .arvic-dialog-icon-wrap.primary,
            .arvic-dialog-icon-wrap.info { background: #e0f2fe; color: #0284c7; }

            .arvic-dialog-dark .arvic-dialog-icon-wrap.danger { background: rgba(239, 68, 68, 0.16); color: #f87171; }
            .arvic-dialog-dark .arvic-dialog-icon-wrap.warning { background: rgba(245, 158, 11, 0.18); color: #fbbf24; }
            .arvic-dialog-dark .arvic-dialog-icon-wrap.success { background: rgba(16, 185, 129, 0.18); color: #34d399; }
            .arvic-dialog-dark .arvic-dialog-icon-wrap.primary,
            .arvic-dialog-dark .arvic-dialog-icon-wrap.info { background: rgba(56, 189, 248, 0.16); color: #38bdf8; }

            .arvic-dialog-title {
                margin: 0 0 8px;
                font-size: 1.1rem;
                font-weight: 700;
                line-height: 1.3;
                color: inherit;
            }
            .arvic-dialog-message {
                margin: 0;
                font-size: 0.9rem;
                line-height: 1.55;
                color: #475569;
                white-space: pre-line;
            }
            .arvic-dialog-dark .arvic-dialog-message {
                color: #cbd5e1;
            }
            .arvic-dialog-input-wrap {
                margin-top: 16px;
                text-align: left;
            }
            .arvic-dialog-input {
                width: 100%;
                box-sizing: border-box;
                padding: 10px 12px;
                border-radius: 10px;
                border: 1.5px solid #cbd5e1;
                background: #f8fafc;
                color: #0f172a;
                font-size: 0.9rem;
                font-family: inherit;
                outline: none;
                transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
            }
            .arvic-dialog-input:focus {
                border-color: #0284c7;
                background: #ffffff;
                box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15);
            }
            .arvic-dialog-dark .arvic-dialog-input {
                background: #1e293b;
                border-color: #475569;
                color: #f8fafc;
            }
            .arvic-dialog-dark .arvic-dialog-input:focus {
                border-color: #38bdf8;
                background: #0f172a;
                box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);
            }
            .arvic-dialog-error {
                display: none;
                margin-top: 6px;
                font-size: 0.78rem;
                font-weight: 600;
                color: #dc2626;
            }
            .arvic-dialog-dark .arvic-dialog-error {
                color: #f87171;
            }
            .arvic-dialog-footer {
                padding: 14px 20px 18px;
                background: #f8fafc;
                border-top: 1px solid #e2e8f0;
                display: flex;
                justify-content: flex-end;
                gap: 10px;
            }
            .arvic-dialog-dark .arvic-dialog-footer {
                background: #0f172a;
                border-top-color: #1e293b;
            }
            .arvic-dialog-btn {
                border: none;
                border-radius: 9px;
                padding: 9px 18px;
                font-size: 0.87rem;
                font-weight: 600;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                transition: transform 0.1s ease, filter 0.15s ease, background 0.15s ease;
                font-family: inherit;
            }
            .arvic-dialog-btn:active {
                transform: scale(0.98);
            }
            .arvic-dialog-btn-cancel {
                background: #ffffff;
                color: #334155;
                border: 1px solid #cbd5e1;
            }
            .arvic-dialog-btn-cancel:hover {
                background: #f1f5f9;
            }
            .arvic-dialog-dark .arvic-dialog-btn-cancel {
                background: #1e293b;
                color: #e2e8f0;
                border-color: #334155;
            }
            .arvic-dialog-dark .arvic-dialog-btn-cancel:hover {
                background: #334155;
            }
            .arvic-dialog-btn-confirm.danger {
                background: #dc2626;
                color: #ffffff;
                box-shadow: 0 4px 12px rgba(220, 38, 38, 0.25);
            }
            .arvic-dialog-btn-confirm.danger:hover { background: #b91c1c; }
            .arvic-dialog-btn-confirm.warning {
                background: #d97706;
                color: #ffffff;
                box-shadow: 0 4px 12px rgba(217, 119, 6, 0.25);
            }
            .arvic-dialog-btn-confirm.warning:hover { background: #b45309; }
            .arvic-dialog-btn-confirm.success {
                background: #16a34a;
                color: #ffffff;
                box-shadow: 0 4px 12px rgba(22, 163, 74, 0.25);
            }
            .arvic-dialog-btn-confirm.success:hover { background: #15803d; }
            .arvic-dialog-btn-confirm.primary,
            .arvic-dialog-btn-confirm.info {
                background: #0284c7;
                color: #ffffff;
                box-shadow: 0 4px 12px rgba(2, 132, 199, 0.25);
            }
            .arvic-dialog-btn-confirm.primary:hover,
            .arvic-dialog-btn-confirm.info:hover { background: #0369a1; }
        `;
        document.head.appendChild(style);
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function isDarkModeActive() {
        return (
            document.body.classList.contains('dark-mode') ||
            document.documentElement.getAttribute('data-theme') === 'dark'
        );
    }

    function defaultIconForVariant(variant, mode) {
        if (mode === 'prompt') return 'fa-pen-to-square';
        if (variant === 'danger') return 'fa-trash-can';
        if (variant === 'warning') return 'fa-triangle-exclamation';
        if (variant === 'success') return 'fa-circle-check';
        return 'fa-circle-question';
    }

    function openDialog(mode, opts = {}) {
        injectDialogStyles();

        const normalized = typeof opts === 'string' ? { message: opts } : (opts || {});
        const variant = normalized.variant || (mode === 'confirm' ? 'danger' : 'primary');
        const icon = normalized.icon || defaultIconForVariant(variant, mode);
        const title = normalized.title || (
            mode === 'prompt'
                ? 'Ingresar información'
                : mode === 'alert'
                    ? 'Aviso del Sistema'
                    : (variant === 'danger' ? 'Confirmar eliminación' : 'Confirmar acción')
        );
        const message = normalized.message || '';
        const confirmText = normalized.confirmText || normalized.buttonText || (
            mode === 'alert'
                ? 'Entendido'
                : variant === 'danger'
                    ? 'Eliminar'
                    : 'Aceptar'
        );
        const cancelText = normalized.cancelText || 'Cancelar';
        const showCancel = mode !== 'alert';
        const multiline = Boolean(normalized.multiline);
        const inputType = normalized.inputType || 'text';
        const placeholder = normalized.placeholder || '';
        const defaultValue = normalized.defaultValue !== undefined && normalized.defaultValue !== null
            ? String(normalized.defaultValue)
            : '';
        const required = Boolean(normalized.required);

        return new Promise((resolve) => {
            const backdrop = document.createElement('div');
            backdrop.className = 'arvic-dialog-backdrop';
            backdrop.setAttribute('role', 'dialog');
            backdrop.setAttribute('aria-modal', 'true');

            const darkClass = isDarkModeActive() ? 'arvic-dialog-dark' : '';
            const inputHtml = mode === 'prompt'
                ? `
                    <div class="arvic-dialog-input-wrap">
                        ${multiline
                            ? `<textarea class="arvic-dialog-input" id="arvicDialogInput" rows="3" placeholder="${escapeHtml(placeholder)}">${escapeHtml(defaultValue)}</textarea>`
                            : `<input type="${escapeHtml(inputType)}" class="arvic-dialog-input" id="arvicDialogInput" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(defaultValue)}" ${inputType === 'number' ? 'step="0.01" min="0"' : ''}>`
                        }
                        <div class="arvic-dialog-error" id="arvicDialogError">Este campo es obligatorio.</div>
                    </div>
                `
                : '';

            backdrop.innerHTML = `
                <div class="arvic-dialog-card ${darkClass}" onclick="event.stopPropagation()">
                    <div class="arvic-dialog-top-accent ${escapeHtml(variant)}"></div>
                    <button type="button" class="arvic-dialog-close" id="arvicDialogCloseBtn" aria-label="Cerrar">&times;</button>
                    <div class="arvic-dialog-body">
                        <div class="arvic-dialog-icon-wrap ${escapeHtml(variant)}">
                            <i class="fa-solid ${escapeHtml(icon)}"></i>
                        </div>
                        <h3 class="arvic-dialog-title">${escapeHtml(title)}</h3>
                        ${message ? `<p class="arvic-dialog-message">${escapeHtml(message)}</p>` : ''}
                        ${inputHtml}
                    </div>
                    <div class="arvic-dialog-footer">
                        ${showCancel ? `<button type="button" class="arvic-dialog-btn arvic-dialog-btn-cancel" id="arvicDialogCancelBtn">${escapeHtml(cancelText)}</button>` : ''}
                        <button type="button" class="arvic-dialog-btn arvic-dialog-btn-confirm ${escapeHtml(variant)}" id="arvicDialogConfirmBtn">${escapeHtml(confirmText)}</button>
                    </div>
                </div>
            `;

            let settled = false;
            const cleanup = (value) => {
                if (settled) return;
                settled = true;
                document.removeEventListener('keydown', onKeyDown, true);
                backdrop.classList.remove('visible');
                setTimeout(() => {
                    backdrop.remove();
                }, 170);
                resolve(value);
            };

            const handleConfirm = () => {
                if (mode === 'prompt') {
                    const inputEl = backdrop.querySelector('#arvicDialogInput');
                    const errEl = backdrop.querySelector('#arvicDialogError');
                    const val = inputEl ? inputEl.value : '';
                    if (required && !val.trim()) {
                        if (errEl) errEl.style.display = 'block';
                        if (inputEl) {
                            inputEl.style.borderColor = '#dc2626';
                            inputEl.focus();
                        }
                        return;
                    }
                    cleanup(val);
                } else if (mode === 'confirm') {
                    cleanup(true);
                } else {
                    cleanup(undefined);
                }
            };

            const handleCancel = () => {
                if (mode === 'prompt') cleanup(null);
                else if (mode === 'confirm') cleanup(false);
                else cleanup(undefined);
            };

            const onKeyDown = (e) => {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    handleCancel();
                } else if (e.key === 'Enter') {
                    if (mode === 'prompt' && multiline && !(e.ctrlKey || e.metaKey)) {
                        return; // permitir saltos de línea en textarea
                    }
                    e.preventDefault();
                    e.stopPropagation();
                    handleConfirm();
                }
            };

            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) {
                    handleCancel();
                }
            });

            document.body.appendChild(backdrop);

            const confirmBtn = backdrop.querySelector('#arvicDialogConfirmBtn');
            const cancelBtn = backdrop.querySelector('#arvicDialogCancelBtn');
            const closeBtn = backdrop.querySelector('#arvicDialogCloseBtn');
            const inputEl = backdrop.querySelector('#arvicDialogInput');

            if (confirmBtn) confirmBtn.addEventListener('click', handleConfirm);
            if (cancelBtn) cancelBtn.addEventListener('click', handleCancel);
            if (closeBtn) closeBtn.addEventListener('click', handleCancel);
            document.addEventListener('keydown', onKeyDown, true);

            requestAnimationFrame(() => {
                backdrop.classList.add('visible');
                if (inputEl) {
                    inputEl.focus();
                    if (typeof inputEl.select === 'function') inputEl.select();
                } else if (confirmBtn) {
                    confirmBtn.focus();
                }
            });
        });
    }

    window.ArvicDialog = {
        confirm(options) {
            return openDialog('confirm', options);
        },
        prompt(options) {
            return openDialog('prompt', options);
        },
        alert(options) {
            return openDialog('alert', options);
        }
    };

    // Reemplazar window.alert nativo para que ningún aviso del sistema muestre la ventana sin diseño del navegador
    if (!window._nativeAlert) {
        window._nativeAlert = window.alert ? window.alert.bind(window) : null;
        window.alert = function (rawMessage) {
            const text = String(rawMessage ?? '');
            const cleanText = text.replace(/^\s*(✅|❌|⚠️|ℹ️)\s*/u, '').trim();
            const lower = text.toLowerCase();

            let variant = 'info';
            let title = 'Aviso del Sistema';
            let icon = 'fa-circle-info';

            if (/^\s*✅|exitosamente|con éxito|aprobada|guardada correctamente|actualizada/i.test(text)) {
                variant = 'success';
                title = 'Operación Exitosa';
                icon = 'fa-circle-check';
            } else if (/^\s*❌|error|no se pudo|no encontrado|inválido|falló/i.test(lower)) {
                variant = 'danger';
                title = 'Atención';
                icon = 'fa-circle-exclamation';
            } else if (/requerido|por favor|seleccione|no debe exceder|no debe superar|no hay datos|habilite/i.test(lower)) {
                variant = 'warning';
                title = 'Verifica la Información';
                icon = 'fa-triangle-exclamation';
            }

            if (document.body) {
                window.ArvicDialog.alert({
                    title,
                    message: cleanText || text,
                    confirmText: 'Entendido',
                    variant,
                    icon
                });
            } else if (window._nativeAlert) {
                window._nativeAlert(text);
            }
        };
    }
})();
