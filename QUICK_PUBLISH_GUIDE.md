# Quick Publishing Guide

## Before You Publish - Checklist

### 1. Update package.json
Replace these in `package.json`:
- [ ] `"publisher": "YOUR_PUBLISHER_ID"` → Your actual publisher ID
- [ ] `"author": { "name": "Your Name" }` → Your name
- [ ] Repository URLs → Your GitHub repo

### 2. Create Publisher Account
1. Go to https://marketplace.visualstudio.com/manage
2. Sign in with Microsoft account
3. Click "Create publisher"
4. Remember your Publisher ID!

### 3. Get Personal Access Token
1. Go to https://dev.azure.com
2. Create organization (if needed)
3. User Settings → Personal Access Tokens
4. Create token with **"Marketplace (Manage)"** scope
5. Copy the token!

### 4. Install Publishing Tool
```bash
npm install
```

### 5. Login
```bash
npx vsce login YOUR_PUBLISHER_ID
# Paste your Personal Access Token when prompted
```

### 6. Test Locally
```bash
npm run compile
npm run lint
npm run package
```

This creates `guiltguard-0.1.0.vsix` - test it:
```bash
code --install-extension guiltguard-0.1.0.vsix
```

### 7. Publish!
```bash
npm run publish
```

## That's It!

Your extension will appear in the marketplace in 5-10 minutes:
https://marketplace.visualstudio.com/items?itemName=YOUR_PUBLISHER_ID.guiltguard

## Update Later

```bash
# Make changes
npm run compile

# Publish update
npx vsce publish patch  # 0.1.0 → 0.1.1
```

## Need Help?

See `PUBLISHING.md` for detailed instructions and troubleshooting.
