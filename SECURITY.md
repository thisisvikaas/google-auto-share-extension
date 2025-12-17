# Security Policy

## Overview

The Organization Auto-Share Chrome Extension is designed with security and privacy as top priorities. This document explains how the extension handles sensitive data and credentials.

## Credential Management

### OAuth Client ID
- **Each user must create their own OAuth Client ID** in Google Cloud Console
- Never share your OAuth Client ID with others
- The `manifest.json` file (which contains your Client ID) is gitignored to prevent accidental commits
- Use `manifest.json.template` as a starting point for configuration

### Personal Access Tokens
- This extension does NOT use or store GitHub personal access tokens
- Any Git operations are performed by you manually using standard Git workflows
- Never commit personal access tokens, API keys, or OAuth credentials to version control

## Data Privacy

### What Data the Extension Accesses
The extension only accesses:
- Google Drive file metadata (file ID, name, type)
- Google Drive sharing permissions (to add domain-wide sharing)

### What Data the Extension Does NOT Access
The extension does NOT:
- Read the contents of your documents
- Upload document contents anywhere
- Track or monitor your activity
- Send data to external servers (except Google Drive API)

### Data Storage
- Extension settings (enabled/disabled, access level) are stored locally in Chrome's sync storage
- OAuth tokens are managed by Chrome's identity API and stored securely by Chrome
- No data is transmitted to third-party servers

## Permissions Explained

### Required Permissions
- `identity`: Required for OAuth authentication with Google
- `storage`: Stores extension settings locally (enabled/disabled, access level)
- `tabs`: Required to detect when you open Google Docs/Sheets/Slides
- `activeTab`: Required to interact with the current tab for manual sharing
- `notifications`: Shows success/error notifications

### Host Permissions
- `https://docs.google.com/*`: Required to detect document creation
- `https://www.googleapis.com/*`: Required to call Google Drive API

### OAuth Scopes
- `https://www.googleapis.com/auth/drive`: Full Google Drive access is required to share ANY document (not just documents created by the extension)

## Security Best Practices

### For Users
1. **Create your own OAuth credentials** - Never use shared credentials
2. **Keep your Client ID private** - Don't commit `manifest.json` to public repositories
3. **Use "Internal" OAuth consent screen** - Limits access to your organization
4. **Review permissions regularly** - Check what the extension has access to
5. **Keep the extension updated** - Install updates promptly

### For Developers/Contributors
1. **Never commit credentials** - Always use `.gitignore` for sensitive files
2. **Use template files** - Provide `.template` files for configuration
3. **Document security practices** - Keep this file updated
4. **Review code changes** - Ensure no credentials are accidentally added
5. **Use environment-specific configs** - Separate development and production credentials

## Reporting Security Issues

If you discover a security vulnerability, please report it by:
1. **DO NOT** create a public GitHub issue
2. Email the repository maintainer directly (find contact in GitHub profile)
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

We will respond within 48 hours and work with you to address the issue.

## Google Workspace Admin Considerations

### Organization-Wide Deployment
If deploying this extension organization-wide:
1. Create a dedicated Google Cloud Project for your organization
2. Use a service account or organization-owned Google account
3. Configure OAuth consent screen as "Internal"
4. Document the setup process for your organization
5. Establish a process for credential rotation

### Domain Sharing Requirements
Ensure your Google Workspace settings allow:
- Domain-wide sharing of documents
- Chrome extension installations (if deploying via Chrome Web Store or policy)
- API access from Chrome extensions

## Compliance

This extension:
- Does not collect personal information
- Does not transmit data to third parties
- Stores minimal data locally
- Complies with Google's Chrome Extension policies
- Follows OAuth 2.0 best practices

## Updates and Changes

This security policy may be updated periodically. Major changes will be:
- Documented in the CHANGELOG
- Announced in release notes
- Highlighted in the README

Last updated: 2024
