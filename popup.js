// Popup script for Atlan Auto-Share settings

document.addEventListener('DOMContentLoaded', async () => {
  const enabledToggle = document.getElementById('enabledToggle');
  const accessLevel = document.getElementById('accessLevel');
  const statusDiv = document.getElementById('status');
  const statusText = statusDiv.querySelector('.status-text');
  const manualShareBtn = document.getElementById('manualShare');
  const authBtn = document.getElementById('authBtn');

  // Load current settings
  const { settings } = await chrome.storage.sync.get('settings');
  
  if (settings) {
    enabledToggle.checked = settings.enabled;
    accessLevel.value = settings.accessLevel || 'writer';
    updateStatus(settings.enabled);
  }

  // Handle toggle change
  enabledToggle.addEventListener('change', async () => {
    const enabled = enabledToggle.checked;
    const { settings } = await chrome.storage.sync.get('settings');
    await chrome.storage.sync.set({
      settings: { ...settings, enabled }
    });
    updateStatus(enabled);
  });

  // Handle access level change
  accessLevel.addEventListener('change', async () => {
    const { settings } = await chrome.storage.sync.get('settings');
    await chrome.storage.sync.set({
      settings: { ...settings, accessLevel: accessLevel.value }
    });
  });

  // Update status display
  function updateStatus(enabled) {
    if (enabled) {
      statusDiv.classList.remove('disabled');
      statusText.textContent = 'Auto-sharing is active';
    } else {
      statusDiv.classList.add('disabled');
      statusText.textContent = 'Auto-sharing is paused';
    }
  }

  // Manual share button
  manualShareBtn.addEventListener('click', async () => {
    manualShareBtn.disabled = true;
    manualShareBtn.textContent = 'Sharing...';

    try {
      // Get current tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      console.log('Current tab URL:', tab.url);
      
      // Check if it's a Google Doc/Sheet/Slide
      const match = tab.url?.match(/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/);
      
      if (!match) {
        alert('Please open a Google Doc, Sheet, or Slide first.');
        manualShareBtn.disabled = false;
        manualShareBtn.textContent = 'Share current document with organization';
        return;
      }

      const fileId = match[2];
      console.log('File ID:', fileId);
      
      // Send message to background to share
      const response = await chrome.runtime.sendMessage({
        type: 'SHARE_DOCUMENT',
        fileId: fileId
      });

      console.log('Share response:', response);

      if (response?.error) {
        throw new Error(response.error);
      }

      if (!response?.success) {
        throw new Error('Share request failed without error message');
      }

      manualShareBtn.textContent = '✓ Shared successfully!';
      setTimeout(() => {
        manualShareBtn.textContent = 'Share current document with organization';
        manualShareBtn.disabled = false;
      }, 2000);

    } catch (error) {
      console.error('Share error:', error);
      alert('Failed to share: ' + error.message);
      manualShareBtn.textContent = 'Failed - try again';
      setTimeout(() => {
        manualShareBtn.textContent = 'Share current document with organization';
        manualShareBtn.disabled = false;
      }, 2000);
    }
  });

  // Auth button
  authBtn.addEventListener('click', async () => {
    try {
      // Clear existing token and get new one
      chrome.identity.clearAllCachedAuthTokens(async () => {
        const response = await chrome.runtime.sendMessage({ type: 'GET_AUTH_TOKEN' });
        if (response.token) {
          authBtn.textContent = '✓ Authorized';
          setTimeout(() => {
            authBtn.textContent = 'Re-authorize access';
          }, 2000);
        } else if (response.error) {
          alert('Authorization failed: ' + response.error);
        }
      });
    } catch (error) {
      console.error('Auth error:', error);
      alert('Authorization failed. Please try again.');
    }
  });
});
