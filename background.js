// Background service worker for Atlan Auto-Share extension

// Default settings
const DEFAULT_SETTINGS = {
  enabled: true,
  accessLevel: 'writer', // 'reader', 'commenter', 'writer'
  domain: 'everstage.com'
};

// Track processed files to avoid duplicate sharing
const processedFiles = new Set();

// Initialize settings on install
chrome.runtime.onInstalled.addListener(async () => {
  const settings = await chrome.storage.sync.get('settings');
  if (!settings.settings) {
    await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
  }
  console.log('Organization Auto-Share extension installed');
});

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'NEW_DOCUMENT_DETECTED') {
    handleNewDocument(message.fileId, message.fileType, message.isNew);
    sendResponse({ received: true });
  } else if (message.type === 'RENAME_AND_SHARE') {
    handleRenameAndShare(message.fileId, message.fileType, message.renamed);
    sendResponse({ received: true });
  } else if (message.type === 'GET_AUTH_TOKEN') {
    getAuthToken()
      .then(token => sendResponse({ token }))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep channel open for async response
  } else if (message.type === 'SHARE_DOCUMENT') {
    shareDocument(message.fileId)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ error: error.message }));
    return true;
  }
});

// Get OAuth token
async function getAuthToken(interactive = true) {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive }, (token) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(token);
      }
    });
  });
}

// Rename file via API
async function renameFileViaAPI(fileId, fileType) {
  try {
    const token = await getAuthToken();
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    
    let defaultName;
    if (fileType === 'spreadsheet') {
      defaultName = `Shared Sheet ${dateStr}`;
    } else if (fileType === 'presentation') {
      defaultName = `Shared Slides ${dateStr}`;
    } else {
      defaultName = `Shared Document ${dateStr}`;
    }
    
    console.log(`Renaming file ${fileId} via API to: ${defaultName}`);
    
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: defaultName })
      }
    );
    
    if (response.ok) {
      const result = await response.json();
      console.log('File renamed via API:', result.name);
      return true;
    } else {
      console.warn('API rename failed, will try to share anyway');
      return false;
    }
  } catch (error) {
    console.error('Error renaming via API:', error);
    return false;
  }
}

// Handle rename and share for new documents
async function handleRenameAndShare(fileId, fileType, uiRenamed) {
  if (!fileId) {
    console.log('No fileId provided');
    return;
  }

  if (processedFiles.has(fileId)) {
    console.log(`File ${fileId} already processed`);
    return;
  }

  const { settings } = await chrome.storage.sync.get('settings');
  
  if (!settings?.enabled) {
    console.log('Auto-share is disabled');
    return;
  }

  console.log(`Processing NEW ${fileType} with ID: ${fileId}, UI renamed: ${uiRenamed}`);

  try {
    // Rename via API to force save to Drive
    await renameFileViaAPI(fileId, fileType);
    
    // Small delay to let Drive process the rename
    await delay(500);
    
    // Now share immediately
    await shareDocument(fileId, 0, fileType);
    processedFiles.add(fileId);
    
    // Show notification
    chrome.notifications?.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Document Shared',
      message: `Successfully shared new ${fileType} with your organization`
    });
    
    console.log(`Successfully shared new ${fileType} with your organization`);
  } catch (error) {
    console.error('Failed to share document:', error);
    
    // Show error notification
    chrome.notifications?.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Share Failed',
      message: `Failed to share document: ${error.message}`
    });
  }
}

// Handle new document detection (fallback for non-new docs)
async function handleNewDocument(fileId, fileType, isNew) {
  if (!fileId) {
    console.log('No fileId provided');
    return;
  }

  if (processedFiles.has(fileId)) {
    console.log(`File ${fileId} already processed`);
    return;
  }

  const { settings } = await chrome.storage.sync.get('settings');
  
  if (!settings?.enabled) {
    console.log('Auto-share is disabled');
    return;
  }

  // Only auto-share if this is a NEW document (untitled)
  if (!isNew) {
    console.log(`Skipping ${fileType} with ID: ${fileId} - not a new document`);
    return;
  }

  console.log(`Processing NEW ${fileType} with ID: ${fileId}`);

  try {
    await shareDocument(fileId, 0, fileType);
    processedFiles.add(fileId);
    
    // Show notification
    chrome.notifications?.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Document Shared',
      message: `Successfully shared new ${fileType} with your organization`
    });
    
    console.log(`Successfully shared new ${fileType} with your organization`);
  } catch (error) {
    console.error('Failed to share document:', error);
    
    // Show error notification
    chrome.notifications?.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Share Failed',
      message: `Failed to share document: ${error.message}`
    });
  }
}

// Helper function to wait/delay
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Check if file exists in Drive
async function checkFileExists(fileId, token) {
  try {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,mimeType`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );
    
    if (!response.ok) {
      return false;
    }
    
    const fileData = await response.json();
    console.log('File found in Drive:', fileData.name);
    return true;
  } catch (error) {
    console.error('Error checking file:', error);
    return false;
  }
}

// Share document with Atlan domain (with retry logic)
async function shareDocument(fileId, retryCount = 0, fileType = 'document') {
  const MAX_RETRIES = 3;
  const RETRY_DELAY = 800; // 800ms retries

  try {
    const { settings } = await chrome.storage.sync.get('settings');
    const token = await getAuthToken();

    // First, check if file exists in Drive
    console.log(`Checking if file ${fileId} exists in Drive...`);
    const fileExists = await checkFileExists(fileId, token);
    
    if (!fileExists) {
      if (retryCount < MAX_RETRIES) {
        console.log(`File not found yet, waiting ${RETRY_DELAY}ms before retry ${retryCount + 1}/${MAX_RETRIES}...`);
        await delay(RETRY_DELAY);
        return shareDocument(fileId, retryCount + 1, fileType);
      } else {
        throw new Error('File not found in Google Drive after multiple retries. The document might not be saved yet.');
      }
    }

    console.log(`File exists! Attempting to share file ${fileId} with domain ${settings.domain || 'example.com'}`);

    const permission = {
      type: 'domain',
      role: settings.accessLevel || 'writer',
      domain: settings.domain || 'example.com'
    };

    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(permission)
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      console.error('Share API error:', errorData);
      
      // If file not found and we haven't exceeded retries, try again
      if (response.status === 404 && retryCount < MAX_RETRIES) {
        console.log(`Got 404, retrying in ${RETRY_DELAY}ms... (${retryCount + 1}/${MAX_RETRIES})`);
        await delay(RETRY_DELAY);
        return shareDocument(fileId, retryCount + 1, fileType);
      }
      
      throw new Error(errorData.error?.message || `Failed to share document (HTTP ${response.status})`);
    }

    const result = await response.json();
    console.log('Share successful:', result);
    return { success: true, fileId, permission: result };
  } catch (error) {
    console.error('Share document error:', error);
    throw error;
  }
}

// Clear processed files periodically (every hour) to prevent memory buildup
setInterval(() => {
  processedFiles.clear();
  console.log('Cleared processed files cache');
}, 60 * 60 * 1000);
