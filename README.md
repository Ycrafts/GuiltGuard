# GuiltGuard 🛡️

**Turn AI wait time into learning moments with contextual coding challenges**

GuiltGuard shows you relevant coding challenges based on YOUR actual code while you work. Get quizzes and code exercises tailored to your project, framework, and recent work - not generic tutorials.

## ✨ Features

### 🎯 Context-Aware Challenges
Questions about YOUR specific code, symbols, and patterns - not generic tutorials.

### 🤖 AI-Powered Evaluation
Submit code and get:
- **Precise percentage scores** (e.g., 67%, 82%, 94%)
- **Detailed feedback** on what you did well
- **Specific improvements** to make
- **The complete correct solution**

### 📊 Difficulty Levels
- **Beginner**: Fill in 1 line of code, basic concepts
- **Intermediate**: Fill in 2-4 lines, moderate patterns
- **Advanced**: Implement full functions, complex architecture

### 🎓 Multiple Challenge Types
- **Quiz Questions**: Multiple choice about your code
- **Code Challenges**: Fill-in-the-blank coding exercises
- **Project-Level**: Architecture and design pattern questions

### 🔌 Zero Setup
Uses your existing AI (Gemini backend) - no additional API keys needed.

## 🚀 Quick Start

1. Install GuiltGuard
2. Open any code file
3. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
4. Type `GuiltGuard: Start Challenge`
5. Select difficulty and scope
6. Answer questions about YOUR code!

## 📸 How It Works

1. **Select Difficulty**
   - 🎓 Beginner - Simple questions, 1-line code fills
   - 🚀 Intermediate - Moderate questions, 2-4 line fills
   - 🔥 Advanced - Complex questions, full implementations

2. **Choose Scope**
   - 📄 Current File - Questions about the open file
   - 📁 Entire Project - Questions about project architecture

3. **Get Challenges**
   - Mix of quiz questions and code challenges
   - Based on your actual code context
   - Tailored to your difficulty level

4. **Submit & Learn**
   - Get precise percentage scores
   - See what you did well
   - Learn from the correct solution

## 🎯 Example Challenge

**Question**: Complete the validation function

**Starter Code**:
```javascript
function validateUser(user) {
  // TODO: Check if user exists
  // TODO: Validate email format
  return true;
}
```

**Your Submission** → **AI Evaluation**:
```
Score: 78%

✓ Strengths:
  • Correct null check
  • Clean code structure

⚠ Improvements:
  • Email regex could be more robust
  • Missing edge case for empty strings

💡 Hints:
  • What if user.email is undefined?
  • Consider using a validation library

✨ Correct Solution:
function validateUser(user) {
  if (!user || !user.email) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(user.email);
}
```

## ⚙️ Settings

Configure in VS Code settings (`Ctrl+,`):

```json
{
  "guiltguard.enabled": true,
  "guiltguard.challengeTypes": ["quiz", "code"],
  "guiltguard.difficulty": "intermediate"
}
```

## 📋 Requirements

- VS Code 1.90.0 or higher
- Active code file open
- Internet connection (for AI evaluation)

## 💰 Cost

Uses Gemini AI backend (free tier available). No additional API keys needed.

**Note**: The backend is deployed separately on Vercel. See `vercel-backend/` folder for backend deployment (not included in extension package).

## 🤝 Contributing

Found a bug? Have a feature request? 
Open an issue at [GitHub Issues](https://github.com/YOUR_USERNAME/GuiltGuard/issues)

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details

## 🙏 Acknowledgments

Built for developers who want to learn while they code.

---

**Made with ❤️ for the coding community**
