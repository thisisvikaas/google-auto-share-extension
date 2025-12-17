# Organization Auto-Share Chrome Extension

Automatically share Google Docs, Sheets, and Slides with your organization domain.

## Features

- ✅ **Auto-share on creation** — New documents are automatically shared with your organization
- ✅ **Works across all Google Workspace apps** — Docs, Sheets, and Slides
- ✅ **Configurable access levels** — Choose Viewer, Commenter, or Editor
- ✅ **Toggle on/off** — Easily pause auto-sharing when needed
- ✅ **Manual share button** — Share any open document with one click
- ✅ **Organization-agnostic** — Works with any Google Workspace organization

## Setup Instructions

### Step 1: Create Google Cloud Project & OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)

2. Create a new project (or select an existing one):
   - Click the project dropdown at the top
   - Click "New Project"
   - Name it "Organization Auto-Share" and click Create

3. Enable the Google Drive API:
   - Go to "APIs & Services" → "Library"
   - Search for "Google Drive API"
   - Click on it and click "Enable"

4. Configure OAuth Consent Screen:
   - Go to "APIs & Services" → "OAuth consent screen"
   - Select "Internal" (for use within your organization)
   - Fill in:
     - App name: "Organization Auto-Share"
     - User support email: your email
     - Developer contact: your email
   - Click "Save and Continue"
   - On Scopes page, click "Add or Remove Scopes"
   - Find and add: `https://www.googleapis.com/auth/drive` (full Drive access - **required** to share any document)
   - **Note**: Do NOT use `drive.file` scope as it only works for files created by the app
   - Click "Save and Continue" through the rest

5. Create OAuth Client ID:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth client ID"
   - Application type: "Chrome Extension"
   - Name: "Organization Auto-Share Extension"
   - **Item ID**: You'll get this after loading the extension (Step 2), then come back here

### Step 2: Configure the Extension

1. Clone or download this repository

2. Copy `manifest.json.template` to `manifest.json`:
   ```bash
   cp manifest.json.template manifest.json
   ```

3. Open `manifest.json` and update the `client_id`:
   - Replace `YOUR_CLIENT_ID_HERE.apps.googleusercontent.com` with your actual Client ID from Step 1
   - Save the file

4. **Optional**: Update your organization domain in `background.js`:
   - Open `background.js`
   - Find line 7: `domain: 'example.com'`
   - Replace `'example.com'` with your organization's domain (e.g., `'yourcompany.com'`)
   - Save the file
   - **Note**: If you skip this, you can still configure the domain through the extension popup UI

### Step 3: Load the Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`

2. Enable "Developer mode" (toggle in top right)

3. Click "Load unpacked" and select this extension folder

4. Note the **Extension ID** shown under the extension name (looks like: `abcdefghijklmnopqrstuvwxyz123456`)

### Step 4: Complete OAuth Setup

1. Go back to Google Cloud Console → Credentials → Your OAuth Client

2. In the "Item ID" field, paste your Extension ID from Step 3

3. Click "Save"

### Step 5: Authorize the Extension

1. Go back to `chrome://extensions/`

2. Click the refresh icon on the Organization Auto-Share extension

3. Click on the extension icon in your toolbar

4. Click "Re-authorize access" to complete the OAuth flow

## Usage

### Automatic Sharing
Once set up, any **NEW** (Untitled) Google Doc, Sheet, or Slide you create will be automatically shared with your organization at the access level you've configured.

**Important**: The extension only auto-shares documents that are:
- Newly created (titled "Untitled document", "Untitled spreadsheet", or "Untitled presentation")
- Not previously processed (to avoid duplicate sharing)

Existing documents with custom names will **NOT** be auto-shared. Use the manual share button for those.

### Manual Sharing
1. Open any Google Doc, Sheet, or Slide
2. Click the extension icon
3. Click "Share current document with organization"

### Changing Settings
Click the extension icon to:
- Toggle auto-sharing on/off
- Change the default access level (Viewer/Commenter/Editor)

## Configuration

### Required Configuration
- **OAuth Client ID**: Must be configured in `manifest.json` (see Setup Instructions)

