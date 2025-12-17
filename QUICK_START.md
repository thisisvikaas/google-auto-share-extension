# Quick Start Guide - Atlan Auto-Share

## 🎯 What This Extension Does

Automatically shares **NEW Google Docs, Sheets, and Slides** with your Atlan organization when you create them.

## ⚠️ Critical Understanding

### ✅ WILL Auto-Share
- Documents titled "Untitled document"
- Spreadsheets titled "Untitled spreadsheet"  
- Presentations titled "Untitled presentation"

### ❌ Will NOT Auto-Share
- Documents with custom names (e.g., "Q4 Report", "Meeting Notes")
- Documents you've already renamed from "Untitled"
- Existing documents you open
- Documents created by others

**👉 Use the "Share current document with Atlan" button for existing documents**

## 🚀 Setup (5 minutes)

### 1. Load Extension
```
1. Go to chrome://extensions/
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select this folder
```

### 2. Authorize
```
1. Click extension icon
2. Click "Re-authorize access"
3. Sign in with Google
4. Grant Drive permissions
```

### 3. Done!
The extension is now active and will auto-share new documents.

## 🧪 Testing It Works

### Test 1: Create New Document
```
1. Go to docs.google.com
2. Click "+ Blank" to create new document
3. Wait 2-3 seconds
4. You should see a notification: "Successfully shared document with Atlan"
5. Click Share button → Verify "atlan.com" appears in sharing list
```

### Test 2: Check Logs (if notification didn't appear)
```
1. Go to chrome://extensions/
2. Find "Atlan Auto-Share"
3. Click "Inspect views: service worker"
4. Console should show:
   - "Processing NEW document with ID: [fileId]"
   - "Share successful: {Object}"
```

### Test 3: Existing Document (should NOT auto-share)
```
1. Open any existing document
2. Extension should NOT share it automatically
3. Check service worker console, you'll see:
   - "Skipping document... not a new document"
4. This is EXPECTED behavior ✓
```

## 🔧 Common Issues

### "Nothing happens when I create a new document"

**Check these:**
1. Is auto-sharing toggle ON? (Click extension icon to check)
2. Did you authorize? (Click "Re-authorize access")
3. Check service worker console for errors (see Test 2 above)

### "I renamed the document and now it won't share"

**This is expected!** Once you rename from "Untitled", it's no longer considered "new". The extension checks the title when the page loads.

**Solution:** Use the manual share button instead.

### "Works for Docs but not Sheets/Slides"

Should work for all three. Check service worker console for errors. The content script detects all three types.

### "Gets an error when sharing"

Common errors:
- **HTTP 403**: You don't have permission to share this file OR domain sharing not allowed
- **HTTP 401**: Need to re-authorize
- **"Invalid scope"**: Need to reload extension after manifest changes

## 📋 Settings

### Access Level
Choose what permissions Atlan users get:
- **Viewer**: Can only view (read-only)
- **Commenter**: Can view and comment
- **Editor**: Can edit the document

### Toggle Auto-Share
Turn auto-sharing on/off without disabling the extension.

### Manual Share
Share any document (new or existing) with one click.

## 🐛 Debugging Commands

### Check if content script is running
```
1. Open Google Doc
2. Press F12 → Console
3. Look for: "Content script - File detected: {isNew: true/false}"
```

### Check if background script received the message
```
1. Go to chrome://extensions/
2. Click "Inspect views: service worker"
3. Look for: "Processing NEW document" or "Skipping... not a new document"
```

### Manually test API call
```
Paste this in service worker console (replace YOUR_FILE_ID):

chrome.identity.getAuthToken({ interactive: true }, async (token) => {
  const response = await fetch(
    'https://www.googleapis.com/drive/v3/files/YOUR_FILE_ID/permissions',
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
  console.log('Result:', await response.json());
});
```

## 📖 More Help

- Full debugging guide: See `DEBUGGING.md`
- Setup instructions: See `README.md`
- Chrome extension docs: https://developer.chrome.com/docs/extensions/
- Google Drive API: https://developers.google.com/drive/api/v3/reference/permissions/create

## 💡 Pro Tips

1. **Keep service worker console open** while testing - you'll see everything happening in real-time

2. **Test with manual share first** - If manual share works, auto-share should work too

3. **Check the document title** - If it's not "Untitled", auto-share won't trigger

4. **Domain sharing must be enabled** - Your Google Workspace admin must allow domain-wide sharing

5. **One share per document** - The same document won't be shared multiple times (cached for 1 hour)

## 🔒 Privacy

This extension:
- ✅ Only accesses document URLs (not content)
- ✅ Only shares with atlan.com domain
- ✅ Stores settings locally
- ✅ Uses Google's official OAuth and Drive API
- ❌ Does not send data to external servers
- ❌ Does not read document contents

