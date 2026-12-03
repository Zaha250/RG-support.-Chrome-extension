export function copyToClipboard(text) {
    if (!navigator.clipboard) {
        throw new Error('Ваш браузер не поддерживает быстрое копирование, скопируйте вручную');
    }
    return navigator.clipboard.writeText(text);
}