### Optional Configuration
- **Organization Domain**: Default is `example.com`, can be changed in `background.js` line 7
- **Access Level**: Default is `writer` (Editor), can be changed in the extension popup
- **Auto-share Enabled**: Default is `true`, can be toggled in the extension popup

## Troubleshooting

### "Authorization failed" error
- Make sure your OAuth consent screen is set to "Internal"
- Verify the Extension ID in Google Cloud matches your actual extension
- Try clicking "Re-authorize access" in the popup
- Clear cached tokens: Chrome Settings → Privacy → Clear browsing data → Cookies (last hour)

### Documents not being shared
- **Make sure the document is NEW**: Only "Untitled" documents are auto-shared
- Check that auto-sharing is enabled (green status)
- Make sure you're signed into Chrome with your organization account
- Verify the domain is correctly configured in `background.js`
- Try the manual share button to test
- **Check the console logs**: 
  - Open a Google Doc
  - Press F12 to open DevTools
  - Go to Console tab
  - Look for "Content script - File detected" message showing `isNew: true` or `isNew: false`
  - If `isNew: false`, the document won't be auto-shared (this is expected for existing documents)
- **Check service worker logs**:
  - Go to `chrome://extensions/`
  - Find Organization Auto-Share extension
  - Click "Inspect views: service worker"
  - Look for "Processing NEW document" or "Skipping... not a new document" messages

### "Failed to share document (HTTP 403)" error
- You don't have permission to share this document
- The document owner must grant you sharing/edit permissions first
- Try sharing manually from Google Docs UI to verify permissions

### "Failed to share document (HTTP 401)" error
- Your authorization token expired
- Click "Re-authorize access" in the popup

### "Insufficient Permission" or "Invalid scope" error
- The OAuth scope might be incorrect
- Make sure the OAuth consent screen includes the Google Drive scope
- **IMPORTANT**: The scope should be `https://www.googleapis.com/auth/drive` (not `drive.file`)
- You may need to uninstall and reinstall the extension after fixing the scope

### Domain sharing not working
- Check that domain-wide sharing is enabled in your Google Workspace
- Contact your Google Workspace admin to verify:
  - Domain sharing is allowed
  - Your organization domain is recognized as a valid domain
  - External sharing settings permit organization-wide access

### How to Enable Detailed Logging

1. **Content Script Logs** (on Google Docs page):
   - Open a Google Doc/Sheet/Slide
   - Press F12 → Console tab
   - You should see: "NEW_DOCUMENT_DETECTED" messages

2. **Background Script Logs** (service worker):
   - Go to `chrome://extensions/`
   - Find "Organization Auto-Share"
   - Click "Inspect views: service worker"
   - Look for messages like:
     - "Processing [type] with ID: [fileId]"
     - "Attempting to share file..."
     - "Share successful" or error details

3. **Popup Logs**:
   - Click extension icon
   - Right-click popup → "Inspect"
   - Check Console tab for errors

## Files in this Extension

```
organization-auto-share-extension/
├── manifest.json.template  # Template for extension configuration
├── manifest.json           # Your configured manifest (gitignored)
├── background.js           # Service worker (handles OAuth & sharing)
├── content.js              # Detects new documents
├── popup.html              # Settings UI
├── popup.js                # Settings logic
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── README.md               # This file
├── SECURITY.md             # Security and privacy information
└── LICENSE                 # MIT License
```

## Privacy & Security

This extension:
- Only accesses documents you explicitly open
- Only requests permission to share files (not read their contents)
- Stores settings locally in your Chrome profile
- Does not send any data to external servers (only Google Drive API)
- **Requires you to create your own OAuth credentials** (no shared credentials)

**IMPORTANT**: Each user must create their own OAuth Client ID in Google Cloud Console. Never share your OAuth credentials or commit them to public repositories.

For more details, see [SECURITY.md](SECURITY.md).

## License

MIT License - See [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

If you encounter issues:
1. Check the Troubleshooting section above
2. Enable detailed logging (see above)
3. Create an issue on GitHub with:
   - Extension version
   - Chrome version
   - Console logs (service worker and content script)
   - Steps to reproduce
