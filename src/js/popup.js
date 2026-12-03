import {mountTemplatePanel} from './templatePanel.js';
import {prepareReply} from './utils/prepareReply.js';

async function activeTabId() {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    if (tab?.id == null) throw new Error('Не удалось определить активную вкладку.');
    return tab.id;
}

mountTemplatePanel(document.body, {
    async insertTemplate(content) {
        const [execution] = await chrome.scripting.executeScript({
            target: {tabId: await activeTabId()},
            func: prepareReply,
            args: [content, false]
        });
        return execution?.result;
    },
    async prepareTreatment() {
        return chrome.runtime.sendMessage({type: 'prepareTreatment', tabId: await activeTabId()});
    }
}).catch(error => { document.body.textContent = error.message; });
