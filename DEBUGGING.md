# Debugging Guide for Atlan Auto-Share Extension

## Quick Diagnosis Checklist

Run through this checklist to quickly identify the issue:

- [ ] Extension loaded in Chrome (`chrome://extensions/`)
- [ ] OAuth authorized (clicked "Re-authorize access")
- [ ] Auto-sharing toggle is ON (green status)
- [ ] You're on a Google Docs/Sheets/Slides URL
- [ ] **Document is NEW (titled "Untitled document/spreadsheet/presentation")**
- [ ] You have edit permissions on the document
- [ ] Service worker console shows no errors
- [ ] Network requests to Google Drive API succeed

**⚠️ IMPORTANT**: Auto-share only works for NEW documents with "Untitled" in the title. Use the manual share button for existing documents.

## Step-by-Step Debugging Process

### Step 1: Verify Extension is Loaded

1. Go to `chrome://extensions/`
2. Find "Atlan Auto-Share"
3. Verify:
   - Extension is enabled (toggle is blue/on)
   - No errors shown
   - Client ID is correctly set in manifest.json

**Expected**: Extension shows as enabled with no errors

### Step 2: Check Authorization

1. Click the extension icon in toolbar
2. Check if you can see the popup with settings
3. Click "Re-authorize access"
4. Complete Google OAuth flow
5. Check for "✓ Authorized" message

**Expected**: Authorization completes without errors

**Common Issues**:
- "OAuth client not found" → Client ID in manifest.json is wrong
- "Unauthorized domain" → Extension ID doesn't match Google Cloud settings
- "Invalid scope" → OAuth scope in manifest.json or Google Cloud is incorrect

### Step 3: Monitor Service Worker Console

1. Go to `chrome://extensions/`
2. Find "Atlan Auto-Share"
3. Click "Inspect views: service worker"
4. Console opens - keep it open
5. Open a Google Doc in another tab
6. Watch console for messages

**Expected Log Messages**:
```
Processing document with ID: [fileId]
Attempting to share file [fileId] with domain atlan.com
Share successful: {Object}
Successfully shared document with Atlan
```

**Problem Indicators**:
```
// No messages at all
→ Content script not running or not detecting the document

// "Auto-share is disabled"
→ Toggle is OFF in popup

// "Skipping [fileType] with ID: [fileId] - not a new document"
→ Document is not "Untitled" - this is EXPECTED for existing documents

// "File [fileId] already processed"
→ File was already shared (this is normal)

// "Failed to share document: [error]"
→ API error - read the error message for details
```

### Step 4: Check Content Script

1. Open a Google Doc/Sheet/Slide
2. Press F12 to open DevTools
3. Go to Console tab
4. Look for content script messages

**Expected**: You should see content script initializing

**If you see nothing**: 
- Content script didn't load
- Check manifest.json has correct content_scripts configuration
- Reload the extension

### Step 5: Test Manual Share

1. Open a Google Doc/Sheet/Slide
2. Click extension icon
3. Click "Share current document with Atlan"
4. Watch for response

**Expected**: "✓ Shared successfully!" message

**If it fails**:
- Check the error message in the alert dialog
- Check service worker console for detailed error
- Check Network tab in popup DevTools (right-click popup → Inspect)

### Step 6: Verify Network Requests

1. With service worker console open (Step 3)
2. Go to Network tab
3. Open a Google Doc
4. Wait for share attempt
5. Look for request to `googleapis.com/drive/v3/files/*/permissions`

**Expected Response**:
- Status: 200 OK
- Response body contains permission object with domain: "atlan.com"

**Error Responses**:
- **401 Unauthorized**: Token expired or invalid → Re-authorize
- **403 Forbidden**: 
  - You don't have sharing permissions on this file
  - Domain sharing not allowed
  - OAuth scope insufficient
- **404 Not Found**: File ID is incorrect
- **429 Too Many Requests**: Rate limit hit → Wait and try again

## Common Error Messages & Solutions

### Error: "Invalid scope: https://www.googleapis.com/auth/drive.file"

**Problem**: The OAuth scope is too restrictive. The `drive.file` scope only allows access to files created by the app.

**Solution**:
1. Open `manifest.json`
2. Change scope from `drive.file` to `drive`:
   ```json
   "scopes": [
     "https://www.googleapis.com/auth/drive"
   ]
   ```
3. Go to Google Cloud Console → OAuth consent screen
4. Update scopes to include full Drive scope
5. Reload extension
6. Click "Re-authorize access"

