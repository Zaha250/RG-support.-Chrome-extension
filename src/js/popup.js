import {renderTemplateList} from './renderTemplates.js';

const status = document.querySelector('.template-action-status');
const prepareButton = document.querySelector('.prepare-treatment');

function showStatus(message, isError = false) {
    status.dataset.error = String(isError);
    status.textContent = message;
    status.hidden = false;
}

renderTemplateList(document.querySelector('#templates-list'), showStatus);

prepareButton.addEventListener('click', async () => {
    prepareButton.disabled = true;
    showStatus('Готовим обращение в CRM…');
    try {
        const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
        if (tab?.id == null) throw new Error('Не удалось определить активную вкладку.');
        const result = await chrome.runtime.sendMessage({type: 'prepareTreatment', tabId: tab.id});
        if (result?.error) throw new Error(result.error);
        showStatus('Поиск пользователя открыт в CRM.');
    } catch (error) {
        showStatus(error.message, true);
    } finally {
        prepareButton.disabled = false;
    }
});
