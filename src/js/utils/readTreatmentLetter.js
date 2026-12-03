// Выполняется отдельно в каждом фрейме почты через chrome.scripting.
export function readTreatmentLetter() {
    const bodies = Array.from(document.querySelectorAll('.letter-body__body-content'))
        .filter(body => body.getClientRects().length);
    if (!bodies.length && window !== window.top && document.body) {
        bodies.push(document.body);
    }

    // В формате письма после вопроса идут пустая строка, ФИО и поля заявителя.
    const details = /\n[^\S\n]*\n(?:[^\n]*\n)?[ \t]*E-mail[ \t]+заявителя[ \t]*:[^\n]*\n[ \t]*Логин[ \t]+заявителя[ \t]*:[ \t]*([^\n]+)/i;
    const getText = node => node.innerText.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
    const drafts = [];
    for (const body of bodies) {
        // Берём ячейку с вопросом: заголовок компании и подвал находятся в соседних строках таблицы.
        const cells = Array.from(body.querySelectorAll('td')).filter(cell => details.test(getText(cell)));
        const blocks = cells.filter(cell => !cells.some(other => other !== cell && cell.contains(other)));
        if (!blocks.length) blocks.push(body);

        for (const block of blocks) {
            const text = getText(block);
            const fields = details.exec(text);
            if (!fields) continue;
            const content = text.slice(0, fields.index).trim();
            const login = fields[1].trim();
            if (!content || !login) continue;

            // Служебная ссылка находится после реквизитов. Ссылки из вопроса не задают домен CRM.
            const footerLink = Array.from(body.querySelectorAll('a[href]')).findLast(link => {
                if (!['https:', 'http:'].includes(link.protocol)) return false;
                if (!/\/user\/unsubscribe\/?$/.test(link.pathname) &&
                    !/^отписаться$/i.test(link.textContent.trim())) return false;
                if (!block.contains(link)) {
                    return Boolean(block.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING);
                }
                const beforeLink = document.createRange();
                beforeLink.selectNodeContents(block);
                beforeLink.setEndBefore(link);
                return /Логин\s+заявителя\s*:/i.test(beforeLink.toString());
            });
            if (!footerLink) continue;
            drafts.push({hostname: footerLink.hostname, login, content});
        }
    }
    return drafts;
}
