import fs from 'fs';
import path from 'path';

export class NotificationService {
    constructor({ dataDir, sendEmailFn, appUrl }) {
        this.dataDir = dataDir;
        // Enlace a la app que se añade al final de los avisos (solo si es una dirección real, no el localhost por defecto)
        this.appUrl = appUrl && !/^https?:\/\/localhost\b/i.test(appUrl) ? appUrl : '';
        this.sendEmailFn = sendEmailFn;
        this.settingsFile = path.join(dataDir, 'notification_settings.json');
    }

    readAllSettings() {
        try {
            if (!fs.existsSync(this.settingsFile)) return {};
            return JSON.parse(fs.readFileSync(this.settingsFile, 'utf8'));
        } catch {
            return {};
        }
    }

    saveAllSettings(settings) {
        fs.writeFileSync(this.settingsFile, JSON.stringify(settings, null, 2), 'utf8');
    }

    getUserSettings(username) {
        const all = this.readAllSettings();
        return all[username] || {
            email: { enabled: true, address: username },
            telegram: { enabled: false, botToken: '', chatId: '' },
            syncHour: 6
        };
    }

    saveUserSettings(username, settings) {
        const all = this.readAllSettings();
        all[username] = {
            email: {
                enabled: settings.email?.enabled ?? true,
                address: settings.email?.address || username
            },
            telegram: {
                enabled: settings.telegram?.enabled ?? false,
                botToken: (settings.telegram?.botToken || '').trim(),
                chatId: (settings.telegram?.chatId || '').trim()
            },
            syncHour: settings.syncHour !== undefined ? parseInt(settings.syncHour, 10) : 6
        };
        this.saveAllSettings(all);
        return all[username];
    }

    /**
     * Sends Telegram notification via Bot API
     */
    async sendTelegram({ botToken, chatId, text, plain = false, buttons = null }) {
        if (!botToken || !chatId) {
            throw new Error('Telegram bot token and chat ID are required');
        }
        const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text,
                ...(plain ? {} : { parse_mode: 'HTML' }),
                ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {})
            })
        });
        const data = await res.json();
        if (!data.ok) {
            // Si Telegram rechazara el color de los botones (campo «style»), se reintenta una vez sin color
            if (buttons && JSON.stringify(buttons).includes('"style"') && /button|style|markup/i.test(data.description || '')) {
                return this.sendTelegram({ botToken, chatId, text, plain, buttons: buttons.map(f => f.map(({ style, ...b }) => b)) });
            }
            throw new Error(data.description || 'Error al enviar mensaje a Telegram');
        }
        return true;
    }

    /**
     * Dispatches notification across configured channels (Telegram, Email)
     */
    async notifyUser(username, { title, summary, stats, lines = [], telegramText = null, telegramButtons = null }) {
        const settings = this.getUserSettings(username);
        const results = { email: false, telegram: false };

        // 1. Telegram Notification
        if (settings.telegram?.enabled && settings.telegram?.botToken && settings.telegram?.chatId) {
            try {
                let tgText;
                if (telegramText) {
                    // Formato breve ya compuesto (tabla en <pre>): sin enlace de texto; el acceso a la app va en el botón azul «Editar categorías»
                    tgText = telegramText;
                } else {
                    tgText = `📊 <b>ContaMiki | ${title}</b>\n\n`;
                    if (summary) tgText += `${summary}\n\n`;
                    if (lines && lines.length > 0) {
                        tgText += lines.map(l => {
                            const trimmed = l.trim();
                            if (trimmed.startsWith('<b>') || trimmed.startsWith('⚖️') || trimmed.startsWith('📎') || trimmed.startsWith('⏳')) {
                                return trimmed;
                            }
                            if (trimmed.startsWith('•')) {
                                return trimmed;
                            }
                            return `• ${trimmed}`;
                        }).join('\n') + '\n\n';
                    }
                    if (stats) {
                        tgText += `<i>${stats}</i>`;
                    }
                    if (this.appUrl) {
                        tgText += `\n\n🔗 <a href="${this.appUrl}">Abrir ContaMiki</a>`;
                    }
                }
                try {
                    await this.sendTelegram({ botToken: settings.telegram.botToken, chatId: settings.telegram.chatId, text: tgText, buttons: telegramButtons });
                } catch (errHtml) {
                    // Si Telegram rechaza el HTML (una etiqueta mal cerrada), se reenvía en texto plano para que el aviso no se pierda
                    console.warn(`[NOTIFY] Telegram HTML rechazado (${errHtml.message}); reenvío en texto plano`);
                    await this.sendTelegram({ botToken: settings.telegram.botToken, chatId: settings.telegram.chatId, text: tgText.replace(/<[^>]+>/g, ''), plain: true, buttons: telegramButtons });
                }
                results.telegram = true;
                console.log(`[NOTIFY] Telegram enviado a ${username}`);
            } catch (err) {
                console.error(`[NOTIFY ERROR Telegram] ${username}:`, err.message);
            }
        }

        // 2. Email Notification (via Cartero proxy)
        if (settings.email?.enabled && this.sendEmailFn) {
            try {
                const targetEmail = settings.email.address || username;
                const htmlLines = lines.map(l => {
                    const trimmed = l.trim();
                    if (trimmed.startsWith('<b>')) {
                        return `<li style="list-style:none; margin-top:14px; margin-bottom:6px; font-weight:bold; font-size:14px; color:#1e293b;">${trimmed}</li>`;
                    }
                    const cleanText = trimmed.replace(/^•\s*/, '');
                    return `<li style="margin-bottom:6px; margin-left: 10px; font-size:13px; color:#334155;">${cleanText}</li>`;
                }).join('');
                const htmlContent = `
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #1e293b;">
                        <div style="background: linear-gradient(135deg, #4f46e5, #6366f1); padding: 24px; border-radius: 16px; color: white; margin-bottom: 20px;">
                            <h2 style="margin: 0 0 8px 0; font-size: 20px; font-weight: 800;">ContaMiki</h2>
                            <p style="margin: 0; font-size: 14px; opacity: 0.9;">${title}</p>
                        </div>
                        <p style="font-size: 15px; line-height: 1.5; color: #334155;">${summary}</p>
                        ${lines.length > 0 ? `<ul style="font-size: 14px; color: #475569; padding-left: 20px;">${htmlLines}</ul>` : ''}
                        ${stats ? `<div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 16px; font-size: 12px; color: #64748b; margin-top: 20px;">${stats}</div>` : ''}
                        ${this.appUrl ? `<p style="text-align:center; margin-top:20px;"><a href="${this.appUrl}" style="display:inline-block; background:#4f46e5; color:#fff; text-decoration:none; font-weight:700; font-size:14px; padding:12px 22px; border-radius:10px;">Abrir ContaMiki</a></p>` : ''}
                        <p style="font-size: 11px; color: #94a3b8; margin-top: 24px; text-align: center;">ContaMiki Self-Hosted • Notificación automática matutina</p>
                    </div>
                `;
                const textContent = `${title}\n\n${summary}\n\n${lines.join('\n')}\n\n${stats || ''}${this.appUrl ? `\n\nAbrir ContaMiki: ${this.appUrl}` : ''}`;
                await this.sendEmailFn(targetEmail, `[ContaMiki] ${title}`, textContent, htmlContent);
                results.email = true;
                console.log(`[NOTIFY] Email enviado a ${targetEmail}`);
            } catch (err) {
                console.error(`[NOTIFY ERROR Email] ${username}:`, err.message);
            }
        }

        return results;
    }
}

