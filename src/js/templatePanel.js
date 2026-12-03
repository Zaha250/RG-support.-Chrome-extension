import {renderTemplateList} from './renderTemplates.js';

export async function mountTemplatePanel(container, {insertTemplate, prepareTreatment, onClose}) {
    const response = await fetch(chrome.runtime.getURL('src/panel.html'));
    if (!response.ok) throw new Error('Не удалось загрузить панель шаблонов.');
    // Разметка поставляется с расширением. Текст шаблонов добавляется через textContent.
    container.innerHTML = await response.text();
    const status = container.querySelector('.template-action-status');
    const prepareButton = container.querySelector('.prepare-treatment');

    function showStatus(message, isError = false) {
        status.dataset.error = String(isError);
        status.textContent = message;
        status.hidden = false;
    }

    if (onClose) {
        const closeButton = container.querySelector('.widget-close');
        closeButton.hidden = false;
        closeButton.addEventListener('click', onClose);
    }
    renderTemplateList(container, showStatus, insertTemplate);
    prepareButton.addEventListener('click', async () => {
        prepareButton.disabled = true;
        showStatus('Готовим обращение в CRM…');
        try {
            const result = await prepareTreatment();
            if (!result || result.error) throw new Error(result?.error || 'Нет ответа от расширения.');
            showStatus('Поиск пользователя открыт в CRM.');
        } catch (error) {
            showStatus(error.message, true);
        } finally {
            prepareButton.disabled = false;
        }
    });
}
