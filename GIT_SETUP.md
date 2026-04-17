# Git Setup & Push to GitHub

## Quick Setup

### 1. Initialize Git (if not already done)
```bash
git init
```

### 2. Check what will be committed
```bash
git status
```

You should see:
- ✅ Source files (src/)
- ✅ Configuration files (package.json, tsconfig.json, etc.)
- ✅ Documentation (README.md, LICENSE, etc.)
- ❌ NOT vercel-backend/ (excluded by .gitignore)
- ❌ NOT node_modules/ (excluded by .gitignore)
- ❌ NOT out/ (excluded by .gitignore)

### 3. Add all files
```bash
git add .
```

### 4. Commit
```bash
git commit -m "Initial commit: GuiltGuard VS Code extension"
```

### 5. Create GitHub Repository
1. Go to https://github.com/new
2. Repository name: `GuiltGuard`
3. Description: "Context-aware coding challenges for VS Code"
4. Public or Private (your choice)
5. **Don't** initialize with README (we already have one)
6. Click "Create repository"

### 6. Link to GitHub
```bash
git remote add origin https://github.com/YOUR_USERNAME/GuiltGuard.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username.

## Update package.json

After creating the GitHub repo, update `package.json`:

```json
{
  "repository": {
    "type": "git",
    "url": "https://github.com/YOUR_USERNAME/GuiltGuard"
  },
  "bugs": {
    "url": "https://github.com/YOUR_USERNAME/GuiltGuard/issues"
  },
  "homepage": "https://github.com/YOUR_USERNAME/GuiltGuard#readme"
}
```

Then commit and push:
```bash
git add package.json
git commit -m "Update repository URLs"
git push
```

## What's Excluded?

The following are **NOT** pushed to GitHub (via .gitignore):

- `vercel-backend/` - Backend deployed separately
- `node_modules/` - Dependencies (installed via npm)
- `out/` - Compiled output
- `*.vsix` - Extension packages
- `.env` - Environment variables
- Log files and temp files

## Future Updates

```bash
# Make changes
git add .
git commit -m "Description of changes"
git push
```

## Branches (Optional)

For feature development:
```bash
git checkout -b feature/new-feature
# Make changes
git add .
git commit -m "Add new feature"
git push -u origin feature/new-feature
# Create Pull Request on GitHub
```

---

**Ready to publish?** See `QUICK_PUBLISH_GUIDE.md` for publishing to VS Code Marketplace.
