// Этот скрипт работает в изолированном контексте верхней вкладки CRM.
async function fillTreatmentFromLetter() {
    const usersPath = /^\/demo\/dispetcher\/users\/?$/;
    if (!usersPath.test(location.pathname)) return;
    const draft = await chrome.runtime.sendMessage({type: 'getTreatmentDraft'});
    if (!draft) return;

    const expectedLogin = draft.login.toLowerCase();
    let matchedUserId = null;
    let requestedUserId = null;
    let frame = null;
    const observer = new MutationObserver(scheduleFill);

    function scheduleFill() {
        if (frame === null) frame = requestAnimationFrame(fillIfReady);
    }

    function onCreateClick(event) {
        const button = event.target.closest?.('button');
        if (event.isTrusted && button?.closest('.modal') && button.textContent.trim() === 'Создать обращение') {
            requestedUserId = new URLSearchParams(location.search).get('userID');
            scheduleFill();
        }
    }

    function fillIfReady() {
        frame = null;
        if (!usersPath.test(location.pathname)) {
            matchedUserId = null;
            return;
        }
        const userId = new URLSearchParams(location.search).get('userID');
        if (!userId) {
            matchedUserId = null;
            return;
        }
        const profileLogin = document.querySelector('.modal input[name="login"]');
        if (profileLogin) {
            matchedUserId = profileLogin.value.trim().toLowerCase() === expectedLogin ? userId : null;
        }
        if (matchedUserId !== userId || requestedUserId !== userId) return;

        const field = document.querySelector('form textarea[placeholder="Расскажите что случилось"]');
        const dialog = field?.closest('.modal');
        if (dialog?.querySelector('.modal-title')?.textContent.trim() !== 'Новое обращение' ||
            !field.getClientRects().length || field.disabled || field.readOnly) return;

        observer.disconnect();
        document.removeEventListener('click', onCreateClick, true);
        if (!field.value) {
            // Нативный setter и input обновляют значение управляемого поля и состояние формы React.
            const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
            setter.call(field, draft.content);
            field.dispatchEvent(new Event('input', {bubbles: true}));
        }
        chrome.runtime.sendMessage({type: 'treatmentDraftUsed'}).catch(error =>
            console.warn('Не удалось удалить черновик обращения:', error.message));
    }

    observer.observe(document.body, {childList: true, subtree: true, attributes: true});
    document.addEventListener('click', onCreateClick, true);
    scheduleFill();
}

fillTreatmentFromLetter().catch(error => console.warn('Не удалось перенести вопрос в CRM:', error.message));
