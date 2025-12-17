// Content script for detecting Google Docs/Sheets/Slides

(function() {
  'use strict';

  // Extract file ID from URL
  function getFileId() {
    const match = window.location.href.match(/\/d\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
  }

  // Determine file type
  function getFileType() {
    const url = window.location.href;
    if (url.includes('/document/')) return 'document';
    if (url.includes('/spreadsheets/')) return 'spreadsheet';
    if (url.includes('/presentation/')) return 'presentation';
    return 'unknown';
  }

  // Check if this is a new/untitled document
  function isNewDocument() {
    // Check for "Untitled" in title (works across Doc/Sheet/Slides)
    const title = document.title;
    
    const untitledPatterns = [
      /^Untitled document/i,
      /^Untitled spreadsheet/i,
      /^Untitled presentation/i,
      /^Untitled/i  // Generic fallback
    ];
    
    const isUntitled = untitledPatterns.some(pattern => pattern.test(title));
    
    console.log('Document title:', title, '| Is new:', isUntitled);
    
    return isUntitled;
  }

  // Rename the document in Google Docs/Sheets/Slides UI
  function renameDocument() {
    try {
      const fileType = getFileType();
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      
      // Generate appropriate name based on type
      let defaultName;
      if (fileType === 'spreadsheet') {
        defaultName = `Shared Sheet ${dateStr}`;
      } else if (fileType === 'presentation') {
        defaultName = `Shared Slides ${dateStr}`;
      } else {
        defaultName = `Shared Document ${dateStr}`;
      }
      
      console.log('Attempting to rename to:', defaultName);
      
      // Selectors for Google Docs/Sheets/Slides title input
      const titleSelectors = [
        '.docs-title-input',                          // Docs/Sheets/Slides
        'input.docs-title-input',                     // Docs
        '.docs-title-input-label-inner',              // Docs alternative
        'input[aria-label*="Rename"]',                // Generic
        'input[aria-label*="Document name"]',         // Docs
        'input[aria-label*="Spreadsheet name"]',      // Sheets
        'input[aria-label*="Presentation name"]',     // Slides
        '#docs-title-input-label-inner'               // ID selector
      ];
      
      for (const selector of titleSelectors) {
        const titleElement = document.querySelector(selector);
        if (titleElement) {
          console.log('Found title element with selector:', selector);
          
          // Focus the element
          titleElement.focus();
          
          // Select all existing text
          if (titleElement.select) {
            titleElement.select();
          } else {
            titleElement.setSelectionRange(0, titleElement.value.length);
          }
          
          // Set the new value
          titleElement.value = defaultName;
          
          // Trigger events to ensure Google recognizes the change
          titleElement.dispatchEvent(new InputEvent('input', { bubbles: true, cancelable: true }));
          titleElement.dispatchEvent(new Event('change', { bubbles: true }));
          titleElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
          
          // Blur to commit
          titleElement.blur();
          
          console.log('Renamed successfully to:', defaultName);
          
          return true;
        }
      }
      
      console.warn('Could not find title element. Tried all selectors.');
      return false;
    } catch (error) {
      console.error('Error renaming document:', error);
      return false;
    }
  }

  // Notify background script about the document
  function notifyBackground() {
    const fileId = getFileId();
    const fileType = getFileType();
    const isNew = isNewDocument();

    console.log('Content script - File detected:', {
      fileId: fileId,
      fileType: fileType,
      isNew: isNew,
      title: document.title,
      url: window.location.href
    });

    // If it's a new document, rename it first then send to background
    if (isNew && fileId) {
      console.log('This is a new document, renaming and requesting API rename...');
      
      // Rename in UI
      const renamed = renameDocument();
      
      // Send message to background - it will handle API rename and share
      chrome.runtime.sendMessage({
        type: 'RENAME_AND_SHARE',
        fileId: fileId,
        fileType: fileType,
        renamed: renamed,
        url: window.location.href
      }, (response) => {
        console.log('Background acknowledged rename and share request:', response);
      });
      
    } else if (fileId) {
      chrome.runtime.sendMessage({
        type: 'NEW_DOCUMENT_DETECTED',
        fileId: fileId,
        fileType: fileType,
        isNew: isNew,
        url: window.location.href
      }, (response) => {
        console.log('Background acknowledged:', response);
      });
    }
  }

  // Wait for page to fully load then check
  // Reduced delay for faster response
  if (document.readyState === 'complete') {
    setTimeout(notifyBackground, 2000); // Wait 2 seconds - background has retry logic
  } else {
    window.addEventListener('load', () => {
      setTimeout(notifyBackground, 2000); // Wait 2 seconds - background has retry logic
    });
  }

  // Also monitor for URL changes (for SPAs)
  let lastUrl = window.location.href;
  const observer = new MutationObserver(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      setTimeout(notifyBackground, 2000); // Faster response
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();
