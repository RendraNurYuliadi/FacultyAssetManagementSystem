const retryButton = document.getElementById('retry');
const retryStatus = document.getElementById('retry-status');

retryButton.addEventListener('click', () => {
    if (retryButton.disabled) return;

    retryButton.disabled = true;
    retryButton.textContent = 'Mencoba...';
    retryStatus.textContent = 'Sedang mencoba menghubungi server FAMS.';
    window.famsDesktop.retry();

    window.setTimeout(() => {
        if (!retryButton.isConnected) return;
        retryButton.disabled = false;
        retryButton.textContent = 'Coba lagi';
        retryStatus.textContent =
            'Server belum merespons. Anda dapat mencoba lagi.';
    }, 10000);
});
