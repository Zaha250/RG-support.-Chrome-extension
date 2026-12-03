import {copyToClipboard} from "./copyToClipboard.js";
import templatesDB from '../../../db/templates.json' with { type: "json" };

export function getTemplateById(id) {
    const foundTemplate = templatesDB.find(item => item.id === id);

    if(!foundTemplate) {
        throw new Error("Template not found");
    }

    return foundTemplate;
}

/**
 * Сохранение шаблона в буфер обмена
 * */
export function copyTemplate(content) {
    return copyToClipboard(content);
}