### Error: "Domain policies do not permit sharing with domain: atlan.com"

**Problem**: Your Google Workspace doesn't allow domain-wide sharing, or atlan.com is not recognized.

**Solution**:
1. Contact your Google Workspace admin
2. Ask them to enable domain-wide sharing
3. Verify atlan.com is a valid domain in your workspace

### Error: "The user does not have sufficient permissions for this file"

**Problem**: You can view the document but can't share it (viewer/commenter access only).

**Solution**:
- Ask the document owner to give you "Editor" access
- OR ask them to enable sharing permissions for you

### Error: "File not found: [fileId]"

**Problem**: The file ID extracted from URL is incorrect or the file was deleted.

**Solution**:
1. Check the URL format is correct
2. Verify you can access the document
3. Check service worker console for the extracted fileId
4. Manually verify fileId in URL: `docs.google.com/.../d/[fileId]/...`

## Testing the Extension

### Test 1: Manual Share Existing Document

1. Open any Google Doc you own
2. Click extension icon → "Share current document with Atlan"
3. Verify success message
4. Go to Share button in Google Docs → Verify "atlan.com" appears with correct access level

**Pass Criteria**: Document successfully shared, visible in sharing settings

### Test 2: Auto-Share New Document

1. Enable auto-sharing in popup (toggle ON)
2. Go to docs.google.com
3. Create a new document (it should be titled "Untitled document")
4. Wait 2-3 seconds
5. Check service worker console for "Processing NEW document"
6. Check service worker console for "Share successful"
7. Click Share in Google Docs → Verify "atlan.com" appears

**Pass Criteria**: Document automatically shared without manual intervention

**Important**: The document MUST be titled "Untitled document" (or "Untitled spreadsheet"/"Untitled presentation"). If you rename it before the extension processes it, auto-share won't trigger.

### Test 3: Different Document Types

Repeat Test 2 for:
- Google Docs (document)
- Google Sheets (spreadsheet)
- Google Slides (presentation)

**Pass Criteria**: All three types work

### Test 4: Toggle Off

1. Disable auto-sharing (toggle OFF)
2. Create new document
3. Wait 5 seconds
4. Check Share settings → "atlan.com" should NOT appear

**Pass Criteria**: No auto-sharing when disabled

## Advanced Debugging

### Enable Verbose Logging

Add this to the top of `background.js` (after line 8):

```javascript
const DEBUG = true;

function debugLog(...args) {
  if (DEBUG) console.log('[Atlan Auto-Share]', ...args);
}
```

Replace all `console.log()` calls with `debugLog()`.

### Inspect API Responses

In `background.js`, find the `shareDocument` function and add:

```javascript
console.log('API Request:', {
  url: `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
  permission: permission,
  token: token.substring(0, 20) + '...' // Don't log full token
});

const responseText = await response.text();
console.log('API Response:', response.status, responseText);
```

### Test OAuth Token Manually

In service worker console:

```javascript
chrome.identity.getAuthToken({ interactive: true }, (token) => {
  console.log('Token:', token);
  
  // Test token validity
  fetch('https://www.googleapis.com/drive/v3/about?fields=user', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  .then(r => r.json())
  .then(data => console.log('User:', data))
  .catch(err => console.error('Token test failed:', err));
});
```

### Manually Test API Call

In service worker console (replace FILE_ID with actual file ID):

```javascript
chrome.identity.getAuthToken({ interactive: true }, async (token) => {
  const fileId = 'YOUR_FILE_ID_HERE'; // Replace this
  
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        type: 'domain',
        role: 'writer',
        domain: 'atlan.com'
      })
    }
  );
  
  console.log('Status:', response.status);
  console.log('Response:', await response.json());
});
```

## Getting Help

If you're still stuck after following this guide:

1. Collect the following information:
   - Chrome version: Check `chrome://version/`
   - Extension version: Check manifest.json
   - Error messages from service worker console
   - Error messages from content script console
   - Network request details (status codes, response bodies)
   - Screenshot of Google Cloud OAuth settings

2. Check these resources:
   - [Google Drive API Documentation](https://developers.google.com/drive/api/v3/reference/permissions/create)
   - [Chrome Extension OAuth](https://developer.chrome.com/docs/extensions/reference/identity/)
   - [Manifest V3 Guide](https://developer.chrome.com/docs/extensions/mv3/intro/)

3. Common places to check:
   - Google Cloud Console → API & Services → Credentials
   - Google Cloud Console → API & Services → OAuth consent screen
   - Chrome Extensions page → This extension → Errors button

