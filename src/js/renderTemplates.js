import templates from '../../db/templates.json' with {type: 'json'};
import {copyTemplate} from './utils/tempateOperation.js';
import {prepareReply} from './utils/prepareReply.js';

function normalize(text) {
    return text.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

export function renderTemplateList(list, showStatus) {
    const row = document.querySelector('#template-row');
    const fragment = document.createDocumentFragment();

    async function paste(content) {
        const buttons = list.querySelectorAll('.template__paste');
        buttons.forEach(button => { button.disabled = true; });
        showStatus('Вставляем шаблон в ответ…');
        try {
            const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
            if (tab?.id == null) throw new Error('Нет активной вкладки.');
            const [execution] = await chrome.scripting.executeScript({
                target: {tabId: tab.id},
                func: prepareReply,
                args: [content, false]
            });
            const result = execution?.result;
            showStatus(result?.message || 'Не удалось вставить шаблон.', !result?.success);
        } catch {
            showStatus('Не удалось вставить шаблон. Проверьте доступ расширения к вкладке Mail.ru.', true);
        } finally {
            buttons.forEach(button => { button.disabled = false; });
        }
    }

    const entries = templates.map(({id, title, content}) => {
        const item = row.content.firstElementChild.cloneNode(true);
        const heading = title || `Шаблон ${id}`;
        item.querySelector('.template__title').textContent = heading;
        item.querySelector('.template__content').textContent = content.trim();

        const copyButton = item.querySelector('.template__copy');
        const pasteButton = item.querySelector('.template__paste');
        copyButton.setAttribute('aria-label', `Копировать «${heading}»`);
        pasteButton.setAttribute('aria-label', `Вставить в ответ «${heading}»`);
        copyButton.addEventListener('click', async () => {
            try {
                await copyTemplate(content);
                showStatus('Шаблон скопирован.');
            } catch {
                showStatus('Не удалось скопировать шаблон. Выделите текст и скопируйте его вручную.', true);
            }
        });
        pasteButton.addEventListener('click', () => paste(content));
        fragment.append(item);
        return {item, text: normalize(`${heading} ${content}`)};
    });
    list.replaceChildren(fragment);

    const search = document.querySelector('#template-search');
    const empty = document.querySelector('.templates-empty');
    const count = document.querySelector('.result-count');
    const results = list.parentElement;
    function filter() {
        const query = normalize(search.value);
        let matches = 0;
        for (const {item, text} of entries) {
            item.hidden = !text.includes(query);
            if (!item.hidden) matches++;
        }
        count.textContent = query ? `Найдено: ${matches} из ${entries.length}` : '';
        empty.hidden = matches > 0;
        results.scrollTop = 0;
    }
    search.addEventListener('input', filter);
    filter();
}
