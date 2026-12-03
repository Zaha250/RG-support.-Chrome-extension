async function mountMailWidget() {
    const [{mountTemplatePanel}, {prepareReply}] = await Promise.all([
        import(chrome.runtime.getURL('src/js/templatePanel.js')),
        import(chrome.runtime.getURL('src/js/utils/prepareReply.js'))
    ]);

    const host = document.createElement('rg-support-widget');
    const root = host.attachShadow({mode: 'closed'});
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = chrome.runtime.getURL('src/css/index.css');

    const widget = document.createElement('div');
    widget.className = 'mail-widget rg-theme';
    widget.lang = 'ru';
    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'widget-launcher';
    launcher.textContent = 'Шаблоны';
    launcher.setAttribute('aria-controls', 'rg-template-panel');
    launcher.setAttribute('aria-expanded', 'false');
    const panel = document.createElement('section');
    panel.id = 'rg-template-panel';
    panel.className = 'widget-panel';
    panel.setAttribute('aria-label', 'Шаблоны ответов RG Support');
    panel.hidden = true;
    widget.append(launcher, panel);
    root.append(style, widget);

    const editorSelector = '.compose-app .cke_editable[contenteditable="true"]';
    let lastEditor = document.activeElement?.closest(editorSelector);
    function rememberEditor(event) {
        const editor = event.target.closest?.(editorSelector);
        if (editor) lastEditor = editor;
    }

    function setOpen(open) {
        panel.hidden = !open;
        launcher.hidden = open;
        launcher.setAttribute('aria-expanded', String(open));
        const target = open ? panel.querySelector('#template-search') : launcher;
        target.focus({preventScroll: true});
    }

    await mountTemplatePanel(panel, {
        insertTemplate: content => prepareReply(content, false, lastEditor),
        prepareTreatment: () => chrome.runtime.sendMessage({type: 'prepareTreatment'}),
        onClose: () => setOpen(false)
    });
    document.addEventListener('focusin', rememberEditor, true);
    document.addEventListener('pointerdown', rememberEditor, true);
    launcher.addEventListener('click', () => setOpen(true));
    widget.addEventListener('keydown', event => {
        event.stopPropagation();
        if (event.key === 'Escape' && !panel.hidden) {
            event.preventDefault();
            setOpen(false);
        }
    });
    // Почта меняет содержимое приложения при переходе между письмами.
    document.documentElement.append(host);
}

mountMailWidget().catch(error => console.warn('Не удалось открыть виджет RG Support:', error.message));
