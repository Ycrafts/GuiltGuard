# Publishing GuiltGuard to VS Code Marketplace

## Prerequisites

### 1. Create a Microsoft Account
- Go to https://login.live.com
- Create an account if you don't have one

### 2. Create an Azure DevOps Organization
1. Go to https://dev.azure.com
2. Sign in with your Microsoft account
3. Click "Create new organization"
4. Choose a name (e.g., "guiltguard-org")

### 3. Create a Personal Access Token (PAT)
1. In Azure DevOps, click your profile icon (top right)
2. Click "Personal access tokens"
3. Click "+ New Token"
4. Configure:
   - **Name**: "VS Code Marketplace"
   - **Organization**: Select your organization
   - **Expiration**: 90 days (or custom)
   - **Scopes**: Click "Show all scopes" → Select **"Marketplace" → "Manage"**
5. Click "Create"
6. **IMPORTANT**: Copy the token immediately (you won't see it again!)

### 4. Create a Publisher
1. Go to https://marketplace.visualstudio.com/manage
2. Sign in with your Microsoft account
3. Click "Create publisher"
4. Fill in:
   - **ID**: Unique identifier (e.g., "yourname" or "guiltguard")
   - **Name**: Display name (e.g., "Your Name")
   - **Email**: Your email
5. Click "Create"
6. **Remember your Publisher ID** - you'll need it!

## Setup Your Extension

### 1. Update package.json
Replace these placeholders in `package.json`:

```json
{
  "publisher": "YOUR_PUBLISHER_ID",  // Replace with your publisher ID
  "author": {
    "name": "Your Name"  // Replace with your name
  },
  "repository": {
    "url": "https://github.com/YOUR_USERNAME/GuiltGuard"  // Your GitHub repo
  },
  "bugs": {
    "url": "https://github.com/YOUR_USERNAME/GuiltGuard/issues"
  },
  "homepage": "https://github.com/YOUR_USERNAME/GuiltGuard#readme"
}
```

### 2. Create an Icon (Optional but Recommended)
- Create a 128x128 PNG image named `icon.png` in the root directory
- This will be your extension's icon in the marketplace

### 3. Update README.md
Create a good README with:
- What the extension does
- Screenshots/GIFs
- How to use it
- Features list
- Installation instructions

### 4. Create LICENSE file
```bash
# Create MIT license (or your preferred license)
echo "MIT License..." > LICENSE
```

## Install Publishing Tool

```bash
npm install -g @vscode/vsce
```

Or add it to your project (already added in package.json):
```bash
npm install
```

## Publishing Steps

### 1. Login to vsce
```bash
npx vsce login YOUR_PUBLISHER_ID
```
- Enter your Personal Access Token when prompted

### 2. Test Package Locally
```bash
npm run package
```
This creates a `.vsix` file you can test locally:
```bash
code --install-extension guiltguard-0.1.0.vsix
```

### 3. Publish to Marketplace
```bash
npm run publish
```

Or with version bump:
```bash
npx vsce publish patch  # 0.1.0 -> 0.1.1
npx vsce publish minor  # 0.1.0 -> 0.2.0
npx vsce publish major  # 0.1.0 -> 1.0.0
```

## Pre-Publishing Checklist

- [ ] All code compiles: `npm run compile`
- [ ] No linting errors: `npm run lint`
- [ ] Extension works in development mode (F5)
- [ ] `package.json` has all required fields
- [ ] README.md is complete with screenshots
- [ ] LICENSE file exists
- [ ] Icon.png exists (128x128)
- [ ] Version number is correct
- [ ] Publisher ID is set
- [ ] Repository URL is correct

## After Publishing

### It takes time!
- Publishing takes 5-10 minutes to appear in marketplace
- Updates can take up to 1 hour to propagate

### Check your extension
- Go to https://marketplace.visualstudio.com/items?itemName=YOUR_PUBLISHER_ID.guiltguard
- Search for it in VS Code: Extensions → Search "GuiltGuard"

### Update your extension
```bash
# Make changes
npm run compile

# Bump version and publish
npx vsce publish patch
```

## Troubleshooting

### "Publisher not found"
- Make sure you created a publisher at https://marketplace.visualstudio.com/manage
- Check your publisher ID matches exactly

### "Personal Access Token is invalid"
- Token must have "Marketplace (Manage)" scope
- Token must not be expired
- Run `npx vsce login YOUR_PUBLISHER_ID` again

### "Missing repository field"
- Add repository URL to package.json
- Push your code to GitHub first

### "Icon not found"
- Create icon.png (128x128) in root directory
- Or remove "icon" field from package.json

## Useful Commands

```bash
# Package without publishing
npm run package

# Publish with version bump
npx vsce publish patch

# Show extension info
npx vsce show YOUR_PUBLISHER_ID.guiltguard

# Unpublish (careful!)
npx vsce unpublish YOUR_PUBLISHER_ID.guiltguard
```

## Resources

- [VS Code Publishing Guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)
- [Marketplace Management](https://marketplace.visualstudio.com/manage)
- [Azure DevOps](https://dev.azure.com)
